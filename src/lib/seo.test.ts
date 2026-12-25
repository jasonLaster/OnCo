import { describe as suite, it, expect } from "vitest";
import { describe, pageMeta, shortTitle, TITLE_MAX } from "./seo";

suite("describe", () => {
  it("returns short text unchanged", () => {
    expect(describe("Short.")).toBe("Short.");
  });
  it("keeps whole sentences under the limit", () => {
    const a = "First sentence here.", b = "Second sentence is quite a bit longer than the first one and pads it out.", c = "Third sentence that would push it over the limit by a comfortable margin.";
    const d = describe(`${a} ${b} ${c}`);
    expect(d).toBe(`${a} ${b}`);
    expect(d.length).toBeLessThanOrEqual(155);
  });
  it("cuts a single overlong sentence at a word boundary with an ellipsis", () => {
    const d = describe("word ".repeat(60).trim());
    expect(d.length).toBeLessThanOrEqual(155);
    expect(d.endsWith("…")).toBe(true);
    expect(d).not.toMatch(/\s…$/);
  });
});

suite("shortTitle", () => {
  it("returns a fitting name unchanged", () => {
    expect(shortTitle("Trastuzumab deruxtecan", 20)).toBe("Trastuzumab deruxtecan");
  });
  it("cuts at a word boundary, drops trailing punctuation and adds an ellipsis", () => {
    const t = shortTitle("A Study to Evaluate the Safety, Tolerability, Pharmacokinetics, and Preliminary Antitumor Activity of X", 21);
    expect(t.length + 21).toBeLessThanOrEqual(TITLE_MAX);
    expect(t.endsWith("…")).toBe(true);
    expect(t).not.toMatch(/[,\s]…$/);
  });
});

suite("pageMeta", () => {
  it("sets canonical, social copies and index/follow", () => {
    const m = pageMeta({ title: "Cancers", description: "One page per disease.", path: "/cancers/" });
    expect(m.alternates?.canonical).toBe("https://onco.cc/cancers/");
    expect(m.robots).toEqual({ index: true, follow: true, "max-snippet": -1, "max-image-preview": "large", "max-video-preview": -1 });
    expect((m.openGraph as { url?: string }).url).toBe("https://onco.cc/cancers/");
    expect((m.twitter as { title?: string }).title).toBe("Cancers · OnCo");
  });
});
