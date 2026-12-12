import { describe, expect, it } from "vitest";
import { decisionModels } from "@/data/reasoning";
import { optionDrugs } from "./patient-safety";
import {
  DAILYMED_SETIDS, EMBRYO_FETAL_TOXIC, FERTILITY_IMPAIRING, FETAL_HARM_TEXT, LABEL_NO_FETAL_HARM_STATEMENT, MALE_FERTILITY_COUNSELLING,
  PREGNANCY_BOXED_WARNING_TEXT, PREGNANCY_CONTRAINDICATED, PREGNANCY_CONTRAINDICATION_SECTION, PREGNANCY_CONTRAINDICATION_TEXT, ROUTE_LABELS,
  cyp2d6Alerts, fertilityCounselling, pregnancyAlerts, pregnancyLabelReadings, pregnancyLabelStatus, reproductiveDrugs, reproductiveSafetyFindings,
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
  it("holds both bleomycin and ifosfamide on their own pregnancy statements", () => {
    const drugs = ["bleomycin", "ifosfamide"];
    const alerts = pregnancyAlerts(drugs, { pregnancyStatus: ["pregnant"] });
    expect(alerts).toMatchObject([{ gate: "pregnancy-fetal-harm", severity: "hold", drugs }]);
    expect(alerts[0].sources).toMatchObject([
      { url: expect.stringContaining("640602f9-a7df-46f0-a9b1-19c471008bee"), text: expect.stringContaining("Bleomycin can cause fetal harm") },
      { url: expect.stringContaining("b7241707-7538-4d1a-91e7-3a25a91e0b9a"), text: expect.stringContaining("IFEX can cause fetal harm") },
    ]);
    expect(pregnancyAlerts(drugs, { pregnancyStatus: ["not-pregnant"] })).toEqual([]);
  });

  it("name the label read for every drug, and quote it", () => {
    const listed = new Set([
      ...EMBRYO_FETAL_TOXIC, ...PREGNANCY_CONTRAINDICATED, ...Object.keys(FERTILITY_IMPAIRING), ...Object.keys(LABEL_NO_FETAL_HARM_STATEMENT),
      ...Object.keys(MALE_FERTILITY_COUNSELLING), ...Object.keys(PREGNANCY_BOXED_WARNING_TEXT),
    ]);
    for (const d of listed) expect(DAILYMED_SETIDS[d], d).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    for (const d of EMBRYO_FETAL_TOXIC) expect(FETAL_HARM_TEXT[d], d).toMatch(/\b(?:can|may) cause fetal harm\b/);
    for (const d of PREGNANCY_CONTRAINDICATED) {
      expect(EMBRYO_FETAL_TOXIC, d).toContain(d);
      expect(PREGNANCY_CONTRAINDICATION_TEXT[d], d).toMatch(/pregnan/i);
      expect(PREGNANCY_CONTRAINDICATION_SECTION[d], d).toMatch(/^(?:section 4(?:\.\d)?|CONTRAINDICATIONS)$/);
    }
    for (const d of Object.keys(PREGNANCY_BOXED_WARNING_TEXT)) expect(PREGNANCY_CONTRAINDICATED, d).toContain(d);
    // A label read and found to have no fetal-harm sentence is not on the fetal-harm list, and its words show why.
    for (const [d, text] of Object.entries(LABEL_NO_FETAL_HARM_STATEMENT)) {
      expect(EMBRYO_FETAL_TOXIC, d).not.toContain(d);
      expect(text, d).toMatch(/^8\.1 Pregnancy Risk Summary /);
      expect(text, d).not.toMatch(/\b(?:can|may) cause fetal harm\b/);
    }
    for (const [d, text] of Object.entries(FERTILITY_IMPAIRING)) {
      // "sperm": temozolomide's label reports changes in sperm parameters in treated men.
      expect(text, d).toMatch(/fertility|amenorrhea|azoospermia|aspermia|ovarian failure|sperm/i);
      // People, not only animals: the list is for treatment "likely to impair" fertility (NICE NG257 1.53.1).
      expect(text, d).not.toMatch(/^Based on (?:findings|studies) (?:in|from) animal/i);
    }
  });

  it("leaves out what the labels read do not say", () => {
    for (const d of ["dacarbazine", "erlotinib", "sotorasib", "dexamethasone", "prednisone"]) expect(EMBRYO_FETAL_TOXIC).not.toContain(d);
    expect(PREGNANCY_CONTRAINDICATED).not.toContain("tamoxifen");
  });
});

