# 2026-12-28 (10): coming and going

Ryan: *"Would be really cool if changing the number of squares caused people to leave or arrive rather than reset to blank disable decreasing number of squares while calling, but allow
increasing"*.

- **While they chat or arrive.** A bigger number brings the new couples and watcher in by the door; a smaller one sends some out by it. Everyone else stays where they are, except a group the new
  floor would run into, which moves over. A few seconds of time-lapse, 5 to 12. A change halfway through another goes on from wherever everyone is.
- **While there's calling** (squaring up or dancing), smaller numbers are disabled. A bigger one brings a square in at real speed: it goes round the dancing, stands ready, and starts at the top of the
  next figure once its Star Thrus are worked out. 29 to 43 s from the button. Nobody already there is moved or held up.
- **Back to chatting** now walks people back to the wall too, where it used to put them there.
- New dancers is still a new evening, from an empty floor. The spacing dial is for when they're chatting, and people move over for it.

**The hall stays put.** Everything used to be measured from the middle of the squares, which moves when there are more of them. The corner where the two walls meet is now where the hall is drawn from
(`floor-plan.ts`), squares are added away from it, and the door is 11 m along. The camera steps back over 2.5 s for a bigger floor, or in for a smaller one, unless somebody has moved it.

**In code.** `party.ts` is who's in the hall and what each button does to them, pure. `arrival.ts` is any mix of coming, going, moving over and staying, round people whose walks are settled
and squares that are dancing. The scene draws whatever `whereIs` says.

**Tried on 513 parties at three spacings:** changes, joins and returns to chatting, nobody stuck. The first go had a crush at the door when 36 left at once, each stopping on the same spot outside; they walk on
out now. Working out a change takes 0.05 s at the median and 0.4 s at the worst on the desktop. "Square up" now does its own working out when it's pressed, 0.1 to 0.25 s.
Not measured on his phone.
