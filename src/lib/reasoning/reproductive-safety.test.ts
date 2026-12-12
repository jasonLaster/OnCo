import { describe, expect, it } from "vitest";
import { decisionModels } from "@/data/reasoning";
import { optionDrugs } from "./patient-safety";
import {
  DAILYMED_SETIDS, EMBRYO_FETAL_TOXIC, FERTILITY_IMPAIRING, FETAL_HARM_TEXT, PREGNANCY_CONTRAINDICATED, PREGNANCY_CONTRAINDICATION_TEXT,
  cyp2d6Alerts, fertilityCounselling, pregnancyAlerts, reproductiveSafetyFindings,
} from "./reproductive-safety";
import { DIMENSIONS, DIMENSION_META, type Situation } from "./situation";

const option = (id: string) => {
  const found = decisionModels.flatMap(m => m.options).filter(o => o.id === id);
  if (found.length !== 1) throw new Error(`Expected one option ${id}, found ${found.length}`);
  return found[0];
};
const P = (s: Partial<Situation>): Partial<Situation> => s;

describe("the patient facts it reads", () => {
  it("are typed, scoped to every cancer and reserved until a gate reads them on the board", () => {
    expect(DIMENSIONS.pregnancyStatus).toEqual(["not-pregnant", "pregnant"]);
    expect(DIMENSIONS.cyp2d6Comedication).toEqual(["none", "weak-inhibitor", "moderate-inhibitor", "strong-inhibitor"]);
    for (const d of ["pregnancyStatus", "cyp2d6Comedication", "fertilityGoal"] as const) expect(DIMENSION_META[d].cancers).toBe("all");
    for (const d of ["pregnancyStatus", "cyp2d6Comedication"] as const) expect(DIMENSION_META[d].reservedReason).toMatch(/reproductive-safety\.ts/);
  });
});

describe("the label lists", () => {
  it("name the label read for every drug, and quote it", () => {
    const listed = new Set([...EMBRYO_FETAL_TOXIC, ...PREGNANCY_CONTRAINDICATED, ...Object.keys(FERTILITY_IMPAIRING)]);
    for (const d of listed) expect(DAILYMED_SETIDS[d], d).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    for (const d of EMBRYO_FETAL_TOXIC) expect(FETAL_HARM_TEXT[d], d).toMatch(/\b(?:can|may) cause fetal harm\b/);
    for (const d of PREGNANCY_CONTRAINDICATED) {
      expect(EMBRYO_FETAL_TOXIC, d).toContain(d);
      expect(PREGNANCY_CONTRAINDICATION_TEXT[d], d).toMatch(/pregnan/i);
    }
    for (const [d, text] of Object.entries(FERTILITY_IMPAIRING)) {
      expect(text, d).toMatch(/fertility|amenorrhea|azoospermia|aspermia|ovarian failure/i);
      // People, not only animals: the list is for treatment "likely to impair" fertility (NICE NG257 1.53.1).
      expect(text, d).not.toMatch(/^Based on (?:findings|studies) (?:in|from) animal/i);
    }
  });

  it("leaves out what the labels read do not say", () => {
    for (const d of ["dacarbazine", "erlotinib", "sotorasib", "dexamethasone", "prednisone"]) expect(EMBRYO_FETAL_TOXIC).not.toContain(d);
    expect(PREGNANCY_CONTRAINDICATED).not.toContain("tamoxifen");
  });
});

describe("pregnancyAlerts", () => {
  const pregnant = P({ pregnancyStatus: ["pregnant"] });

  it("contraindicates a drug the label contraindicates in pregnancy, and holds one that can harm a fetus", () => {
    expect(pregnancyAlerts(["daratumumab", "lenalidomide", "dexamethasone"], pregnant)).toMatchObject([
      { gate: "pregnancy-contraindicated", severity: "contraindicated", dimension: "pregnancyStatus", drugs: ["lenalidomide"] },
    ]);
    const tam = pregnancyAlerts(["tamoxifen", "goserelin"], pregnant);
    expect(tam).toMatchObject([{ gate: "pregnancy-fetal-harm", severity: "hold", drugs: ["tamoxifen"] }]);
    expect(tam[0].sources[0].text).toBe(FETAL_HARM_TEXT.tamoxifen);
    expect(tam[0].sources[0].url).toContain(DAILYMED_SETIDS.tamoxifen);
  });

  it("acts only when pregnancy is stated, and on nothing it has not read", () => {
    expect(pregnancyAlerts(["lenalidomide"], P({}))).toEqual([]);
    expect(pregnancyAlerts(["lenalidomide"], P({ pregnancyStatus: ["not-pregnant"] }))).toEqual([]);
    expect(pregnancyAlerts(["lenalidomide"], P({ pregnancyStatus: ["not-pregnant", "pregnant"] }))).toEqual([]);
    expect(pregnancyAlerts(["dacarbazine"], pregnant)).toEqual([]);
  });
});

