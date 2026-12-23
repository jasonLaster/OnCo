import { describe, expect, it } from "vitest";
import {
  ADDED_GROUP_CHARACTERISTICS, CANONICAL_ENDPOINT_TABLE, CHARACTERISTIC_RULES, CODE_TO_SLUG, ENDPOINT_FAMILIES, ENDPOINT_LABEL_RULES,
  EXPANDED_GROUP_CHARACTERISTICS, SLUG_TO_CODE, V3_ADDED_ENDPOINTS, canonicalEndpoint, classifyGroupCharacteristic, codeForSlug,
  routeEndpointLabel, slugForCode, type CanonicalCode,
} from "./canonical-endpoints";
import { CANONICAL_ENDPOINTS, GROUP_CHARACTERISTICS } from "./paper-result-v2";
import { ENDPOINTS, ENDPOINT_FAMILY } from "./reasoning/argument-schema";

const v2 = new Set<string>(CANONICAL_ENDPOINTS);
const argument = new Set<string>(ENDPOINTS);

describe("the unified endpoint table", () => {
  it("holds every version 2 code exactly once as a code", () => {
    for (const code of CANONICAL_ENDPOINTS) expect(CANONICAL_ENDPOINT_TABLE.filter(r => r.code === code), code).toHaveLength(1);
  });

  it("holds every argument slug exactly once as a slug", () => {
    for (const slug of ENDPOINTS) expect(CANONICAL_ENDPOINT_TABLE.filter(r => r.slug === slug), slug).toHaveLength(1);
  });

  it("is a bijection between codes and slugs, and no code names another row's slug", () => {
    const codes = CANONICAL_ENDPOINT_TABLE.map(r => r.code), slugs = CANONICAL_ENDPOINT_TABLE.map(r => r.slug);
    expect(new Set(codes).size).toBe(codes.length);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const r of CANONICAL_ENDPOINT_TABLE) {
      expect(slugForCode(r.code)).toBe(r.slug);
      expect(codeForSlug(r.slug)).toBe(r.code);
      expect(CANONICAL_ENDPOINT_TABLE.some(o => o !== r && o.slug === r.code), `${r.code} is another row's slug`).toBe(false);
      expect(canonicalEndpoint(r.code)).toBe(r);
      expect(canonicalEndpoint(r.slug)).toBe(r);
    }
    expect(CODE_TO_SLUG.size).toBe(CANONICAL_ENDPOINT_TABLE.length);
    expect(SLUG_TO_CODE.size).toBe(CANONICAL_ENDPOINT_TABLE.length);
    expect(CODE_TO_SLUG.get("os")).toBe("overall-survival");
    expect(SLUG_TO_CODE.get("objective-response")).toBe("orr");
    expect(SLUG_TO_CODE.get("disease-specific-survival")).toBe("css");
    expect(canonicalEndpoint("not-an-endpoint")).toBeUndefined();
  });

  it("says truthfully which vocabulary each row comes from", () => {
    for (const r of CANONICAL_ENDPOINT_TABLE) {
      const inV2 = v2.has(r.code), inArgument = argument.has(r.slug);
      const expected = inV2 && inArgument ? "both" : inV2 ? "v2" : inArgument ? "argument" : "v3";
      expect(r.origin, r.code).toBe(expected);
    }
    expect(CANONICAL_ENDPOINT_TABLE.filter(r => r.origin === "both" || r.origin === "v2")).toHaveLength(CANONICAL_ENDPOINTS.length);
    expect(CANONICAL_ENDPOINT_TABLE.filter(r => r.origin === "both" || r.origin === "argument")).toHaveLength(ENDPOINTS.length);
  });

  it("keeps the argument graph's family for every argument slug", () => {
    for (const slug of ENDPOINTS) expect(canonicalEndpoint(slug)?.family, slug).toBe(ENDPOINT_FAMILY[slug]);
  });

  it("gives every row a family, a direction, a definition and its exclusions", () => {
    for (const r of CANONICAL_ENDPOINT_TABLE) {
      expect(ENDPOINT_FAMILIES).toContain(r.family);
      expect(["higher-is-better", "lower-is-better", "neutral"]).toContain(r.directionOfBenefit);
      expect(r.definition.length, r.code).toBeGreaterThan(10);
      expect(r.excludes.length, r.code).toBeGreaterThan(0);
    }
  });

  it("points surrogates and broader rows at real rows, never at themselves", () => {
    for (const r of CANONICAL_ENDPOINT_TABLE) {
      const more = r as { isSurrogateFor?: readonly string[]; broader?: string };
      for (const target of more.isSurrogateFor ?? []) {
        expect(canonicalEndpoint(target), `${r.code} -> ${target}`).toBeDefined();
        expect(target).not.toBe(r.code);
      }
      if (more.broader) {
        expect(canonicalEndpoint(more.broader), `${r.code} broader ${more.broader}`).toBeDefined();
        expect(more.broader).not.toBe(r.code);
      }
    }
    expect((canonicalEndpoint("pfs") as { isSurrogateFor?: readonly string[] }).isSurrogateFor).toEqual(["os"]);
    expect((canonicalEndpoint("breast-cancer-mortality") as { broader?: string }).broader).toBe("cancer-mortality");
  });

  it("reads direction the way the endpoint's own quantity reads", () => {
    const dir = (c: CanonicalCode) => canonicalEndpoint(c)!.directionOfBenefit;
    expect(dir("os")).toBe("higher-is-better");
    expect(dir("pfs")).toBe("higher-is-better");
    expect(dir("recurrence")).toBe("lower-is-better");
    expect(dir("ae-death")).toBe("lower-is-better");
    expect(dir("qlq-c30-pain")).toBe("lower-is-better");
    expect(dir("qlq-c30-physical-functioning")).toBe("higher-is-better");
    expect(dir("psa-progression")).toBe("lower-is-better");
    expect(dir("time-to-psa-progression")).toBe("higher-is-better");
    expect(dir("symptomatic-skeletal-event")).toBe("lower-is-better");
    expect(dir("time-to-symptomatic-skeletal-event")).toBe("higher-is-better");
    expect(dir("sd")).toBe("neutral");
    expect(dir("bor")).toBe("neutral");
  });

  it("adds the endpoints the review census found missing", () => {
    for (const code of ["pr", "sd", "pd", "vgpr", "mmr", "time-to-response", "ae-death", "pd-discontinuation", "local-control", "psa-progression", "organ-function"]) {
      expect(V3_ADDED_ENDPOINTS, code).toContain(code);
    }
    expect(canonicalEndpoint("pd-discontinuation")?.slug).toBe("progression-discontinuation");
    expect(canonicalEndpoint("ae-death")?.slug).toBe("adverse-event-death");
  });
});

