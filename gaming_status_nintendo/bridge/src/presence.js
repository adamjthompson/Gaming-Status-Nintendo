// Turns a friend from Nintendo's /v4/Friend/List into the sensor Gaming
// Status reads: the state is the game title while in a game, "Online" while
// a console is on with no game open, "Offline" otherwise.

const PLATFORMS = {1: 'Nintendo Switch', 2: 'Nintendo Switch 2'};
// Home Assistant rejects states longer than 255 characters.
const MAX_STATE_LENGTH = 255;

function isoFromSeconds(seconds) {
    return seconds ? new Date(seconds * 1000).toISOString() : null;
}

export function mapPresence(friend) {
    const presence = friend.presence ?? {};
    const presenceState = presence.state ?? 'OFFLINE';
    const game = presence.game && typeof presence.game.name === 'string' && presence.game.name ?
        presence.game : null;
    // ONLINE = in a game, PLAYING = in a game and playing online.
    const inGame = (presenceState === 'ONLINE' || presenceState === 'PLAYING') && game !== null;

    let state;
    if (inGame) state = game.name.slice(0, MAX_STATE_LENGTH);
    else if (presenceState === 'OFFLINE') state = 'Offline';
    else state = 'Online';

    return {
        state,
        attributes: {
            presence_state: presenceState,
            game_name: inGame ? game.name : null,
            image_url: inGame ? game.imageUri || null : null,
            shop_url: inGame ? game.shopUri || null : null,
            // Minutes, as Nintendo reports it.
            total_play_time: inGame ? game.totalPlayTime ?? null : null,
            first_played_at: inGame ? isoFromSeconds(game.firstPlayedAt) : null,
            sys_description: inGame ? game.sysDescription || null : null,
            platform: PLATFORMS[presence.platform] ?? null,
            nickname: friend.name,
            avatar_url: friend.imageUri || null,
            nsa_id: friend.nsaId,
            updated_at: isoFromSeconds(presence.updatedAt),
            logout_at: isoFromSeconds(presence.logoutAt),
        },
    };
}

/** "nintendo_<nickname>" for the sensor's entity ID, ASCII only. */
export function objectId(friend) {
    const slug = String(friend.name ?? '')
        .normalize('NFKD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');
    return 'nintendo_' + (slug || friend.nsaId);
}
