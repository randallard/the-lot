# 2026-12-28 (18): the checkers

While there's calling, `#squares` shows where the set stands and how many calls it is to "Allemande Left, Right and Left Grand". Ryan asked for the current FASR and how far away that is. Branch `fasr`, on top of `circulate` and `hands-up`: work in progress, he hasn't seen it, and it isn't on GitHub.

- **Two sessions again.** square-one's `fasr` and `toAllemande` came from the other one (journal 47 there). Its Allemande starts agree with CALLERLAB's definition 6.
- **A checker table (`SetTable.tsx`):** callers work choreography out with checkers, so that's what it is. Squares are boys and circles are girls, in the dancers' colours, numbered by couple, with a point for the way they face. It's seen from the stage, like the picture. It moves when a call is added.
- **Then words (`fasr-words.ts`):** formation, who's where, sequence, who's with whom. The boys needn't all have the same girl, so it can say "1 and 3 opposites, 2 and 4 partners". No arrangement numbers: words say it without a chart.
- **Then the count:** a row of dots ending in a gold one. At none it's a gold button that calls the Allemande and the Grand. After those it says Promenade Home. It only counts an Allemande with their own corners that brings them to their own partners.
- **It's where they'll be after everything called so far,** since that's where the next call starts. It says "Then" until they get there.
- **Two new places to start an Allemande:** a Trade By and left-hand waves. In the wave they have that hand already, so it slides up to the forearm instead of letting go (`slidingUp`).

**First tries that didn't work:** lying over the bottom of the picture, it hid the dancers. "3 calls to Allemande Left" beside seven dots was too wide.

**The page changed to make room:** while there's calling, how many squares, Back to chatting and New dancers are in Settings, which take the calls' place while they're open. Skip is beside the status.

**Checked:** words for all 3,648 positions, none longer than 37 letters. Every start of an Allemande on 24 squares, nobody short of room. 1,550 tests. 60 frames a second with one square in a phone-sized test browser. Seven calls is the furthest it gets. square-one's journal has 16 ms for the count, 60 ms at worst, on another computer; a phone isn't timed.

**Before a PR:** the same as journal (17): square-one released, and this re-pinned to it.

**Correction, same evening:** the 16 ms and 60 ms came in a message from the other session, not from square-one's journal. Timed here in Node over every position, the count takes 6 ms on average and 26 ms at worst, and none is further than seven calls. The gold button was pressed in a test browser too: Allemande Left and the Grand, then Promenade Home, then home.
