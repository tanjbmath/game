# Monsoon Dash

**Working title · Game design and first playable plan · v0.1**

A short, replayable action-adventure set in a colourful Malaysian riverside town. Run through the market, pull stranded creatures out of the current and reach high ground before the town floods. Built purely for fun: no lessons, quizzes or idle progression.

**The hook:** The flood changes which routes work. The alley that was a shortcut a minute ago might be underwater on the way back. The player wins by noticing what changed and choosing another route, not just by moving faster.

## 1. What is decided, and what we are testing

- **Chosen art direction:** Soft, hand-drawn 2D cartoon art, using the approved dock-rescue mockup as the visual target. Peach and mint shophouses, a yellow raincoat, and white foam against teal water. Original characters, artwork and UI.
- **Recommended first build:** A portrait, phone-first, solo browser game. One compact map, two routes, one rescue tool and a run of around four to five minutes. Everything below, including timings and difficulty, is a prototype starting point rather than a promise.
- **Audience hypothesis:** Start with ages 10–14 in mind. Easy enough to understand without a tutorial wall, with enough route choice and movement skill to reward a second run. Validate with adults first; involve minors only with appropriate consent.

## 2. What the player does

| Action | Phone | Desktop | What the player sees |
| --- | --- | --- | --- |
| Move | Left-thumb stick | WASD or arrows | The hero faces the direction of travel; boots splash in shallow water. |
| Jump | Right-thumb jump button | Space | A short fixed-distance jump follows the input direction, or the last facing direction. A clear shadow marks the landing. |
| Rescue | Right-thumb rope button | E | The nearest eligible creature highlights when in range. Tap to throw; the hero braces and reels it in automatically. |
| Pause | Pause button | Escape | The timer, flood and hazards all stop. Resume or restart. |

A rescue takes about one second. No manual aiming or button mashing. While reeling, the hero stays put; movement cancels the throw without losing the creature. Out of range? The rope icon gives a short nudge without consuming a charge. One successful rescue adds one paw to the counter. The saved creature rides in the rescue backpack.

Dry ground is fastest. Shallow water is passable but slows the hero. Strong current is explicitly marked: wading into it too far sweeps the hero back to the last marked safe landing and costs a heart. Missing a rooftop jump gives the same clear recovery. Start with three hearts and use a short protected recovery so one mistake cannot drain all three. Ordinary shallow water never costs a heart.

## 3. The first map: Riverside Market

Use one connected map with a **low market lane** and a **higher boardwalk** that meet at the water tower. Keep both routes visible at the first fork. The lower route is quicker while dry; the upper route is safer after the water rises, but requires a short, generous jump.

| Landmark | Role in the run |
| --- | --- |
| Covered market entrance | Safe spawn. The first creature is visible from here. A nudge points toward the rope button only when the player is close enough. |
| Fruit stall and low alley | First easy rescue; the cart becomes an unmistakable marker for the low route. The alley is the first connection to flood. |
| Stilt-house dock | Main rescue set piece. Stand on a safe dock and throw a rope to a creature drifting past in a fruit crate. The crate repeats a short drift path until rescued. |
| High boardwalk and rooftops | Reliable late-run route. Learn one jump over a short gap; an orange flag and a clear shadow show where to land. The third creature is on a side awning that you can skip. |
| Water tower rooftop | Finish marker, visible from the upper route. An orange flag is readable without depending on a flashing effect. |

**Map fairness:** Every low section has a visible way up before its route closes. Marked safe landings stay above the final water line. The early creatures may drift to a reachable bank or dock as conditions change; required progress must never depend on a creature trapped behind a closed route. Prove every flood stage has a path to the exit. Test this with a poorly timed entry into each closure, not just with the intended route.

## 4. Flood, pacing and outcome

Start with a **4:30** countdown, tuned after testing. The water rises gradually, with three authored stages. A route's actual passability changes when the water visibly crosses that route's marked edge, never earlier. The first warning is a rising wet edge plus a small current cue; no warning should depend on colour or sound alone.

| Time remaining | What changes |
| --- | --- |
| **4:30 to 3:15** | Market and dock routes are open. Small puddles teach movement without damage. Learn the rope before a risky decision. |
| **3:15 to 1:30** | Water reaches the low alley's warning line and then cuts that connection. The dock remains reachable from the high route. |
| **1:30 to 0:00** | The boardwalk and rooftops become the main route. The optional awning offers a short detour. The last jump and the exit remain reachable. |

