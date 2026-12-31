// @vitest-environment node
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import vercel from "../vercel.json";

/** ADR-0083. A script in index.html that isn't in the policy doesn't run on townage.app, and nothing else would say so. */
describe("the site's headers", () => {
  const all = vercel.headers.flatMap((h) => h.headers);
  const policy = all.find((h) => h.key === "Content-Security-Policy")?.value ?? "";
  it("let index.html's own scripts run, and no others", () => {
    const page = readFileSync("index.html", "utf8");
    const inline = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(([, code]) => `'sha256-${createHash("sha256").update(code ?? "").digest("base64")}'`);
    expect(/script-src ([^;]*)/.exec(policy)?.[1]?.split(" ")).toEqual(["'self'", ...inline]);
    expect([...page.matchAll(/src="([^"]*)"/g)].map(([, src]) => src)).toEqual(["/src/main.tsx"]);
  });
  it("keep the page out of anybody's frame", () => { expect(policy).toContain("frame-ancestors 'none'"); });
});
