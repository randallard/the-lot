# 2026-12-29 (12): a name box the keyboard can't cover

Ryan taught it his voice as far as the last step, on his phone: *"Where i tried to type in my name the field wasn't quite on the screen but i tried to scroll up and the blinking cursor just drug up and the page wouldn't scroll"*. So the microphone works there now, and (9)'s fix is confirmed. The name box was at the bottom, the keyboard covers the bottom, and `#squares` is fixed in place.

- **The last step is at the top of the screen now**, over the picture. Its own place in the panel stays empty, so nothing else moves. The box ends 110 px down and the buttons 164, on a screen of 700 or 568.
- The box can be selected in, though the page around it can't: in Safari that can stop typing.

**Checked** in a test browser, with a stand-in recogniser: typing, saving, and calling afterwards. 1,595 tests, types and lint pass. **Not checked:** a phone's keyboard, which a test browser doesn't have.

A box anywhere else on `#squares` would have the same trouble. There isn't one today.
