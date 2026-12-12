import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { REGULATORY_RECORDS } from "@/data/reasoning/regulatory";
import { graph as corpus } from "@/lib/graph";
import { evaluateDecision } from "./decision";
import type { Situation } from "./situation";

// Wave 11D red-team repairs across Slices 29 to 33 (head and neck, endometrial and cervical, gastric, liver, biliary)
// and the glioblastoma Karnofsky and age labels. Each test names the defect it closes.
const g = argumentGraph();
const model = (id: string) => decisionModels.find(m => m.id === id)!;
const option = (modelId: string, optionId: string) => model(modelId).options.find(o => o.id === optionId)!;
const cited = (modelId: string, optionId: string) => {
  const o = option(modelId, optionId);
  return { for: o.argumentsFor.map(a => a.claim), against: o.argumentsAgainst.map(a => a.claim) };
};
const defeaterIds = (claim: string) => [...g.defeatersOn(claim)].map(d => d.id);
const gaps = (prefix: string) => g.citeClosure().filter(r => r.claim.startsWith(prefix));
const directions = (claim: string) => (g.claims.get(claim)?.evidence ?? []).map(e => `${e.direction}:${e.result ?? "quote"}`);

describe("Wave 11D: head and neck", () => {
  const tool = "hnscc-treatment-decision";
  const surgery: Situation = { cancer: "head-and-neck", phase: ["neoadjuvant"], hnsccPathway: ["surgery-based"] };

  it("offers perioperative pembrolizumab only with a combined positive score of 1 or more", () => {
    const find = (s: Situation) => evaluateDecision(g, model(tool), s).find(o => o.id === "hn-perioperative-pembrolizumab")!;
    expect(find({ ...surgery, hnsccCps: ["1-to-9"] }).applies).toBe(true);
    expect(find({ ...surgery, hnsccCps: ["below-1"] }).applies).toBe(false);
    expect(find(surgery)).toMatchObject({ eligibility: "undetermined", missingDimensions: ["hnsccCps"] });
    expect(cited(tool, "hn-perioperative-pembrolizumab").for).toEqual(expect.arrayContaining(["hn-fda-perioperative-cps1", "hn-eu-label-perioperative"]));
  });

  it("puts the interim-analysis caveat on all three KEYNOTE-689 claims and leaves the score-below-1 doubt open", () => {
    for (const claim of ["hn-k689-cps10", "hn-k689-cps1", "hn-k689-total"]) {
      expect(defeaterIds(claim).some(id => id.startsWith("hn-k689-interim")), claim).toBe(true);
    }
    expect(g.defeatersOn("hn-k689-total").find(d => d.id === "hn-k689-cps0")?.status).toBe("open");
  });

  it("does not cite one survival claim on both sides of the post-platinum pembrolizumab option", () => {
    const { for: pro, against } = cited(tool, "hn-pembrolizumab-after-platinum");
    expect(pro.filter(c => against.includes(c))).toEqual([]);
    expect(defeaterIds("hn-k040-os")).toContain("hn-k040-nominal");
  });

  it("describes the five-year all-participant result in numbers and not as similar", () => {
    expect(g.claims.get("hn-k048-mono-total")!.statement).not.toMatch(/\bsimilar\b/i);
    expect(defeaterIds("hn-k048-mono-total")).toContain("hn-k048-total-similar");
  });

  it("closes every null stratum under the KEYNOTE-048 and CheckMate 141 survival claims", () => {
    expect(gaps("hn-")).toEqual([]);
    expect(directions("hn-k048-mono-total")).toEqual(expect.arrayContaining(["disputes:hn-k048-mono-os-cps0", "disputes:hn-k048-mono-os-cps119"]));
  });

  it("names the pending perioperative survival result with the registry id", () => {
    const claim = g.claims.get("hn-no-perioperative-os")!;
    expect(claim.searches?.flatMap(s => s.ongoingTrials ?? [])).toEqual(["NCT03765918"]);
  });

  it("splits first-line pembrolizumab between the US label, the EU authorisation and NICE", () => {
    expect(cited(tool, "hn-pembrolizumab-chemotherapy").against).toEqual(expect.arrayContaining(["hn-eu-label-first-line", "hn-nice-ta661"]));
    expect(cited(tool, "hn-pembrolizumab-alone").for).toEqual(expect.arrayContaining(["hn-us-label-first-line", "hn-nice-ta661"]));
  });
});

