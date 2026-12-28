# Gaming Status Nintendo

This app gives [Gaming Status](https://github.com/adamjthompson/Gaming-Status) a Nintendo Switch sensor for each player: the game they're playing, or `Online` / `Offline`. It reads Nintendo Switch Online friend presence with [nxapi](https://github.com/samuelthomas2774/nxapi) and publishes it to Home Assistant over MQTT.

**Full documentation, with screenshots, is at [adamjthompson.github.io/Gaming-Status-Nintendo](https://adamjthompson.github.io/Gaming-Status-Nintendo/).**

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
4. Start this app and select **Open Web UI**.
5. Read the notice, select the checkbox, and select **Continue**.
6. Select **Open Nintendo sign-in** and sign in with the **secondary** account. On the **Linking an External Account** page, right-click (on a phone, long-press) **Select this person**, copy the link, paste it into the app, and select **Sign in**.
7. Select the players to track and select **Save**. Their sensors appear within a minute.
8. In Gaming Status, select **Nintendo** under **Platforms to Track** and pick each player's sensor.

To stop tracking a player, deselect them and save. Their sensor will be automatically removed. **Sign out** removes every sensor and deletes the saved Nintendo tokens.

## Options

| Option | Description |
| --- | --- |
| Update interval | Seconds between friend list checks, 60 to 600. Default 60. |
| Log level | `debug`, `info`, `warning`, or `error`. Even at `debug`, the log never includes your sign-in tokens, so it's safe to share when asking for help. |
| Custom token server | Advanced and unsupported: an nxapi-znca-api compatible server of your own, used instead of the public one. |
| nxapi-auth client ID | Advanced: replaces the client ID built into the app. Leave empty. |

## More

- [How it works, and the sensors' attributes](https://adamjthompson.github.io/Gaming-Status-Nintendo/how-it-works/)
- [Running it with Docker](https://adamjthompson.github.io/Gaming-Status-Nintendo/docker/)
- [Troubleshooting](https://adamjthompson.github.io/Gaming-Status-Nintendo/troubleshooting/)

To report a security problem, see [SECURITY.md](https://github.com/adamjthompson/Gaming-Status-Nintendo/blob/main/SECURITY.md). Please don't open a public issue for it.
