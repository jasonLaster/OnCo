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

  it("Change 1: ASCENT-03 sacituzumab first-line names progression and states Survival: not known", () => {
    const { opt } = findOpt("metastatic-tnbc-sequencing-decision", "mtnbc-first-sg");
    expect(opt.benefitVerdict).toBe("supported");
    expect(opt.outcomeLabel).toContain("Delays progression");
    expect(opt.outcomeLabel).toContain("Survival: not known");
    expect(opt.outcomeGrades.progression.tier).toBe("moderate");
    expect(opt.outcomeGrades.survival.status).toBe("not-known");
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

  it("Change 3: classifies all 7 note types deterministically and keeps Case 12 uncertain while unblocking Cases 1-5", () => {
    const hk = classifyNote({
      id: "panc-cycle-length",
      kind: "undercutting",
      status: "open",
      statement: "The card headline gives six cycles without naming a regimen.",
    });
    expect(hk.type).toBe("onco-housekeeping");
    expect(hk.blocksWhenOpen).toBe("never");

    const dnt = classifyNote({
      id: "kn522-pcr-no-os",
      kind: "undermining",
      status: "open",
      statement: "The overall survival report gives no figure for the complete-response group.",
    });
    expect(dnt.type).toBe("decision-not-tested");
    expect(dnt.blocksWhenOpen).toBe("always");

    const surv = classifyNote(
      {
        id: "mtnbc-ascent-03-pfs-survival-limit",
        kind: "undermining",
        status: "open",
        statement: "Progression-free survival alone does not establish that people live longer.",
      },
      { id: "mtnbc-ascent-03-pfs", kind: "effect", outcome: { endpoint: "progression-free-survival" } },
    );
    expect(surv.type).toBe("survival-not-shown");
    expect(surv.lowersTargetGrade).toBe(false);
    expect(surv.blocksWhenOpen).toBe("never");

    // Case 12 stays uncertain
    const case12 = findOpt("tnbc-residual-adjuvant-decision", "opt-tnbc-pcr-continue-adjuvant-pembrolizumab").opt;
    expect(case12.benefitVerdict).toBe("uncertain");
    expect(case12.blockingDefeaters).toContain("kn522-pcr-no-os");

    // Case 11 (cll-ibrutinib-continuous) stays uncertain because its survival claim is an untested 3-year percentage pair
    const cllOsGrade = gradeClaim(g, "cll-cll17-vo-os");
    expect(cllOsGrade.tier).toBe("low");
    const case11 = findOpt("cll-treatment-decision", "cll-ibrutinib-continuous").opt;
    expect(case11.benefitVerdict).toBe("uncertain");
    expect(case11.harmUncertain).toBe(true);

    // Cases 1-5 are supported
    expect(findOpt("metastatic-her2-decision", "mher2-thp").opt.benefitVerdict).toBe("supported");
    expect(findOpt("nsclc-resected-adjuvant-decision", "opt-nsclc-osimertinib").opt.benefitVerdict).toBe("supported");
    expect(findOpt("gyn-cervical-decision", "gyn-a18").opt.benefitVerdict).toBe("supported");
    expect(findOpt("pancreatic-first-decision", "panc-postop-gemcap").opt.benefitVerdict).toBe("supported");
    expect(findOpt("metastatic-tnbc-sequencing-decision", "mtnbc-first-sg").opt.benefitVerdict).toBe("supported");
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
