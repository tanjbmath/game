# Town Workshop playability audit

**Benchmark:** Minecraft Creative and Adventure, not Survival. Borrow creative freedom and worlds worth playing in, not voxel mining, combat, or its scope. Source: [Minecraft game modes](https://help.minecraft.net/hc/en-us/articles/360058743992-Minecraft-Differences-Between-Creative-Survival).

**Our identity:** Build a small living town, watch the crew make it, then walk your creation and turn it into a playground. Keep existing earned saves, a light Android render, and no always-on backend.

| Area | Current slice | Remaining gap |
| --- | --- | --- |
| First session | Blank meadow or one-click starter plan. Two drawers. Tap or drag a kit piece; drag an existing part or terrain; ground drag pans. | Starter variants for a riverside walk, playground, and hill town. |
| Creative control | Free coordinates, edge scrolling during drags, rotation, snap, attached group moves, cancel, remove with Undo. | Sculpting, long editable river paths, modular buildings, map size expansion, richer copy/redo and accessibility. |
| Terrain | Water cuts into ground. A bridge sits lower over the river, keeps a walkable deck above the water, and extends supports downward. Grounded props use the local floor; platforms extend legs. | Bridges do not automatically rotate or span arbitrary-width rivers. Refine slope transitions and boundaries on device. |
| Playing your build | Walk in the same town, cross bridges, climb and slide, set a Lantern Trail with local best times, or hide stars for a scavenger hunt. | More combinable play pieces, replay goals, interactions and simple reusable rule presets. |
| Living town | Crew arrives and construction progresses; no resource pressure. | Persistent roaming citizens, individual work tools/jokes and gradual seasonal changes. |
| Sharing | Local autosave plus validated map file import/export. | Offline installation, read-once downloadable maps, moderation and opt-in host co-op. No live listeners or new backend added. |
| Mobile | Two bottom drawers, touch drag, pinch, a floating joystick, split first-person move and look; a lightweight overhead mode if WebGL is unavailable. | Physical midrange Android input, performance, memory and battery testing. First person requires WebGL. |

## Next milestone

Prove that players can build **three meaningfully different playgrounds**, have a second person play each one, and want to make another. Start with a larger modular kit and route props (ramps, gates, start/finish zones), supported by visible crew reactions. Measure creation time, route completion and sustained performance on a real phone before expanding the map or adding multiplayer.
