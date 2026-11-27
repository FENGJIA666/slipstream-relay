# Slipstream Relay

Fly five gates with one button. Leave your timing in gold for the next pilot, then see how high the two of you can score together.

## A race built for the handoff

At an esports booth, the friend looking over your shoulder already has a favorite moment. “Give me that third gate. I can beat it.” We built Slipstream Relay so they can take that exact shot. Your five presses become the gold diamonds they chase on their own flight.

## What happens at Blue Hour

Watch the white needle sweep toward the mint target. Press Space or tap **Ignite gate**. The closer you land to the center, the more points you earn, up to 100 per gate. At the finish, pass the controls. The next pilot flies the same course and sees exactly where you pressed at every gate.

In our recorded relay, the first pilot scored **405**, the second **328**. Look at gate three, *Blue Hour*. The first pilot landed a 69. The second hit 84. We take the stronger hit at each gate, so that one press lifted their **pair score to 420 out of 500**. Both pilots have a reason to cheer the instant the needle lands.

## How we built it for a booth

We designed backward from the handoff. Five fixed targets make consecutive flights comparable. Each finish saves five ignition marks for the next pilot. A second browser window on the booth computer shows the current flight, today’s solo leaders and the day’s best pair. In a browser test with network access switched off after both screens loaded, ten consecutive flights cleared 50 gates. The spectator board tracked each pilot, and all nine pair scores matched an independent gate-by-gate calculation.

We drew the night circuit and animated its wingcraft in Canvas. In **JetBrains IntelliJ IDEA**, code inspections flagged repeated element lookups. Following those calls into the animation loop led us to cache the timing needle. Across the same 90 launch-screen frames in Chromium, repeated lookups for that element fell from 90 to zero.

The next time someone says they can beat your best gate, pass them the controls. Their best press can become yours, too.