describe("routeEndpointLabel", () => {
  const cases: [string, ReturnType<typeof routeEndpointLabel>][] = [
    ["Partial response", { route: "canonical", code: "pr" }],
    ["Confirmed partial response", { route: "canonical", code: "pr" }],
    ["Partial remission", { route: "canonical", code: "pr" }],
    ["Stable disease", { route: "canonical", code: "sd" }],
    ["Stable disease by independent review", { route: "canonical", code: "sd" }],
    ["Progressive disease", { route: "canonical", code: "pd" }],
    ["Very good partial response", { route: "canonical", code: "vgpr" }],
    ["Very good partial response or better", { route: "canonical", code: "vgpr-or-better" }],
    ["Complete or very good partial response", { route: "canonical", code: "vgpr-or-better" }],
    ["Major molecular response", { route: "canonical", code: "mmr" }],
    ["Time to response", { route: "canonical", code: "time-to-response" }],
    ["Time to first response", { route: "canonical", code: "time-to-response" }],
    ["Time to objective response", { route: "canonical", code: "time-to-response" }],
    ["Treatment-related deaths", { route: "canonical", code: "ae-death" }],
    ["Death due to adverse events", { route: "canonical", code: "ae-death" }],
    ["Discontinuation for disease progression", { route: "canonical", code: "pd-discontinuation" }],
    ["Treatment discontinuation due to progression", { route: "canonical", code: "pd-discontinuation" }],
    ["Local control", { route: "canonical", code: "local-control" }],
    ["Locoregional control", { route: "canonical", code: "local-control" }],
    ["Time to PSA progression", { route: "canonical", code: "time-to-psa-progression" }],
    ["PSA progression", { route: "canonical", code: "psa-progression" }],
    ["Confirmed PSA decline of at least 50%", { route: "canonical", code: "psa-response" }],
    ["Left ventricular ejection fraction", { route: "canonical", code: "organ-function" }],
    ["Visual acuity of 20/200 or worse", { route: "canonical", code: "organ-function" }],
    ["Composite complete remission", { route: "canonical", code: "composite-complete-remission" }],
    ["Non-relapse mortality", { route: "canonical", code: "non-relapse-mortality" }],
    ["Second primary malignancy", { route: "canonical", code: "second-primary" }],
    ["False-negative rate", { route: "canonical", code: "false-negative-rate" }],
    ["Stringent complete response", { route: "canonical", code: "stringent-complete-response" }],
    ["Spleen volume reduction of at least 35% at week 24", { route: "canonical", code: "spleen-volume-response" }],
    ["Transfusion independence", { route: "canonical", code: "transfusion-independence" }],
    ["Time to first symptomatic skeletal event", { route: "canonical", code: "time-to-symptomatic-skeletal-event" }],
    ["First symptomatic skeletal event", { route: "canonical", code: "symptomatic-skeletal-event" }],
    // Additional v3/argument endpoint rules (BF-LABELS).
    ["Complete response or very good partial response", { route: "canonical", code: "vgpr-or-better" }],
    ["Cumulative complete response or better rate at 18 months", { route: "canonical", code: "complete-response-or-better" }],
    ["Complete remission or complete remission with incomplete hematologic recovery", { route: "canonical", code: "composite-complete-remission" }],
    ["CR/CRi", { route: "canonical", code: "composite-complete-remission" }],
    ["MRD-negative complete response rate", { route: "canonical", code: "mrd-negative-complete-response" }],
    ["Clinical complete response managed with watch-and-wait", { route: "canonical", code: "clinical-complete-response" }],
    ["3-year non-relapse mortality", { route: "canonical", code: "non-relapse-mortality" }],
    ["Breast cancer-free interval", { route: "canonical", code: "breast-cancer-free-interval" }],
    ["Invasive breast cancer recurrence-free interval", { route: "canonical", code: "invasive-breast-cancer-recurrence-free-interval" }],
    ["Clinical progression", { route: "canonical", code: "clinical-progression" }],
    ["Biochemical or clinical failure", { route: "canonical", code: "biochemical-or-clinical-failure" }],
    ["Disease-related treatment failure", { route: "canonical", code: "disease-related-treatment-failure" }],
    ["Local treatment failure", { route: "canonical", code: "local-treatment-failure" }],
    ["Ipsilateral breast tumour recurrence", { route: "canonical", code: "ipsilateral-breast-tumour-recurrence" }],
    ["New contralateral breast cancer", { route: "canonical", code: "contralateral-breast-cancer" }],
    ["Any axillary recurrence", { route: "canonical", code: "axillary-recurrence" }],
    ["Any cardiac event", { route: "canonical", code: "cardiac-event" }],
    ["Premature ovarian insufficiency at 12 months", { route: "canonical", code: "premature-ovarian-insufficiency" }],
    ["Menstrual resumption at 12 months", { route: "canonical", code: "menstrual-resumption" }],
    ["At least one live birth", { route: "canonical", code: "live-birth" }],
    ["Good or excellent cosmetic outcome at 3 years", { route: "canonical", code: "cosmetic-outcome" }],
    ["Erectile function not firm enough for intercourse", { route: "canonical", code: "erectile-function" }],
    ["No urinary incontinence", { route: "canonical", code: "urinary-incontinence" }],
    ["Faecal leakage", { route: "canonical", code: "faecal-leakage" }],
    ["hCG normalisation", { route: "canonical", code: "hcg-normalisation" }],
    ["Global quality of life", { route: "canonical", code: "quality-of-life" }],
    ["Health-related quality of life", { route: "canonical", code: "quality-of-life" }],
    // Table 1 rows go to baselines.
    ["Age", { route: "baseline", characteristic: "age" }],
    ["Age group: 55 to 59 years", { route: "baseline", characteristic: "age" }],
    ["Age stratum at consent: over 9 to 14 years", { route: "baseline", characteristic: "age" }],
    ["Tobacco exposure: former smoker", { route: "baseline", characteristic: "demographics-social" }],
    ["Table 1: Baseline age (years)", { route: "baseline", characteristic: "age" }],
    ["Baseline sex", { route: "baseline", characteristic: "sex" }],
    ["Age at diagnosis", { route: "baseline", characteristic: "age" }],
    ["Median age at baseline", { route: "baseline", characteristic: "age" }],
    ["Age at menarche", { route: "baseline", characteristic: "demographics-social" }],
    ["Female sex", { route: "baseline", characteristic: "sex" }],
    ["Sex: Male", { route: "baseline", characteristic: "sex" }],
    ["Race: White", { route: "baseline", characteristic: "demographics-social" }],
    ["Marital status", { route: "baseline", characteristic: "demographics-social" }],
    ["Body mass index", { route: "baseline", characteristic: "demographics-social" }],
    // Near misses stay none: composites, deaths counted in, other thresholds, and outcomes that only start with a demographic word.
    ["Partial response or stable disease", { route: "none" }],
    ["Progressive disease or stable disease for less than 6 months", { route: "none" }],
    ["Composite complete remission or partial response", { route: "none" }],
    ["Overall survival by renal function", { route: "none" }],
    ["Second primary cancer-free survival", { route: "none" }],
    ["PSA progression-free survival", { route: "none" }],
    ["Symptomatic skeletal event-free survival", { route: "none" }],
    ["Time to first symptomatic skeletal event or death", { route: "none" }],
    ["Treatment-related death or second malignancy as first event", { route: "none" }],
    ["Deep molecular response (MR4.5)", { route: "none" }],
    ["Very good partial response or better with no detectable residual disease", { route: "none" }],
    ["Anaemia, transfusion independent at baseline", { route: "none" }],
    ["Secondary cardiac events (asymptomatic or mildly symptomatic LVEF drop)", { route: "none" }],
    ["Time to PSA progression or death", { route: "none" }],
    ["Time to major molecular response", { route: "none" }],
    ["Loss of major molecular response", { route: "none" }],
    ["Partial response duration", { route: "none" }],
    ["Very good partial response with MRD negativity", { route: "none" }],
    ["Discontinuation before progression", { route: "none" }],
    ["Baseline renal function", { route: "none" }],
    ["Grade 3 hearing loss", { route: "none" }],
    ["Race: survival by group", { route: "none" }],
    ["Disease progression", { route: "none" }],
    ["Time to best response", { route: "none" }],
    // A composite of response and progression, and stable disease held for a set time (clinical benefit, a v2 code).
    ["Time to response or progression", { route: "none" }],
    ["Time to objective response or progression", { route: "none" }],
    ["Time to response and/or progression", { route: "none" }],
    ["Stable disease lasting at least 6 months", { route: "none" }],
    ["Stable disease for at least 24 weeks", { route: "none" }],
    ["Stable disease \u2265 6 months", { route: "none" }],
    ["Stable disease of 16 weeks or longer", { route: "none" }],
    ["Age-adjusted incidence", { route: "none" }],
    ["Age at diagnosis of attention deficit hyperactivity disorder", { route: "none" }],
    ["Stage IV at diagnosis", { route: "none" }],
    // Wrong-match guards for BF-LABELS endpoint rules.
    ["Time to complete response or better", { route: "none" }],
    ["CR or CRi with undetectable MRD", { route: "none" }],
    ["MRD-negative complete response or better", { route: "none" }],
    ["Pathological complete response or sustained clinical complete response", { route: "none" }],
    ["Freedom from biochemical or clinical failure", { route: "none" }],
    ["Any recurrence or contralateral breast cancer", { route: "none" }],
    ["New contralateral breast cancer as a share of invasive disease-free survival events", { route: "none" }],
    ["Acute recovery from cardiac event", { route: "none" }],
    ["Baseline EPIC-26 urinary incontinence score", { route: "none" }],
    ["Baseline erectile function", { route: "none" }],
    ["Time to deterioration of quality of life", { route: "none" }],
    ["Definitive degradation of quality of life at 6 months", { route: "none" }],
    ["Quality of life-adjusted survival", { route: "none" }],
    ["QLQ-C30 global health status / quality of life", { route: "none" }],
    ["Quality of life pain subscale", { route: "none" }],
    ["Quality of life subscales through month twelve", { route: "none" }],
    ["HRQoL dropout by month 36 (QL scale)", { route: "none" }],
    // A code version 2 already had is never proposed: the reviewer chose none with it in view.
    ["Overall survival", { route: "none" }],
    ["Objective response rate", { route: "none" }],
  ];
  it.each(cases)("%s", (label, expected) => expect(routeEndpointLabel(label)).toEqual(expected));

  it("proposes only rows version 2 did not have", () => {
    for (const rule of ENDPOINT_LABEL_RULES) expect(v2.has(rule.code), rule.code).toBe(false);
  });

  it("ignores case, dashes and spacing", () => {
    expect(routeEndpointLabel("  PARTIAL   response ")).toEqual({ route: "canonical", code: "pr" });
    expect(routeEndpointLabel("Treatment\u2013related deaths")).toEqual({ route: "canonical", code: "ae-death" });
  });
});

