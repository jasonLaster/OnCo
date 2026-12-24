/**
 * Build a compact static JSON index of refutation-search candidate rows for the OnCo Explorer (`/claims`).
 *
 * Policy invariants:
 *   - Display & feedback only: never alters claim verdicts, grades, or filter counts.
 *   - Strictly excludes every row judged Serious (P1) in Audits 1–3 and the 24 Dec Bet 4 fresh 100-row audit.
 *   - Zero extra Convex reads: served as a static CDN JSON asset under `packages/convex-explorer/public/data/`.
 *
 * Usage:
 *   node_modules/.bin/tsx scripts/trial-specs/build-refutation-preview.ts \
 *     --input ~/onco-evals/refutation-search/proposals.r3.trimmed.json \
 *     --out packages/convex-explorer/public/data/refutation-preview.json
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { arg } from "./shared";

export type RefutationTier = "scoped" | "insufficient" | "indirect";

export type RefutationSourceRow = {
  pmid: string;
  tier: string;
  gap: string;
};

export type RefutationSourceRecord = {
  claim: string;
  comparison?: string;
  useful?: string[];
  challenge?: {
    negation?: string;
    setAside?: RefutationSourceRow[];
  };
};

export type RefutationPreviewRow = {
  pmid: string;
  tier: RefutationTier;
  gap: string;
};

export type RefutationClaimPreview = {
  negation: string;
  rows: RefutationPreviewRow[];
};

export type RefutationPreviewPayload = {
  version: 1;
  generatedAt: string;
  sourceFile: string;
  auditSummary: {
    auditRound: string;
    seriousCount: number;
    sampleSize: number;
    p1RateLabel: string;
  };
  totalSourceRows: number;
  excludedP1Count: number;
  totalRows: number;
  claimCount: number;
  tierCounts: Record<RefutationTier, number>;
  byClaim: Record<string, RefutationClaimPreview>;
};

export type AuditP1Exclusion = {
  claim: string;
  pmid: string;
  audit: "audit-1" | "audit-2" | "audit-3" | "bet4-fresh-100";
  reason: string;
};

/**
 * Every Serious (P1) row judged wrong across Audits 1–3 (`~/onco-evals/refutation-search/audit/AUDIT*.md`)
 * and the 24 Dec Bet 4 independent fresh 100-row audit (`~/onco-evals/reasoning-fundamentals/bet4/AUDIT-REPORT.md`).
 * Audit 1 (2/58) and Audit 2 (6/60) were already dropped before r3, while Audit 3 (5/60 = 8.3% P1)
 * and Bet 4 fresh audit (33/100 = 33.0% P1) are present in `proposals.r3.trimmed.json`.
 * All 46 verified serious-error rows are listed here so no re-run can ever emit them.
 */
