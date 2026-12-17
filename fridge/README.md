# Rope & Rambutan

**Working title · Game design, first playable and commercial plan · v0.2**

Run uphill through a hand-drawn Malaysian pasar malam and catch the runaway rambutans. You have one rope. Use it to pull the right part of a stall before the camera carries you past. The trick is often to change where the fruit goes rather than to chase it.

This is a standalone entertainment game. There is no flood, educational content or idle progression. The previous [Monsoon Dash concept](https://github.com/tanjbmath/game/blob/aa1154ec45949b0ff6a187aff741f02c37988364/README.md) is superseded and remains in Git history.

## 1. Core play

- **Move freely while the camera climbs uphill at a steady pace.** The scrolling screen is the timer; there is no countdown over the gameplay. The player can walk around the visible lane and cross between stalls rather than being locked to a lane. The route ends at the top of the market.
- **Spot the opportunity before reaching it.** Show the rambutan and an environmental clue at the top of the screen before the player can act. A ring can be tucked under an awning or behind a sign, but a player looking closely should be able to notice the clue.
- **Approach to reveal the target.** Only an eligible hook within reach and in the direction the player is facing glows. If two qualify, highlight the one closest to the facing direction, breaking ties by distance. The rope button also lights up. Use a ring outline or pulse as well as colour. The highlight means “you can grab this,” not “this solves the puzzle.”
- **Press Rope to commit.** If a hook is highlighted, latch onto that exact hook and play the associated pull. If none is highlighted, flick the rope harmlessly in front, with a little variation in its swing. It never latches on that press and costs no health, currency or inventory. The scroll continues.
- **Miss a catch, not the run.** Once a stall slips below the active area it counts as missed. If the rope was already latched before the cutoff, give its action a short, consistent grace period to finish and count. Resolve each catch only once. If the player lingers at the lower edge, gently nudge them forward without restarting the route.
- **Finish, learn, retry.** Show the total caught and which stalls were missed. Provide one-tap retry and free no-scroll practice for missed stalls. Even a zero-catch run can finish. Keep practice results separate from the scrolling best score.

### Controls and camera

| Action | Phone | Desktop |
| --- | --- | --- |
| Walk and face | Thumb stick | WASD or arrows |
| Throw and pull | Rope button | Space or E |
| Pause | Pause button | Escape |

Use a portrait, slightly overhead camera with enough look-ahead to see the next stall. Pause freezes scroll, rope actions and fruit movement together. The first build needs one rope action, not separate buttons for aiming, swinging and reeling. Try traversal swings only after prop-pulling proves fun.

## 2. First playable: three stalls

| Stall | Clue and rope action | Catch |
| --- | --- | --- |
| **Fruit stall** | A rambutan bounces on a striped awning. The visible corner ring lights up as the player approaches. Pull it to lower the front edge. | The canvas becomes a slide and rolls the rambutan into the basket. Teach this with the scene and a small rope cue, not a text tutorial. |
| **Satay stall** | A rambutan is stuck on the far side of a gap. A small ring peeks out from a tilted sign. Pull the sign flat. | The sign becomes a bridge and the fruit bounces across it. |
| **Lantern stall** | A rambutan peeks out from a sheltered perch. A bell cord leads to a hook partly hidden by a decoration. Tug the cord. | The bell rings and the fruit hops down into the catching area. |

A stall has three readable moments: **spot**, **try**, **move on**. Compare two comfortable scroll speeds on phones. Give the first stall a generous attempt window and space the others so two mandatory actions do not compete on the same screen. Use authored prop states and predictable fruit paths first; do not spend the prototype on a general rope or cloth simulation.

**Prototype scope:** One market lane, three catches, a finish, a result screen, a one-tap restart and basic no-scroll practice. No accounts, store, ads, leaderboard, backend, subscriptions or real-money purchases in the prototype.

## 3. Visual and audio direction

- Hand-drawn, flat 2D cartoon art with original assets: pastel shophouses, striped awnings, rounded lanterns, terraced steps and warm pools of light. Keep background crowds and props quiet enough to see the hook and catch zone at phone size.
- Keep the mustard-yellow hood, coral backpack and teal boots. Rambutans are small living red fruit with soft, green-tipped tendrils, readable faces and a distinctive bounce. Show them clinging to canvas and rolling when the rope changes the slope.
- Use a short rope twang, fabric rustle, bell and satisfying basket plop. Sound reinforces an action but never supplies the only clue. Offer separate mute and reduced effects settings.
- Show the awning turning into a slide within the first five seconds of the trailer. A shot of the night market alone could be mistaken for a cooking or fruit-matching game.

## 4. Competitive review

The December 2026 public-listing scan found overlaps in individual mechanics, setting and branding, but no published description matching the whole loop: near-range rope targeting, manipulable market props, runaway rambutans and a continuing upward scroll. This was not a full playtest of every comparable game or an exhaustive search of regional, delisted or unannounced titles.

| Comparison | Overlap | Distinction to preserve |
| --- | --- | --- |
| [Rambutan Pop](https://play.google.com/store/apps/details?id=com.newplay.rambutanpop) and [Pasar Malam Rush](https://opengame.io/@apihpih/pasar-malam-rush) | Rambutan and night-market branding; Malaysian food-stall setting | Those games focus on cooking, matching or stall service. Put the rope action first in the icon, screenshots and description. |
| [Cut the Rope GOLD](https://apps.apple.com/my/app/cut-the-rope-gold/id1024505111) and [Entangled](https://store.steampowered.com/app/880720/Entangled/) | Rope puzzles, moving objects and redirecting targets | Use a near-range pull to change actual market props during a scrolling run. |
| [Yoshi Touch & Go](https://www.nintendo.com/en-gb/Games/Nintendo-DS/Yoshi-Touch-Go-273641.html) and [Super Mario Run](https://apps.apple.com/my/app/super-mario-run/id1145275343) | Scrolling pressure and short windows to act | Players move the hero freely within the view and decide what to pull to catch the fruit. |
| [Bugsnax](https://store.steampowered.com/app/674140/Bugsnax/) | Catching living food | Give rambutan creatures an original look, movement and relationship to the rope puzzles. |

No exact **Rope & Rambutan** game title surfaced in the public scan, but **Rambutan Pop** is a close branding neighbour. The title is provisional. Search exact and similar marks through [MyIPO](https://www.myipo.gov.my/search-trademark/) and [WIPO](https://www.wipo.int/en/web/global-brand-database/index) before committing to branding or public release; no trademark clearance has been obtained.

## 5. Commercial model

**Lead with a free complete route and a permanent, one-time full-game unlock. Launch without ads.**

| Offer | What the player gets |
| --- | --- |
| **Free night market** | A complete route with a finish, local best score, instant retries and free no-scroll practice. The three-stall prototype is shorter than the intended free launch route. |
| **Full game unlock** | Two new routes with distinct prop interactions and creatures. The Lantern Festival can use lowered lantern platforms to transfer fruit across alleys. The Hilltop Orchard can use harvest chutes to redirect fruit between terraces. Include replay challenges, a few earnable cosmetic extras and purchase restoration. |
| **What will not be sold** | Extra seconds, second chances, missed-catch retries, hints, random rewards or subscriptions. No ads between stalls or before Retry. |

Test **RM9.90 and RM14.90** as price hypotheses with adult buyers once they can see the offer. Malaysia App Store reference points from the scan: [Cut the Rope GOLD](https://apps.apple.com/my/app/cut-the-rope-gold/id1024505111) RM9.90, [CHUCHEL](https://apps.apple.com/my/app/chuchel/id1296646396) RM19.90 and [Super Mario Run](https://apps.apple.com/my/app/super-mario-run/id1145275343) RM44.90 for all six worlds. These are comparisons, not evidence of demand or conversion for this game.

**Illustrative economics:** At RM9.90 with a 15% [Google Play service fee](https://support.google.com/googleplay/android-developer/answer/112622?hl=en-my), proceeds are about RM8.42 per sale before taxes, refunds and other costs. At 10,000 installs, 1%, 3% and 5% purchase rates yield roughly RM842, RM2,525 and RM4,208 respectively. At 3%, that is only about RM0.25 per install before other costs. Do not buy installs on the strength of these scenarios. Check the actual fee and purchase rate first.

If ads are ever reconsidered, keep them optional, outside gameplay and cosmetic-only. Any child-targeted or mixed-audience version must comply with [Google Play Families policies](https://support.google.com/googleplay/android-developer/answer/9893335). A digital full-game unlock on Google Play generally uses [Play Billing](https://support.google.com/googleplay/android-developer/answer/9858738).

## 6. Build and launch gates

| Stage | Deliverable and exit test |
| --- | --- |
| **M0: Rope greybox** | Local phone-browser build with a moving camera, one hook, one awning, one catch and instant retry. Verify target selection, harmless out-of-range throws and the catch grace period on touch and keyboard. |
| **M1: Three-stall browser demo** | Complete the short run and results, add practice, compare two scroll speeds, and finish the core art and sound. Test pausing and resuming, narrow phone screens, and whether each clue is readable before the stall reaches its decision point. |
| **M2: Playtest and offer test** | Start with around 20 informal testers. Aim for at least 15 first catches without coaching and at least 8 voluntary retries. In interviews, a missed catch should sound like “I’ll try that ring next time,” not “I never saw it.” Separately show adults the paid content and prices. Purchase intent is not a sales forecast. Obtain appropriate consent before involving minors. |
| **M3: Android launch, if earned** | Finish the free launch route and both paid routes before selling the unlock. Use platform billing, test restoration and keep progress local where practical. If a new personal account is subject to Google's [closed-test rule](https://support.google.com/googleplay/android-developer/answer/14151465), plan for 12 continuously opted-in testers over 14 days before applying for production access. |
| **M4: Expand only on evidence** | Consider iOS once mobile completion and actual purchases justify the work. Consider Steam only if there is a substantial keyboard/controller version. Defer marketing spend, merchandise and additional ports until the core loop works. |

**Next build task:** Make the awning pull playable. Test whether the player spots the bouncing fruit, understands the glow, and can land the catch before the camera moves on. Then add the other two stalls. No development or deployment is part of this plan update.
