/**
 * Shared canonical vocabulary for clinical trial entry rules and patient chart facts.
 *
 * Rules keep their original source words untouched on every record (`atom.finding`,
 * `atom.quantity`, `atom.unit`, `atom.agentOrClass`, `rule.source.quote`). Both TypeScript
 * (`evaluateRule` in `criterion.ts`) and the Lean differential exporter
 * (`scripts/certificate/patient/export.ts`) resolve keys through this module so Lean and TS
 * agree with 0 mismatches.
 *
 * - Number key normalization is deterministic (spelling/case/unit formatting only; never
 *   conflates distinct measurement scales such as mg/dL vs xULN or /mm3 vs 10^9/L).
 * - Finding and treatment synonym maps contain ONLY true clinical synonyms audited via
 *   Claude Batch (`<= 2%` serious-error bar per class). Clinically distinct concepts
 *   (e.g. treated vs untreated brain metastases) remain separate.
 */

const NUMBER_QUANTITY_ALIASES: Readonly<Record<string, string>> = {
  // Performance status
  ecog: "ecogScore",
  ecogscore: "ecogScore",
  ecogps: "ecogScore",
  ecogperformancestatus: "ecogScore",
  ecogperformancestatusscore: "ecogScore",
  whops: "ecogScore",
  whoperformancestatus: "ecogScore",
  karnofsky: "karnofsky",
  karnofskyscore: "karnofsky",
  karnofskyperformancestatus: "karnofsky",
  kps: "karnofsky",
  // Age
  age: "ageYears",
  ageyears: "ageYears",
  patientage: "ageYears",
  // Liver function
  alt: "alt",
  alanineaminotransferase: "alt",
  alanineaminotransferasealt: "alt",
  alaninetransaminase: "alt",
  sgpt: "alt",
  sgptalt: "alt",
  ast: "ast",
  aspartateaminotransferase: "ast",
  aspartateaminotransferaseast: "ast",
  aspartatetransaminase: "ast",
  sgot: "ast",
  sgotast: "ast",
  bilirubin: "bilirubin",
  totalbilirubin: "bilirubin",
  serumbilirubin: "bilirubin",
  bilirubintotal: "bilirubin",
  serumtotalbilirubin: "bilirubin",
  totalserumbilirubin: "bilirubin",
  directbilirubin: "directBilirubin",
  alkalinephosphatase: "alkalinePhosphatase",
  alp: "alkalinePhosphatase",
  alkphos: "alkalinePhosphatase",
  albumin: "albumin",
  serumalbumin: "albumin",
  childpughscore: "childPughScore",
  // Hematology
  platelets: "platelets",
  platelet: "platelets",
  plateletcount: "platelets",
  anc: "anc",
  absoluteneutrophilcount: "anc",
  absoluteneutrophilcountanc: "anc",
  neutrophilcount: "anc",
  neutrophils: "anc",
  hemoglobin: "hemoglobin",
  haemoglobin: "hemoglobin",
  hb: "hemoglobin",
  hgb: "hemoglobin",
  wbc: "wbc",
  wbccount: "wbc",
  whitebloodcellcount: "wbc",
  leukocytes: "wbc",
  leucocytes: "wbc",
  // Renal
  creatinine: "creatinine",
  serumcreatinine: "creatinine",
  creatininelevel: "creatinine",
  crcl: "crcl",
  creatinineclearance: "crcl",
  creatinineclearancemlmin: "crcl",
  calculatedcreatinineclearance: "crcl",
  estimatedcreatinineclearance: "crcl",
  // Cardiac
  lvef: "lvef",
  lvefpercent: "lvef",
  leftventricularejectionfraction: "lvef",
  leftventricularejectionfractionlvef: "lvef",
  qtcf: "qtcf",
  qtcfinterval: "qtcf",
  // Biomarkers & general
  pdl1tps: "pdl1Tps",
  pdl1expression: "pdl1Tps",
  pdl1tumorproportionscore: "pdl1Tps",
  lifeexpectancy: "lifeExpectancy",
  priorsystemiclines: "priorSystemicLines",
};

