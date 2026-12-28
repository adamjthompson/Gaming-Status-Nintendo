import assert from 'node:assert/strict';
import { once } from 'node:events';
import net from 'node:net';
import os from 'node:os';
import { after, before, test } from 'node:test';
import { hostAllowed, startServer } from '../src/server.js';

class UserError extends Error {}
const log = {info() {}, error() {}};
const app = {
    status: () => ({version: 'test'}),
    async handle(action, body) {
        if (action === 'fail') throw new UserError('Shown to the user');
        if (action === 'break') throw new Error('a secret detail');
        return {action, body};
    },
};

async function start(options) {
    const server = startServer({port: 0, allowedClients: [], allowedHosts: [], log, app, UserError, ...options});
    await once(server, 'listening');
    return server;
}

/** Sends a request exactly as written, which fetch() would tidy up. */
async function raw(server, target, host = 'localhost') {
    const socket = net.connect(server.address().port, '127.0.0.1');
    socket.write(`GET ${target} HTTP/1.1\r\nHost: ${host}\r\nConnection: close\r\n\r\n`);
    let text = '';
    for await (const chunk of socket) text += chunk;
    return {status: Number(text.split(' ')[1]), text};
}

let server, base;
before(async () => {
    server = await start();
    base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

test('an address that is not valid gets an answer, and the app keeps running', async () => {
    for (const target of ['//', '///', 'http://a:99999/', 'http://[']) {
        assert.equal((await raw(server, target)).status, 400, target);
    }
    assert.equal((await fetch(base + '/api/status')).status, 200);
});

test('only names for this machine are allowed', () => {
    for (const host of ['localhost', 'localhost:8099', 'x.localhost', '192.168.1.5:8099', '[::1]:8099', '[::1]',
        'LOCALHOST.', os.hostname(), 'nas.local:8099']) {
        assert.ok(hostAllowed(host, ['nas.local']), host);
    }
    for (const host of [undefined, '', '.', '[::1', 'evil.example', 'evil.example:8099', 'localhost.evil.example',
        '192.168.1.5.evil.example', 'nas.local.evil.example']) {
        assert.ok(!hostAllowed(host, ['nas.local']), String(host));
    }
});

test('a request for another name is refused', async () => {
    assert.equal((await raw(server, '/api/status', 'evil.example')).status, 403);
    assert.equal((await raw(server, '/api/status', 'localhost')).status, 200);
});

test('the health check answers any address and says nothing else', async () => {
    const strict = await start({allowedClients: ['192.0.2.1']});
    const url = `http://127.0.0.1:${strict.address().port}`;
    const health = await fetch(url + '/healthz');
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), {ok: true});
    assert.equal((await fetch(url + '/')).status, 403);
    assert.equal((await fetch(url + '/api/status')).status, 403);
    strict.close();
});

test('other sites cannot frame the page, but Home Assistant can', async () => {
    const page = await fetch(base + '/');
    assert.match(page.headers.get('content-security-policy'), /frame-ancestors 'self'/);
    const underHomeAssistant = await start({allowedHosts: null});
    const framed = await fetch(`http://127.0.0.1:${underHomeAssistant.address().port}/`);
    assert.doesNotMatch(framed.headers.get('content-security-policy'), /frame-ancestors/);
    underHomeAssistant.close();
});

test('requests must be JSON, and errors do not leak details', async () => {
    const post = (action, body, type = 'application/json') =>
        fetch(`${base}/api/${action}`, {method: 'POST', body, headers: {'Content-Type': type}});
    assert.deepEqual(await (await post('x', '{"a":1}')).json(), {action: 'x', body: {a: 1}});
    assert.equal((await post('x', '{}', 'text/plain')).status, 415);
    assert.equal((await post('x', '{')).status, 400);
    assert.equal((await post('x', JSON.stringify({a: 'x'.repeat(70_000)}))).status, 413);
    const shown = await post('fail', '{}');
    assert.equal(shown.status, 400);
    assert.deepEqual(await shown.json(), {error: 'Shown to the user'});
    const hidden = await post('break', '{}');
    assert.equal(hidden.status, 500);
    assert.doesNotMatch(await hidden.text(), /secret/);
});
