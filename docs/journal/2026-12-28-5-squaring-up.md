# 2026-12-28 (5) — squaring up

`#squares` starts before the dance now: dancers chat in small groups round the edge, "Square up" sends them to their places, and the
heads' first call comes once everyone is home, the waves are over and the heads' pairs are solved. "Skip" goes straight there. #56 (squares) is merged.

## How

- **The walk** (`squaring-up.ts`, pure, seeded). Each dancer has a shortest way home round everyone's *final* place, on a 25 cm grid, and steers round
  whoever is moving. They step one at a time, and a step that would bring two bodies too close isn't taken. Partners leave together: two in three
  couples within 1.5 s, the rest after 2 to 5 s.
- **Two watchers, plus one a square**, in colours of their own. They stand in twos and threes, some with a couple who'll leave to dance; about one evening in ten
  has somebody alone. Ryan, on the first pictures, where they were grey and mostly alone: *"should get some color and only rarely would be on their
  own"*. They stay, turn most of the way to the floor, and go on talking.
- **Standing about** (`idle.ts`): chatting hands, swinging arms by distance walked, fidgeting by different amounts, and a wave in the parade wave's shape.
  They're dials, the same as a solved pose. In about two pairs of facing couples in three, both couples wave.
- Solving starts when the dancers appear, so the chatting covers it too.

## Checked

- Seven made-up evenings in tests, one to five squares: everyone gets home by themselves, no two bodies touch, watchers included.
- Five squares: 62 ms to work out on this machine, last one home after 9.9 s. One square, 7.6 s.
- Watched headless in a small window, one and five squares, from chatting to the sides' call. That caught a bug: the list of waves had gaps, so the time to
  start was NaN and the walk was skipped. `wavesOf` is tested now.

## Next

- Ryan on his phone. Then handshakes and hugs, two-person contact (ADR-0016), chosen by each dancer. Then the arrival.

## Later the same day: standoffs

Grouping the watchers moved everyone's start, and a test evening left two dancers waiting for each other for good. Over 120 evenings, 6 had one (the page would have
sat for its 60 s limit). Anyone held up for a second now steps aside at random and tries again: 0 in 240 evenings, 120 of them new. Last one home: median 10.7 s, 95th percentile 14.3 s.
The camera fits the widest group now, which the edge of the picture was cutting off.
