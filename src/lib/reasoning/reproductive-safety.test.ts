import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { optionSituations } from "./decision";
import { interventionKey } from "./intervention";
import { safetyAlertsLite } from "@/components/ReasoningWorkbenchSafety";
import { contraindicationAlertsFor, optionDrugs } from "./patient-safety";
import {
  DAILYMED_SETIDS, EMBRYO_FETAL_TOXIC, FERTILITY_IMPAIRING, FETAL_HARM_TEXT, LABEL_NO_FETAL_HARM_SECTION, LABEL_NO_FETAL_HARM_STATEMENT,
  MALE_FERTILITY_COUNSELLING, NON_DRUG_IDS, PREGNANCY_BOXED_WARNING_TEXT, PREGNANCY_CONTRAINDICATED, PREGNANCY_CONTRAINDICATION_SECTION,
  PREGNANCY_CONTRAINDICATION_TEXT, RADIOTHERAPY_PREGNANCY_BASIS, RADIOTHERAPY_PREGNANCY_SOURCES, ROUTE_LABELS,
  cyp2d6Alerts, fertilityCounselling, pelvicRadiotherapy, pregnancyAlerts, pregnancyLabelReadings, pregnancyLabelStatus, radiotherapyItems,
  radiotherapyName, radiotherapyPregnancyAlerts, reproductiveDrugs, reproductiveSafetyFindings,
} from "./reproductive-safety";
import { DIMENSIONS, DIMENSION_META, type Situation } from "./situation";
import { compareOptionsForBoard } from "./tumor-board";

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
    for (const d of EMBRYO_FETAL_TOXIC) {
      // Section 5.4 of therapeutic I-131 names the specific harm instead of using the general phrase.
      if (d === "radioiodine") expect(FETAL_HARM_TEXT[d]).toContain("fetal exposure can lead to neonatal hypothyroidism");
      else expect(FETAL_HARM_TEXT[d], d).toMatch(/\b(?:can|may) cause fetal harm\b/);
    }
    for (const d of PREGNANCY_CONTRAINDICATED) {
      expect(EMBRYO_FETAL_TOXIC, d).toContain(d);
      expect(PREGNANCY_CONTRAINDICATION_TEXT[d], d).toMatch(/pregnan/i);
      expect(PREGNANCY_CONTRAINDICATION_SECTION[d], d).toMatch(/^(?:section 4(?:\.\d)?|CONTRAINDICATIONS)$/);
    }
    for (const d of Object.keys(PREGNANCY_BOXED_WARNING_TEXT)) expect(PREGNANCY_CONTRAINDICATED, d).toContain(d);
    // A label read and found to have no fetal-harm sentence is not on the fetal-harm list, and its words show why.
    for (const [d, text] of Object.entries(LABEL_NO_FETAL_HARM_STATEMENT)) {
      expect(EMBRYO_FETAL_TOXIC, d).not.toContain(d);
      // A label older than the 8.1 format is quoted from its own pregnancy heading, named in LABEL_NO_FETAL_HARM_SECTION.
      expect(text, d).toMatch(LABEL_NO_FETAL_HARM_SECTION[d] ? /^(?:Usage in )?Pregnancy / : /^8\.1 Pregnancy Risk Summary /);
      // Metvixia's label says it is "not known whether" the cream can cause fetal harm: that is not a statement that it can.
      expect(text.replace(/\bnot known whether [^.]*/g, ""), d).not.toMatch(/\b(?:can|may) cause fetal harm\b/);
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

describe("Wave 21C: the labels the red-team found missing", () => {
  const pregnant = P({ pregnancyStatus: ["pregnant"] });

  it("holds the five fetal-harm labels read on 2026-12-12, quoting each verbatim", () => {
    const five: [string, string, string][] = [
      ["retifanlimab", "109648d0-d30a-42fc-8273-39cb1540a751", "Embryo-Fetal Toxicity Based on its mechanism of action, ZYNYZ can cause fetal harm when administered to a pregnant woman."],
      ["vorasidenib", "31405fee-55b7-4857-987e-2724ee76be84", "Embryo-Fetal Toxicity Based on findings from animal studies, VORANIGO can cause fetal harm when administered to a pregnant woman."],
      ["busulfan", "5cb9d285-1803-4a99-946a-d0b239b32df6", "Embryo-fetal Toxicity BUSULFEX can cause fetal harm when administered to a pregnant woman based on animal data."],
      ["melphalan", "69f55869-dc11-408e-8fc7-47634269a52c", "Embryo-Fetal Toxicity Based on its mechanism of action, Evomela can cause fetal harm when administered to a pregnant woman."],
      ["dactinomycin", "efe03d73-eb11-45ff-a3cb-09a540ed352f", "Embryo-Fetal Toxicity Based on findings from animal studies and its mechanism of action, Dactinomycin for injection can cause fetal harm when administered to a pregnant woman."],
    ];
    for (const [d, setid, text] of five) {
      expect(DAILYMED_SETIDS[d], d).toBe(setid);
      expect(FETAL_HARM_TEXT[d], d).toBe(text);
      expect(pregnancyLabelStatus(d), d).toBe("fetal-harm");
      const [a, ...rest] = pregnancyAlerts([d], pregnant);
      expect(rest, d).toEqual([]);
      expect(a, d).toMatchObject({ gate: "pregnancy-fetal-harm", severity: "hold", drugs: [d] });
      expect(a.sources[0].url, d).toContain(setid);
    }
  });

  it("warns on mitomycin and methyl aminolevulinate, whose older labels have no fetal-harm sentence, and names the section quoted", () => {
    expect(DAILYMED_SETIDS.mitomycin).toBe("9dd0e3f2-0938-4c57-8d09-040b5405b44f");
    expect(DAILYMED_SETIDS["methyl-aminolevulinate"]).toBe("d02af310-d097-4886-86e5-adcf6bca0533");
    for (const d of ["mitomycin", "methyl-aminolevulinate"]) {
      expect(pregnancyLabelStatus(d), d).toBe("label-no-statement");
      expect(pregnancyAlerts([d], pregnant), d).toMatchObject([{ gate: "pregnancy-label-no-statement", severity: "warning", drugs: [d] }]);
    }
    const [mito, mal] = pregnancyLabelReadings(["mitomycin", "methyl-aminolevulinate"]);
    expect(mito.source).toMatchObject({ label: "US label for mitomycin (DailyMed), WARNINGS, Usage in Pregnancy", text: LABEL_NO_FETAL_HARM_STATEMENT.mitomycin });
    expect(mal.source!.label).toMatch(/PRECAUTIONS, Pregnancy$/);
    expect(mal.source!.url).toContain("d02af310-d097-4886-86e5-adcf6bca0533");
  });

  it("does not read Optune, a device, as an unread drug, and still reads the drugs given with it", () => {
    expect(NON_DRUG_IDS).toEqual(["optune"]);
    expect(reproductiveDrugs(["optune", "gemcitabine"])).toEqual(["gemcitabine"]);
    const alerts = pregnancyAlerts(["optune", "gemcitabine"], pregnant);
    expect(alerts.flatMap(a => a.drugs)).toEqual(["gemcitabine"]);
    expect(pregnancyAlerts(["optune"], pregnant)).toEqual([]);
  });
});

describe("radiotherapyPregnancyAlerts (Wave 21C)", () => {
  const pregnant = P({ pregnancyStatus: ["pregnant"] });

  it("reads the radiotherapy an option gives from its intervention keys, by whole word", () => {
    expect(radiotherapyItems(["radiotherapy:definitive-radiotherapy", "drug:mitomycin", "mitomycin", "fluorouracil"])).toEqual(["definitive-radiotherapy"]);
    expect(radiotherapyItems(["radiotherapy:para-aortic-radiotherapy(adjuvant)"])).toEqual(["para-aortic-radiotherapy"]);
    expect(radiotherapyItems(["strategy:short-course-pelvic-radiotherapy", "strategy:active-surveillance"])).toEqual(["short-course-pelvic-radiotherapy"]);
    // A radioligand is not radiotherapy here, and a drug id never is.
    expect(radiotherapyItems(["strategy:radioligand-therapy", "lutetium-177-psma-617"])).toEqual([]);
  });

  it("calls a field pelvic by its words, its id, or a cancer whose every radiotherapy treats the pelvis", () => {
    expect(pelvicRadiotherapy("short-course-pelvic-radiotherapy")).toBe(true);
    expect(pelvicRadiotherapy("external-beam-and-brachytherapy")).toBe(true);
    expect(pelvicRadiotherapy("definitive-radiotherapy", "anal")).toBe(true);
    expect(pelvicRadiotherapy("definitive-radiotherapy", "testicular-gct")).toBe(false);
    expect(pelvicRadiotherapy("para-aortic-radiotherapy")).toBe(false);
    expect(radiotherapyName("para-aortic-radiotherapy")).toBe("para-aortic radiotherapy");
    expect(radiotherapyName("short-course-pelvic-radiotherapy")).toBe("short course pelvic radiotherapy");
  });

  it("contraindicates pelvic radiotherapy and holds radiotherapy elsewhere, only when pregnancy is stated", () => {
    const [anal, ...rest] = radiotherapyPregnancyAlerts(["definitive-radiotherapy"], pregnant, "anal");
    expect(rest).toEqual([]);
    expect(anal).toMatchObject({ gate: "pregnancy-radiotherapy", severity: "contraindicated", dimension: "pregnancyStatus", values: ["pregnant"], drugs: ["definitive-radiotherapy"] });
    expect(anal.detail).toMatch(/^definitive radiotherapy treats the pelvis, .*not given while the pregnancy continues/);
    expect(radiotherapyPregnancyAlerts(["para-aortic-radiotherapy"], pregnant, "testicular-gct")).toMatchObject([
      { gate: "pregnancy-radiotherapy", severity: "hold", drugs: ["para-aortic-radiotherapy"] },
    ]);
    const both = radiotherapyPregnancyAlerts(["short-course-pelvic-radiotherapy", "para-aortic-radiotherapy"], pregnant);
    expect(both).toMatchObject([{ severity: "contraindicated", drugs: ["short-course-pelvic-radiotherapy", "para-aortic-radiotherapy"] }]);
    expect(both[0].detail).toMatch(/short course pelvic radiotherapy treats the pelvis.*; para-aortic radiotherapy reaches the fetus by scatter/);
    expect(radiotherapyPregnancyAlerts(["definitive-radiotherapy"], P({}), "anal")).toEqual([]);
    expect(radiotherapyPregnancyAlerts(["definitive-radiotherapy"], P({ pregnancyStatus: ["not-pregnant"] }), "anal")).toEqual([]);
    expect(radiotherapyPregnancyAlerts(["definitive-radiotherapy"], P({ pregnancyStatus: ["not-pregnant", "pregnant"] }), "anal")).toEqual([]);
    expect(radiotherapyPregnancyAlerts([], pregnant, "anal")).toEqual([]);
  });

  it("cites ICRP 84, AAPM Task Group 36 and Kal and Struikmans by resolved identifiers, quoting each", () => {
    const [icrp, aapm, kal] = RADIOTHERAPY_PREGNANCY_SOURCES;
    expect(icrp.url).toBe("https://pubmed.ncbi.nlm.nih.gov/11108925/");
    expect(icrp.text).toBe("Cancers in the pelvis cannot be adequately treated during pregnancy without severe or lethal consequences for the fetus.");
    expect(aapm.url).toBe("https://doi.org/10.1118/1.597525");
    expect(aapm.label).toContain("PMID 7715571");
    expect(kal.url).toBe("https://doi.org/10.1016/S1470-2045(05)70169-8");
    expect(kal.label).toContain("PMID 15863381");
    expect(RADIOTHERAPY_PREGNANCY_BASIS).toContain(`"${icrp.text}"`);
    for (const s of RADIOTHERAPY_PREGNANCY_SOURCES) expect(s.checkedOn).toBe("2026-12-12");
    const [a] = radiotherapyPregnancyAlerts(["definitive-radiotherapy"], pregnant, "anal");
    expect(a.detail + a.basis).not.toMatch(/pregnancyStatus|[a-z]+-[a-z]+-[a-z]+/);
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

describe("Wave 22D: tebentafusp's label and plaque brachytherapy in pregnancy", () => {
  const pregnant = P({ pregnancyStatus: ["pregnant"] });

  it("holds tebentafusp on the Kimmtrak label's fetal-harm sentence, which says may", () => {
    expect(DAILYMED_SETIDS.tebentafusp).toBe("24a49f57-d2fc-4ffe-9eb1-fe0460c6b067");
    expect(FETAL_HARM_TEXT.tebentafusp).toBe("Embryo-Fetal Toxicity Based on the mechanism of action, KIMMTRAK may cause fetal harm when administered to a pregnant woman.");
    expect(pregnancyLabelStatus("tebentafusp")).toBe("fetal-harm");
    const [a, ...rest] = pregnancyAlerts(["tebentafusp"], pregnant);
    expect(rest).toEqual([]);
    expect(a).toMatchObject({ gate: "pregnancy-fetal-harm", severity: "hold", drugs: ["tebentafusp"] });
    expect(a.sources[0].url).toContain("24a49f57-d2fc-4ffe-9eb1-fe0460c6b067");
    expect(pregnancyAlerts(["tebentafusp"], pregnant).some(x => x.gate === "pregnancy-label-unchecked")).toBe(false);
  });

  it("reads a brachytherapy written as a procedure as radiotherapy, and no other procedure", () => {
    expect(radiotherapyItems(["procedure:plaque-brachytherapy"])).toEqual(["plaque-brachytherapy"]);
    expect(radiotherapyItems(["procedure:enucleation", "procedure:percutaneous-hepatic-perfusion", "melphalan"])).toEqual([]);
    expect(radiotherapyPregnancyAlerts(radiotherapyItems(["procedure:plaque-brachytherapy"]), pregnant, "uveal-melanoma"))
      .toMatchObject([{ gate: "pregnancy-radiotherapy", severity: "hold", drugs: ["plaque-brachytherapy"] }]);
  });

  it("holds iodine-125 plaque brachytherapy for a pregnant patient until the fetal dose is planned, from the option and from its keys alone", () => {
    const o = option("um-plaque-brachytherapy");
    const keys = o.intervention.map(interventionKey);
    expect(radiotherapyItems(keys)).toEqual(["iodine-125-plaque-brachytherapy"]);
    const [a, ...rest] = radiotherapyPregnancyAlerts(radiotherapyItems(keys), pregnant, "uveal-melanoma");
    expect(rest).toEqual([]);
    expect(a).toMatchObject({ gate: "pregnancy-radiotherapy", severity: "hold", drugs: ["iodine-125-plaque-brachytherapy"] });
    expect(a.detail).toMatch(/^iodine-125 plaque brachytherapy reaches the fetus by scatter: not started until a medical physicist has estimated and minimised the fetal dose/);
    expect(a.sources.map(x => x.url)).toEqual(RADIOTHERAPY_PREGNANCY_SOURCES.map(x => x.url));
    // A caller holding only the option's drugs (none) and its keys is told too.
    const found = reproductiveSafetyFindings(optionDrugs(o), pregnant, { optionId: o.id, interventionKeys: keys, cancer: "uveal-melanoma" });
    expect(found.alerts.map(x => [x.gate, x.severity, x.drugs])).toEqual([["pregnancy-radiotherapy", "hold", ["iodine-125-plaque-brachytherapy"]]]);
    expect(reproductiveSafetyFindings(optionDrugs(o), pregnant, { optionId: o.id }).alerts).toEqual([]);
    expect(reproductiveSafetyFindings(optionDrugs(o), P({ pregnancyStatus: ["not-pregnant"] }), { interventionKeys: keys }).alerts).toEqual([]);
  });

  it("raises the hold on the tumour board for the plaque option", () => {
    const m = decisionModels.find(x => x.options.some(y => y.id === "um-plaque-brachytherapy"))!;
    const o = option("um-plaque-brachytherapy");
    const board = compareOptionsForBoard(argumentGraph(), m, { ...optionSituations(o)[0], pregnancyStatus: ["pregnant"] } as Situation);
    const row = board.options.find(x => x.id === o.id)!;
    expect(row.safety.filter(x => x.gate === "pregnancy-radiotherapy").map(x => [x.severity, x.drugs])).toEqual([["hold", ["iodine-125-plaque-brachytherapy"]]]);
    expect(board.contraindicated.find(c => c.option === o.id)?.severity).toBe("hold");
  });
});

describe("pregnancy coverage across decision models", () => {
  it("distinguishes contraindications from oncology holds and quotes the matching label", () => {
    const [blocked, held] = pregnancyAlerts(["bexarotene", "radioiodine", "methotrexate", "lutetium-dotatate"], { pregnancyStatus: ["pregnant"] });
    expect(blocked).toMatchObject({ severity: "contraindicated", drugs: ["bexarotene", "radioiodine"] });
    expect(blocked.sources.map(s => s.text)).toContain("TARGRETIN must not be administered to a pregnant woman.");
    expect(blocked.sources.map(s => s.text)).toContain(FETAL_HARM_TEXT.radioiodine);
    expect(held).toMatchObject({ gate: "pregnancy-fetal-harm", severity: "hold", drugs: ["methotrexate", "lutetium-dotatate"] });
    for (const drug of [...blocked.drugs, ...held.drugs]) {
      expect(pregnancyLabelReadings([drug])[0].source).toMatchObject({
        checkedOn: "2026-12-12", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=" + DAILYMED_SETIDS[drug],
      });
    }
  });

  it("traces the tandem consolidation radiation key to the option's NCI evidence", () => {
    const tandem = option("nbl-tandem");
    expect(tandem.argumentsFor.map(a => a.claim)).toContain("nbl-consolidation");
    const evidence = argumentGraph().claims.get("nbl-consolidation")!.evidence;
    expect(evidence.some(line => line.direction === "supports" &&
      line.quote?.url === "https://www.cancer.gov/types/neuroblastoma/hp/neuroblastoma-treatment-pdq" &&
      line.quote.text.includes("HSCT and radiation therapy to the site of the primary tumor"))).toBe(true);
    expect(radiotherapyItems(tandem.intervention.map(interventionKey))).toEqual(["consolidation-radiotherapy"]);
  });

  it("finds current radiation independently of the intervention list and checks both gates", () => {
    const g = argumentGraph();
    const rt = /\b(?:radiotherapy|radiation|irradiation|chemoradiotherapy|chemoradiation|sabr|sbrt|brachytherapy)\b/i;
    // Omission, treatment already finished, deferred treatment and disease beyond local cure.
    // "Without nodal irradiation" still treats the breast or chest wall.
    const noCurrentField = [
      /\b(?:omit(?:ting)? (?:whole-brain |involved-field |both chest-wall and regional )?|avoid routine |without |no )(?:irradiation|radiation|radiotherapy)\b/i,
      /\bafter (?:definitive |concurrent |sequential |platinum |or |long-course )*chemoradi(?:ation|otherapy)\b/i,
      /after (?:surgery|induction treatment) and radiotherapy|radiotherapy cannot cure|radiation and drug treatment can wait/i,
    ];
    const highRisk = new Set(["rectal-standard", "rectal-short-course", "rectal-induction", "rectal-opra-induction",
      "rectal-consolidation", "rectal-selective", "panc-chemoradiation", "sts-radiotherapy"]);
    const checked = new Set<string>();
    let matched = 0;
    expect(decisionModels.length).toBeGreaterThanOrEqual(68);
    for (const m of decisionModels) for (const o of m.options) {
      const intervention = o.intervention.map(interventionKey);
      const named = rt.test(o.label) && !noCurrentField.some(pattern => pattern.test(o.label));
      if (!named && !radiotherapyItems(intervention).length && !highRisk.has(o.id)) continue;
      const where = m.id + " / " + o.id;
      const branches = optionSituations(o);
      const patient: Situation = { ...branches[0], pregnancyStatus: ["pregnant"] };
      const server = contraindicationAlertsFor(g, m, patient).filter(a => a.option === o.id && a.gate === "pregnancy-radiotherapy");
      const browser = safetyAlertsLite([{ id: o.id, intervention, branches, coAdministered: o.coAdministered }],
        m.situation, patient, g.cancerParents).filter(a => a.gate === "pregnancy-radiotherapy");
      expect(server, where).toHaveLength(1);
      expect(browser, where).toMatchObject([{ option: o.id, severity: server[0].severity, drugs: server[0].drugs }]);
      if (highRisk.has(o.id)) expect(server[0].severity, where).toBe("contraindicated");
      checked.add(o.id);
      if (named) matched++;
    }
    console.info({ models: decisionModels.length, radiationLabels: matched, highRiskFields: highRisk.size });
    for (const id of [...highRisk, "conserve-rt", "axillary-rt", "whole-breast", "pmrt", "implant-15f", "rt-alone", "nsclc-early-sublobar-or-sabr"]) {
      expect(checked.has(id), id).toBe(true);
    }
    const [pancreas] = radiotherapyPregnancyAlerts(["pancreatic-radiotherapy"], { pregnancyStatus: ["pregnant"] });
    expect(pancreas.detail).not.toContain("treats the pelvis");
    expect(pancreas.sources.at(-1)?.url).toContain("PMC11975343");
    expect(radiotherapyItems(["procedure:sabr", "strategy:sublobar-resection-or-sabr", "strategy:unsabred"])).toEqual(["sabr", "sublobar-resection-or-sabr"]);
  });
});