export const REFUTATION_AUDIT_P1_EXCLUSIONS: readonly AuditP1Exclusion[] = [
  // Audit 1 (2 / 58 serious)
  {
    claim: "hcc-reflect-os",
    pmid: "35018245",
    audit: "audit-1",
    reason: "Favours lenvatinib; compatible with non-inferiority claim.",
  },
  {
    claim: "uro-cm274-dfs",
    pmid: "34902554",
    audit: "audit-1",
    reason: "Secondary re-analysis of claim's own CheckMate 274 trial.",
  },
  // Audit 2 (6 / 60 serious)
  {
    claim: "sclc-takahashi-os",
    pmid: "30139360",
    audit: "audit-2",
    reason: "Omitted RCT pool agrees with claim; HR 0.57 driven by retrospective studies.",
  },
  {
    claim: "npc-cap-os-hr",
    pmid: "36699086",
    audit: "audit-2",
    reason: "Incorrect inclusion label and mixed monotherapy/add-on OS pool.",
  },
  {
    claim: "npc-gem2012-os-hr",
    pmid: "36176397",
    audit: "audit-2",
    reason: "Quoted 3-year OS HR 0.64 pools the claim's own GEM trial.",
  },
  {
    claim: "sts-strass-rfs",
    pmid: "34620197",
    audit: "audit-2",
    reason: "Falsely labelled as probably including STRASS.",
  },
  {
    claim: "oes-cross-sq",
    pmid: "26246479",
    audit: "audit-2",
    reason: "Matching regimen includes CROSS and agrees with claim.",
  },
  {
    claim: "mnsclc-crown-pfs",
    pmid: "37334877",
    audit: "audit-2",
    reason: "OS null from CROWN itself does not count against PFS claim.",
  },
  // Audit 3 (5 / 60 serious = 8.3% P1)
  {
    claim: "rcc-1l-nivolumab-cabozantinib-os-narrowing",
    pmid: "37290461",
    audit: "audit-3",
    reason: "CONTACT-03 post-ICI atezo+cabo vs cabo does not test 1L nivo+cabo vs sunitinib.",
  },
  {
    claim: "npc-jup-pfs-hr",
    pmid: "34433653",
    audit: "audit-3",
    reason: "Spartalizumab monotherapy vs chemo in refractory disease does not test 1L PD-1 add-on.",
  },
  {
    claim: "ovarian-paola-os-hrd",
    pmid: "22452356",
    audit: "audit-3",
    reason: "Interim Study 19 OS only; mature analysis leans towards olaparib.",
  },
  {
    claim: "npc-gem2012-os-hr",
    pmid: "32615984",
    audit: "audit-3",
    reason: "Full text regimens (PF/TP/TPF) do not contain gemcitabine.",
  },
  {
    claim: "siii-dose-os",
    pmid: "43112959",
    audit: "audit-3",
    reason: "70 vs 50 Gy in stage IV oligometastatic disease does not test 74 vs 60 Gy in stage III.",
  },
  // Bet 4 fresh audit (2026-12-24, 33 / 100 verified serious = 33.0% P1)
  {
    claim: "all-e1910-rfs",
    pmid: "33651090",
    audit: "bet4-fresh-100",
    reason: "COG AALL1331 substitutes blinatumomab for chemo in paediatric first relapse; replace-vs-add mismatch.",
  },
  {
    claim: "chl-h10-f",
    pmid: "25901426",
    audit: "bet4-fresh-100",
    reason: "RAPID found lower PFS without RT and did not show non-inferiority; agrees with harm-of-omission claim.",
  },
  {
    claim: "gbm-cm498-os",
    pmid: "39701117",
    audit: "bet4-fresh-100",
    reason: "Paediatric/AYA primary MMRD gliomas (ages 0–40) with unspecified ICI; unrelated disease biology.",
  },
  {
    claim: "gist-ssg-os",
    pmid: "33482247",
    audit: "bet4-fresh-100",
    reason: "EORTC 62024 tests 2 years imatinib vs no therapy; neither 36-mo nor 12-mo arm is tested.",
  },
  {
    claim: "gyn-duo-ola-os",
    pmid: "41537701",
    audit: "bet4-fresh-100",
    reason: "UTOLA tests olaparib maintenance alone (no durvalumab) in a 25-patient ctDNA+ ancillary subset.",
  },
  {
    claim: "gyn-gy018-p-pfs",
    pmid: "39591551",
    audit: "bet4-fresh-100",
    reason: "LEAP-001 tests chemo-free lenvatinib+pembrolizumab replacing chemo; cannot test adding pembrolizumab to chemo.",
  },
  {
    claim: "gyn-k826-positive-pfs",
    pmid: "38039991",
    audit: "bet4-fresh-100",
    reason: "CALLA adds durvalumab to curative chemoradiotherapy in locally advanced disease, not 1L metastatic CPS>=1.",
  },
  {
    claim: "hcc-stride-os",
    pmid: "34914889",
    audit: "bet4-fresh-100",
    reason: "CheckMate 459 tests single-agent nivolumab (no CTLA-4 priming) vs sorafenib; lacks STRIDE contrast structure.",
  },
  {
    claim: "hcc-stride-os",
    pmid: "38039993",
    audit: "bet4-fresh-100",
    reason: "LEAP-002 tests lenvatinib+pembrolizumab vs lenvatinib; neither STRIDE arm nor CTLA-4 inhibitor is tested.",
  },
  {
    claim: "hcc-stride-os",
    pmid: "38364832",
    audit: "bet4-fresh-100",
    reason: "COSMIC-312 tests atezolizumab+cabozantinib (VEGFR TKI) vs sorafenib; different class from CTLA-4.",
  },
  {
    claim: "her2-tdm1-idfs-residual",
    pmid: "31157583",
    audit: "bet4-fresh-100",
    reason: "KRISTINE tests neoadjuvant T-DM1+P replacing chemo without residual-disease selection.",
  },
  {
    claim: "her2-tdm1-idfs-residual",
    pmid: "36809046",
    audit: "bet4-fresh-100",
    reason: "WSG-ADAPT-TP tests 12-week chemo-free neoadjuvant T-DM1, not adjuvant T-DM1 for residual disease.",
  },
  {
    claim: "her2-tdm1-idfs-residual",
    pmid: "38767786",
    audit: "bet4-fresh-100",
    reason: "Neo-peaks tests neoadjuvant T-DM1+P strategies vs TCbHP, not adjuvant residual disease.",
  },
  {
    claim: "hn-k048-combo-cps20",
    pmid: "36535565",
    audit: "bet4-fresh-100",
    reason: "KESTREL tests chemo-free durvalumab+/-tremelimumab replacing chemo vs EXTREME, not PD-1 added to chemo.",
  },
  {
    claim: "mher2-thp-pfs",
    pmid: "28056202",
    audit: "bet4-fresh-100",
    reason: "MARIANNE replaces trastuzumab+taxane with T-DM1+/-pertuzumab rather than adding pertuzumab.",
  },
  {
    claim: "mher2-thp-pfs",
    pmid: "39854662",
    audit: "bet4-fresh-100",
    reason: "PRECIOUS primary analysis significantly improved investigator-assessed PFS; cherry-picking BICR null reverses paper.",
  },
  {
    claim: "mhrpos-elacestrant-pfs",
    pmid: "39660834",
    audit: "bet4-fresh-100",
    reason: "EMBER-3 significantly improved PFS in ESR1-mutated patients (5.5 vs 3.8 mo, P<0.001), agreeing with the claim.",
  },
  {
    claim: "mhrpos-sg-pfs",
    pmid: "41448362",
    audit: "bet4-fresh-100",
    reason: "TROPION-Breast01 met its dual primary endpoint of PFS by BICR; OS null cannot count against PFS claim.",
  },
  {
    claim: "mhrpos-tdxd-low-os",
    pmid: "42727418",
    audit: "bet4-fresh-100",
    reason: "TROPION-Breast01 China tests anti-TROP2 ADC dato-DXd (unselected HER2-), different class from anti-HER2 T-DXd.",
  },
  {
    claim: "mm-imroz-pfs",
    pmid: "39067465",
    audit: "bet4-fresh-100",
    reason: "IKEMA prolonged PFS with isatuximab; OS null cannot count against a PFS claim when PFS agrees.",
  },
  {
    claim: "mprost-vision-os",
    pmid: "38043558",
    audit: "bet4-fresh-100",
    reason: "TheraP compares Lu-PSMA vs active cabazitaxel chemo, not Lu-PSMA added to non-chemo standard care.",
  },
  {
    claim: "mtnbc-keynote-os",
    pmid: "33676601",
    audit: "bet4-fresh-100",
    reason: "KEYNOTE-119 tests 2L/3L pembrolizumab monotherapy replacing chemo, not 1L add-on to chemo.",
  },
  {
    claim: "npc-gem2011-pfs-hr",
    pmid: "31087135",
    audit: "bet4-fresh-100",
    reason: "Concurrent chemoradiotherapy DFS in non-metastatic disease is unrelated to 1L recurrent/metastatic PFS.",
  },
  {
    claim: "oes-eso-os",
    pmid: "33729467",
    audit: "bet4-fresh-100",
    reason: "Squamous-cell neoadjuvant paclitaxel-cisplatin +/- RT (1-yr OS); does not test FLOT vs CROSS in adenocarcinoma.",
  },
  {
    claim: "oes-key-sq-pfs",
    pmid: "38716626",
    audit: "bet4-fresh-100",
    reason: "CheckMate 648 chemo-free nivo+ipi arm replaces chemo while matching nivo+chemo arm significantly agrees.",
  },
  {
    claim: "ovrec-aurelia-pfs",
    pmid: "29242937",
    audit: "bet4-fresh-100",
    reason: "Pazopanib (multikinase VEGFR/PDGFR/c-KIT TKI) is a different pharmacologic class from anti-VEGF mAb bevacizumab.",
  },
  {
    claim: "ovrec-aurelia-pfs",
    pmid: "35902297",
    audit: "bet4-fresh-100",
    reason: "TAPAZ tests pazopanib (multikinase TKI) after bevacizumab relapse with reduced paclitaxel dose; different class.",
  },
  {
    claim: "panc-folfirinox-os",
    pmid: "25454414",
    audit: "bet4-fresh-100",
    reason: "FIRGEM alternates FOLFIRI.3 with gemcitabine (no oxaliplatin, control drug in experimental arm); does not test FOLFIRINOX.",
  },
  {
    claim: "sclc-imforte-os",
    pmid: "42424047",
    audit: "bet4-fresh-100",
    reason: "TREASURE adds consolidative thoracic radiotherapy, not lurbinectedin, to atezolizumab maintenance.",
  },
  {
    claim: "sts-lms-os",
    pmid: "32259228",
    audit: "bet4-fresh-100",
    reason: "ANNOUNCE tests olaratumab (anti-PDGFRa mAb), a different pharmacologic class from cytotoxic trabectedin.",
  },
  {
    claim: "sts-palette-pfs",
    pmid: "32179448",
    audit: "bet4-fresh-100",
    reason: "BERNIE adds anti-VEGF mAb bevacizumab to paediatric chemo vs adult multikinase TKI pazopanib monotherapy.",
  },
  {
    claim: "uro-ev-os",
    pmid: "39642775",
    audit: "bet4-fresh-100",
    reason: "KEYNOTE-361 tests pembrolizumab+chemo vs chemo with no enfortumab vedotin; different contrast from EV+pembro.",
  },
  {
    claim: "uro-niagara-os",
    pmid: "34051178",
    audit: "bet4-fresh-100",
    reason: "KEYNOTE-361 tests 1L metastatic/unresectable palliative therapy, not perioperative durvalumab around cystectomy.",
  },
];

