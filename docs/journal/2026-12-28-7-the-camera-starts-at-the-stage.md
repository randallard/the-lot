# 2026-12-28 (7): the camera starts at the stage

Ryan: *"let's call the camera the stage to start"*, and *"i wonder if we can have the camera do a slow pan while chatting and squaring up and then end up with the camera at this zoom
and angle"*, with a screenshot of five squares dancing.

**The stage** is at +z, where the camera starts, and couple 1 of every square has their back to it. That was already so; now it has a name.

**His view, measured.** 14 dancers standing still in the screenshot, whose places are known, give the camera to half a pixel at the median: 23.8° up, about 24.4 m back, looking at the
middle of the floor. A picture alone leaves the tilt loose, since the picture's top edge isn't known; fitting that edge puts it at 266 px, just where the browser's bar ends.
It was also turned 2.9° to one side, which is taken to be a finger, not a choice, and left out.

**The path** (`floor-camera.ts`, pure):

- Chatting: 43° up, far enough back for everyone, swinging 40° to each side of the stage over 80 s, 3° a second at the fastest.
- Squaring up: from wherever the swing is down to his view, there by the first call. A floor of any size gets the same angle, and its distance from its own width.
- Skip and Back to chatting glide there in a couple of seconds.
- **Touch it and it's yours**, until the next button (Square up, Skip, Back to chatting, New dancers), when it glides on from where it was left.
- No swing for anyone whose device asks for less motion.

Seen: one square filmed from chatting to dancing (60 fps, software drawing), five skipped to the dance against his screenshot, and a drag that stays put.

## Later: no pan, and room between squares

Ryan tried it: *"that might be disorienting - maybe just start from the stage view"*, and *"the back to back dancers are too close maybe a settings button with a dial for square
spacing but also start a little farther apart"*.

- **The camera doesn't move by itself.** It's at the stage view from the start, and wherever it's put after that. The swing, the glide and the rest of "The path" above are gone.
- **1.8 m between squares, back to back**, up from 0.8. **Settings** has a dial from 0.8 to 4 m, and a button back to the view from the stage. A bigger floor is seen from farther back.
- The dial's number isn't remembered after a reload yet: once he has one he likes, it becomes the start.
- From the stage view the groups at the sides are partly out of the picture while they chat, on a phone.

## Later: a drag looks round

Ryan: *"make tap and drag on this act like looking left right up down camera tilt rather than rotate"*. One finger (or the mouse) now turns the camera where it stands (`look`),
where it used to carry it round the floor. The floor goes with the finger: a drag to the right looks left, and a drag down looks up, to 80° either way. Two fingers still zoom and slide,
and the camera stays over the floor and above it.
