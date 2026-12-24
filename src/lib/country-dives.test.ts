import { describe, expect, it } from "vitest";
import { graph } from "@/lib/graph";
import { getCountryWave1Data } from "@/data/country-dives";

/**
 * Pure data invariants for src/data/country-dives.ts (migrated from the deleted
 * src/app/countries/{ca,fr,gb,it,kr,nl,ru}/page.test.ts when the old static Next.js site was removed).
 *
 * Ensures every hand-written entity ID resolves to a live corpus record of the expected kind,
 * and preserves the Canada 2026 snapshot sum and card house-style checks.
 */
describe("country deep-dive data integrity", () => {
  const g = graph();
  const wrongKind = (ids: string[], kind: string) => ids.filter((id) => g.get(id)?.kind !== kind);

  it("Canada: resolves all entity IDs, card style, and 2026 snapshot totals", () => {
    const {
      CA_COMPANIES, CA_DOING, CA_GAPS, CA_INSTITUTIONS, CA_PAPERS, CA_PAYING,
      CA_PEOPLE, CA_PROFILE, CA_REGISTRY, CA_REGULATOR, CA_SNAPSHOT, CA_TRIALS,
    } = getCountryWave1Data("ca");
    expect(wrongKind(CA_INSTITUTIONS, "institution")).toEqual([]);
    expect(wrongKind(CA_COMPANIES, "company")).toEqual([]);
    expect(wrongKind(CA_TRIALS, "trial")).toEqual([]);
    expect(wrongKind(CA_PAPERS, "paper")).toEqual([]);
    expect(wrongKind(CA_PEOPLE, "person")).toEqual([]);

    const cards = [CA_PROFILE, CA_REGISTRY, CA_PAYING, CA_REGULATOR, CA_DOING, CA_GAPS].flat();
    expect(cards.length).toBe(new Set(cards.map((c) => c.id)).size);
    for (const card of cards) {
      expect(card.plain.length, card.id).toBeGreaterThan(80);
      expect(card.detail.length, card.id).toBeGreaterThan(200);
      expect(card.links.length, card.id).toBeGreaterThan(0);
      const prose = `${card.title} ${card.plain} ${card.detail}`;
      expect(prose, card.id).not.toMatch(/[—–]/);
      expect(prose, card.id).not.toMatch(/\bas of\b/i);
    }

    const parts = CA_SNAPSHOT.filter((r) => r.id !== "all");
    const total = CA_SNAPSHOT.find((r) => r.id === "all")!;
    expect(parts.length).toBe(24);
    expect(Math.abs(parts.reduce((s, r) => s + r.cases, 0) - total.cases)).toBeLessThan(1500);
    expect(Math.abs(parts.reduce((s, r) => s + r.deaths, 0) - total.deaths)).toBeLessThan(1500);
  });

  it("France: resolves all entity IDs to the expected kinds", () => {
    const { FR_COMPANIES, FR_DRUGS, FR_INSTITUTIONS, FR_PAPERS, FR_PEOPLE, FR_TRIALS } = getCountryWave1Data("fr");
    expect(wrongKind(FR_INSTITUTIONS, "institution")).toEqual([]);
    expect(wrongKind(FR_COMPANIES, "company")).toEqual([]);
    expect(wrongKind(FR_DRUGS, "drug")).toEqual([]);
    expect(wrongKind(FR_TRIALS, "trial")).toEqual([]);
    expect(wrongKind(FR_PAPERS, "paper")).toEqual([]);
    expect(wrongKind(FR_PEOPLE, "person")).toEqual([]);
  });

  it("United Kingdom: resolves all entity IDs to the expected kinds", () => {
    const { GB_COMPANIES, GB_INSTITUTIONS, GB_PAPERS, GB_PEOPLE, GB_TRIALS } = getCountryWave1Data("gb");
    expect(wrongKind(GB_INSTITUTIONS, "institution")).toEqual([]);
    expect(wrongKind(GB_COMPANIES, "company")).toEqual([]);
    expect(wrongKind(GB_TRIALS, "trial")).toEqual([]);
    expect(wrongKind(GB_PAPERS, "paper")).toEqual([]);
    expect(wrongKind(GB_PEOPLE, "person")).toEqual([]);
  });

  it("Italy: resolves all entity IDs and cancer site IDs", () => {
    const { IT_COMPANIES, IT_DRUGS, IT_INSTITUTIONS, IT_PAPERS, IT_PEOPLE, IT_SITES, IT_TRIALS } = getCountryWave1Data("it");
    expect(wrongKind(IT_INSTITUTIONS, "institution")).toEqual([]);
    expect(wrongKind(IT_COMPANIES, "company")).toEqual([]);
    expect(wrongKind(IT_DRUGS, "drug")).toEqual([]);
    expect(wrongKind(IT_TRIALS, "trial")).toEqual([]);
    expect(wrongKind(IT_PAPERS, "paper")).toEqual([]);
    expect(wrongKind(IT_PEOPLE, "person")).toEqual([]);
    expect(wrongKind(IT_SITES.map((s) => s.cancerId), "cancer")).toEqual([]);
  });

  it("South Korea: resolves all entity IDs and cancer incidence IDs", () => {
    const { KR_COMPANIES, KR_DRUGS, KR_INCIDENCE, KR_INSTITUTIONS, KR_PAPERS, KR_PEOPLE, KR_TRIALS } = getCountryWave1Data("kr");
    expect(wrongKind(KR_INSTITUTIONS, "institution")).toEqual([]);
    expect(wrongKind(KR_COMPANIES, "company")).toEqual([]);
    expect(wrongKind(KR_DRUGS, "drug")).toEqual([]);
    expect(wrongKind(KR_TRIALS, "trial")).toEqual([]);
    expect(wrongKind(KR_PAPERS, "paper")).toEqual([]);
    expect(wrongKind(KR_PEOPLE, "person")).toEqual([]);
    expect(wrongKind(KR_INCIDENCE.flatMap((r) => r.cancerIds), "cancer")).toEqual([]);
  });

  it("Netherlands: resolves all entity IDs to the expected kinds", () => {
    const { NL_COMPANIES, NL_DRUGS, NL_INSTITUTIONS, NL_PAPERS, NL_PEOPLE, NL_TRIALS } = getCountryWave1Data("nl");
    expect(wrongKind(NL_INSTITUTIONS, "institution")).toEqual([]);
    expect(wrongKind(NL_COMPANIES, "company")).toEqual([]);
    expect(wrongKind(NL_DRUGS, "drug")).toEqual([]);
    expect(wrongKind(NL_TRIALS, "trial")).toEqual([]);
    expect(wrongKind(NL_PAPERS, "paper")).toEqual([]);
    expect(wrongKind(NL_PEOPLE, "person")).toEqual([]);
  });

  it("Russia: resolves all entity IDs to the expected kinds", () => {
    const { RU_COMPANIES, RU_INSTITUTIONS, RU_PAPERS, RU_PEOPLE, RU_TRIALS } = getCountryWave1Data("ru");
    expect(wrongKind(RU_INSTITUTIONS, "institution")).toEqual([]);
    expect(wrongKind(RU_COMPANIES, "company")).toEqual([]);
    expect(wrongKind(RU_TRIALS, "trial")).toEqual([]);
    expect(wrongKind(RU_PAPERS, "paper")).toEqual([]);
    expect(wrongKind(RU_PEOPLE, "person")).toEqual([]);
  });
});
