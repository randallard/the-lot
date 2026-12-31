# 2026-12-31 (125): making your own dancers, and eyes on the floor

Ryan: *"dancer creation like we have character creation in the lot"*, for fun characters with no names, each set to dance the boy's part, the girl's or either. He tried a mockup, liked it, and said yes to eyes on the floor.

**A Dancers page, under Tools.** The dancers stand along the hall wall, each with their checker by their feet: a square for boys, a circle for girls, one inside the other for either. Tap one to change their look, size, head, body, eyes and color. They're kept on the device (`src/dancers/`), as what was picked. The body is worked out from that, so a better body later is everybody's.

**They come to the dance.** They take the first places in the squares, in the order they were made (`castOf`). Whoever dances either part goes where there's room. Made-up dancers take the rest, out of any color that's taken (`wornIn`). A change made during a dance waits until it's over.

**Sizes** go from the smallest to the biggest of the bodies made-up dancers are mixed from: shoulders at 0.75 to 1.43 m. A broad dancer can't be quite as short as a slim one. Squares mixing every end of the sliders go through 120 calls in the tests, and nobody walks through anybody.

**On the floor**
- Everybody has eyes, in place of the dot on their head. They're drawn as one piece a dancer, as the dot was (`dancer-eyes.ts`).
- The dot on the chest stays, as it's the easiest way to see who faces where from the stage. It's left off while a dancer's being made.
- A dancer's body is always centred half a metre up, so short ones float. Dancers made here reach the floor. Made-up ones still float a little.

**Checked:** eight dancers from the ends of the sliders, filmed arriving, squaring up and dancing a Heads Star Thru, typed. Not tried: five squares of them on a phone.
