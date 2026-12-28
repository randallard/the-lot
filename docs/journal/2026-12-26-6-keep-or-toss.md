# 2026-12-26 (6): keep or toss

A solve made in `#review2` (5) lived in a browser tab. Now, beside **Solve**, once there's a new one:

- **Keep** makes it the couple's bake: the dev server writes `src/dance/baked/<call>.<pairing>.json` in the working
  tree, and hot reload puts it on every floor. Git has the one before.
- **Toss** puts the floor back to how it was.
- **Either way it's filed as an example** in `scripts/whole-move/examples/`: the dials he set, the torso change, both
  sets of numbers, and for a kept one the whole solve. A tossed one leaves its poses out. This is what the model is
  to start from; nothing reads it yet.

`solve-verdict.ts` checks what arrives and names the files. It replaces a bake only with one for the same call, couple
and bodies, and never makes a new one. The route takes JSON only, so a page from another site can't post to it.
Without a dev server the two buttons don't show.

Checked in headless Chromium at phone size on player → ryan: solve, toss, solve, keep, and the kept solve was the
bake without a reload. That couple's bake was put back afterwards, and the test examples deleted.

**Next:** the model. Find the kept example nearest a couple (`twirl-model.ts`'s features) and start the solve there,
steered by the same dials. Then figures other than Star Thru.
