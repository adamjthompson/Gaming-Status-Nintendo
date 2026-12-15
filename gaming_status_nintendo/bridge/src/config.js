// Settings come from the Home Assistant app's options (/data/options.json,
// with the MQTT broker from the Supervisor) or, run as a plain container,
// from environment variables.

import fs from 'node:fs/promises';
import path from 'node:path';

const MIN_INTERVAL = 60;
const MAX_INTERVAL = 600;

function clampInterval(value) {
    const n = Number.parseInt(value, 10);
    if (!Number.isFinite(n)) return MIN_INTERVAL;
    return Math.min(MAX_INTERVAL, Math.max(MIN_INTERVAL, n));
}

async function readJson(file) {
    try {
        return JSON.parse(await fs.readFile(file, 'utf-8'));
    } catch (err) {
        if (err.code === 'ENOENT') return null;
        throw err;
    }
}

async function supervisorMqtt() {
    const res = await fetch('http://supervisor/services/mqtt', {
        headers: {Authorization: 'Bearer ' + process.env.SUPERVISOR_TOKEN},
    });
    if (!res.ok) {
        throw new Error(`The Supervisor has no MQTT broker for this app (HTTP ${res.status}). ` +
            'Install and start an MQTT broker app such as Mosquitto.');
    }
    const {data} = await res.json();
    return {
        url: `${data.ssl ? 'mqtts' : 'mqtt'}://${data.host}:${data.port}`,
        username: data.username || undefined,
        password: data.password || undefined,
    };
}

export async function loadConfig() {
    const dataDir = process.env.GSN_DATA_DIR || '/data';
    const env = process.env;
    const options = env.SUPERVISOR_TOKEN ? await readJson(path.join(dataDir, 'options.json')) : null;

    if (options) {
        return {
            mode: 'addon',
            dataDir,
            updateInterval: clampInterval(options.update_interval),
            logLevel: options.log_level || 'info',
            zncaApiUrl: options.znca_api_url || null,
            clientId: options.nxapi_auth_client_id || env.GSN_NXAPI_AUTH_CLIENT_ID || null,
            mqtt: await supervisorMqtt(),
            port: 8099,
            // Only Home Assistant's ingress proxy may reach the web UI.
            allowedClients: ['172.30.32.2'],
            allowedHosts: null,
        };
    }

    if (!env.MQTT_URL && !env.MQTT_HOST) {
        throw new Error('Set MQTT_HOST (or MQTT_URL) to your MQTT broker.');
    }
    return {
        mode: 'standalone',
        dataDir,
        updateInterval: clampInterval(env.UPDATE_INTERVAL ?? MIN_INTERVAL),
        logLevel: env.LOG_LEVEL || 'info',
        zncaApiUrl: env.ZNCA_API_URL || null,
        clientId: env.NXAPI_AUTH_CLIENT_ID || env.GSN_NXAPI_AUTH_CLIENT_ID || null,
        mqtt: {
            url: env.MQTT_URL || `mqtt://${env.MQTT_HOST}:${env.MQTT_PORT || 1883}`,
            username: env.MQTT_USERNAME || undefined,
            password: env.MQTT_PASSWORD || undefined,
        },
        port: Number.parseInt(env.PORT || '8099', 10),
        // Comma-separated addresses allowed to use the web UI; empty = any.
        allowedClients: (env.UI_ALLOWED_CLIENTS || '').split(',').map(s => s.trim()).filter(Boolean),
        // Extra host names the web UI may be opened by, besides IP addresses,
        // localhost and this machine's own name.
        allowedHosts: (env.UI_ALLOWED_HOSTS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean),
    };
}
