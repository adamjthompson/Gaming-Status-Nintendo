import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { test } from 'node:test';
import './stand-ins.js';

const { NintendoAccountAuthErrorResponse } = await import('nxapi/nintendo-account');
const { CoralErrorResponse, CoralStatus } = await import('nxapi/coral');
const { Publisher } = await import('../src/mqtt.js');
const { NintendoClient, SignInRequiredError } = await import('../src/nintendo.js');

const log = {info() {}, warning() {}, debug() {}};
const TOPIC = 'gaming_status_nintendo/sign_in';

function fakeStore(data = {}) {
    return {
        data,
        get: key => data[key],
        async set(patch) {
            for (const [key, value] of Object.entries(patch)) {
                if (value === undefined) delete data[key];
                else data[key] = value;
            }
        },
    };
}

function publisherWith(sent) {
    const client = new EventEmitter();
    client.subscribe = () => {};
    client.publish = (topic, payload, options) => sent.push({topic, payload, options});
    const publisher = new Publisher({url: 'mqtt://test'}, log, {version: '1', supportUrl: '', connect: () => client});
    return {client, publisher};
}

const signInMessages = sent => sent.filter(m => m.topic === TOPIC).map(m => JSON.parse(m.payload));

test('Nintendo ending the sign-in is remembered, and signing out is not', async () => {
    const store = fakeStore({session_token: 'x'});
    const nintendo = new NintendoClient(store, log, {clientId: 'c'});
    const ended = Object.assign(new NintendoAccountAuthErrorResponse(), {data: {error: 'invalid_grant'}});
    await assert.rejects(nintendo.wrapAuthErrors(async () => { throw ended; }), SignInRequiredError);
    assert.equal(store.data.sign_in_needed, 'expired');
    assert.equal(nintendo.signedIn, false);
    await nintendo.signOut();
    assert.equal('sign_in_needed' in store.data, false);
});

test('an account with no Switch user is remembered too', async () => {
    const store = fakeStore({session_token: 'x'});
    const nintendo = new NintendoClient(store, log, {clientId: 'c'});
    const unlinked = Object.assign(new CoralErrorResponse(), {status: CoralStatus.NSA_NOT_LINKED});
    await assert.rejects(nintendo.wrapAuthErrors(async () => { throw unlinked; }), SignInRequiredError);
    assert.equal(store.data.sign_in_needed, 'not_linked');
});

test('other errors leave the sign-in alone', async () => {
    const store = fakeStore({session_token: 'x'});
    const nintendo = new NintendoClient(store, log, {clientId: 'c'});
    await assert.rejects(nintendo.wrapAuthErrors(async () => { throw new Error('timeout'); }));
    assert.deepEqual(store.data, {session_token: 'x'});
});

test('the alert is published when it changes, and again on reconnecting', () => {
    const sent = [];
    const {client, publisher} = publisherWith(sent);
    client.emit('connect');
    assert.deepEqual(signInMessages(sent), [{problem: false, reason: null}]);
    publisher.setSignInNeeded('expired');
    publisher.setSignInNeeded('expired');
    assert.deepEqual(signInMessages(sent).slice(1), [{problem: true, reason: 'expired'}]);
    client.emit('connect');
    assert.deepEqual(signInMessages(sent).at(-1), {problem: true, reason: 'expired'});
    publisher.setSignInNeeded(null);
    assert.deepEqual(signInMessages(sent).at(-1), {problem: false, reason: null});
    assert.ok(sent.filter(m => m.topic === TOPIC).every(m => m.options.retain));
});

test('its sensor stays available while the others are not', () => {
    const sent = [];
    publisherWith(sent).client.emit('connect');
    const config = JSON.parse(sent.find(m => m.topic.includes('binary_sensor')).payload);
    assert.equal(config.device_class, 'problem');
    assert.equal('availability_topic' in config, false);
});
