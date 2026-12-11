import { describe, expect, it } from "vitest";
import { check } from "./check";
import type { Pack } from "./gather";

const pack = { orpha: "1", slug: "x", name: "X", synonyms: [], gathered: "2026-12-09", sources: [{ id: "S1", kind: "study", label: "", url: "", text: "Of 122 patients, four developed Wilms tumour (3.3%).  All were diagnosed by 2 years of age." }] } as Pack;
const c = (text: string, quote: string, src = "S1") => check({ text, evidence: [{ src, quote }] }, pack);

describe("the claim check", () => {
  it("keeps a claim whose quotation is in the source", () => {
    expect(c("4 of 122 people had a Wilms tumour.", "Of 122 patients, four developed Wilms tumour (3.3%).")).toEqual({ ok: true });
    expect(c("Found by the age of 2.", "all were diagnosed by 2 years of age")).toEqual({ ok: true });
  });
  it("lets one claim rest on two passages, and drops it if either is invented", () => {
    const a = { src: "S1", quote: "Of 122 patients, four developed" }, b = { src: "S1", quote: "diagnosed by 2 years of age" };
    expect(check({ text: "4 of 122, by the age of 2.", evidence: [a, b] }, pack)).toEqual({ ok: true });
    expect(check({ text: "4 of 122.", evidence: [a, { src: "S1", quote: "and every one was cured" }] }, pack).ok).toBe(false);
  });
  it("drops an invented quotation, a changed figure, a missing source and a scrap", () => {
    expect(c("All recovered.", "All patients recovered fully after surgery.").ok).toBe(false);
    expect(c("5 of 122 people.", "Of 122 patients, four developed Wilms tumour").ok).toBe(false);
    expect(c("4 people.", "four developed Wilms tumour", "S9").ok).toBe(false);
    expect(c("Wilms.", "Wilms tumour").ok).toBe(false);
  });
});
