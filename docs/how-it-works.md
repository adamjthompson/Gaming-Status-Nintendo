# How It Works

Nintendo only shows a player's online status to their friends, not to the player. So the app signs in with a **secondary Nintendo Account** that is friends with each player. About once a minute it reads the friend list and updates one sensor per tracked player, `sensor.nintendo_<nickname>`.

| Nintendo shows the player as | Sensor state | Main attributes |
| --- | --- | --- |
| Playing a game | The game's title | `image_url` (game icon), `total_play_time` (minutes) |
| Console on, no game open | `Online` | |
| Offline | `Offline` | |

Every sensor also has `presence_state` (Nintendo's own value: `ONLINE`, `PLAYING`, `INACTIVE`, or `OFFLINE`), `platform` (`Nintendo Switch` or `Nintendo Switch 2`, when Nintendo reports it), `nickname`, `avatar_url`, `nsa_id`, `updated_at`, and `logout_at`. While a game is open, it also has `game_name`, `shop_url`, `first_played_at`, and `sys_description`.

Sensors are **unavailable** while the app is stopped or signed out, and after three failed updates in a row, such as when the app can't reach Nintendo.
