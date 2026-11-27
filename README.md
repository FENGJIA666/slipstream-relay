# Slipstream Relay

A one-button flight relay for two people sharing a booth controller. Fly five gates, hand the controls to the next pilot, and see which of you contributed the stronger pass at each gate.

## Play

[Launch the game](https://fengjia666.github.io/slipstream-relay/) or open the [spectator board](https://fengjia666.github.io/slipstream-relay/?board=1) in a second window of the same browser.

Open `index.html` in a desktop browser for a solo-screen session. Use Space or the on-screen flight control to start, then fire as the moving indicator crosses the target. Hand the controls to the next pilot after gate five.

Each gate is worth up to 100 points. The next pilot sees the previous pilot’s ignition position in gold. For the pair score, the game takes the stronger of their two passes at each gate, then adds the five values for a total out of 500.

## Run a booth with a spectator display

From the project directory, run this command with Python 3 installed.

```sh
python3 -m http.server 8090 --bind 127.0.0.1
```

Open [the flight deck](http://127.0.0.1:8090/) and [the spectator board](http://127.0.0.1:8090/?board=1) in two windows of the same browser profile. Move the board onto the attached spectator display. Keep the flight window focused for the keyboard. The local server uses the booth computer's loopback address and works without venue Wi-Fi.

The board follows the current flight, ranks today’s five highest individual scores and shows the best pair. A new leaderboard opens at midnight on the booth computer.

## Competition materials

Watch the [87-second gameplay film](submission/Slipstream-Relay.mp4), with an English voiceover and captions. The [project story](submission/ARTICLE.md), [demo script](submission/NARRATION.md), [English subtitle file](submission/Slipstream-Relay.en.srt) and [JetBrains workflow story](submission/WORKFLOW.md) accompany the playable project. The [official event brief](https://cloud9.devpost.com/details/submission-specifics) describes Category 3.
