# 2026-12-30 (108): NPC Ryan's lessons and 24 Plus calls go to townage.app

Ryan said to release everything on the test page now. square-one is re-pinned to `v0.24.0`, and this puts out journals 86, 88, 90 to 107 and 120:

- **NPC Ryan** leads a new caller through a Chicken Plucker, the set's picture, nine moves, calling to music, calling out loud, and looking back at a dance.
- **Who's dancing:** the buttons, the voice and the hints go by the level the dancers know.
- **24 of the 28 Plus calls,** and stars that keep turning while they wait.
- **Asking NPC Ryan** goes out switched off. With no key set on Vercel he says he can't answer questions right now, and nothing's sent on to anybody.

`glob` moves to 15 and `ws` to 8.23.4, for advisories in tools the page doesn't use.

**The questions run on Node,** not at the edge as `npc-chat` does. Vercel turned the first build down. Its log couldn't be read here, but the edge build refers to Node's own modules, through Anthropic's
package, and to files without their extension, and the edge has neither. `vercel build` in a copy of the repo, and running what it makes in Node, shows the function as it'll be deployed. Journal 107's
check bundled it another way and missed this.

**Not tried yet by a person:** calling out loud with a real voice, and whether the button turns gold at the right moment in the music lesson. Ryan chose to release first.

**Next:** what Ryan finds in those two lessons, a key for the questions, and the last four Plus calls.
