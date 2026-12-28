// Signs in to the Nintendo Switch Online app API with nxapi and reads the
// secondary account's friend list.
//
// Tokens are cached for their full lifetime and renewed only when Nintendo
// reports them expired, as the official app does and as the public token
// service's terms require. Nothing here contacts a non-Nintendo service
// before the user has accepted the notice (main.js checks that first).

import { addUserAgent, setClientAuthentication } from 'nxapi';
import CoralApi, {
    CoralErrorResponse,
    CoralStatus,
    NintendoAccountSessionAuthorisationCoral,
} from 'nxapi/coral';
import { NintendoAccountAuthErrorResponse } from 'nxapi/nintendo-account';

/** An error to show the user as-is. */
export class UserError extends Error {}
/** The secondary account has to sign in again. */
export class SignInRequiredError extends UserError {}

// The scopes nxapi's own command-line client requests from nxapi-auth.
const CLIENT_SCOPE = 'ca:gf ca:er ca:dr';
// A sign-in link has to be finished within this time.
const LOGIN_LINK_TTL_MS = 10 * 60 * 1000;

export function configureNxapi({clientId, userAgent}) {
    // The public token service requires every client to name itself.
    addUserAgent(userAgent);
    if (clientId) setClientAuthentication({id: clientId, scope: CLIENT_SCOPE});
}

export class NintendoClient {
    constructor(store, log, {clientId}) {
        this.store = store;
        this.log = log;
        this.clientId = clientId;
        this.coral = null;
    }

    get signedIn() {
        return Boolean(this.store.get('session_token'));
    }

    /** The Nintendo sign-in link for the secondary account. */
    async startLogin() {
        const auth = NintendoAccountSessionAuthorisationCoral.create();
        await this.store.set({
            login_pending: {
                authorise_url: auth.authorise_url,
                state: auth.state,
                verifier: auth.verifier,
                created_at: Date.now(),
            },
        });
        return auth.authorise_url;
    }

    /** Finishes signing in with the npf…://auth link Nintendo redirects to. */
    async finishLogin(link) {
        const pending = this.store.get('login_pending');
        if (!pending || Date.now() - pending.created_at > LOGIN_LINK_TTL_MS) {
            throw new UserError('This sign-in has expired. Select "Open Nintendo sign-in" and try again.');
        }
        if (!this.clientId) {
            throw new UserError('This build of the app has no nxapi-auth client ID, so it can\'t ' +
                'use the public token service. See the app\'s documentation.');
        }

        let url;
        try {
            url = new URL(String(link).trim());
        } catch {
            throw new UserError('That isn\'t a link. Copy the link of the "Select this person" button.');
        }
        if (!/^npf[0-9a-f]+:$/.test(url.protocol)) {
            throw new UserError('That isn\'t the right link. It should start with "npf". Copy the link ' +
                'of the "Select this person" button, not the address of the page.');
        }

        const auth = NintendoAccountSessionAuthorisationCoral.resume(
            pending.authorise_url, pending.state, pending.verifier);
        let token;
        try {
            token = await auth.getSessionToken(new URLSearchParams(url.hash.slice(1)));
        } catch (err) {
            if (err instanceof TypeError) {
                throw new UserError('That link is from a different sign-in. Select "Open Nintendo ' +
                    'sign-in" and use the newest link.');
            }
            throw err;
        }

        const neededBefore = this.store.get('sign_in_needed');
        await this.store.set({
            session_token: token.session_token,
            login_pending: undefined,
            coral_auth: undefined,
            account: undefined,
        });
        this.coral = null;
        // Signs in to the Nintendo Switch Online app API straight away, so a
        // problem shows up here rather than on the first update.
        try {
            await this.getCoral();
        } catch (err) {
            // They're looking at the error already, so it isn't a new alert.
            if (err instanceof SignInRequiredError) await this.store.set({sign_in_needed: neededBefore});
            throw err;
        }
        await this.store.set({sign_in_needed: undefined});
    }

    /**
     * @param {string} [needed]  why, when it was Nintendo's doing: it's kept
     *   until someone signs in or signs out, for the alert in Home Assistant.
     */
    async signOut(needed) {
        this.coral = null;
        await this.store.set({
            sign_in_needed: needed,
            session_token: undefined,
            coral_auth: undefined,
            account: undefined,
            login_pending: undefined,
            friends: undefined,
        });
    }

    async getCoral() {
        if (this.coral) return this.coral;

        const sessionToken = this.store.get('session_token');
        if (!sessionToken) throw new SignInRequiredError('Not signed in.');

        let saved = this.store.get('coral_auth');
        let coral;
        if (saved && saved.expires_at > Date.now()) {
            coral = CoralApi.createWithSavedToken(saved);
        } else {
            this.log.info('Signing in to Nintendo Switch Online');
            const result = await this.wrapAuthErrors(() => CoralApi.createWithSessionToken(sessionToken));
            coral = result.nso;
            saved = toSaved(result.data);
            await this.store.set({coral_auth: saved, account: accountFrom(saved)});
        }

        coral.onTokenExpired = async () => {
            this.log.info('Nintendo Switch Online token expired; renewing');
            const renewed = await this.wrapAuthErrors(() => coral.renewToken(sessionToken, saved.user));
            saved = toSaved({...saved, ...renewed});
            await this.store.set({coral_auth: saved});
        };
        this.coral = coral;
        return coral;
    }

    async getFriends() {
        const coral = await this.getCoral();
        try {
            const result = await coral.getFriendList();
            return result.friends;
        } catch (err) {
            if (err instanceof CoralErrorResponse && err.data?.status === CoralStatus.INVALID_TOKEN) {
                // Start again from the session token next time.
                this.coral = null;
                await this.store.set({coral_auth: undefined});
            }
            throw err;
        }
    }

    async wrapAuthErrors(fn) {
        try {
            return await fn();
        } catch (err) {
            if (err instanceof NintendoAccountAuthErrorResponse && err.data?.error === 'invalid_grant') {
                // The session token expired or was revoked: it is deleted, as
                // the token service's terms require.
                await this.signOut('expired');
                throw new SignInRequiredError('Nintendo signed the secondary account out. Sign in again.');
            }
            if (err instanceof CoralErrorResponse && err.status === CoralStatus.NSA_NOT_LINKED) {
                // Signing in again can't work until the account is linked, so
                // the session token is dropped rather than retried every update.
                await this.signOut('not_linked');
                throw new SignInRequiredError('This Nintendo Account isn\'t linked to a Nintendo Switch ' +
                    'user. On a Switch, add a user and link it to this account (you can remove the user ' +
                    'afterwards), then sign in again.');
            }
            if (err instanceof CoralErrorResponse && err.status === CoralStatus.UPGRADE_REQUIRED) {
                throw new UserError('nxapi doesn\'t support the current Nintendo Switch Online app yet. ' +
                    'Update Gaming Status Nintendo when a new version is available.');
            }
            if (err instanceof Error && /Remote configuration prevents Coral authentication/.test(err.message)) {
                throw new UserError('nxapi doesn\'t support the current Nintendo Switch Online app yet. ' +
                    'Update Gaming Status Nintendo when a new version is available.');
            }
            throw err;
        }
    }
}

function toSaved(data) {
    // `f` (the token service's response) isn't needed again, and symbol keys
    // don't survive JSON anyway.
    const {f: _f, ...rest} = data;
    return {...rest, expires_at: Date.now() + data.credential.expiresIn * 1000};
}

function accountFrom(saved) {
    const user = saved.nsoAccount?.user;
    return user ? {name: user.name, nsa_id: user.nsaId, image_url: user.imageUri} : undefined;
}
