# 2026-12-31 (136): the NPC chat, the debug console and the headers

Ryan said yes to closing the first gaps from [the review](../compliance/2026-12-31.md): the NPC chat, the console and the headers. On `close-the-gaps`, not released.

- **The NPC chat** ([ADR-0082](../adr/0082-npcs-are-told-what-to-be-by-the-server-and-their-talk-is-counted.md)). The page used to send the NPC's whole instructions, so the
  function would be anybody's. The server writes them now, from the same words. It answers only this site, and counts first. **It needs Redis on Vercel, or the NPCs go
  back to emoji.**
- **The debug console** is our own pinned `eruda` 3.4.3, on the dev server or with `?debug`. The page waits for it, as it did for the script tag.
- **The headers** ([ADR-0083](../adr/0083-the-site-says-what-its-pages-may-load.md)). The built site was served with them and ten pages walked in Chromium: nothing refused, nothing thrown.

**On the dev server,** `VITE_NPC_CHAT_URL` was where the page sent its questions. The deployment won't answer another site now, so the dev server passes them on.
Until this is released, that deployment still wants the old kind, and the chat on the dev server falls back to emoji.

**A thing to know:** `Origin` can be claimed by any program, so the site check alone wouldn't have been enough. The counts are what hold.

**Not tried:** the function on Vercel itself, and a real answer from Claude. The bundle was called from a real browser, with a pretend Claude: its own page was answered,
and another site wasn't.

**Later the same day:** these go out by themselves, on `security-fixes` from the live version, on Ryan's word. `#learn` waits, since it's being changed a lot.