/** Normalize a numeric quantity name (spelling/casing/exact lab aliases only). */
export function normalizeNumberQuantity(quantity: string): string {
  const key = quantity.toLowerCase().replace(/[^a-z0-9]/g, "");
  return NUMBER_QUANTITY_ALIASES[key] ?? key;
}

/** Normalize a numeric unit string without ever conflating distinct measurement scales. */
export function normalizeNumberUnit(unit: string): string {
  const raw = unit
    .trim()
    .toLowerCase()
    .replace(/×/g, "x")
    .replace(/³|³/g, "^3")
    .replace(/[µμ]/g, "u");

  if (raw.includes("uln") || raw.includes("upper limit of normal") || raw.includes("upperlimitofnormal")) {
    return "xULN";
  }

  const compact = raw
    .replace(/\bcells?\b|\btimes\b|\s+/g, "")
    .replace(/\^/g, "")
    .replace(/^x+/, "");

  if (compact === "/ul" || compact === "/mm3" || compact === "/mcl") return "/mm3";
  if (
    compact === "109/l" ||
    compact === "10e9/l" ||
    compact === "k/ul" ||
    compact === "103/ul" ||
    compact === "103/mm3" ||
    compact === "thousand/ul" ||
    compact === "thousand/mm3"
  ) {
    return "10^9/L";
  }
  if (compact === "g/dl" || compact === "gm/dl") return "g/dL";
  if (compact === "mg/dl") return "mg/dL";
  if (compact === "ml/min") return "mL/min";
  if (compact === "%" || compact === "percent" || compact === "percentage") return "%";
  if (compact === "year" || compact === "years" || compact === "yr" || compact === "yrs") return "years";
  if (compact === "month" || compact === "months" || compact === "mo" || compact === "mos") return "months";
  if (compact === "week" || compact === "weeks" || compact === "wk" || compact === "wks") return "weeks";
  if (compact === "day" || compact === "days") return "days";
  if (compact === "score" || compact === "grade" || compact === "points" || compact === "ecog" || compact === "ecogscore") {
    return "score";
  }
  if (compact === "line" || compact === "lines") return "lines";
  if (compact === "cycle" || compact === "cycles") return "cycles";
  if (compact === "dose" || compact === "doses") return "doses";
  if (compact === "ms" || compact === "msec" || compact === "milliseconds") return "ms";
  if (compact === "mmhg") return "mmHg";
  return compact;
}

/** Canonical `[quantity, unit]` pair for numeric rule atoms and patient facts. */
export function normalizeNumberKey(quantity: string, unit: string): [string, string] {
  return [normalizeNumberQuantity(quantity), normalizeNumberUnit(unit)];
}

/** Normalize raw finding/treatment slug formatting (lowercase, hyphenated). */
export function normalizeSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-");
}

import { CANONICAL_FINDING_ALIASES, CANONICAL_TREATMENT_ALIASES } from "./canonical-vocab-aliases";

export { CANONICAL_FINDING_ALIASES, CANONICAL_TREATMENT_ALIASES };

/** Map a finding name to its audited canonical finding slug (or normalized self). */
export function canonicalFinding(finding: string): string {
  const norm = normalizeSlug(finding);
  return CANONICAL_FINDING_ALIASES[finding] ?? CANONICAL_FINDING_ALIASES[norm] ?? norm;
}

/** Map a treatment `agentOrClass` to its audited canonical slug (or normalized self). */
export function canonicalTreatment(agentOrClass: string): string {
  const norm = normalizeSlug(agentOrClass);
  return CANONICAL_TREATMENT_ALIASES[agentOrClass] ?? CANONICAL_TREATMENT_ALIASES[norm] ?? norm;
}

/**
 * One-way pharmacological drug-to-class taxonomy used ONLY when projecting a patient's
 * stated prior treatment (`statusTreatment: "given" | "stopped-early"`) into patient facts.
 * Never used to merge distinct rule concepts bidirectionally.
 */
