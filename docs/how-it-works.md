# How It Works

Nintendo only shows a player's online status to their friends, not to the player. So the app signs in with a **secondary Nintendo Account** that is friends with each player. About once a minute it reads the friend list and updates one sensor per tracked player, `sensor.nintendo_<nickname>`.

| Nintendo shows the player as | Sensor state | Main attributes |
| --- | --- | --- |
| Playing a game | The game's title | `image_url` (game icon), `total_play_time` (minutes) |
| Console on, no game open | `Online` | |
| Offline | `Offline` | |

Every sensor also has `presence_state` (Nintendo's own value: `ONLINE`, `PLAYING`, `INACTIVE`, or `OFFLINE`), `platform` (`Nintendo Switch` or `Nintendo Switch 2`, when Nintendo reports it), `nickname`, `avatar_url`, `nsa_id`, `updated_at`, and `logout_at`. While a game is open, it also has `game_name`, `shop_url`, `first_played_at`, and `sys_description`.

Sensors are **unavailable** while the app is stopped or signed out, and after three failed updates in a row, such as when the app can't reach Nintendo.

## Sign-in alert
The app also adds one sensor of its own, `binary_sensor.gaming_status_nintendo_sign_in`. It's **on** (Problem) when Nintendo has signed the secondary account out, so someone has to sign in again. Its `reason` attribute is `expired`, or `not_linked` if the account isn't linked to a Switch user. It stays available while the players' sensors aren't, keeps its state through a restart, and turns off when you sign in, or when you sign out yourself.

With [Gaming Status](https://adamjthompson.github.io/Gaming-Status/) in Home Assistant, the same problem also shows under **Settings → Repairs**. To be told on your phone, use the sensor in an automation:

```yaml
triggers:
  - trigger: state
    entity_id: binary_sensor.gaming_status_nintendo_sign_in
    from: "off"
    to: "on"
actions:
  - action: notify.mobile_app_your_phone
    data:
      message: "Nintendo tracking stopped. Sign in again in Gaming Status Nintendo."
```
