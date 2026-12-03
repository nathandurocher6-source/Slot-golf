# Practice Panic! | HIT prototype

## Open in Rive

Run `rive .` in this directory with Rive CLI 1.11.0. Click the golfer to fire one stroke. The four source PNGs are read directly from the game's `animation ` directory. The trailing space is part of the directory name.

`rive . --verify` compiles in memory. `rive inspect . --summary` lists the four pictures and both event keys. `rive . --publish=local` writes the runtime file under `build/` once the CLI has an authenticated Rive session.

## Interface for a future host

- Artboard `Practice Panic! - HIT` has a 1152 × 1430 artboard. Place it at −65, −42 relative to the top left of the V7.4 reference image before applying the station scale.
- Use the `Practice HIT` state machine and bind the default instance of `PracticeStroke`. Set `amplitude` to 1 for the regular stroke or 0.65 for the compact stroke. Setting `hit` to true requests a stroke. Rive resets it on exit.
- Both strokes have an authored `BALL_IMPACT` event at frame 25 of 60 fps. The assembly returns to its address pose at frame 78. The model uses two animated group pivots and contains zero bones.
- The equipment is owned by PixiJS. On `BALL_IMPACT`, use the current `GolferStation` anchors and start the existing `practiceShot.ts` flight and tee curves. The tee retracts in 310 ms, remains at zero for 500 ms, then rises over 330 ms. Each Rive event must affect only the current decorative HIT.
- The native comparison tool plays rendered frames from Rive CLI and the PixiJS camera test. The RML preview remains available for live edits in Rive CLI.

The prototype is scoped to a normal HIT. It lives outside the game build.
