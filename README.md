# GameOn · Town Workshop

A small browser prototype for a **living, buildable town and playground**. Start from an empty meadow, or preview a generated town and let the crews construct it. This is a new project in `tanjbmath/game`; the current GameOn and Lumvee2 repositories are not changed.

- **Build:** Open Terrain (bottom left) or Constructs (bottom right), select a piece and tap the ground. The trays start collapsed. Surprise Me, export and import are in Terrain. Drag the ground to pan, pinch, scroll or use +/- to zoom, and the rotation ring to turn a preview. ✓ builds or moves the piece; × cancels. Use Move to select a finished construct. Attached pieces move with their platform. Turn Snap off for free placement.
- **Play:** Walk with WASD, arrows or the on-screen controls. Press E or Use near the bottom of a ladder, top of a slide, or a trail flag. Switch between overhead and first-person views. Drag to look around in first person.
- **Keep:** The running prototype saves its one map on this device; JSON export/import provides a separate backup. Full offline reload, online map publishing and peer hosting are not implemented yet.

```sh
npm ci
npm test
npm run dev
npm run build
npm run preview
```

See [the design and rollout plan](SANDBOX_PLAN.md), [art credits](public/art/ATTRIBUTION.md) and [the preserved Rope & Rambutan plan](fridge/README.md). The frozen original was `b21c681b0734fe91cdc6490e9fb656d360bc59d5` and remains in Git history. Neither project is deleted or overwritten. Preview layouts are bounded; the editor in this first slice uses movable waterway pieces and hills, not yet a full terrain brush.

Drag kit pieces out of a drawer or tap to place. Drag existing terrain or constructs to move them, and use the ring and checkmark to finish. Drag empty ground to pan. In Play, try crossing a bridge, climbing to a slide, lighting trail flags, or collecting stars you've hidden. Trail best times stay on this device. **Play controls:** Drag anywhere on the left half for a floating joystick. The overhead camera follows just like GameOn's explorer. In First person, keep moving with the left thumb and swipe with the right thumb to look around; tap Use to interact. Desktop supports WASD or arrows and E, plus mouse-look by clicking or dragging on the right side. Esc releases the mouse. Browsers without WebGL use a lightweight overhead view.

See [the playability audit](PLAYABILITY_AUDIT.md) for what works and what remains.
