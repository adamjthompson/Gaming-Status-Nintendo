![Gaming Status Nintendo Logo](docs/assets/logo.png)

# Gaming Status Nintendo

A Home Assistant app that publishes Nintendo Switch friend presence over MQTT, so [Gaming Status](https://github.com/adamjthompson/Gaming-Status) can track Nintendo Switch and Switch 2 games. It uses [nxapi](https://github.com/samuelthomas2774/nxapi) and a secondary Nintendo Account that is friends with each player.

![The app's page, signed in, with a list of players to track](docs/images/players.png)

## Before you start

The app reads an unofficial API, and signs in through a third-party service that isn't run by Nintendo. Use a secondary Nintendo Account made for this. See [Privacy and Risk](https://adamjthompson.github.io/Gaming-Status-Nintendo/privacy/).

## Documentation

Setup, privacy, options, Docker, and troubleshooting are covered at **[adamjthompson.github.io/Gaming-Status-Nintendo](https://adamjthompson.github.io/Gaming-Status-Nintendo/)**.

## Install

In Home Assistant, go to **Settings → Apps → App store → ⋮ → Repositories** and add `https://github.com/adamjthompson/Gaming-Status-Nintendo`. Then install **Gaming Status Nintendo**.

Home Assistant Container or Core users can run it with Docker: see [docker-compose.example.yml](docker-compose.example.yml).

Then follow the [setup steps](https://adamjthompson.github.io/Gaming-Status-Nintendo/setup/).

## Security

To report a security problem, see [SECURITY.md](SECURITY.md). Please don't open a public issue for it.

## License

AGPL-3.0-or-later, as nxapi is. Gaming Status itself is separate and MIT-licensed; it only reads the MQTT sensors this app publishes.
