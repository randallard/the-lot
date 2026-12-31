/**
 * The debug console (eruda), from our own build. On the dev server it's there, except where its gear would cover a button people need. Anywhere else it's only
 * for somebody who asks, with `?debug` before the `#`.
 */
const NOT_OVER = ["#squares", "#music", "#timing", "#learn"];
export const wantsConsole = (dev: boolean, { hash, search }: { readonly hash: string; readonly search: string }): boolean =>
  new URLSearchParams(search).has("debug") || (dev && !NOT_OVER.includes(hash));

/** Resolves once it's there, so that it hears everything the page says from the start. A console that won't load doesn't stop the page. */
export async function debugConsole(): Promise<void> {
  if (!wantsConsole(import.meta.env.DEV, window.location)) return;
  try {
    const { default: eruda } = await import("eruda");
    eruda.init();
    // Its gear starts at the bottom right, under the thumb in #review2's phone layout.
    if (window.location.hash.startsWith("#review2")) eruda.position({ x: window.innerWidth - 48, y: 8 });
  } catch (e) {
    console.warn("no debug console", e);
  }
}