describe("Wave 11D: endometrial and cervical", () => {
  const tool = "gyn-endometrial-decision";

  it("shows the proficient repair stratum against the pooled RUBY survival estimate", () => {
    expect(directions("gyn-ruby-os")).toContain("disputes:gyn-ruby-p-os");
    expect(gaps("gyn-")).toEqual([]);
  });

  it("argues the proficient repair RUBY option from the label's proficient stratum, not the pooled progression estimate", () => {
    const { for: pro } = cited(tool, "gyn-ruby-p");
    expect(pro).toContain("gyn-ruby-p-label");
    expect(pro).not.toContain("gyn-ruby-pfs");
  });

  it("carries pending survival on NRG-GY018 and DUO-E with the registry ids", () => {
    const ids = (claim: string) => g.claims.get(claim)!.searches?.flatMap(s => s.ongoingTrials ?? []);
    expect(ids("gyn-gy018-os-pending")).toEqual(["NCT03914612"]);
    expect(ids("gyn-duo-os-pending")).toEqual(["NCT04269200"]);
    expect(defeaterIds("gyn-gy018-p-pfs")).toContain("gyn-gy018-os-p");
    expect(defeaterIds("gyn-gy018-d-pfs")).toContain("gyn-gy018-os-d");
    for (const id of ["gyn-gy018-d", "gyn-gy018-p"]) expect(option(tool, id).uncertainties).toContain("gyn-gy018-os-pending");
    for (const id of ["gyn-duo-d", "gyn-duo-p", "gyn-ola-d", "gyn-ola-p"]) expect(option(tool, id).uncertainties).toContain("gyn-duo-os-pending");
    expect(g.results.get("gyn-duo-os")?.result).toMatchObject({ maturity: { final: false } });
  });

  it("surfaces the shared-control caveat on the exploratory olaparib subgroup claims", () => {
    expect(defeaterIds("gyn-duo-ola-d-pfs")).toContain("gyn-duo-control-d");
    expect(defeaterIds("gyn-duo-ola-p-pfs")).toContain("gyn-duo-control-p");
    expect(cited(tool, "gyn-ola-d").for).toContain("gyn-duo-ola-d-pfs");
  });

  it("separates the US and EU labels for durvalumab and lenvatinib with pembrolizumab", () => {
    expect(cited(tool, "gyn-duo-p").against).toContain("gyn-us-label-duo");
    expect(cited(tool, "gyn-duo-d").for).toEqual(expect.arrayContaining(["gyn-us-label-duo", "gyn-eu-label-duo"]));
    expect(cited(tool, "gyn-ola-p").for).toContain("gyn-eu-label-duo");
    expect(cited(tool, "gyn-lenvatinib-pembrolizumab").for).toEqual(expect.arrayContaining(["gyn-us-label-k775", "gyn-eu-label-k775"]));
  });

  it("offers a labelled second-line option for deficient repair disease", () => {
    const find = (s: Situation) => evaluateDecision(g, model(tool), s).find(o => o.id === "gyn-dostarlimab-later")!;
    const later: Situation = {
      cancer: "advanced-recurrent-endometrial-cancer", phase: ["metastatic-later-line"],
      endometrialHistory: ["progression-after-platinum-no-prior-pd-or-vegf"],
    };
    expect(find({ ...later, mismatchRepair: ["deficient"] }).applies).toBe(true);
    expect(find({ ...later, mismatchRepair: ["proficient"] }).applies).toBe(false);
  });

  it("sets the CALLA result and the label stage against KEYNOTE-A18", () => {
    expect(g.defeatersOn("gyn-a18-pfs").find(d => d.id === "gyn-a18-calla")?.kind).toBe("rebutting");
    expect(defeaterIds("gyn-a18-os")).toContain("gyn-a18-label-stage");
    expect(cited("gyn-cervical-decision", "gyn-a18").against).toContain("gyn-label-a18-stage");
  });
});

