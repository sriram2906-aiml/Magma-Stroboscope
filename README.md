# G0556: Magma Stroboscope

A dependency-free, single-screen Canvas racer about timing flashes across spinning volcanic gears.

## Run

Open `index.html` in a modern browser. No build step or external game engine is required. To run the mechanics regression tests, use Node.js 18 or later:

```sh
npm test
```

## Controls

- **A / D** or **Left / Right** — accelerate and steer.
- **W** or **Up** — hop; a short coyote-time window makes edge jumps forgiving.
- **Mouse** — aim at a stroboscope assembly; click to launch a shutter disc.
- **Space** — fire toward the nearest assembly. Arrow keys adjust the keyboard aim.
- **R** — restart the current stage.
- **Enter** or click — start, continue, or replay.

## Race stages

1. **Stroboscope Calibration** — one gear, safe-gap timing, and no gusts.
2. **Thermal Crosswind Tube** — timed wind warnings, cycling vents, and multiple bridges.
3. **High-Pressure Magma Finale** — narrower crossings, stronger weather, moving vents, and counter-rotating gears.

Fire at a gear's basalt stroboscope assembly to lock it for three seconds. A lock only creates a safe bridge when a highlighted basalt sector is aligned with the track. Exposed ledges are pushed by active gusts; a nearby crusted vent cap shields against the wind. Keep your integrity and reach the glowing exit portal.

The HUD shows stage time and par, shutter recharge, gust state, and integrity. Beating par earns a gold time rating.
