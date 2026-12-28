# Docker

For Home Assistant Container or Core, which have no app store.

Build and run the same image with Docker; see [docker-compose.example.yml](https://github.com/adamjthompson/Gaming-Status-Nintendo/blob/main/docker-compose.example.yml) in the repository. Set `MQTT_HOST` (and `MQTT_PORT`, `MQTT_USERNAME`, and `MQTT_PASSWORD` if needed). Open the web UI at `http://localhost:8099` on the computer running it.

## Environment Variables

The app reads these environment variables. Where a variable matches an app option, the last column names it.

| Variable | Default | Description | App option |
| --- | --- | --- | --- |
| `MQTT_HOST` | None | Your MQTT broker's address. Required unless `MQTT_URL` is set. | |
| `MQTT_PORT` | `1883` | The broker's port. | |
| `MQTT_URL` | None | The broker as a URL, such as `mqtts://broker.example.com:8883`. Overrides `MQTT_HOST` and `MQTT_PORT`. Use an `mqtts://` URL to connect with TLS. | |
| `MQTT_USERNAME` | None | The broker's username. | |
| `MQTT_PASSWORD` | None | The broker's password. | |
| `UPDATE_INTERVAL` | `60` | Seconds between friend list checks. A value below 60 is treated as 60, and one above 600 as 600. | Update interval |
| `LOG_LEVEL` | `info` | `debug`, `info`, `warning`, or `error`. | Log level |
| `ZNCA_API_URL` | None | Advanced and unsupported: your own nxapi-znca-api compatible server. | Custom token server |
| `NXAPI_AUTH_CLIENT_ID` | The one built into the image | Advanced: replaces the built-in client ID. Leave empty. | nxapi-auth client ID |
| `UI_ALLOWED_CLIENTS` | None | Comma-separated addresses allowed to use the web UI. Empty allows any. | |
| `UI_ALLOWED_HOSTS` | None | Comma-separated host names the web UI may be opened by. IP addresses and `localhost` always work. | |
| `PORT` | `8099` | The port the web UI listens on inside the container. If you change it, change the port line to match. | |
| `GSN_DATA_DIR` | `/data` | Where the app keeps its settings and Nintendo sign-in inside the container. Keep it on a volume. | |

## Opening the Web UI from Another Device

The web UI has no login of its own, so the example only makes it reachable from that computer. To open it from another device on your network:

1. Change the port line to `"8099:8099"`.
2. Set `UI_ALLOWED_CLIENTS` to the addresses allowed to use it.
3. If you'll open it by name (for example `http://nas.local:8099`) rather than by IP address, add that name to `UI_ALLOWED_HOSTS`. Requests for any other name are refused, which stops a website from reaching the UI through your browser.

Until `UI_ALLOWED_CLIENTS` is set, the app's log reminds you at startup that the web UI has no protection.

Never expose port 8099 outside your network.

## Health and Permissions

The example file checks every minute that the app answers, and `docker ps` shows the result as **healthy** or **unhealthy**. The check uses `/healthz`, which answers any address and says nothing about your account. If you change `PORT`, change it in the `healthcheck` line too.

The example also removes the system rights the app doesn't need. If your file is from before these were added, copy the `cap_drop`, `cap_add`, `security_opt`, and `healthcheck` lines from the example.
