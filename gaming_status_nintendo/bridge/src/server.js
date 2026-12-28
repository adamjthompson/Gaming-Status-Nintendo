// The web UI: the third-party notice, signing in with the secondary
// account, and choosing which friends to track. Under Home Assistant it is
// only reachable through ingress, which handles authentication.

import fs from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PUBLIC_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const MAX_BODY_BYTES = 64 * 1024;

/**
 * Whether a request's Host header names this machine. A web page on some
 * other site can point its own domain at a local address (DNS rebinding) and
 * then talk to this UI from the visitor's browser; the browser still sends
 * that domain as the Host, so refusing unknown names blocks it. Allowed:
 * IP addresses, localhost, this machine's own name, and any name listed in
 * UI_ALLOWED_HOSTS.
 */
export function hostAllowed(hostHeader, extraHosts = []) {
    if (!hostHeader) return false;
    let host = String(hostHeader).trim().toLowerCase();
    if (host.startsWith('[')) {
        const end = host.indexOf(']');
        if (end < 0) return false;
        host = host.slice(1, end);
    } else {
        host = host.replace(/:\d+$/, '');
    }
    host = host.replace(/\.$/, '');
    if (!host) return false;
    if (net.isIP(host)) return true;
    if (host === 'localhost' || host.endsWith('.localhost')) return true;
    const own = os.hostname().toLowerCase();
    if (host === own || host === `${own}.local`) return true;
    return extraHosts.includes(host);
}

function sendJson(res, status, body) {
    if (res.headersSent) {
        res.end();
        return;
    }
    res.writeHead(status, {'Content-Type': 'application/json', 'Cache-Control': 'no-store'});
    res.end(JSON.stringify(body));
}

/** An error the web UI answers with this HTTP status. */
export class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.httpStatus = status;
    }
}

async function readJsonBody(req) {
    // Requiring JSON means a plain cross-site form post can't reach the API.
    if (!String(req.headers['content-type'] || '').startsWith('application/json')) {
        throw new HttpError(415, 'Expected JSON');
    }
    let size = 0;
    const chunks = [];
    for await (const chunk of req) {
        size += chunk.length;
        if (size > MAX_BODY_BYTES) {
            throw new HttpError(413, 'Request too large');
        }
        chunks.push(chunk);
    }
    const text = Buffer.concat(chunks).toString('utf-8');
    return text ? JSON.parse(text) : {};
}

/**
 * @param {object} app  status() -> object; handle(action, body) -> object|undefined
 * @param {typeof Error} UserError  errors whose message is shown to the user
 */
export function startServer({port, allowedClients, allowedHosts, log, app, UserError}) {
    const server = http.createServer(async (req, res) => {
        // For Home Assistant's Watchdog and Docker's health check. It says
        // nothing about the app, so it's answered for any address.
        if (req.method === 'GET' && req.url === '/healthz') {
            sendJson(res, 200, {ok: true});
            return;
        }

        const remote = String(req.socket.remoteAddress || '').replace(/^::ffff:/, '');
        if (allowedClients.length && !allowedClients.includes(remote)) {
            res.writeHead(403);
            res.end();
            return;
        }
        // null under Home Assistant: only the ingress proxy can connect
        // (allowedClients), so a browser can never reach this directly.
        if (allowedHosts && !hostAllowed(req.headers.host, allowedHosts)) {
            res.writeHead(403, {'Content-Type': 'text/plain; charset=utf-8'});
            res.end('This address is not allowed. Add its name to UI_ALLOWED_HOSTS.\n');
            return;
        }

        let url;
        try {
            url = new URL(req.url, 'http://localhost');
        } catch {
            // Such as "//", which isn't a valid address.
            sendJson(res, 400, {error: 'Bad request'});
            return;
        }
        try {
            if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
                const html = await fs.readFile(path.join(PUBLIC_DIR, 'index.html'));
                res.writeHead(200, {
                    'Content-Type': 'text/html; charset=utf-8',
                    'Cache-Control': 'no-store',
                    'Content-Security-Policy': "default-src 'self'; img-src * data:; " +
                        "style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'" +
                        // Home Assistant shows this page in a frame of its
                        // own; without it, nothing should.
                        (allowedHosts ? "; frame-ancestors 'self'" : ''),
                });
                res.end(html);
            } else if (req.method === 'GET' && url.pathname === '/api/status') {
                sendJson(res, 200, app.status());
            } else if (req.method === 'POST' && url.pathname.startsWith('/api/')) {
                const body = await readJsonBody(req);
                const result = await app.handle(url.pathname.slice('/api/'.length), body);
                sendJson(res, 200, result ?? app.status());
            } else {
                sendJson(res, 404, {error: 'Not found'});
            }
        } catch (err) {
            if (err instanceof UserError) {
                sendJson(res, 400, {error: err.message});
            } else if (err instanceof SyntaxError) {
                sendJson(res, 400, {error: 'Invalid JSON'});
            } else if (err instanceof HttpError) {
                // Not err.status: nxapi's errors use that for Nintendo's own
                // codes (9407 and so on), which aren't HTTP statuses.
                sendJson(res, err.httpStatus, {error: err.message});
            } else {
                log.error('Web UI request failed:', err);
                sendJson(res, 500, {error: 'Something went wrong. The app\'s log has the details.'});
            }
        }
    });
    server.listen(port, () => log.info(`Web UI listening on port ${port}`));
    return server;
}
