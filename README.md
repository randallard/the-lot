# townage

A 3D world that hosts games.

You spawn into a white void — featureless ground, white fog, no instructions. After a few
seconds something appears off to the right: a small dull metallic box lying tilted on the
ground like discarded junk. Walking into it triggers a pickup. A second part spawns far to
the left. Drag them together and they snap, and an NPC turns up to say hello.

From there it opens out. The NPCs live in a town, they have moods and opinions and memories
of how your last game went, and they're in your phone. You challenge them to games — which
are separate applications townage launches you into and catches you coming back from.

The repo is named `the-lot`; the package and the world are called **townage**.

## The pages

| Page | What it's for |
|---|---|
| [townage.app](https://townage.app/) | The town: people to meet, games to play, and NPC Ryan, who'll teach you to dance |
| [`#squares`](https://townage.app/#squares) | Call for one to five squares, by button or out loud, over a band. Lessons, hints, classes, making your own dancers, and a review of each dance |
| [`#learn`](https://townage.app/#learn) | 🧪 Dance it yourself: build each move, choose what your thumbs do, then dance it to music |
| [`#timing`](https://townage.app/#timing) | When to start each call, with music and no dancers |
| [`#music`](https://townage.app/#music) | Make a tune to call over |
| [`#key`](https://townage.app/#key) | Find the key you call in |

For working on the dancing itself:

| Page | What it's for |
|---|---|
| [`#review2`](https://townage.app/#review2) | Pose and solve how two dancers hold hands |
| [`#live`](https://townage.app/#live) | Dancers nobody has solved, posed as they arrive |
| [`#voice-test`](https://townage.app/#voice-test) and [`#beat-test`](https://townage.app/#beat-test) | How fast a spoken call is heard, and whether it's heard over music |

Going from one page to another by changing the end of the address needs a reload.

The dancing itself, who goes where on which beat, comes from [square-one](https://github.com/randallard/square-one).

## Running it

```bash
pnpm install
pnpm dev            # vite dev server
```

| Command | What it does |
|---|---|
| `pnpm dev` | Dev server with HMR |
| `pnpm build` | `tsc -b && vite build` |
| `pnpm test` | vitest (watch) |
| `pnpm test:coverage` | vitest, single run, with coverage |
| `pnpm lint` | eslint |

`dev`, `build` and `test` first run `scripts/link-engine.mjs`, which links the dance engine
to a sibling `../square-one` checkout **when one exists** and otherwise leaves the pinned
package alone ([ADR-0034](docs/adr/0034-the-engine-relinks-itself-when-a-sibling-checkout-exists.md)).
It prints which one you got. A green suite on a linked checkout is not proof the pinned
version works — CI and a fresh clone resolve the pin.

Typecheck with `tsc -b` (which `pnpm build` does), never `tsc --noEmit`.

NPC dialogue needs `ANTHROPIC_API_KEY` set on the deployment for the `api/npc-chat.ts` edge
function, and the Redis settings in `.env.example` for its counts ([ADR-0082](docs/adr/0082-npcs-are-told-what-to-be-by-the-server-and-their-talk-is-counted.md)). **Without it the game is fully playable** — NPCs reply with emoji instead of
sentences ([ADR-0006](docs/adr/0006-npc-dialogue-through-a-serverless-proxy.md)). Nothing
about the world, the tutorial, or the games requires it.

Asking NPC Ryan a question on the dance pages (`api/ask-ryan.ts`) has a key of its own and needs somewhere to
keep its counts; `.env.example` names all three settings. Without them he says he can't be asked
([ADR-0079](docs/adr/0079-questions-to-npc-ryan-are-counted-in-a-shared-store.md),
[ADR-0080](docs/adr/0080-npc-ryans-answers-have-a-key-with-its-own-limit.md)).

Player data lives entirely in your browser's `localStorage`. There is no account and no
backend to point at ([ADR-0007](docs/adr/0007-localstorage-with-a-versioned-backup-file.md)).

## Deployment

**townage deploys to Vercel as `townage.app`, from Vercel's own Git integration on push to
`main`.** That is a separate pipeline from GitHub Actions: CI passing tells you the gates
passed, not that the site went out, and the two report in different places.

The `deploy to Pages` job in `.github/workflows/ci.yml` is the template's opt-in GitHub Pages
path and is **skipped on purpose** — `vars.DEPLOY_PAGES` is unset. It shows as a slashed circle
in the run graph, which reads like a failure and is not one. Turning it on would stand up a
second, competing deployment of the same app.

`ANTHROPIC_API_KEY` and the KV binding live on the Vercel project, not in the repo.

**A daily check** (`.github/workflows/daily-check.yml`, 14:00 UTC) tests what a player touches but CI
can't see: townage.app, one real NPC chat round-trip, both games, Spaces Game's CPU board decks, and
each game's agent server, which gets one real move request. A failure fails the run and opens or
updates a `daily-check` issue, which closes itself on the next passing day. Run it locally with
`node scripts/daily-check/run.ts` ([ADR-0076](docs/adr/0076-a-daily-check-of-the-live-services.md)). **Its schedule is paused** while the Railway agent servers are down; it runs only by hand until they're back (`daily-check.yml`'s `on:` block says how to turn it on).

**The page may only load what `vercel.json` lists** ([ADR-0083](docs/adr/0083-the-site-says-what-its-pages-may-load.md)). The debug console is on the dev server,
and on the live site with `?debug`: `townage.app/?debug#squares`.

## Controls

| Input | Action |
|---|---|
| WASD | Move |
| E | Pocket / phone |
| Enter | Context-sensitive: pick up what's near, rush toward the arrow, talk to the closest NPC, or open the phone |
| Click the arrow | Rush toward the target — you go translucent and fly, decelerating on approach |
| Click an object | Rush all the way to it and pick it up |
| Hold on an NPC (or right-click) | The radial wheel — your emotes, and the moves you can do together ([ADR-0014](docs/adr/0014-radial-wheel-for-emotes-and-taught-moves.md)). A short tap still opens chat |
| Touch | Virtual joystick, shown on touch devices only |

## How it's built

React 19 + TypeScript + Vite. The world renders through **React Three Fiber** over three.js
([ADR-0001](docs/adr/0001-react-three-fiber-over-babylon.md)); everything outside the canvas
— the phone, speech bubbles, cutscenes, editors — is ordinary React DOM. The two layers
exchange per-frame values through shared refs rather than React state, because a `setState`
per frame would re-render the tree at display refresh rate
([ADR-0002](docs/adr/0002-shared-refs-across-the-r3f-dom-boundary.md)).

```
src/
  world/       R3F scene — Player, Npc, GameNpc, Ground, CameraRig, camera/screen-projection hooks
  overlay/     React DOM — phone apps, speech bubbles, cutscenes, body/eye/emote editors
  state/       Game state: facts in, phase derived out (ADR-0004)
  dance/       The dance subsystem — drives dancers from the square-one engine (see below)
  services/    Storage, animation, NPC records, game launch, backup
  config/      NPC definitions, game knowledge
api/           Vercel edge functions — the NPC dialogue proxy and support form
docs/          ADRs, journal, progress, plans (start at docs/PROGRESS.md)
```

Characters are built from primitive geometry — capsules, spheres, cylinders — parameterised
in `services/body-shapes.ts` rather than authored as models, which is what makes the in-game
body and eye editors possible.

Games are **separate deployments**, not modules. townage navigates the whole page to them
with a compressed payload in the URL fragment and a `returnUrl` to come home by
([ADR-0005](docs/adr/0005-games-launch-by-url-hash-handoff.md)). Currently: Spaces Game and
King's Cooking.

## The dance

townage is one repo in a family of square-dance projects planned in
`~/Development/work/square-dance-planning/`. Its job in that arc is **the world** — the place
where you meet people, learn moves from them, and eventually dance.

The engine is a separate repo, **square-one**: a pure TypeScript library that owns formations,
call definitions and choreography, and knows nothing about rendering. townage consumes it as a
pinned git dependency (`github:randallard/square-one`, the tag is in `package.json`) and
`src/dance/` is everything between the engine's answer and a character on screen:

- **The floor** (`DanceFloor.tsx`, `frame.ts`, `useDancePerformance.ts`) — places dancers
  where the engine says, in world units, scaled so real bodies of different sizes clear each
  other.
- **The arms** (`arm-pose.ts`, `arch.ts`, `forearm-hold.ts`, `wrist.ts`) — holds, grips and
  arches, solved from each character's own proportions. The engine says *which* hand; this
  says where it is.
- **Expression** (`expression-channels.ts`, `silhouette-limit.ts`) — what an emote may and
  may not move while a dancer is in a figure
  ([ADR-0010](docs/adr/0010-emote-choreography-channel-contract.md)).
- **The pose rules** (`pose-rules.ts`, `pose-solids.ts`) — a checker that reads a posed pair
  off the drawn meshes and reports every rule it breaks: clipping, an arm changing sides, a
  stretched arm, feet off the floor, a hold that has come apart.

**Where it stands.** The radial wheel is live in the world. The couple and facing-pair
figures — Dosado, Pass Thru, Allemande Left, Partner Trade, California Twirl — run in the two
instrument scenes below. **The arm postures are the open work**: the California Twirl's
turn-under does not yet look right across the cast, and as of October 2026 the approach is
that poses are authored by hand on one pairing, checked against the rules, and carried to the
others — rather than generated by rules alone. The reference for the turn-under is the
**gable** (called "the L" before 2026-10-12): both arms leaning in to a peak over the turning
dancer's crown. Dancing a whole square in the world is not built. There are three turn-under styles — `gable`, `duck-under` and `casual` — and the gable work is exploratory and not yet accepted.

### Looking at it

Routes on the dev server, none of them part of the game:

| Route | What it is |
|---|---|
| `#dance`, `#dance=two-twirls`, … | The debug scene: a figure playing on a pair, with tracking markers and readouts. |
| `#review`, `#review=california-twirl/under-arch/ryan-ember` | The pose review: one named moment of one figure on one pairing of the cast, frozen. Rate it, note it, read the rules verdict, turn the experimental dials. The address is `figure/step/beau-belle`. |
| `#review2`, `#review2=california-twirl/player-myco`, `…/only` | 🧪 The posing screen (prototype): play / step / scrub a whole figure on one pairing, the other 24 couples dance around it in a filled disk (click one to focus it; Ctrl+↑/↓ spacing), click a body part for dials that read and move the drawn pose, set keyframes for every unlocked couple or (`/only`) for one, accept & lock couples in the pairings drawer, save / load the keyframes as a file. Dials move the drawn pose (not the solver); *play: my keyframes* eases every couple through its own timeline, blending with the solver at the edges. Held upright, a phone gets a one-thumb layout. **Solve** (Star Thru so far) solves a couple again from its keyframes and a torso change dial, shown before / after; with the dev server running, **Keep** makes that solve the couple's bake and **Toss** drops it. |
| `#solve4`, `#solve4=ryan,ember,myco,sprout` | 🧪 Right and Left Thru solved for four dancers (the N-dancer solve). |
| `#squares` | 🧪 Call to squares of eight, by tapping or by voice. They come in, square up and dance to a band; a table shows where the square is and how far it is from an Allemande Left. |
| `#music` | 🧪 The music bench: make a 64-beat tune to dance to, in six steps. Kept on the device. |
| `#key` | 🧪 Find the key a caller's voice sits in, so the band plays in it. Nothing is recorded. |
| `#beat-test` | 🧪 Ten calls said over the band, to see whether a phone still hears them. |
| `#voice-test` | 🧪 The voice test: say a call, and it measures how long after you stop speaking the browser's speech recognition names it (server or on-device), in ms and beats. 75 CALLERLAB Basic + Mainstream calls; results download as JSON. |

**Start at [`docs/PROGRESS.md`](docs/PROGRESS.md)** for current state and what's next — its
first block is always the place to pick up.

## Standards

**the-lot takes the provable-code standard** from
[`cr-ci-cd-rust-typescript-template`](https://github.com/randallard/cr-ci-cd-rust-typescript-template)
(its `project-conventions` skill and standards ADRs 1000–1019). It predates the template, so it's
adopting the standard **piece by piece** rather than in one pass (Ryan, 2026-10-29). Until a piece
lands, the gap is open, not an exception. What's in and what's left is in
[`docs/PROGRESS.md`](docs/PROGRESS.md)'s Standards line and the newest note in
[`docs/compliance/`](docs/compliance/).

**Tier: provable-lite** (since 2026-11-01; ADR-1002 claims only what CI enforces). CI enforces:

- the strictness bar in both halves (ADR-1011): the tsconfig flags, `api/` included, and
  `strictTypeChecked` with the three named rules, at zero warnings (`pnpm lint`, ADR-0070);
- `fast-check` properties over both screen reducers (`review2-session`, `voice-test-session`), in
  a green test job (the old failures are fixed or kept as `it.fails` findings).

Rung 3 is read narrowly here (ADR-0073): the solver and pose modules are tested over generated
inputs by hand-seeded generators, not `fast-check`. `#review` and `App.tsx` have no reducer yet
(ADR-0074).

Kept by review, not CI: every remaining cast is justified inline and registered in
[`docs/any-registry.md`](docs/any-registry.md) (ADR-0071).

Not claimed: accessibility lint (deferred, ADR-0072) and a Rust core (none, ADR-0068).

The two `api/` functions are described in [`openapi.yaml`](openapi.yaml). CI's `api lint` job checks
it against a vendored `api-standards` ruleset (ADR-1019), and `.spectral.yaml` records each
departure with its reason.

## Docs

| | |
|---|---|
| [`docs/PROGRESS.md`](docs/PROGRESS.md) | Current state, what works, what's next |
| [`docs/adr/`](docs/adr/README.md) | Architecture decisions, one per file |
| [`docs/journal/`](docs/journal/README.md) | Dated narrative worklog |
| [`docs/reviews/`](docs/reviews/README.md) | Periodic re-examination of standing decisions |
| [`docs/plans/`](docs/plans/) | Feature plans, written before implementation |