export const PATIENT_TREATMENT_CLASSES: Readonly<Record<string, readonly string[]>> = {
  pembrolizumab: [
    "anti-pd-1",
    "pd1-pdl1-inhibitor",
    "pd-1-or-pd-l1-inhibitor",
    "immune-checkpoint-inhibitor",
    "t-cell-co-stimulation-or-checkpoint-pathway-targeted-antibody-or-drug",
    "immunotherapy",
    "systemic-anticancer-therapy",
    "systemic-anti-cancer-therapy",
    "systemic-therapy",
  ],
  nivolumab: [
    "anti-pd-1",
    "pd1-pdl1-inhibitor",
    "pd-1-or-pd-l1-inhibitor",
    "immune-checkpoint-inhibitor",
    "t-cell-co-stimulation-or-checkpoint-pathway-targeted-antibody-or-drug",
    "immunotherapy",
    "systemic-anticancer-therapy",
    "systemic-anti-cancer-therapy",
    "systemic-therapy",
  ],
  cemiplimab: [
    "anti-pd-1",
    "pd1-pdl1-inhibitor",
    "pd-1-or-pd-l1-inhibitor",
    "immune-checkpoint-inhibitor",
    "t-cell-co-stimulation-or-checkpoint-pathway-targeted-antibody-or-drug",
    "immunotherapy",
    "systemic-anticancer-therapy",
    "systemic-anti-cancer-therapy",
    "systemic-therapy",
  ],
  atezolizumab: [
    "anti-pd-l1",
    "pd1-pdl1-inhibitor",
    "pd-1-or-pd-l1-inhibitor",
    "immune-checkpoint-inhibitor",
    "t-cell-co-stimulation-or-checkpoint-pathway-targeted-antibody-or-drug",
    "immunotherapy",
    "systemic-anticancer-therapy",
    "systemic-anti-cancer-therapy",
    "systemic-therapy",
  ],
  durvalumab: [
    "anti-pd-l1",
    "pd1-pdl1-inhibitor",
    "pd-1-or-pd-l1-inhibitor",
    "immune-checkpoint-inhibitor",
    "t-cell-co-stimulation-or-checkpoint-pathway-targeted-antibody-or-drug",
    "immunotherapy",
    "systemic-anticancer-therapy",
    "systemic-anti-cancer-therapy",
    "systemic-therapy",
  ],
  avelumab: [
    "anti-pd-l1",
    "pd1-pdl1-inhibitor",
    "pd-1-or-pd-l1-inhibitor",
    "immune-checkpoint-inhibitor",
    "t-cell-co-stimulation-or-checkpoint-pathway-targeted-antibody-or-drug",
    "immunotherapy",
    "systemic-anticancer-therapy",
    "systemic-anti-cancer-therapy",
    "systemic-therapy",
  ],
  ipilimumab: [
    "anti-ctla-4",
    "immune-checkpoint-inhibitor",
    "t-cell-co-stimulation-or-checkpoint-pathway-targeted-antibody-or-drug",
    "immunotherapy",
    "systemic-anticancer-therapy",
    "systemic-anti-cancer-therapy",
    "systemic-therapy",
  ],
  tremelimumab: [
    "anti-ctla-4",
    "immune-checkpoint-inhibitor",
    "t-cell-co-stimulation-or-checkpoint-pathway-targeted-antibody-or-drug",
    "immunotherapy",
    "systemic-anticancer-therapy",
    "systemic-anti-cancer-therapy",
    "systemic-therapy",
  ],
  cisplatin: ["platinum-based-chemotherapy", "chemotherapy", "systemic-chemotherapy", "systemic-anticancer-therapy", "systemic-therapy"],
  carboplatin: ["platinum-based-chemotherapy", "chemotherapy", "systemic-chemotherapy", "systemic-anticancer-therapy", "systemic-therapy"],
  oxaliplatin: ["platinum-based-chemotherapy", "chemotherapy", "systemic-chemotherapy", "systemic-anticancer-therapy", "systemic-therapy"],
  doxorubicin: ["anthracycline", "chemotherapy", "systemic-chemotherapy", "systemic-anticancer-therapy", "systemic-therapy"],
  epirubicin: ["anthracycline", "chemotherapy", "systemic-chemotherapy", "systemic-anticancer-therapy", "systemic-therapy"],
  cyclophosphamide: ["chemotherapy", "systemic-chemotherapy", "systemic-anticancer-therapy", "systemic-therapy"],
  paclitaxel: ["taxane", "chemotherapy", "systemic-chemotherapy", "systemic-anticancer-therapy", "systemic-therapy"],
  docetaxel: ["taxane", "chemotherapy", "systemic-chemotherapy", "systemic-anticancer-therapy", "systemic-therapy"],
  vincristine: ["chemotherapy", "systemic-chemotherapy", "systemic-anticancer-therapy", "systemic-therapy"],
  capecitabine: ["chemotherapy", "systemic-chemotherapy", "systemic-anticancer-therapy", "systemic-therapy"],
  trastuzumab: ["anti-her2-therapy", "systemic-anticancer-therapy", "systemic-therapy"],
  pertuzumab: ["anti-her2-therapy", "systemic-anticancer-therapy", "systemic-therapy"],
  abiraterone: ["androgen-receptor-pathway-inhibitor", "hormonal-therapy", "systemic-anticancer-therapy", "systemic-therapy"],
  enzalutamide: ["androgen-receptor-pathway-inhibitor", "hormonal-therapy", "systemic-anticancer-therapy", "systemic-therapy"],
  rituximab: ["anti-cd20-antibody", "systemic-anticancer-therapy", "systemic-therapy"],
};

