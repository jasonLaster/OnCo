import { describe, expect, it } from "vitest";
import {
  drugRoles,
  groupEvidence,
  isDesignDefeater,
  mergeNotes,
  mergeSettings,
  openDefeaters,
  strategyChips,
} from "./claimView";
import type { ClaimEvidenceItem, ClaimRow } from "./api";

const item = (over: Partial<ClaimEvidenceItem>): ClaimEvidenceItem => ({
  resultId: "r",
  key: "k",
  rev: "1",
  hasConflict: false,
  body: null,
  ...over,
});

describe("note and defeater de-duplication", () => {
  it("collapses identical notes under merged labels", () => {
    expect(
      mergeNotes([
        ["population", "Adults only."],
        ["setting", "adults  only"],
        ["immature", "Few deaths."],
      ]),
    ).toEqual([
      { labels: ["Population", "Setting"], text: "Adults only." },
      { labels: ["Immature data"], text: "Few deaths." },
    ]);
  });
  it("suppresses a note already shown as a defeater", () => {
    expect(mergeNotes([["imprecise", "The interval includes no effect."]], new Set(["the interval includes no effect"]))).toEqual([]);
  });
  it("separates no-control-group design defeaters from substantive ones, preferring the stored count", () => {
    const row = {
      defeaters: [
        { id: "a", kind: "undercutting", status: "open", statement: "This estimate has no control group." },
        { id: "b", kind: "undermining", status: "open", statement: "The study took place in Asia." },
        { id: "c", kind: "undercutting", status: "residual", statement: "Single-arm cohort." },
      ],
      evidenceItems: [],
    } as unknown as ClaimRow;
    expect(isDesignDefeater(row.defeaters[0]!)).toBe(true);
    expect(isDesignDefeater(row.defeaters[1]!)).toBe(false);
    expect(openDefeaters(row)).toMatchObject({ substantive: 1, singleArm: true });
    expect(openDefeaters({ ...row, substantiveOpenDefeatersCount: 0, isSingleArmDesign: false })).toMatchObject({
      substantive: 0,
      singleArm: false,
    });
  });
});

describe("chips", () => {
  it("keeps the most specific setting", () => {
    expect(mergeSettings(["first-line", "metastatic", "metastatic-first-line"])).toEqual(["metastatic-first-line"]);
    expect(mergeSettings(["adjuvant", "adjuvant-after-primary-surgery", "post-neoadjuvant"])).toEqual([
      "adjuvant-after-primary-surgery",
      "post-neoadjuvant",
    ]);
    expect(mergeSettings(["neoadjuvant", "resectable"])).toEqual(["neoadjuvant", "resectable"]);
  });
  it("humanises slug strategies and hides registration", () => {
    expect(strategyChips(["Durvalumab · concurrent-and-consolidation", "Focus4 registration", "Active surveillance"])).toEqual([
      "Durvalumab · concurrent and consolidation",
      "Active surveillance",
    ]);
  });
  it("orders intervention before comparator from explicit roles, then from the arms, then from the statement", () => {
    const base = { statement: "", evidenceItems: [] as ClaimEvidenceItem[] };
    expect(
      drugRoles({ ...base, drugs: ["carboplatin", "osimertinib"], interventionDrugs: ["osimertinib"], comparatorDrugs: ["carboplatin"] }),
    ).toMatchObject({ intervention: ["osimertinib"], comparator: ["carboplatin"], explicit: true });
    expect(
      drugRoles({
        ...base,
        drugs: ["carboplatin", "pembrolizumab"],
        evidenceItems: [item({ body: { group: "Pembrolizumab plus chemotherapy", referenceGroup: "Carboplatin alone" } })],
      }),
    ).toMatchObject({ intervention: ["pembrolizumab"], comparator: ["carboplatin"] });
    expect(drugRoles({ ...base, drugs: ["carboplatin", "durvalumab"], statement: "Durvalumab after carboplatin" }).intervention).toEqual([
      "durvalumab",
      "carboplatin",
    ]);
  });
  it("groups evidence by study in first-seen order", () => {
    const groups = groupEvidence([
      item({ pmid: "1", resultId: "a" }),
      item({ pmid: "2", resultId: "b" }),
      item({ pmid: "1", resultId: "c" }),
    ]);
    expect(groups.map(g => g.indices)).toEqual([[0, 2], [1]]);
  });
});
