# 2026-12-26 (3): posing on the phone, and the first keyframe from it

Ryan reviews and poses `#review2` on his phone over Tailscale Serve, and it's going to be routine. Three
things were in the way:

- **Sending keyframes.** 💾 save downloads to the phone. **⬆ dev machine** (dev server only) POSTs the bundle
  to `/__pose-bundle`, which writes `~/Downloads/townage-pose-<time>.json`. It's the voice test's route made
  general (`saveToDownloads` in `vite.config.ts`): one accepted `format` per route, the file name made there.
- **The page reset on every app switch.** The phone drops Vite's connection and its client reloads the page.
  It still reloads, but `#review2` now comes back paused where it was: moment, settings, unkept dials, the open
  part (`snapshotSession` / `restoreSession`, in `sessionStorage`), and the camera. A link to another couple
  keeps the settings only. Two new properties: a round trip restores, and junk in storage never throws.
- **Notices were off the phone's screen**, at the end of the bottom panel. They show over the scene now.

**Star Thru, step 5.** Ryan on ryan × 2: *"Yeah that all looks fine"*, so it gets no general keyframes and the
other bakes stand. Then couple by couple. His first is sprout → ember, belle's left forearm at beat 4: re-baked
with `--targets`, her forearm lands within 2° and about 1 cm of his dials and the beau's right arm comes down
with it (forearm 39° → 5°). He confirmed the ending. The worst hand gap (8.9 cm) and stretch (3.69) are unchanged.

Two things he ran into that aren't bugs. Star Thru has no break bake, so calling **break** leaves both dancers'
arms hanging (he wants the menu kept). And **play: my keyframes** shows only what was dialled: a belle keyframe
doesn't move the beau's hand. A re-bake does. Making it follow live is wanted next.

Checked: `tsc -b`, lint, 1,262 passed / 29 expected-fail / 3 skipped, build, and a real reload in Chromium.
