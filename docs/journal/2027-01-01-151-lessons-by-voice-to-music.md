# 2027-01-01 (151): the calling lessons by voice, to music

Ryan asked for a way, during the caller lessons, to *"go ahead and use voice calls to music"*: the lesson's buttons are fine, but by voice every move should be there.

- **The microphone and the music are in a move's lesson now,** where they are on the floor: music at the top right, microphone at the bottom left. Either works without the other. Both stay on from the floor into a lesson, and from one lesson to the next.
- **A voice can call anything that fits;** the buttons are still only the lesson's (`freely` in `SquaresScene.tsx`). One line over them has what was heard, and the beats with the tall one to call on (`guide/Hearing.tsx`).
- **Calling something else isn't a dead end.** NPC Ryan says they danced it, and offers to take them home and set the move up again (`strayed`, `isSetUp`). If there's no way home he squares them up where they started.
- **They needn't wait for him.** The move counts, and is ticked, if it's called before "Let's call it". Calling straight on past it goes on to their own way home.
- The Chicken Plucker's own two dances still only count if they're Chicken Pluckers, whatever else is called in them. Being led through it the first time has no microphone.
- On short screens the beats go beside the words, and the buttons scroll, so the bottom row's always there.

Played in a browser with a stand-in listener and the real band (`lesson-voice.mjs` in the planning repo), at 390x844, 360x640 dark and 844x390. **Not tried:** a real phone, with a real voice over the music. Nor did that run go all the way home by voice: moving on to the next step there has tests, and the tick itself is the one the buttons already used.