describe("Wave 17B2: the labels Wave 16J found missing or misread", () => {
  const pregnant = P({ pregnancyStatus: ["pregnant"] });

  it("holds the drugs whose raw label says it can cause fetal harm", () => {
    for (const d of ["imatinib", "avapritinib", "ponatinib", "hydroxyurea", "ropeginterferon-alfa-2b", "sunitinib", "regorafenib", "ripretinib", "procarbazine", "temozolomide"]) {
      expect(pregnancyLabelStatus(d), d).toBe("fetal-harm");
      expect(pregnancyAlerts([d], pregnant), d).toMatchObject([{ gate: "pregnancy-fetal-harm", severity: "hold", drugs: [d] }]);
    }
    expect(FETAL_HARM_TEXT.imatinib).toBe("Embryo-Fetal Toxicity Gleevec can cause fetal harm when administered to a pregnant woman.");
    expect(FETAL_HARM_TEXT.procarbazine).toMatch(/^Embryo-Fetal Toxicity Based on findings from human case reports/);
  });

  it("tells a label with no fetal-harm sentence apart from one not read", () => {
    for (const d of ["ruxolitinib", "fedratinib", "momelotinib", "pacritinib"]) {
      expect(pregnancyLabelStatus(d), d).toBe("label-no-statement");
      // Wave 19B: a label read with no fetal-harm sentence still warns; it is not evidence of safety.
      expect(pregnancyAlerts([d], pregnant), d).toMatchObject([{ gate: "pregnancy-label-no-statement", severity: "warning", dimension: "pregnancyStatus", drugs: [d] }]);
    }
    expect(pregnancyLabelStatus("dacarbazine")).toBe("unchecked");
    expect(pregnancyLabelStatus("lenalidomide")).toBe("contraindicated");
    const readings = pregnancyLabelReadings(["ruxolitinib", "dacarbazine", "imatinib"]);
    expect(readings.map(r => [r.drug, r.status])).toEqual([["ruxolitinib", "label-no-statement"], ["dacarbazine", "unchecked"], ["imatinib", "fetal-harm"]]);
    expect(readings[0].source).toMatchObject({ text: LABEL_NO_FETAL_HARM_STATEMENT.ruxolitinib, label: "US label for ruxolitinib (DailyMed), section 8.1" });
    expect(readings[0].source!.url).toContain(DAILYMED_SETIDS.ruxolitinib);
    expect(readings[1].source).toBeUndefined();
    expect(reproductiveSafetyFindings(["ruxolitinib"], pregnant).pregnancyLabels).toEqual([readings[0]]);
    expect(reproductiveSafetyFindings(["ruxolitinib"], P({ pregnancyStatus: ["not-pregnant"] })).pregnancyLabels).toEqual([]);
  });

  it("contraindicates topical fluorouracil on Efudex's own label, and holds injected fluorouracil", () => {
    expect(ROUTE_LABELS["bcc-fluorouracil"]).toEqual({ fluorouracil: "fluorouracil-topical" });
    const drugs = optionDrugs(option("bcc-fluorouracil"));
    expect(drugs).toEqual(["fluorouracil"]);
    expect(reproductiveDrugs(drugs, { optionId: "bcc-fluorouracil" })).toEqual(["fluorouracil-topical"]);
    const [topical, ...rest] = pregnancyAlerts(drugs, pregnant, { optionId: "bcc-fluorouracil" });
    expect(rest).toEqual([]);
    expect(topical).toMatchObject({ gate: "pregnancy-contraindicated", severity: "contraindicated", drugs: ["fluorouracil-topical"] });
    for (const text of [topical.detail, topical.basis, topical.sources[0].label]) {
      expect(text).toContain("topical fluorouracil");
      expect(text).not.toMatch(/fluorouracil-topical|bcc-fluorouracil|pregnancyStatus/);
    }
    expect(topical.sources[0].text).toBe("EFUDEX is contraindicated in women who are or may become pregnant during therapy.");
    expect(topical.sources[0].url).toContain("35de1c1c-bef5-46c5-b6f8-ea032147411c");
    expect(topical.sources.map(s => s.text).join(" ")).not.toMatch(/FAVLYXA/);
    // The same drug on another option, or with no option named, is the injection.
    expect(pregnancyAlerts(drugs, pregnant)).toMatchObject([{ severity: "hold", drugs: ["fluorouracil"] }]);
    expect(pregnancyAlerts(["fluorouracil", "oxaliplatin"], pregnant, { optionId: "gge-nivolumab" })).toMatchObject([{ severity: "hold" }]);
    expect(pregnancyLabelReadings(drugs, { optionId: "bcc-fluorouracil" })[0]).toMatchObject({ drug: "fluorouracil-topical", status: "contraindicated" });
  });

  it("attributes lenalidomide's contraindication to section 4.1 and its boxed warning apart", () => {
    const [a] = pregnancyAlerts(["lenalidomide"], pregnant);
    expect(a.sources.map(s => [s.label, s.text])).toEqual([
      ["US label for lenalidomide (DailyMed), section 4.1", "lenalidomide is contraindicated in females who are pregnant [see Boxed Warning ]."],
      ["US label for lenalidomide (DailyMed), boxed warning", "Embryo-Fetal Toxicity Do not use REVLIMID during pregnancy."],
    ]);
    expect(a.basis).toBe("The US label lists pregnancy under CONTRAINDICATIONS for lenalidomide (section 4.1, and a boxed warning).");
    expect(FETAL_HARM_TEXT.lenalidomide).toMatch(/^4\.1 Pregnancy REVLIMID can cause fetal harm/);
    const [p] = pregnancyAlerts(["pomalidomide"], pregnant);
    expect(p.basis).toBe("The US label lists pregnancy under CONTRAINDICATIONS for pomalidomide (section 4.1).");
    expect(p.sources).toHaveLength(1);
  });

  it("prompts fertility counselling for hydroxyurea, procarbazine and temozolomide, with Hydrea's sperm-conservation advice", () => {
    const hu = fertilityCounselling(["hydroxyurea"], P({}))!;
    expect(hu).toMatchObject({ urgency: "discuss", drugs: ["hydroxyurea"] });
    expect(hu.maleCounselling).toEqual([{ drug: "hydroxyurea", text: MALE_FERTILITY_COUNSELLING.hydroxyurea }]);
    expect(MALE_FERTILITY_COUNSELLING.hydroxyurea).toMatch(/^Inform male patients about the possibility of sperm conservation before the start of therapy/);
    expect(hu.detail).toMatch(/hydroxyurea label asks that male patients be told about sperm conservation before therapy starts$/);
    expect(hu.sources.map(s => s.label)).toContain("US label for hydroxyurea (DailyMed), section 8.3");
    expect(fertilityCounselling(["procarbazine", "temozolomide"], P({}))!.drugs).toEqual(["procarbazine", "temozolomide"]);
    expect(fertilityCounselling(["procarbazine"], P({}))!.maleCounselling).toBeUndefined();
    expect(fertilityCounselling(["hydroxyurea"], P({ fertilityGoal: ["not-applicable"] }))).toBeUndefined();
  });

  it("reaches the MPN options the board reads", () => {
    const hu = pregnancyAlerts(optionDrugs(option("mpn-hydroxyurea")), pregnant);
    expect(hu.every(a => a.severity === "hold")).toBe(true);
    expect(hu.find(a => a.gate === "pregnancy-fetal-harm")?.drugs).toContain("hydroxyurea");
    expect(pregnancyAlerts(optionDrugs(option("mpn-ropeginterferon")), pregnant).flatMap(a => a.drugs)).toContain("ropeginterferon-alfa-2b");
    expect(fertilityCounselling(optionDrugs(option("mpn-hydroxyurea")), P({}))?.maleCounselling?.[0].drug).toBe("hydroxyurea");
    expect(pregnancyLabelReadings(optionDrugs(option("mpn-ruxolitinib-myelofibrosis"))).map(r => r.status)).toContain("label-no-statement");
  });
});

