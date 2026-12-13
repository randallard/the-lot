# 2026-12-12 (1): the dance screens pass on vite 8

Desktop Chromium, through the Chrome extension, against Ryan's dev server: vite 8.3.8, plugin-react
6.3.1, `main` at `d2bf944`.

| Screen | Item | Result |
|---|---|---|
| `#review` | ratings load | ✅ "5 of 900 rated" |
| `#review` | rate, then "clear" | ✅ 5 → 6 → 5; `townage-dance-review` identical to the copy taken first |
| `#solve4` | the solved floor (four Ryans, the default cast) | ✅ solved in 3.2 s, Right and Left Thru plays |
| `#review2` | top panel and card opacity remembered | ✅ folded and 0.4 both survived a reload (then restored to open / 1) |
| `#voice-test` | "save to dev machine" | ✅ wrote `~/Downloads/voice-test-….json` (test file deleted) |

Not covered: speech (no microphone run), the phone, and judging poses.

## Two things seen in `#review2`

- **25 console errors at each load**, one per couple label: "Attempted to synchronously unmount a root
  while React was already rendering". drei's `Html` (10.7.9) calls `root.unmount()` in a layout-effect
  cleanup. Likely StrictMode's double mount, so dev only, but a production build was not checked. The
  12-04 run recorded no console errors; whether vite 8 brought these or that run's console capture
  started too late to see them is not known. Nothing visible breaks.
- **A click in the first seconds after a load is lost.** The scene finishes mounting about 7 s in.
  A click at about 6 s did nothing; one at about 8 s opened the card first time. That fits the lost
  click noted on 12-04.

## Renovate

#41 merged. Everything else but #22 is blocked on a minimatch advisory (GHSA-3924-r96c-gp9w, fixed in
11.0.10), which turns `main` red too. Ryan: not now on the override. #22 (three 0.187) waits for a playtest.

## Next

1. Myco's grown figures in `#review2` (10-31 (2)): Ryan's eye.
2. A voice run on the phone, in noise (waiting since 10-30).