describe("Wave 11D: gastric and junction", () => {
  const tool = "gastric-gej-treatment-decision";

  it("closes the score-below-1 stratum under the KEYNOTE-811 survival claim", () => {
    expect(directions("gge-k811-os")).toContain("disputes:gge-k811-low-os");
    expect(gaps("gge-")).toEqual([]);
  });

  it("keeps the single-arm pathological response rates as standing caveats", () => {
    for (const [claim, defeater] of [["gge-neo-pcr", "gge-neo-single-arm"], ["gge-inf-pcr", "gge-inf-single-arm"]]) {
      expect(g.defeatersOn(claim).find(d => d.id === defeater)?.status, claim).toBe("residual");
    }
  });

  it("states the US, EU and NICE nivolumab thresholds and the label's score-below-1 estimates", () => {
    const { for: pro, against } = cited(tool, "gge-nivolumab");
    expect(pro).toContain("gge-us-label-nivolumab");
    expect(against).toEqual(expect.arrayContaining(["gge-eu-label-nivolumab", "gge-nice-ta857", "gge-cm-cps0-label"]));
    expect(cited(tool, "gge-pembrolizumab").against).toContain("gge-k859-cps0-label");
    expect(defeaterIds("gge-cm-all-os")).toContain("gge-cm-cps0");
    expect(defeaterIds("gge-k859-os")).toContain("gge-k859-cps0");
  });
});

describe("Wave 11D: hepatocellular carcinoma", () => {
  const tool = "hcc-treatment-decision";

  it("argues against adjuvant atezolizumab with bevacizumab after the IMbrave050 reversal", () => {
    const { for: pro, against } = cited(tool, "hcc-adjuvant-atezo-bev");
    expect(pro).toEqual([]);
    expect(against).toEqual(expect.arrayContaining(["hcc-im050-rfs", "hcc-im050-os", "hcc-im050-safety", "hcc-us-label-atezo-bev"]));
    expect(option(tool, "hcc-surveillance").conflictsWith).toContain("hcc-adjuvant-atezo-bev");
  });

  it("notes the main portal vein exclusion beside REFLECT's for both HIMALAYA regimens", () => {
    expect(defeaterIds("hcc-stride-os")).toContain("hcc-himalaya-portal-stride");
    expect(defeaterIds("hcc-durva-os")).toContain("hcc-himalaya-portal-durva");
    expect(defeaterIds("hcc-reflect-os")).toContain("hcc-reflect-scope");
  });

  it("flags that the sorafenib-controlled trials had no untreated anchor", () => {
    expect(defeaterIds("hcc-reflect-os")).toContain("hcc-reflect-anchor");
    expect(defeaterIds("hcc-durva-os")).toContain("hcc-durva-anchor");
  });
});

describe("Wave 11D: biliary tract", () => {
  const tool = "biliary-tract-treatment-decision";

  it("extends the pre-immunotherapy caveat from ABC-06 to the targeted-therapy trials", () => {
    expect(defeaterIds("btc-abc06-os")).toContain("btc-folfox-after-io");
    for (const [claim, defeater] of [
      ["btc-claridhy-os", "btc-claridhy-os-pre-io"], ["btc-claridhy-pfs", "btc-claridhy-pfs-pre-io"],
      ["btc-fight-orr", "btc-fight-pre-io"], ["btc-herizon-high-orr", "btc-herizon-pre-io"],
    ]) expect(defeaterIds(claim), claim).toContain(defeater);
  });

  it("states that the pemigatinib and zanidatamab approvals are accelerated", () => {
    expect(cited(tool, "btc-pemigatinib").against).toContain("btc-us-label-pemigatinib");
    expect(cited(tool, "btc-zanidatamab").against).toContain("btc-us-label-zanidatamab");
    for (const id of ["btc-us-label-pemigatinib", "btc-us-label-zanidatamab"]) {
      expect(g.claims.get(id)!.evidence![0].quote!.text).toMatch(/accelerated approval based on overall response rate and duration of response/);
    }
  });
});

