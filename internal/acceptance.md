# Booth acceptance • 28 November 2026

An independent two-window Chromium 151.0.7922.34 session completed **10 consecutive flights and 50 gate inputs** after the browser switched offline. The suite used Space on odd-numbered flights and a pointer on even-numbered flights. It operated the public flight control and read the rendered results on both windows. Both pages used the Singapore time zone.

| Check | Observation |
| --- | --- |
| Handoff | Every launch reset the flight score to zero. On flights 2–10 the five gold markers matched the preceding pilot’s recorded ignition positions. |
| Scorekeeping | Each of the ten flight scores matched its five displayed gate scores. All nine pair totals matched the independently calculated sum of the higher score at each gate. |
| Spectator board | For all ten flights, the second page displayed the active pilot, the finished score and the independently sorted daily top five. After a reload the top five were pilots 01, 06, 09, 03 and 10 with scores 358, 335, 333, 331 and 326. The best pair was pilots 09 and 10 with 438/500. |
| Midnight rollover | Advancing the browser’s local date from 28 to 29 November cleared the open board, removed the previous ghost and reset the flight station without a reload. The new day’s first pilot finished with 315 points and received the opening-leg result. |
| Touch controls | In WebKit 26.5 at a 390 × 844 emulated mobile viewport, the launch button’s bottom edge sat at 570 CSS pixels. A touchscreen tap launched the flight and five taps produced a 332-point finish. The opening and results screens fit the viewport width. |
| Runtime | The Chromium and WebKit sessions recorded zero uncaught page errors. |
| Judge instructions | The exact Python server command in the README served both entry URLs, all three script/style resources and the linked English materials with HTTP 200. The official category link also returned HTTP 200. |

The ten desktop flight totals, in order, were 358, 317, 331, 322, 307, 335, 310, 314, 333 and 326. These were browser-generated inputs on the local build. Event attendance, a physical two-monitor setup and physical-phone performance were outside this run.

## Repeat

Start the local server with the command in the root README. With Playwright and its Chromium and WebKit engines available to Node, run `node internal/check-booth.cjs`. The test creates fresh browser contexts, including its own isolated leaderboard. Its assertions calculate expected scores from each newly observed run.

Validated game source SHA-256: `cebaef67e56da5df758ad5918e6aa0f9e517b07dc1e1655e1e682752f6717165`.
