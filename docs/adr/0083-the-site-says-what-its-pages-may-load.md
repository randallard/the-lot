# ADR-0083: The site says what its pages may load, and loads nobody else's scripts
- Status: Accepted
- Date: 2026-12-31
- Deciders: Ryan (said yes to closing the gaps)

## Context
townage.app sent no security headers, and its page loaded a debug console from a public CDN with no version, for every visitor.

## Decision
`vercel.json` sends a Content-Security-Policy: scripts, styles, workers and connections from this site only, with the one other host the game reads its results
from. Nobody can put the page in a frame. It also sends `nosniff` and a referrer policy.

The debug console is a pinned package in our own build. It loads on the dev server, and anywhere else only with `?debug` before the `#`.

## Alternatives considered
- **Keep the CDN, with a version and a hash.** Safe from a changed file, and still a request to somebody else for every player.
- **Report without blocking first.** There's nowhere for the reports to go.
- **No inline script or styles at all.** The one inline script is allowed by its hash. React and the console write inline styles, so those stay allowed.

## Consequences
- **Anything new that's loaded from, or sent to, another host needs a line in `vercel.json`,** and the dev server won't show that it's missing. Neither will
  a unit test: it takes a built page served with those headers.
- Changing the inline script in `index.html` changes its hash. `scripts/security-headers.test.ts` fails until `vercel.json` has the new one.
- The console can't run typed-in code on the live site, since that needs `eval`. It still shows the log, the network and the page.
