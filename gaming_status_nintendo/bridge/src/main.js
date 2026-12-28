import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig } from './config.js';
import { createLogger } from './log.js';
import { Store } from './store.js';
import { mapPresence } from './presence.js';
import { HttpError, startServer } from './server.js';

const PKG = JSON.parse(await fs.readFile(
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'package.json'), 'utf-8'));
const SUPPORT_URL = PKG.homepage;
// After this many failed updates in a row the sensors become unavailable.
const FAILURES_BEFORE_UNAVAILABLE = 3;
const MAX_BACKOFF_SECONDS = 30 * 60;

const config = await loadConfig();
const log = createLogger(config.logLevel);

// nxapi reads these when it is first imported, so they're set before that.
process.env.XDG_DATA_HOME = path.join(config.dataDir, 'nxapi', 'data');
process.env.XDG_CACHE_HOME = path.join(config.dataDir, 'nxapi', 'cache');
process.env.XDG_CONFIG_HOME = path.join(config.dataDir, 'nxapi', 'config');
if (config.zncaApiUrl) process.env.ZNCA_API_URL = config.zncaApiUrl;
// nxapi's own debug output isn't turned on, even at the debug log level: it
// prints the account's session token and Nintendo Switch Online tokens, and
// a log is easy to share without noticing them.

const { NintendoClient, SignInRequiredError, UserError, configureNxapi } = await import('./nintendo.js');
const { Publisher } = await import('./mqtt.js');

configureNxapi({
    clientId: config.clientId,
    userAgent: `${PKG.name}/${PKG.version} (+${SUPPORT_URL})`,
});

const store = new Store(config.dataDir);
await store.load();
const nintendo = new NintendoClient(store, log, {clientId: config.clientId});
const publisher = new Publisher(config.mqtt, log, {version: PKG.version, supportUrl: SUPPORT_URL});

let friends = [];
let lastUpdate = null;
let lastError = null;
let failures = 0;
let polling = false;
let timer = null;

const tracked = () => new Set(store.get('tracked') ?? []);

// Sensors left over from friends untracked while the app wasn't running.
{
    const keep = tracked();
    const published = store.get('published') ?? [];
    publisher.forget(published.filter(id => !keep.has(id)));
    await store.set({published: published.filter(id => keep.has(id))});
}

async function publishTracked() {
    const keep = tracked();
    publisher.update(friends.filter(friend => keep.has(friend.nsaId)));
    const published = [...publisher.friends.keys()].sort();
    if (JSON.stringify(published) !== JSON.stringify(store.get('published') ?? [])) {
        await store.set({published});
    }
}

function schedule(seconds) {
    clearTimeout(timer);
    timer = setTimeout(poll, seconds * 1000);
}

async function poll() {
    if (polling) return;
    polling = true;
    try {
        // Nothing is sent anywhere until the notice is accepted and the
        // secondary account is signed in.
        if (!store.get('consent_at') || !nintendo.signedIn) {
            publisher.setAvailable(false);
            return;
        }
        friends = await nintendo.getFriends();
        await publishTracked();
        publisher.setAvailable(true);
        failures = 0;
        lastError = null;
        lastUpdate = new Date().toISOString();
        log.debug(`Read presence for ${friends.length} friends`);
    } catch (err) {
        failures++;
        if (err instanceof SignInRequiredError) {
            lastError = err.message;
            publisher.setAvailable(false);
            log.warning(err.message);
        } else {
            lastError = err instanceof UserError ? err.message :
                `Couldn't read presence from Nintendo: ${err.message}`;
            log.warning(lastError);
            log.debug(err);
            if (failures >= FAILURES_BEFORE_UNAVAILABLE) publisher.setAvailable(false);
        }
    } finally {
        publisher.setSignInNeeded(store.get('sign_in_needed') ?? null);
        polling = false;
        // Back off after errors, so a Nintendo or token-service outage isn't
        // hit every minute.
        const delay = failures ?
            Math.min(config.updateInterval * 2 ** Math.min(failures, 5), MAX_BACKOFF_SECONDS) :
            config.updateInterval;
        schedule(delay);
    }
}

function requireConsent() {
    if (!store.get('consent_at')) throw new UserError('Accept the notice first.');
}

const app = {
    status() {
        const keep = tracked();
        const pending = store.get('login_pending');
        return {
            version: PKG.version,
            consented: Boolean(store.get('consent_at')),
            client_id_configured: Boolean(config.clientId),
            signed_in: nintendo.signedIn,
            login_pending: Boolean(pending),
            account: store.get('account') ?? null,
            update_interval: config.updateInterval,
            last_update: lastUpdate,
            last_error: lastError,
            friends: friends.map(friend => ({
                nsa_id: friend.nsaId,
                name: friend.name,
                image_url: friend.imageUri || null,
                tracked: keep.has(friend.nsaId),
                state: mapPresence(friend).state,
            })).sort((a, b) => a.name.localeCompare(b.name)),
        };
    },

    async handle(action, body) {
        switch (action) {
            case 'consent':
                await store.set({consent_at: new Date().toISOString()});
                return undefined;
            case 'login/start':
                requireConsent();
                return {url: await nintendo.startLogin()};
            case 'login/finish':
                requireConsent();
                await nintendo.finishLogin(body.link);
                log.info('Signed in as', store.get('account')?.name ?? 'the secondary account');
                failures = 0;
                lastError = null;
                await poll();
                return undefined;
            case 'tracked': {
                const known = new Set(friends.map(friend => friend.nsaId));
                const ids = Array.isArray(body.tracked) ? body.tracked.filter(id => known.has(id)) : [];
                await store.set({tracked: ids});
                await publishTracked();
                return undefined;
            }
            case 'logout':
                await nintendo.signOut();
                friends = [];
                lastUpdate = null;
                lastError = null;
                await store.set({tracked: []});
                await publishTracked();
                publisher.setAvailable(false);
                publisher.setSignInNeeded(null);
                log.info('Signed out');
                return undefined;
            default:
                throw new HttpError(404, 'Not found');
        }
    },
};

startServer({port: config.port, allowedClients: config.allowedClients, allowedHosts: config.allowedHosts, log, app, UserError});
log.info(`Gaming Status Nintendo ${PKG.version} started (${config.mode})`);
if (config.mode === 'standalone' && !config.allowedClients.length) {
    log.warning(`The web UI on port ${config.port} has no protection: anyone who can reach that port ` +
        'can sign the app in or out and choose which friends are tracked. Keep the port open only on ' +
        'this computer, as docker-compose.example.yml does, or set UI_ALLOWED_CLIENTS.');
}
if (!config.clientId) {
    log.warning('No nxapi-auth client ID is configured, so signing in to Nintendo Switch Online won\'t work.');
}
poll();

async function shutdown() {
    clearTimeout(timer);
    try {
        await publisher.close();
    } finally {
        process.exit(0);
    }
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
