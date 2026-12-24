import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning/index";
import { classifyNote, compareOptions, gradeClaim } from "./reasoner";
import { compareOptionsForBoard } from "./tumor-board";

describe("Discounting Fix Release 1 (all 4 changes together)", () => {
  const g = argumentGraph();
  const findOpt = (decisionId: string, optionId: string) => {
    const model = decisionModels.find(m => m.id === decisionId);
    if (!model) throw new Error(`Missing model ${decisionId}`);
    const cmp = compareOptions(g, model, model.situation);
    const opt = cmp.options.find(o => o.id === optionId);
    if (!opt) throw new Error(`Missing option ${decisionId}/${optionId}`);
    return { model, cmp, opt };
  };

  it("Change 1: ARIEL4 rucaparib is blocked by survival guard and cannot be supported", () => {
    const { opt } = findOpt("ovarian-recurrent-decision", "ovrec-rucaparib-brca-relapse");
    expect(opt.survivalGuard.triggered).toBe(true);
    expect(opt.benefitVerdict).toBe("not-supported");
    expect(opt.outcomeLabel).toBe("Not supported: survival was shorter");
    expect(opt.outcomeGrades.survival.status).toBe("worse");
    expect(opt.outcomeGrades.progression.status).toBe("benefit");
    expect(opt.outcomeGrades.progression.tier).toBe("high");
  });

  it("Narrow rollback: all 12 AUDIT-R1 flagged options and cll-ibrutinib-continuous are held out of supported", () => {
    const heldOptions: Array<[string, string]> = [
      ["cll-treatment-decision", "cll-ibrutinib-continuous"],
      ["cll-treatment-decision", "cll-ibrutinib-relapsed"],
      ["kaposi-sarcoma-decision", "ks-art-liposomal-daunorubicin"],
      ["pcnsl-treatment-decision", "pcnsl-other-asct"],
      ["pcnsl-treatment-decision", "pcnsl-wbrt"],
      ["kaposi-sarcoma-decision", "ks-art-pld"],
      ["thyroid-treatment-decision", "thy-lenvatinib"],
      ["testicular-gct-decision", "tgct-bep-three-cycles"],
      ["testicular-gct-decision", "tgct-carboplatin-seminoma"],
      ["thyroid-treatment-decision", "thy-no-radioiodine"],
      ["metastatic-hrpos-sequencing-decision", "mhrpos-postmonarch-after-abemaciclib"],
      ["kaposi-sarcoma-decision", "ks-art-immediate-etoposide"],
      ["pleural-mesothelioma-decision", "meso-atezo-epi"],
    ];
    for (const [decId, optId] of heldOptions) {
      const { opt } = findOpt(decId, optId);
      expect(opt.benefitVerdict, `${decId}/${optId} should not be supported`).not.toBe("supported");
    }
  });

  it("Change 2: agreeing same-trial subgroups do not charge inconsistency and remain visible in ledger", () => {
    const thpOs = gradeClaim(g, "mher2-thp-os");
    const thpPfs = gradeClaim(g, "mher2-thp-pfs");
    const adauraOs = gradeClaim(g, "nsclc-osimertinib-os-egfr");
    expect(thpOs.tier).toBe("high");
    expect(thpPfs.tier).toBe("high");
    expect(adauraOs.tier).toBe("moderate");
    expect(thpOs.ledger.some(e => e.domain === "note" && e.steps === 0 && e.keys.some(k => k.endsWith("/agreeing-subgroup")))).toBe(true);
    // Opposing subgroup (ToGA HER2-low HR 1.07) still charges inconsistency under Neon's stricter rule
    const togaOs = gradeClaim(g, "gge-toga-os");
    expect(togaOs.ledger.some(e => e.domain === "inconsistency" && e.steps === 1)).toBe(true);
  });

  it("Narrow rollback: all open notes block and lower grades while preserving classification metadata", () => {
    const hk = classifyNote({
      id: "panc-cycle-length",
      kind: "undercutting",
      status: "open",
      statement: "The card headline gives six cycles without naming a regimen.",
    });
    expect(hk.type).toBe("onco-housekeeping");
    expect(hk.blocksWhenOpen).toBe("always");
    expect(hk.lowersTargetGrade).toBe(true);

    const dnt = classifyNote({
      id: "kn522-pcr-no-os",
      kind: "undermining",
      status: "open",
      statement: "The overall survival report gives no figure for the complete-response group.",
    });
    expect(dnt.type).toBe("decision-not-tested");
    expect(dnt.blocksWhenOpen).toBe("always");

    // Case 12 stays uncertain
    const case12 = findOpt("tnbc-residual-adjuvant-decision", "opt-tnbc-pcr-continue-adjuvant-pembrolizumab").opt;
    expect(case12.benefitVerdict).toBe("uncertain");
    expect(case12.blockingDefeaters).toContain("kn522-pcr-no-os");

    // Case 11 (cll-ibrutinib-continuous) stays uncertain
    const cllOsGrade = gradeClaim(g, "cll-cll17-vo-os");
    expect(cllOsGrade.tier).toBe("low");
    const case11 = findOpt("cll-treatment-decision", "cll-ibrutinib-continuous").opt;
    expect(case11.benefitVerdict).toBe("uncertain");
    expect(case11.harmUncertain).toBe(true);
  });

  it("Change 4: zero ungraded-vs-ungraded contested options and zero board-vs-core verdict divergences", () => {
    const SUBSTANTIVE = new Set(["supported", "uncertain", "contested", "not-supported"]);
    let ungradedContested = 0;
    let boardDiffs = 0;
    let supportedWorseSurvival = 0;
    for (const model of decisionModels) {
      const core = compareOptions(g, model, model.situation);
      const board = compareOptionsForBoard(g, model, model.situation);
      for (const o of core.options) {
        if (o.benefitVerdict === "contested" && o.strongestFor === "untested" && o.strongestAgainst === "untested") {
          ungradedContested++;
        }
        if (o.benefitVerdict === "supported" && o.survivalGuard.triggered) {
          supportedWorseSurvival++;
        }
        const bo = board.options.find(x => x.id === o.id)!;
        if (SUBSTANTIVE.has(o.verdict) && SUBSTANTIVE.has(bo.verdict) && o.verdict !== bo.verdict) {
          boardDiffs++;
        }
      }
    }
    expect(ungradedContested).toBe(0);
    expect(boardDiffs).toBe(0);
    expect(supportedWorseSurvival).toBe(0);
  });
});
