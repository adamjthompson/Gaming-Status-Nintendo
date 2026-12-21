# Gaming Status Nintendo

This app gives [Gaming Status](https://github.com/adamjthompson/Gaming-Status) a Nintendo Switch sensor for each player: the game they're playing, or `Online` / `Offline`. It reads Nintendo Switch Online friend presence with [nxapi](https://github.com/samuelthomas2774/nxapi) and publishes it to Home Assistant over MQTT.

## How it works

Nintendo only shows a player's online status to their friends, not to the player. So the app signs in with a **secondary Nintendo Account** that is friends with each player. About once a minute it reads the friend list and updates one sensor per tracked player, `sensor.nintendo_<nickname>`.

| Nintendo shows the player as | Sensor state | Main attributes |
| --- | --- | --- |
| Playing a game | The game's title | `image_url` (game icon), `platform` (`Nintendo Switch` or `Nintendo Switch 2`, when Nintendo reports it), `total_play_time` (minutes) |
| Console on, no game open | `Online` | |
| Offline | `Offline` | |

Every sensor also has `presence_state` (Nintendo's own value: `ONLINE`, `PLAYING`, `INACTIVE` or `OFFLINE`), `nickname`, `avatar_url` and `nsa_id`. Sensors are **unavailable** while the app is stopped, signed out, or can't reach Nintendo.

## Before you start: privacy and risk

- **The app uses a third-party service.** Signing in to Nintendo Switch Online needs a value that only Nintendo's own app can make. The app gets it from [nxapi-znca-api](https://github.com/samuelthomas2774/nxapi-znca-api), a public service that isn't run by Nintendo. That service receives the secondary account's Nintendo Account id_token and Nintendo Switch Online token, and can see the data sent to and from Nintendo Switch Online. The app shows this notice and asks you to accept it before it contacts the service.
- **The API is unofficial.** Nintendo doesn't offer it to other apps and can change it at any time. When that happens, tracking stops until nxapi and this app are updated.
- **Use an account made for this.** Using a secondary account keeps your own account away from the third-party service and from automated use.

## Requirements

- An MQTT broker app (such as Mosquitto) and Home Assistant's MQTT integration.
- A secondary Nintendo Account that has been linked to a Nintendo Switch user at least once. It doesn't need to stay on the console.

## Setup

1. **Create the secondary account** at [accounts.nintendo.com](https://accounts.nintendo.com). On a Switch, add a new user and link it to that account.
2. **Add each player as a friend** of the secondary account, from that Switch user or from the Nintendo Switch app, and accept the requests.
3. On each player's Switch, check **System Settings → Users → [player] → Display Online Status To**. **Friends** works. With **Best Friends**, mark the secondary account as a best friend.
4. Start this app and click the **Open Web UI** button.
5. Read the notice and accept it.
6. Select **Open Nintendo sign-in** and sign in with the **secondary** account. On the **Linking an External Account** page, right-click (on a phone, long-press) **Select this person**, copy the link, paste it into the app, and select **Sign in**.
7. Select the players to track and press **Save**. Their sensors appear within a minute.
8. In Gaming Status, check **Nintendo** under **Platforms to Track** and pick each player's sensor.

To stop tracking a player, unselect them and save. Their sensor will be automatically removed. **Sign out** removes every sensor and deletes the saved Nintendo tokens.

## Options

| Option | Description |
| --- | --- |
| Update interval | Seconds between friend list checks, 60 to 600. Default 60. |
| Log level | `debug`, `info`, `warning` or `error`. Even at `debug`, the log never includes your sign-in tokens, so it's safe to share when asking for help. |
| Custom token server | Advanced and unsupported: an nxapi-znca-api compatible server of your own, used instead of the public one. |
| nxapi-auth client ID | Advanced: replaces the client ID built into the app. Leave empty. |

## Without the Home Assistant app store (Container or Core)

Build and run the same image with Docker; see `docker-compose.example.yml` in the repository. Set `MQTT_HOST` (and `MQTT_PORT`, `MQTT_USERNAME`, `MQTT_PASSWORD` if needed). Open the web UI at `http://localhost:8099` on the computer running it.

The web UI has no login of its own, so the example only makes it reachable from that computer. To open it from another device on your network:

1. Change the port line to `"8099:8099"`.
2. Set `UI_ALLOWED_CLIENTS` to the addresses allowed to use it.
3. If you'll open it by name (for example `http://nas.local:8099`) rather than by IP address, add that name to `UI_ALLOWED_HOSTS`. Requests for any other name are refused, which stops a website from reaching the UI through your browser.

Until `UI_ALLOWED_CLIENTS` is set, the app's log reminds you at startup that the web UI has no protection.

Never expose port 8099 outside your network.

To report a security problem, see [SECURITY.md](https://github.com/adamjthompson/Gaming-Status-Nintendo/blob/main/SECURITY.md). Please don't open a public issue for it.

## Troubleshooting

- **"Nintendo signed the secondary account out"**: The saved sign-in expired or was revoked. Sign in again.
- **"This Nintendo Account isn't linked to a Nintendo Switch user"**: The account you signed in with has never been linked to a user on a Switch. Do setup step 1 on a Switch, then sign in again. Check that you signed in with the secondary account you linked, not another one.
- **"nxapi doesn't support the current Nintendo Switch Online app yet"**: Nintendo released a new app version. Update this app when a new version is out.
- **A player is always `Offline`**: Check that they are friends with the secondary account and show their online status to it (setup step 3).
- **The game shows up to a minute late**: That's the update interval.