describe("expanded group characteristics", () => {
  it("keeps every version 2 characteristic and adds eleven, with other last", () => {
    for (const c of GROUP_CHARACTERISTICS) expect(EXPANDED_GROUP_CHARACTERISTICS).toContain(c);
    expect(ADDED_GROUP_CHARACTERISTICS).toHaveLength(11);
    for (const c of ADDED_GROUP_CHARACTERISTICS) expect(GROUP_CHARACTERISTICS as readonly string[]).not.toContain(c);
    expect(EXPANDED_GROUP_CHARACTERISTICS).toHaveLength(GROUP_CHARACTERISTICS.length + 11);
    expect(EXPANDED_GROUP_CHARACTERISTICS.at(-1)).toBe("other");
    for (const rule of CHARACTERISTIC_RULES) expect(rule.characteristic).not.toBe("other");
  });

  const cases: [string, string][] = [
    ["Married", "demographics-social"], ["Unemployed", "demographics-social"], ["White", "demographics-social"],
    ["Medicare", "demographics-social"], ["Current smokers", "demographics-social"], ["Higher education", "demographics-social"],
    ["Secondary or tertiary education", "demographics-social"], ["Breastfeeding practice", "demographics-social"],
    ["Anal sex", "demographics-social"], ["4\u20137 children", "demographics-social"], ["Postmenopausal", "demographics-social"],
    ["Low income, up to 50% of the national mean", "demographics-social"], ["HEI-2015 58.3 to 64.6 (second of five score groups)", "demographics-social"],
    ["Rural", "geography-region"], ["Urban residence", "geography-region"], ["Serbia", "geography-region"], ["North West", "geography-region"],
    ["2018", "calendar-period"], ["1999-2002", "calendar-period"], ["Diagnosed 1995 to 2010", "calendar-period"], ["1990s", "calendar-period"],
    ["Breast", "cancer-type"], ["Non-Hodgkin lymphoma", "cancer-type"], ["Cervix uteri", "cancer-type"], ["All sites", "cancer-type"],
    ["All sites but skin", "cancer-type"], ["Rectal, female, 2017", "cancer-type"],
    ["Liver metastases", "organ-site"], ["Left-sided primary", "organ-site"], ["Visceral disease", "organ-site"], ["Unifocal", "organ-site"],
    ["Positive margin", "surgical-margin"], ["R0 resection", "surgical-margin"],
    ["Second-line", "line-of-therapy"], ["Relapsed or refractory", "line-of-therapy"],
    ["High risk", "risk-score"], ["Intermediate cytogenetic risk", "risk-score"], ["Family history of cancer", "risk-score"],
    ["Hypertension", "comorbidity"], ["HIV Positive", "comorbidity"], ["No chronic disease", "comorbidity"],
    ["PSMA PET staged", "imaging-feature"], ["Calcifications present", "imaging-feature"],
    ["Community sites", "care-setting"], ["Treated at a private hospital", "care-setting"], ["Tertiary", "care-setting"],
    ["CD8 cell density at or above the median at the invasive margin", "biomarker"], ["Baseline creatinine > 1 mg/dl", "biomarker"],
    ["Gleason grade 8+", "histology"], ["Stage III", "stage"], ["ECOG PS 0", "performance-status"], ["Both sexes", "sex"],
    ["Early onset", "age"],
  ];
  it.each(cases)("%s -> %s", (label, expected) => expect(classifyGroupCharacteristic(label).characteristic).toBe(expected));

  it("reports every kind a joint stratum names, in rule order", () => {
    expect(classifyGroupCharacteristic("Rectal, female, 2017").matched).toEqual(["cancer-type", "sex", "calendar-period"]);
    expect(classifyGroupCharacteristic("Married").matched).toEqual(["demographics-social"]);
  });

  it("lets a biomarker or subtype outrank the disease words that qualify it", () => {
    const cases: [string, string[]][] = [
      ["Triple-negative breast cancer", ["subtype"]],
      ["Triple-negative tumours", ["subtype"]],
      ["HER2-positive breast cancer", ["biomarker"]],
      ["HER2-positive tumours", ["biomarker"]],
      ["Luminal A breast cancer", ["subtype"]],
      ["Luminal B tumours", ["subtype"]],
      ["PD-L1-positive tumours", ["biomarker"]],
      ["Combined positive score \u2265 10", ["biomarker"]],
      ["PD-L1 CPS \u2265 1 tumours", ["biomarker"]],
      ["Patients with PD-L1-positive gastric cancer", ["biomarker"]],
    ];
    for (const [label, matched] of cases) {
      expect(classifyGroupCharacteristic(label), label).toEqual({ characteristic: matched[0], matched, uninformative: false });
    }
    // A cancer type with no biomarker or subtype still names a cancer type, and "all sites" stays one.
    expect(classifyGroupCharacteristic("Breast cancer").matched).toEqual(["cancer-type"]);
    expect(classifyGroupCharacteristic("Rectal, female, 2017").matched).toEqual(["cancer-type", "sex", "calendar-period"]);
    // Two specific readings still compete: neither is a qualifier of the other.
    expect(classifyGroupCharacteristic("HER2-positive luminal B breast cancer").matched).toEqual(["biomarker", "subtype"]);
    // Disease words do not compete with stage, organ-site, histology, risk-score or prior-treatment.
    expect(classifyGroupCharacteristic("Stage III colon cancer").matched).toEqual(["stage"]);
    expect(classifyGroupCharacteristic("Bone metastases").matched).toEqual(["organ-site"]);
    expect(classifyGroupCharacteristic("Tumour grade").matched).toEqual(["histology"]);
    expect(classifyGroupCharacteristic("Significant family history of breast or ovarian cancer").matched).toEqual(["risk-score"]);
    expect(classifyGroupCharacteristic("Prior endocrine therapy").matched).toEqual(["prior-treatment"]);
    expect(classifyGroupCharacteristic("Without prior chemotherapy for advanced breast cancer").matched).toEqual(["prior-treatment"]);
  });

  it("avoids false multi-matches on shared words and keeps genuinely joint strata multi-matched", () => {
    // Prior treatment and line of therapy do not double-match treatment-received unless a separate treatment is named.
    expect(classifyGroupCharacteristic("Prior chemotherapy").matched).toEqual(["prior-treatment"]);
    expect(classifyGroupCharacteristic("No prior radiotherapy").matched).toEqual(["prior-treatment"]);
    expect(classifyGroupCharacteristic("Previous gastrectomy (total or partial)").matched).toEqual(["prior-treatment"]);
    expect(classifyGroupCharacteristic("Prior chemotherapy, treated with pembrolizumab").matched).toEqual(["prior-treatment", "treatment-received"]);
    expect(classifyGroupCharacteristic("Line of treatment").matched).toEqual(["line-of-therapy"]);
    expect(classifyGroupCharacteristic("Number of previous lines of therapy").matched).toEqual(["line-of-therapy"]);
    expect(classifyGroupCharacteristic("Received 2 prior lines of treatment").matched).toEqual(["line-of-therapy"]);
    expect(classifyGroupCharacteristic("Third-line treatment").matched).toEqual(["line-of-therapy"]);
    // Surgical margins, biomarker scores, Gleason score, study sites, marginal zone, genomic regions, vaginal sex, BCLC.
    expect(classifyGroupCharacteristic("Negative surgical margins").matched).toEqual(["surgical-margin"]);
    expect(classifyGroupCharacteristic("PD-L1 combined positive score of at least 10%").matched).toEqual(["biomarker"]);
    expect(classifyGroupCharacteristic("HRD score of 42 or more").matched).toEqual(["biomarker"]);
    expect(classifyGroupCharacteristic("High-risk HPV").matched).toEqual(["biomarker"]);
    expect(classifyGroupCharacteristic("Gleason score 8-10 at diagnosis").matched).toEqual(["histology"]);
    expect(classifyGroupCharacteristic("Participants enrolled at sites in Japan").matched).toEqual(["geography-region"]);
    expect(classifyGroupCharacteristic("Patients enrolled at study sites in China").matched).toEqual(["geography-region"]);
    expect(classifyGroupCharacteristic("Marginal zone lymphoma").matched).toEqual(["cancer-type"]);
    expect(classifyGroupCharacteristic("Unmutated immunoglobulin heavy-chain variable region genes").matched).toEqual(["biomarker"]);
    expect(classifyGroupCharacteristic("Reported ever having vaginal sex").matched).toEqual(["demographics-social"]);
    expect(classifyGroupCharacteristic("Barcelona Clinic Liver Cancer stage B").matched).toEqual(["stage"]);
    // New high-volume single-characteristic additions.
    expect(classifyGroupCharacteristic("Hormone receptor-positive").matched).toEqual(["biomarker"]);
    expect(classifyGroupCharacteristic("ER-negative disease").matched).toEqual(["biomarker"]);
    expect(classifyGroupCharacteristic("Proficient mismatch repair").matched).toEqual(["biomarker"]);
    expect(classifyGroupCharacteristic("ATM alteration").matched).toEqual(["biomarker"]);
    expect(classifyGroupCharacteristic("1p/19q codeleted").matched).toEqual(["biomarker"]);
    expect(classifyGroupCharacteristic("Central nervous system metastases at baseline").matched).toEqual(["organ-site"]);
    expect(classifyGroupCharacteristic("Nonvisceral disease").matched).toEqual(["organ-site"]);
    expect(classifyGroupCharacteristic("Leiomyosarcoma").matched).toEqual(["cancer-type"]);
    expect(classifyGroupCharacteristic("DLBCL").matched).toEqual(["cancer-type"]);
    expect(classifyGroupCharacteristic("Long-course chemoradiotherapy").matched).toEqual(["treatment-received"]);
    expect(classifyGroupCharacteristic("Native Hawaiian").matched).toEqual(["demographics-social"]);
    expect(classifyGroupCharacteristic("Saudi").matched).toEqual(["demographics-social"]);
    expect(classifyGroupCharacteristic("Saudi Arabia").matched).toEqual(["geography-region"]);
    // Wrong-match guards: ambiguous or unrelated labels must NOT be misclassified.
    expect(classifyGroupCharacteristic("Follow-up time from the first returned guaiac faecal occult blood test kit").matched).toEqual([]);
    expect(classifyGroupCharacteristic("Japanese patients").matched).toEqual([]);
    expect(classifyGroupCharacteristic("Men aged 55 to 59 years").matched).toEqual(["age", "sex"]);
    expect(classifyGroupCharacteristic("Women with 1 lifetime sexual partner").matched).toEqual(["demographics-social", "sex"]);
    expect(classifyGroupCharacteristic("Rural region, men").matched).toEqual(["sex", "geography-region"]);
    expect(classifyGroupCharacteristic("Ovarian cancer, Clinical stage IV").matched).toEqual(["stage", "cancer-type"]);
    expect(classifyGroupCharacteristic("Uterus, stage III").matched).toEqual(["stage", "cancer-type"]);
    expect(classifyGroupCharacteristic("Everolimus (Brain cancer; kidney cancer; pancreatic neuroendocrine tumor)").matched).toEqual(["histology", "cancer-type"]);
  });

  it("leaves labels that name no characteristic as other, and says why", () => {
    for (const label of ["Total", "Yes", "No", "Other", "Unknown", "All patients", "Overall", "2"]) {
      expect(classifyGroupCharacteristic(label), label).toEqual({ matched: [], uninformative: true });
    }
    for (const label of ["Middle", "Low", "Private", "Contracted"]) {
      expect(classifyGroupCharacteristic(label), label).toEqual({ characteristic: undefined, matched: [], uninformative: false });
    }
  });
});