describe("Wave 11D: glioblastoma", () => {
  it("prints the Karnofsky and age limits from the trials that set them", () => {
    const ef = g.claims.get("gbm-ef-eligibility")!;
    expect(ef.evidence![0].quote).toMatchObject({ url: "https://clinicaltrials.gov/study/NCT00916409", text: expect.stringContaining("Karnofsky scale ≥ 70") });
    const ceteg = g.claims.get("gbm-ceteg-eligibility")!;
    expect(ceteg.evidence![0].quote).toMatchObject({ url: "https://pubmed.ncbi.nlm.nih.gov/30782343/", text: expect.stringContaining("aged 18-70 years") });
    expect(cited("glioblastoma-1l-decision", "fields").for).toContain("gbm-ef-eligibility");
    expect(cited("glioblastoma-1l-decision", "lomustine").for).toContain("gbm-ceteg-eligibility");
  });

  it("leaves no uncited null stratum under the Stupp claim", () => {
    expect(gaps("gbm-stupp")).toEqual([]);
    expect(directions("gbm-stupp")).toContain("disputes:gbm-hegi-u");
  });
});

describe("Wave 11D: regulatory chain and trial backlinks", () => {
  const byId = new Map(REGULATORY_RECORDS.map(r => [r.id, r]));

  it("holds the new US, EU and NICE records with the dates their sources print", () => {
    const expected: [string, string, string | undefined][] = [
      ["fda-keytruda-hnscc-perioperative-2025-06-12", "FDA", "2025-06-12"], ["nice-ta661-2020-11-25", "NICE", "2020-11-25"],
      ["nice-ta857-2023-01-11", "NICE", "2023-01-11"], ["fda-opdivo-label-2026-08-12", "FDA", "2026-08-12"],
      ["fda-imfinzi-label-2026-11-13", "FDA", "2026-11-13"], ["fda-jemperli-label-2026-10-19", "FDA", "2026-10-19"],
      ["fda-tecentriq-label-2026-11-13", "FDA", "2026-11-13"], ["fda-ziihera-label-2026-08-24", "FDA", "2026-08-24"],
      ["fda-pemazyre-label-2026-06-09", "FDA", "2026-06-09"], ["ema-keytruda-epar", "EMA", "2021-11-15"],
      ["ema-opdivo-epar", "EMA", "2021-10-19"], ["ema-imfinzi-epar", "EMA", "2024-07-26"], ["ema-jemperli-epar", "EMA", undefined],
    ];
    for (const [id, authority, date] of expected) {
      expect(byId.get(id)?.authority, id).toBe(authority);
      expect(byId.get(id)?.effectiveDate, id).toBe(date);
    }
    for (const id of ["ema-keytruda-epar", "ema-opdivo-epar", "ema-imfinzi-epar", "ema-jemperli-epar"]) expect(byId.get(id)!.note, id).toBeTruthy();
  });

  it("links each trial to the report it is known by", () => {
    const expected: Record<string, string[]> = {
      "keynote-048": ["paper-keynote-048-lancet-2019"], "keynote-689": ["paper-keynote-689-nejm-2025"],
      extreme: ["paper-extreme-vermorken-nejm-2008"], "checkmate-141": ["paper-checkmate-141-ferris-nejm-2016"],
      "rtog-1016": ["paper-rtog-1016-lancet-2019"], "de-escalate": ["paper-de-escalate-lancet-2019"],
      "checkmate-649": ["paper-checkmate-649-lancet-2021"], "keynote-859": ["paper-keynote-859-lancet-oncol-2023"],
      matterhorn: ["paper-matterhorn-nejm-2025"], "spotlight-glow": ["paper-spotlight-lancet-2023", "paper-glow-zolbetuximab-nat-med-2023"],
    };
    for (const [trial, papers] of Object.entries(expected)) {
      const entity = corpus().get(trial);
      expect(entity?.kind, trial).toBe("trial");
      expect((entity as { keyPapers: string[] }).keyPapers, trial).toEqual(expect.arrayContaining(papers));
      for (const paper of papers) expect(corpus().get(paper)?.kind, paper).toBe("paper");
    }
  });
});
