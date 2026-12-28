// Publishes one Home Assistant MQTT discovery sensor per tracked friend.
//
// Every sensor shares the app's availability topic. It is "online" only
// while presence is being read successfully, and the broker sets it to
// "offline" if the app stops, so the sensors become unavailable rather
// than reporting a false "Offline".

import { randomBytes } from 'node:crypto';
import mqtt from 'mqtt';
import { mapPresence, objectId } from './presence.js';

const BASE = 'gaming_status_nintendo';
const STATUS_TOPIC = `${BASE}/status`;
const DISCOVERY_PREFIX = 'homeassistant';
const HA_STATUS_TOPIC = `${DISCOVERY_PREFIX}/status`;

// Whether the secondary account has to sign in again: {"problem": true,
// "reason": "expired"}. The Gaming Status integration reads it too. It has no
// availability topic, since the others are unavailable exactly when it matters.
const SIGN_IN_TOPIC = `${BASE}/sign_in`;
const SIGN_IN_CONFIG_TOPIC = `${DISCOVERY_PREFIX}/binary_sensor/${BASE}/sign_in/config`;

const configTopic = nsaId => `${DISCOVERY_PREFIX}/sensor/${BASE}/${nsaId}/config`;
const stateTopic = nsaId => `${BASE}/${nsaId}/state`;
const attributesTopic = nsaId => `${BASE}/${nsaId}/attributes`;

export class Publisher {
    constructor({url, username, password}, log, {version, supportUrl, connect = mqtt.connect}) {
        this.log = log;
        this.version = version;
        this.supportUrl = supportUrl;
        this.available = false;
        // Why the account has to sign in again, or null.
        this.signInNeeded = null;
        // nsaId -> {friend, published discovery?}
        this.friends = new Map();
        // nsaId -> the state and attributes last published, so a poll that
        // finds nothing changed sends nothing.
        this.lastPresence = new Map();
        this.client = connect(url, {
            username,
            password,
            clientId: `${BASE}_${randomBytes(4).toString('hex')}`,
            reconnectPeriod: 10_000,
            will: {topic: STATUS_TOPIC, payload: 'offline', retain: true, qos: 1},
        });
        this.client.on('connect', () => {
            this.log.info('Connected to the MQTT broker');
            this.client.subscribe(HA_STATUS_TOPIC);
            this.republish();
        });
        this.client.on('error', err => this.log.warning('MQTT:', err.message));
        this.client.on('message', (topic, payload) => {
            // Home Assistant restarted: send discovery again.
            if (topic === HA_STATUS_TOPIC && payload.toString() === 'online') this.republish();
        });
    }

    publish(topic, payload) {
        // mqtt.js queues messages sent while it is (re)connecting.
        this.client.publish(topic, payload, {retain: true, qos: 1}, err => {
            if (err) this.log.warning(`MQTT publish to ${topic} failed:`, err.message);
        });
    }

    setAvailable(available) {
        if (available === this.available) return;
        this.available = available;
        this.publish(STATUS_TOPIC, available ? 'online' : 'offline');
    }

    /** Says why the account has to sign in again, or that it doesn't (null). */
    setSignInNeeded(reason) {
        if (reason === this.signInNeeded) return;
        this.signInNeeded = reason;
        this.publishSignIn();
    }

    publishSignIn() {
        this.publish(SIGN_IN_TOPIC, JSON.stringify({
            problem: Boolean(this.signInNeeded), reason: this.signInNeeded}));
    }

    /** Publishes the tracked friends and removes sensors no longer tracked. */
    update(friends) {
        const seen = new Set();
        for (const friend of friends) {
            seen.add(friend.nsaId);
            const known = this.friends.get(friend.nsaId);
            this.friends.set(friend.nsaId, friend);
            // Again on a nickname change, for the device name. The entity ID
            // stays as it was first created.
            if (!known || known.name !== friend.name) this.publishDiscovery(friend);
            this.publishPresence(friend);
        }
        for (const nsaId of [...this.friends.keys()]) {
            if (!seen.has(nsaId)) this.remove(nsaId);
        }
    }

    /** Removes the sensors of friends tracked in an earlier run but not now. */
    forget(nsaIds) {
        for (const nsaId of nsaIds) {
            if (!this.friends.has(nsaId)) this.remove(nsaId);
        }
    }

    remove(nsaId) {
        this.friends.delete(nsaId);
        this.lastPresence.delete(nsaId);
        // An empty retained config deletes the entity in Home Assistant.
        this.publish(configTopic(nsaId), '');
        this.publish(stateTopic(nsaId), '');
        this.publish(attributesTopic(nsaId), '');
    }

    republish() {
        this.publish(STATUS_TOPIC, this.available ? 'online' : 'offline');
        this.publish(SIGN_IN_CONFIG_TOPIC, JSON.stringify({
            name: 'Nintendo sign-in',
            unique_id: `${BASE}_sign_in`,
            default_entity_id: `binary_sensor.${BASE}_sign_in`,
            device_class: 'problem',
            entity_category: 'diagnostic',
            state_topic: SIGN_IN_TOPIC,
            value_template: "{{ 'ON' if value_json.problem else 'OFF' }}",
            json_attributes_topic: SIGN_IN_TOPIC,
            json_attributes_template: "{{ {'reason': value_json.reason} | tojson }}",
            device: {
                identifiers: [BASE],
                name: 'Gaming Status Nintendo',
                manufacturer: 'Gaming Status Nintendo',
                entry_type: 'service',
            },
            origin: this.origin(),
        }));
        this.publishSignIn();
        for (const friend of this.friends.values()) {
            this.publishDiscovery(friend);
            this.publishPresence(friend, true);
        }
    }

    publishDiscovery(friend) {
        const nsaId = friend.nsaId;
        this.publish(configTopic(nsaId), JSON.stringify({
            name: null,
            unique_id: `${BASE}_${nsaId}`,
            default_entity_id: `sensor.${objectId(friend)}`,
            icon: 'mdi:nintendo-switch',
            state_topic: stateTopic(nsaId),
            json_attributes_topic: attributesTopic(nsaId),
            availability_topic: STATUS_TOPIC,
            device: {
                identifiers: [`${BASE}_${nsaId}`],
                name: `${friend.name} (Nintendo)`,
                manufacturer: 'Gaming Status Nintendo',
                model: 'Nintendo Switch Online friend',
            },
            origin: this.origin(),
        }));
    }

    origin() {
        return {
            name: 'Gaming Status Nintendo',
            sw_version: this.version,
            support_url: this.supportUrl,
        };
    }

    /** Sends a friend's state and attributes if they changed (or `force`). */
    publishPresence(friend, force = false) {
        const {state, attributes} = mapPresence(friend);
        const body = JSON.stringify(attributes);
        const last = this.lastPresence.get(friend.nsaId);
        if (!force && last && last.state === state && last.body === body) return;
        this.lastPresence.set(friend.nsaId, {state, body});
        this.publish(attributesTopic(friend.nsaId), body);
        this.publish(stateTopic(friend.nsaId), state);
    }

    async close() {
        this.setAvailable(false);
        await this.client.endAsync();
    }
}