describe("pregnancyAlerts", () => {
  const pregnant = P({ pregnancyStatus: ["pregnant"] });

  it("uses medicine names in prose while keeping each product's ID, label URL and exact quote", () => {
    for (const [id, name] of [
      ["ropeginterferon-alfa-2b", "ropeginterferon alfa-2b"], ["cpx-351", "CPX-351"],
      ["trifluridine-tipiracil", "trifluridine/tipiracil"], ["nab-paclitaxel", "albumin-bound paclitaxel"],
      ["trastuzumab-deruxtecan", "trastuzumab deruxtecan"], ["liposomal-irinotecan", "liposomal irinotecan"],
    ]) {
      const [alert] = pregnancyAlerts([id], pregnant);
      expect(alert.drugs).toEqual([id]);
      expect(alert.detail).toContain(name);
      expect(alert.sources[0].label).toContain(name);
      expect(alert.sources[0].url).toContain(DAILYMED_SETIDS[id]);
      expect(alert.sources[0].text).toBe(FETAL_HARM_TEXT[id]);
    }
  });

  it("contraindicates a drug the label contraindicates in pregnancy, and holds one that can harm a fetus", () => {
    // Wave 19B: every drug is assessed, each in exactly one gate, and every gate with a drug is returned.
    expect(pregnancyAlerts(["daratumumab", "lenalidomide", "dexamethasone"], pregnant)).toMatchObject([
      { gate: "pregnancy-contraindicated", severity: "contraindicated", dimension: "pregnancyStatus", drugs: ["lenalidomide"] },
      { gate: "pregnancy-fetal-harm", severity: "hold", dimension: "pregnancyStatus", drugs: ["daratumumab"] },
      { gate: "pregnancy-label-unchecked", severity: "hold", dimension: "pregnancyStatus", drugs: ["dexamethasone"] },
    ]);
    const tam = pregnancyAlerts(["tamoxifen", "goserelin"], pregnant);
    expect(tam).toMatchObject([
      { gate: "pregnancy-fetal-harm", severity: "hold", drugs: ["tamoxifen"] },
      { gate: "pregnancy-label-unchecked", severity: "hold", drugs: ["goserelin"] },
    ]);
    expect(tam[0].sources[0].text).toBe(FETAL_HARM_TEXT.tamoxifen);
    expect(tam[0].sources[0].url).toContain(DAILYMED_SETIDS.tamoxifen);
  });

  it("acts only when pregnancy is stated, and fails closed on a drug whose label it has not read", () => {
    expect(pregnancyAlerts(["lenalidomide"], P({}))).toEqual([]);
    expect(pregnancyAlerts(["lenalidomide"], P({ pregnancyStatus: ["not-pregnant"] }))).toEqual([]);
    expect(pregnancyAlerts(["lenalidomide"], P({ pregnancyStatus: ["not-pregnant", "pregnant"] }))).toEqual([]);
    const [unread, ...rest] = pregnancyAlerts(["dacarbazine"], pregnant);
    expect(rest).toEqual([]);
    expect(unread).toMatchObject({ gate: "pregnancy-label-unchecked", severity: "hold", dimension: "pregnancyStatus", drugs: ["dacarbazine"], sources: [] });
    expect(unread.detail).toMatch(/not read here for pregnancy: hold/);
    expect(unread.basis).toMatch(/not a safe one/);
  });

  it("assesses every drug once, and never a regimen id whose components it reads (Wave 19B)", () => {
    const drugs = ["folfox", "fluorouracil", "leucovorin", "oxaliplatin", "ruxolitinib", "lenalidomide", "dexamethasone"];
    const alerts = pregnancyAlerts(drugs, pregnant);
    const assessed = alerts.flatMap(a => a.drugs);
    expect(assessed.slice().sort()).toEqual(drugs.filter(d => d !== "folfox").sort());
    expect(new Set(assessed).size).toBe(assessed.length);
    expect(alerts.map(a => a.gate)).toEqual(["pregnancy-contraindicated", "pregnancy-fetal-harm", "pregnancy-label-no-statement", "pregnancy-label-unchecked"]);
    expect(alerts.map(a => a.severity)).toEqual(["contraindicated", "hold", "warning", "hold"]);
    for (const a of alerts) expect(a.detail + a.basis).not.toMatch(/pregnancyStatus|[a-z]+-[a-z]+-[a-z]+/);
  });

  it("holds the six fetal-harm labels Wave 18I read, quoting each verbatim", () => {
    const six: [string, string, RegExp][] = [
      ["dasatinib", "4764f37b-c9e6-4ede-bcc2-8a03b7c521df", /SPRYCEL can cause fetal harm/],
      ["nilotinib", "6093952a-5248-45cb-ad17-33716a411146", /Tasigna can cause fetal harm/],
      ["bosutinib", "d5929f91-6496-4c0e-97e8-0bd524e15763", /BOSULIF can cause fetal harm/],
      ["asciminib", "e33001e7-3650-42b1-ae56-cddb5c43aa2b", /SCEMBLIX can cause fetal harm/],
      ["toripalimab", "82e7921a-1e84-4988-9799-0ad7d19b2a75", /LOQTORZI can cause fetal harm/],
      ["tislelizumab", "08ef1e3e-496f-4b0b-94ee-fbba3cc1985a", /TEVIMBRA can cause fetal harm/],
    ];
    for (const [d, setid, text] of six) {
      expect(DAILYMED_SETIDS[d], d).toBe(setid);
      expect(FETAL_HARM_TEXT[d], d).toMatch(text);
      expect(FETAL_HARM_TEXT[d], d).toMatch(/^Embryo-Fetal Toxicity Based on .* when administered to a pregnant woman\.$/);
      const [a, ...rest] = pregnancyAlerts([d], pregnant);
      expect(rest, d).toEqual([]);
      expect(a, d).toMatchObject({ gate: "pregnancy-fetal-harm", severity: "hold", drugs: [d] });
      expect(a.sources[0].url, d).toContain(setid);
    }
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
    const mm = pregnancyAlerts(optionDrugs(option("mm-d-rd")), pregnant);
    expect(mm[0]).toMatchObject({ gate: "pregnancy-contraindicated", severity: "contraindicated", drugs: ["lenalidomide"] });
    const tam = pregnancyAlerts(optionDrugs(option("bsurv-tamoxifen")), pregnant);
    expect(tam.every(a => a.severity === "hold")).toBe(true);
    expect(tam.find(a => a.gate === "pregnancy-fetal-harm")?.drugs).toContain("tamoxifen");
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
