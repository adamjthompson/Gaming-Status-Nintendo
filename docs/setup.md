# Setup

## Requirements

- An MQTT broker app (such as Mosquitto) and Home Assistant's MQTT integration.
- A secondary Nintendo Account that has been linked to a Nintendo Switch user at least once. It doesn't need to stay on the console.

## Install

In Home Assistant, go to **Settings → Apps → App store → ⋮ → Repositories** and add `https://github.com/adamjthompson/Gaming-Status-Nintendo`. Then install **Gaming Status Nintendo**.

## Set Up

1. **Create the secondary account** at [accounts.nintendo.com](https://accounts.nintendo.com). On a Switch, add a new user and link it to that account.
2. **Add each player as a friend** of the secondary account, from that Switch user or from the Nintendo Switch app, and accept the requests.
3. On each player's Switch, check **System Settings → Users → [player] → Display Online Status To**. **Friends** works. With **Best Friends**, mark the secondary account as a best friend.
4. Start this app and select **Open Web UI**.
5. Read the [notice](privacy.md), select the checkbox, and select **Continue**.
6. Select **Open Nintendo sign-in** and sign in with the **secondary** account. On the **Linking an External Account** page, right-click (on a phone, long-press) **Select this person**, copy the link, paste it into the app, and select **Sign in**.
    ![The sign-in steps, with a field for the copied link](images/sign-in.png)

7. Select the players to track and select **Save**. Their sensors appear within a minute.
    ![The list of players to track, with two selected](images/players.png)

8. In Gaming Status, select **Nintendo** under **Platforms to Track** and pick each player's sensor.

To stop tracking a player, deselect them and save. Their sensor will be automatically removed. **Sign out** removes every sensor and deletes the saved Nintendo tokens.