/**
 * Extract canonical component drugs and pharmacological classes from a patient chart's
 * stated treatment agent string (e.g. "carboplatin, paclitaxel, doxorubicin, cyclophosphamide,
 * and pembrolizumab", "R-CHOP", "modified FOLFOX6", "AC and taxane", "cisplatin-based chemotherapy").
 */
export function expandChartTreatmentAgents(rawAgent: string): string[] {
  const text = rawAgent.trim().toLowerCase();
  const out = new Set<string>();
  const add = (slug: string) => {
    const c = canonicalTreatment(slug);
    out.add(c);
    for (const cls of PATIENT_TREATMENT_CLASSES[c] ?? []) {
      out.add(canonicalTreatment(cls));
    }
  };

  add(text);

  // Common oncology regimen abbreviations and multi-agent phrases
  if (/\br-?chop\b/.test(text)) {
    for (const d of ["rituximab", "cyclophosphamide", "doxorubicin", "vincristine"]) add(d);
  }
  if (/\bfolfox\d*\b/.test(text)) {
    for (const d of ["oxaliplatin", "fluorouracil"]) add(d);
  }
  if (/\bac\b/.test(text)) {
    for (const d of ["doxorubicin", "cyclophosphamide"]) add(d);
  }
  if (/anthracycline/.test(text)) {
    add("anthracycline");
    add("chemotherapy");
    add("systemic-anticancer-therapy");
  }
  if (/taxane/.test(text)) {
    add("taxane");
    add("chemotherapy");
    add("systemic-anticancer-therapy");
  }
  if (/platinum/.test(text)) {
    add("platinum-based-chemotherapy");
    add("chemotherapy");
    add("systemic-anticancer-therapy");
  }
  if (/chemotherapy/.test(text)) {
    add("chemotherapy");
    add("systemic-chemotherapy");
    add("systemic-anticancer-therapy");
    add("systemic-therapy");
  }

  // Match any known drug token appearing in a multi-agent list
  for (const drug of Object.keys(PATIENT_TREATMENT_CLASSES)) {
    if (new RegExp(`\\b${drug.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(text)) {
      add(drug);
    }
  }

  return [...out];
}
