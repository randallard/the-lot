/** Whether a page of this site sent it. A browser can't be made to lie about that, though a program can, and the counts are for those. */
export function fromHere(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (origin === null) return req.method === "GET" && req.headers.get("sec-fetch-site") === "same-origin";
  try { return new URL(origin).host === (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? new URL(req.url).host); } catch { return false; }
}
