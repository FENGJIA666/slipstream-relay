# The search behind the timing needle

The white needle is the control that every Slipstream Relay pilot watches. One press records the current gate. That moment gave us a concrete question for our build review. How often does the game look up the same moving element?

Codex helped us trace input handling and author a browser measurement. IntelliJ IDEA 2024.3.5 gave us the starting point. Its native code inspector highlighted four repeated selector calls in the controller. We followed the shared lookup helper into the animation loop and found that the timing needle was retrieved from the document on every frame. We gave that element a persistent reference and kept its position updates in the same animation loop.

We counted calls in Chromium during two runs of 90 animation frames on the ready screen. The original controller looked up the needle **90 times**. The revised controller did it **zero times during those 90 frames**. We also used IDEA’s formatter on the controller, scenery renderer and stylesheet, then ran its inspector again. The four selector diagnostics cleared, and the booth’s moving needle kept sweeping toward its next pilot.

The [first inspection](../internal/jetbrains/first-pass.json) and [follow-up inspection](../internal/jetbrains/final-pass.json) record the tool build, inspected files and findings. The [original measurement](../internal/jetbrains/needle-before.json) and [updated measurement](../internal/jetbrains/needle-after.json) tie both counts to the exact controller versions.
