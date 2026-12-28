import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mapPresence, objectId } from '../src/presence.js';

const game = {name: 'Splatoon 3', imageUri: 'https://example.com/s3.jpg', shopUri: 'https://example.com/s3',
    totalPlayTime: 90, firstPlayedAt: 1_700_000_000, sysDescription: 'Turf War'};
const friend = presence => ({name: 'Juno', nsaId: 'abc123', imageUri: 'https://example.com/juno.jpg', presence});

test('in a game, the state is its title', () => {
    for (const state of ['ONLINE', 'PLAYING']) {
        const sensor = mapPresence(friend({state, game, platform: 2, updatedAt: 1_700_000_100}));
        assert.equal(sensor.state, 'Splatoon 3');
        assert.equal(sensor.attributes.platform, 'Nintendo Switch 2');
        assert.equal(sensor.attributes.total_play_time, 90);
        assert.equal(sensor.attributes.first_played_at, '2023-11-14T22:13:20.000Z');
        assert.equal(sensor.attributes.updated_at, '2023-11-14T22:15:00.000Z');
    }
});

test('on with no game open is Online', () => {
    // Nintendo sends an empty object when no game is open.
    for (const presence of [{state: 'ONLINE', game: {}}, {state: 'INACTIVE', game: {}}]) {
        assert.equal(mapPresence(friend(presence)).state, 'Online');
    }
});

test('off is Offline, without the last game', () => {
    const sensor = mapPresence(friend({state: 'OFFLINE', game, logoutAt: 1_700_000_000}));
    assert.equal(sensor.state, 'Offline');
    assert.equal(sensor.attributes.game_name, null);
    assert.equal(sensor.attributes.image_url, null);
    assert.equal(sensor.attributes.logout_at, '2023-11-14T22:13:20.000Z');
    assert.equal(mapPresence({name: 'Juno', nsaId: 'abc123'}).state, 'Offline');
});

test('a very long title fits in a Home Assistant state', () => {
    const name = 'x'.repeat(300);
    const sensor = mapPresence(friend({state: 'ONLINE', game: {name}}));
    assert.equal(sensor.state.length, 255);
    assert.equal(sensor.attributes.game_name, name);
});

test('sensor names use plain letters, or the account ID', () => {
    assert.equal(objectId({name: 'Zoë & Theo!', nsaId: '1'}), 'nintendo_zoe_theo');
    assert.equal(objectId({name: 'ジュノ', nsaId: 'abc123'}), 'nintendo_abc123');
    assert.equal(objectId({nsaId: 'abc123'}), 'nintendo_abc123');
});