export function exclusionKey(claimId: string, pmid: string): string {
  return `${claimId.trim()}::${pmid.trim()}`;
}

function normalizeTier(raw: string): RefutationTier | null {
  if (raw === "scoped" || raw === "insufficient" || raw === "indirect") return raw;
  return null;
}

export function buildRefutationPreviewPayload(
  records: RefutationSourceRecord[],
  opts?: {
    exclusions?: readonly Pick<AuditP1Exclusion, "claim" | "pmid">[];
    sourceFile?: string;
    generatedAt?: string;
  },
): RefutationPreviewPayload {
  const exclusionSet = new Set(
    (opts?.exclusions ?? REFUTATION_AUDIT_P1_EXCLUSIONS).map(e => exclusionKey(e.claim, e.pmid)),
  );

  const byClaim: Record<string, RefutationClaimPreview> = {};
  const tierCounts: Record<RefutationTier, number> = {
    scoped: 0,
    insufficient: 0,
    indirect: 0,
  };

  let totalSourceRows = 0;
  let excludedP1Count = 0;
  let totalRows = 0;

  const sortedRecords = [...records].sort((a, b) => a.claim.localeCompare(b.claim));

  for (const rec of sortedRecords) {
    const claimId = rec.claim?.trim();
    if (!claimId) continue;
    const rawRows = rec.challenge?.setAside ?? [];
    if (!rawRows.length) continue;

    const seenPmids = new Set<string>();
    const keptRows: RefutationPreviewRow[] = [];

    for (const row of rawRows) {
      totalSourceRows++;
      const pmid = String(row.pmid ?? "").trim();
      const gap = String(row.gap ?? "").trim();
      const tier = normalizeTier(String(row.tier ?? "").trim());
      if (!pmid || !gap || !tier) continue;

      if (exclusionSet.has(exclusionKey(claimId, pmid))) {
        excludedP1Count++;
        continue;
      }

      if (seenPmids.has(pmid)) continue;
      seenPmids.add(pmid);

      keptRows.push({ pmid, tier, gap });
      tierCounts[tier]++;
      totalRows++;
    }

    if (keptRows.length > 0) {
      keptRows.sort((a, b) => a.pmid.localeCompare(b.pmid));
      byClaim[claimId] = {
        negation: String(rec.challenge?.negation ?? "").trim(),
        rows: keptRows,
      };
    }
  }

  return {
    version: 1,
    generatedAt: opts?.generatedAt ?? new Date().toISOString(),
    sourceFile: opts?.sourceFile ?? "proposals.r3.trimmed.json",
    auditSummary: {
      auditRound: "Bet 4 fresh audit (2026-12-24)",
      seriousCount: 33,
      sampleSize: 100,
      p1RateLabel: "33.0% P1",
    },
    totalSourceRows,
    excludedP1Count,
    totalRows,
    claimCount: Object.keys(byClaim).length,
    tierCounts,
    byClaim,
  };
}

