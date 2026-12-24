import { describe, expect, it } from "vitest";
import {
  buildRefutationPreviewPayload,
  REFUTATION_AUDIT_P1_EXCLUSIONS,
  type RefutationSourceRecord,
} from "./build-refutation-preview";

describe("buildRefutationPreviewPayload", () => {
  it("strictly excludes Audits 1–3 and Bet 4 serious (P1) rows and drops empty claims", () => {
    const fixture: RefutationSourceRecord[] = [
      {
        claim: "npc-gem2012-os-hr",
        challenge: {
          negation: "Gemcitabine + cisplatin does not improve OS.",
          setAside: [
            {
              pmid: "32615984", // Audit 3 serious P1 (row 45)
              tier: "scoped",
              gap: "Regimen not specified. Reported: HR 1.02",
            },
            {
              pmid: "36176397", // Audit 2 serious P1 (row 34)
              tier: "scoped",
              gap: "Pools GEM trial.",
            },
            {
              pmid: "99999901", // Surviving row
              tier: "insufficient",
              gap: "Small retrospective cohort. Reported: HR 0.98 (95% CI 0.70–1.38)",
            },
          ],
        },
      },
      {
        claim: "siii-dose-os",
        challenge: {
          negation: "74 Gy does not worsen OS vs 60 Gy.",
          setAside: [
            {
              pmid: "43112959", // Audit 3 serious P1 (row 56) — only row on this claim
              tier: "scoped",
              gap: "Stage IV oligometastatic 70 vs 50 Gy.",
            },
          ],
        },
      },
      {
        claim: "all-e1910-rfs",
        challenge: {
          negation: "Blinatumomab + consolidation chemotherapy does not improve RFS.",
          setAside: [
            {
              pmid: "33651090", // Bet 4 fresh audit serious P1 (B4-017) — only row on this claim
              tier: "scoped",
              gap: "Paediatric first relapse substituting blinatumomab for chemotherapy.",
            },
          ],
        },
      },
      {
        claim: "mhrpos-switch-pfs",
        challenge: {
          negation: "Abemaciclib + fulvestrant does not improve PFS.",
          setAside: [
            {
              pmid: "38513188",
              tier: "scoped",
              gap: "Different drug of the class (palbociclib). Reported: HR 1.11",
            },
            {
              pmid: "38513188", // Duplicate PMID on same claim should be deduped
              tier: "scoped",
              gap: "Duplicate row",
            },
            {
              pmid: "40294349",
              tier: "indirect",
              gap: "Different comparator arm. Reported: median PFS 5.1 vs 4.9 mo",
            },
          ],
        },
      },
    ];

    const payload = buildRefutationPreviewPayload(fixture, {
      generatedAt: "2026-12-23T00:00:00.000Z",
    });

    expect(payload.totalSourceRows).toBe(8);
    expect(payload.excludedP1Count).toBe(4);
    expect(payload.totalRows).toBe(3);
    expect(payload.claimCount).toBe(2);
    expect(payload.tierCounts).toEqual({ scoped: 1, insufficient: 1, indirect: 1 });

    // Claims whose only rows were audit-rejected must not appear in byClaim
    expect(payload.byClaim["siii-dose-os"]).toBeUndefined();
    expect(payload.byClaim["all-e1910-rfs"]).toBeUndefined();

    // Audit-rejected PMIDs must never appear under npc-gem2012-os-hr
    expect(payload.byClaim["npc-gem2012-os-hr"]?.rows.map(r => r.pmid)).toEqual(["99999901"]);

    // Surviving rows sorted deterministically by PMID and deduped
    expect(payload.byClaim["mhrpos-switch-pfs"]?.rows.map(r => r.pmid)).toEqual(["38513188", "40294349"]);
    expect(payload.auditSummary.auditRound).toBe("Bet 4 fresh audit (2026-12-24)");
    expect(payload.auditSummary.seriousCount).toBe(33);
    expect(payload.auditSummary.sampleSize).toBe(100);
    expect(payload.auditSummary.p1RateLabel).toBe("33.0% P1");
  });

  it("covers all 46 Audits 1–3 and Bet 4 serious P1 exclusions", () => {
    expect(REFUTATION_AUDIT_P1_EXCLUSIONS).toHaveLength(46);
    const audit3 = REFUTATION_AUDIT_P1_EXCLUSIONS.filter(e => e.audit === "audit-3");
    const bet4 = REFUTATION_AUDIT_P1_EXCLUSIONS.filter(e => e.audit === "bet4-fresh-100");
    expect(audit3).toHaveLength(5);
    expect(bet4).toHaveLength(33);
  });
});