A full clear is **three rescues plus the exit**. Reaching the exit with one or two is a successful escape with a partial rescue result. Leaving with none is an escape but no rescue credit. Running out of time or hearts ends the run. Show creatures rescued and time left, then give a single prominent **Retry** button. No currencies, upgrade tree or penalty for attempting another run.

Keep the map and flood timing fixed while tuning. Once the route choice works, try one alternate crate path as a replay experiment rather than adding random conditions straight away.

## 5. Art, animation and sound

- **Camera:** Slight overhead 2D view with enough space ahead to read a fork or landing. Use smooth follow with a small lead in the direction of movement. Pull back for gameplay compared with the close-up mockup; the game should not feel like a sequence of illustrations.
- **Shapes and colour:** Rounded flat shapes, hand-drawn edges and very little texture. Warm wood is walkable; deep teal with broad directional white strokes is strong current. Pale ripples mark shallows. Do not rely on hue alone. Keep the yellow hero and simple creature faces readable at actual phone size.
- **Town identity:** Striped awnings, shuttered shophouses, stilt homes, banana leaves and fruit crates. Use small warm patches under sheltered eaves. Avoid dense decoration above footpaths or the landing position.
- **First asset list:** Hero idle/run/jump/rope/recover poses; one creature design with bob, rescue and happy bounce; one crate, a small shophouse/stilt-house kit, docks, stairs, rooftops, flag, foam strokes, puddle splashes and the touch HUD. Recolour or reuse before creating more unique art. Keep layers separate for terrain, water, props and characters.
- **Sound:** Quiet rain, splashing boots, a rope twang, a happy rescue plop and a short high-ground cue. Provide a mute toggle and a reduced-effects option; rain and foam motion cannot be the only way to read danger. No forced sound or vibration.

## 6. Build order and boundaries

| Step | Deliverable | Exit check |
| --- | --- | --- |
| **M0: Greybox** | A local browser build with movement, jump, collision, camera, two routes and one safe landing. Use shapes instead of art. | Playable with touch and keyboard; wide enough to see the next jump on a narrow phone. |
| **M1: Complete run** | Three rescues, the flood stages, hearts, recovery, exit, results and quick restart. | Finish from both initial routes. Fail, retry and pause correctly. No flood timing or collider change can strand the player. |
| **M2: Art slice** | Finish the market-to-dock section and the final rooftop jump in the chosen style. Add basic animation and sound cues. | At phone size a new tester can distinguish the current, rescue target and landing without being told. |
| **M3: Playtest build** | Finish the rest of the one-map loop to the same standard, tune timings and find real-phone issues. | A short run is fun enough to replay without extra rewards. Decide whether to expand only after this check. |

**Implementation baseline:** Use a lightweight TypeScript/Canvas browser prototype first. Keep collision and zone rules independent of rendering. Store the map, rescue spawns and flood thresholds as data. Use one simulation clock for the countdown and flood; freeze it on pause and when the app goes into the background. Test keyboard and simultaneous touch, mobile browser safe areas, resizing and resuming a paused run. Keep assets local to the project; no backend is needed. Settings and a personal best can be saved locally if useful. No login, ads, chat, purchases, or player-data collection in this build.

**Do not build yet:** Open world, co-op, online leaderboards, multiple towns, elaborate water physics, character upgrades or account systems. Private co-op is a possible later experiment only if the solo rescue loop works.

## 7. How we decide whether to continue

Start with **8–12 informal playtests**, not a market survey. Let people try before explaining the route or controls. Tally observations without recording names. Suggested internal targets:

- At least **75%** complete a first rescue within 60 seconds without being told which button to use.
- At least **70%** reach the exit within two runs without coaching.
- At least **half** choose to play again when a retry is offered without prompting.
- No reproducible softlocks, misleading route closures or repeated damage on recovery.

After each run, ask: **“When the water rose, what did you do differently?”** If most people say they just hurried, make the route change clearer or give them a more meaningful alternative before adding content. If the rope or first jump causes confusion, fix those controls before changing the timer.

**Next build task:** Greybox the market entrance, the low alley, the dock and the high route. Make one creature rescue and one route closure feel good before drawing the whole town.