function main() {
  const defaultInput = resolve(homedir(), "onco-evals/refutation-search/proposals.r3.trimmed.json");
  const defaultOut = resolve("packages/convex-explorer/public/data/refutation-preview.json");

  const inputPath = resolve(arg("input", defaultInput));
  const outPath = resolve(arg("out", defaultOut));

  const records = JSON.parse(readFileSync(inputPath, "utf8")) as RefutationSourceRecord[];
  const payload = buildRefutationPreviewPayload(records, {
    sourceFile: inputPath.split("/").pop() ?? "proposals.r3.trimmed.json",
  });

  mkdirSync(dirname(outPath), { recursive: true });
  const raw = JSON.stringify(payload);
  writeFileSync(outPath, raw);
  const gz = gzipSync(raw);

  console.log(
    `[refutation-preview] wrote ${outPath}: ${payload.totalRows} rows across ${payload.claimCount} claims ` +
      `(source=${payload.totalSourceRows}, excludedP1=${payload.excludedP1Count}, ` +
      `tiers=${JSON.stringify(payload.tierCounts)}, raw=${(raw.length / 1024).toFixed(1)} KB, ` +
      `gzip=${(gz.length / 1024).toFixed(1)} KB)`,
  );
}

const isMain = process.argv[1]?.endsWith("build-refutation-preview.ts");
if (isMain) {
  main();
}