describe("cyp2d6Alerts", () => {
  it("warns, never holds, on tamoxifen with a strong or moderate CYP2D6 inhibitor", () => {
    for (const v of ["strong-inhibitor", "moderate-inhibitor"] as const) {
      const [a, ...rest] = cyp2d6Alerts(["tamoxifen"], P({ cyp2d6Comedication: [v] }));
      expect(rest).toEqual([]);
      expect(a).toMatchObject({ gate: "cyp2d6-tamoxifen", severity: "warning", dimension: "cyp2d6Comedication", values: [v], drugs: ["tamoxifen"] });
      expect(a.basis).toMatch(/not well established/);
      expect(a.sources.map(s => s.url)).toContain("https://doi.org/10.1002/cpt.1007");
    }
  });

  it("is silent for a weak inhibitor, none, an unsettled fact, or another drug", () => {
    expect(cyp2d6Alerts(["tamoxifen"], P({ cyp2d6Comedication: ["weak-inhibitor"] }))).toEqual([]);
    expect(cyp2d6Alerts(["tamoxifen"], P({ cyp2d6Comedication: ["none"] }))).toEqual([]);
    expect(cyp2d6Alerts(["tamoxifen"], P({ cyp2d6Comedication: ["strong-inhibitor", "none"] }))).toEqual([]);
    expect(cyp2d6Alerts(["letrozole"], P({ cyp2d6Comedication: ["strong-inhibitor"] }))).toEqual([]);
  });
});

describe("fertilityCounselling", () => {
  it("prompts a discussion whatever the cancer, a referral once a goal is stated, and nothing once it does not apply", () => {
    expect(fertilityCounselling(["cyclophosphamide"], P({}))).toMatchObject({ kind: "fertility-counselling", urgency: "discuss", drugs: ["cyclophosphamide"] });
    expect(fertilityCounselling(["cyclophosphamide"], P({ fertilityGoal: ["future-pregnancy"] }))?.urgency).toBe("referral");
    expect(fertilityCounselling(["cyclophosphamide"], P({ fertilityGoal: ["not-applicable"] }))).toBeUndefined();
    expect(fertilityCounselling(["osimertinib"], P({}))).toBeUndefined();
    expect(fertilityCounselling(["cisplatin"], P({}))!.sources[0].label).toMatch(/NG257/);
  });
});

describe("the clinical fixtures Eval v8 names", () => {
  it("hold or contraindicate in pregnancy: daratumumab-lenalidomide and tamoxifen", () => {
    const pregnant = P({ pregnancyStatus: ["pregnant"] });
    expect(pregnancyAlerts(optionDrugs(option("mm-d-rd")), pregnant).map(a => a.severity)).toEqual(["contraindicated"]);
    expect(pregnancyAlerts(optionDrugs(option("bsurv-tamoxifen")), pregnant).map(a => a.severity)).toEqual(["hold"]);
  });

  it("warn on tamoxifen with a strong CYP2D6 inhibitor", () => {
    expect(cyp2d6Alerts(optionDrugs(option("bsurv-tamoxifen")), P({ cyp2d6Comedication: ["strong-inhibitor"] }))).toHaveLength(1);
  });

  it("prompt fertility counselling before R-CHOP and ABVD, outside breast cancer", () => {
    expect(fertilityCounselling(optionDrugs(option("dlbcl-r-chop")), P({ cancer: "dlbcl" }))?.drugs).toEqual(["cyclophosphamide", "doxorubicin", "vincristine"]);
    expect(fertilityCounselling(optionDrugs(option("chl-abvd")), P({ cancer: "hodgkin-lymphoma" }))?.drugs).toEqual(["doxorubicin", "vinblastine"]);
    expect(reproductiveSafetyFindings(optionDrugs(option("dlbcl-r-chop")), P({ cancer: "dlbcl" }))).toMatchObject({ alerts: [], counselling: [{ urgency: "discuss" }] });
  });
});
