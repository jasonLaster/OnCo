/**
 * Build a compact static JSON index of refutation-search candidate rows for the OnCo Explorer (`/claims`).
 *
 * Policy invariants:
 *   - Display & feedback only: never alters claim verdicts, grades, or filter counts.
 *   - Strictly excludes every row judged Serious (P1) in Audits 1–3.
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
  audit: "audit-1" | "audit-2" | "audit-3";
  reason: string;
};

/**
 * Every Serious (P1) row judged wrong across Audits 1–3 (`~/onco-evals/refutation-search/audit/AUDIT*.md`).
 * Audit 1 (2/58) and Audit 2 (6/60) were already dropped before r3, and Audit 3 (5/60 = 8.3% P1)
 * are still present in `proposals.r3.trimmed.json`. All 13 are listed here so no re-run can ever emit them.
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
      auditRound: "Audit 3 (BAR-3)",
      seriousCount: 5,
      sampleSize: 60,
      p1RateLabel: "8.3% P1",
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
