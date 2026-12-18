import type { Endpoint } from "@/lib/reasoning/argument";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { PROSTATE } from "./metastatic-prostate/situations";
import batch from "../paper-results-fulltext-pool160-unread-rcts-2026-12.json";

// NCBI PMC efetch JATS, PMC7614681, SHA-256 before parsing
// 72b46ac602d4e5b80e63011361f45acd5d7069e8eabb04ef74f9b2beda0e53a8
// PATCH (ISRCTN70406718) recruited both locally advanced and metastatic disease.
// This report's primary clinical outcome concerns cardiovascular harm. The
// trial's overall and progression-free survival comparisons were still pending.
const trial = "patch-transdermal-oestradiol";
const contrast = {
  intervention: [{ kind: "strategy" as const, id: "transdermal-oestradiol" }],
  comparator: [{ kind: "strategy" as const, id: "lhrh-agonist" }],
  regimen: "Transdermal oestradiol versus an LHRH agonist for long-term androgen suppression in locally advanced or metastatic prostate cancer",
};
const extra: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "p162-patch-doc", containedIn: "p160-patch", n: 186, description: "Men with metastatic disease and planned upfront docetaxel." },
    { id: "p162-patch-no-doc", containedIn: "p160-patch", n: 626, description: "Men in the reported metastatic subgroup without upfront docetaxel." },
    { id: "p160-patch", trial, n: 1694, description: "PATCH cardiovascular analysis in men starting long-term hormonal treatment for locally advanced or metastatic prostate cancer." },
    { id: "p160-patch-safety", trial, containedIn: "p160-patch", description: "Men who returned toxicity data while still taking their assigned treatment in PATCH." },
  ],
};

const period = "The earlier recruitment period had longer follow-up. These crude proportions cannot show whether the relative effect changed between periods.";
const toxicity = "Only visits while men were taking their assigned treatment counted. The reported P value compares events of any grade.";
const readings: Record<string, [statement: string, limitation: string]> = {
  "p160-patch-docetaxel": [
    "In PATCH for metastatic prostate cancer with planned upfront docetaxel, estimated cardiovascular event risk at 24 months was 7.9% among 96 men assigned oestradiol patches and 7.0% among 90 assigned an LHRH agonist.",
    "This small subgroup had wide intervals. The study did not randomise docetaxel use.",
  ],
  "p160-patch-no-docetaxel": [
    "In PATCH for metastatic prostate cancer without upfront docetaxel, estimated cardiovascular event risk at 24 months was 6.1% among 325 men assigned oestradiol patches and 7.8% among 301 assigned an LHRH agonist.",
    "Separate rates cannot establish whether docetaxel changed the effect of the hormone treatment.",
  ],
  "p160-patch-first": [
    "In PATCH, the hazard ratio for a first cardiovascular event with oestradiol patches versus an LHRH agonist was 1.11 (95% CI 0.80 to 1.53).",
    "The analysis included unexplained sudden deaths. The interval allows both lower and higher risk, and the trial excluded men with certain major cardiovascular conditions.",
  ],
  "p160-patch-confirmed": [
    "For confirmed cardiovascular events alone, the hazard ratio with patches versus an LHRH agonist was 1.20 (95% CI 0.86 to 1.68).",
    "This analysis excludes sudden deaths without confirmation in the same participants. The interval includes no difference.",
  ],
  "p160-patch-risk": [
    "By 36 months, the estimated cardiovascular event rate was 8% with patches and 7.2% with an LHRH agonist.",
    "These estimates follow original assignment. Some men assigned patches later switched to an LHRH agonist.",
  ],
  "p160-patch-deaths": [
    "Fatal cardiovascular events occurred in 11 of 904 men assigned patches and 15 of 790 assigned an LHRH agonist.",
    "Few cardiovascular deaths occurred. These counts cannot establish a difference in survival from all causes.",
  ],
  "p160-patch-early": [
    "In the earlier recruitment period, 32 of 162 men assigned patches and 14 of 82 assigned an LHRH agonist had a cardiovascular event or sudden death.", period,
  ],
  "p160-patch-late": [
    "In the later recruitment period, 57 of 742 men assigned patches and 50 of 708 assigned an LHRH agonist had a cardiovascular event or sudden death.", period,
  ],
  "p160-patch-periods": [
    "The authors described similar cardiovascular risk with patches and an LHRH agonist in both recruitment periods.",
    "The methods describe an interaction test. The results paragraph gives no interaction P value and cannot establish identical effects across periods.",
  ],
  "p160-patch-breast": ["Grade 3 gynaecomastia occurred in 34 of 807 men on patches and 6 of 730 on an LHRH agonist.", toxicity],
  "p160-patch-flushes": ["Grade 3 hot flushes occurred in 1 of 807 men on patches and 23 of 730 on an LHRH agonist.", toxicity],
  "p160-patch-skin": ["Grade 3 skin or subcutaneous toxicity occurred in 2 of 807 men on patches and 11 of 730 on an LHRH agonist.", toxicity],
  "p160-patch-sexual": ["Grade 3 sexual or reproductive toxicity occurred in 56 of 807 men on patches and 48 of 730 on an LHRH agonist.", toxicity],
};

for (const row of batch["33581820"]) {
  const result = row.id;
  const [statement, limitation] = readings[result];
  const id = result + "-claim";
  const endpoint: Endpoint = row.cohort === "p160-patch-safety" ? "adverse-event" : "cardiac-event";
  const applicability: Record<string, string> = {};
  if ("subgroup" in row) applicability.subgroup = limitation;
  extra.bindings.push({ result, population: PROSTATE, endpoint, comparatorKind: "active", ...contrast });
  extra.claims.push({
    id, statement, situation: PROSTATE, kind: "safety", ...contrast,
    outcome: { endpoint, timeOrigin: "timeOrigin" in row ? "randomization" : undefined },
    evidence: [{
      result, direction: "supports", applicability,
      inference: row.kind === "observed-proportion" ? "rate-description" : "subgroup" in row ? "randomized-subgroup" : "randomized-comparison",
    }],
  });
  extra.defeaters.push({
    id: id + "-limit", target: { claim: id }, basis: { result },
    kind: "undercutting", status: "residual", statement: limitation,
  });
}

export function appendPool160(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  if (name !== "metastatic-prostate") return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
