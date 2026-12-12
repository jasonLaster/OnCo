/** Shared screening rules. The browser needs only the projection below, never the graph or interaction corpus. */
export type DdiGate = "acid-suppression" | "pgp-inhibitor" | "cyp2c8-inhibitor" | "cyp1a2-inhibitor"
  | "in-plan-cyp3a4-inducer" | "in-plan-cyp3a4-inhibitor" | "warfarin-inr";

export const DDI_EXPOSURES = ["acidReducer", "pgpComedication", "cyp2c8Comedication", "cyp1a2Comedication"] as const;
type Dimension = typeof DDI_EXPOSURES[number] | "anticoagulation" | "cyp3a4Comedication";
type Facts = Readonly<Record<string, string | readonly string[] | undefined>>;
type Warning = {
  option: string; gate: DdiGate; kind: "contraindication"; severity: "warning"; dimension: Dimension;
  values: readonly string[]; drugs: string[]; deferredToModel: false; basis: string; detail: string;
};

export type DdiIndex = {
  acid: Record<string, string>;
  pgp: string[];
  cyp2c8: string[];
  cyp1a2: string[];
  substrates: string[];
  inducer: Record<string, "strong" | "moderate">;
  inhibitor: Record<string, "strong" | "moderate">;
  inr: string[];
};

// Checked in full against the server's ddiIndex() by patient-safety-ddi.test.ts.
export const DDI_LITE: DdiIndex = {
  acid: {
    "erlotinib": "Avoid PPIs. Give erlotinib 10 hours after and at least 2 hours before an H2 antagonist; separate antacids by several hours.",
    "gefitinib": "Avoid PPIs if possible; if one is needed, take gefitinib 12 hours after the last PPI dose or 12 hours before the next. Take gefitinib 6 hours before or after an H2 antagonist or antacid.",
    "selpercatinib": "With a PPI, take selpercatinib with food. Take 2 hours before or 10 hours after an H2 antagonist; separate antacids by 2 hours.",
    "sotorasib": "Avoid PPIs and H2 antagonists; if an acid reducer is needed, take sotorasib 4 hours before or 10 hours after a local antacid.",
    "neratinib": "Avoid PPIs. Take neratinib 2 hours before or 10 hours after an H2 antagonist; take it at least 3 hours after an antacid.",
    "acalabrutinib": "Capsules: avoid PPIs and take 2 hours before an H2 antagonist or antacid. Tablets (maleate, 2022): no restriction.",
    "dasatinib": "Avoid PPIs and H2 antagonists; give antacids at least 2 hours before or after.",
    "nilotinib": "PPIs lower exposure; H2 antagonists 10 hours before or 2 hours after; antacids 2 hours apart.",
    "bosutinib": "Avoid PPIs; use short-acting antacids or H2 antagonists separated by more than 2 hours.",
    "pazopanib": "Avoid acid-reducing agents; if one cannot be avoided, the US label advises a short-acting antacid in place of a PPI or H2 antagonist, taken several hours apart from pazopanib."
  },
  pgp: [
    "afatinib", "apixaban", "digoxin", "doxorubicin", "everolimus", "gilteritinib",
    "lenalidomide", "pomalidomide", "pralsetinib", "romidepsin", "talazoparib", "venetoclax",
    "vincristine",
  ],
  cyp2c8: [
    "apalutamide", "dabrafenib", "dabrafenib-trametinib", "enzalutamide", "paclitaxel", "tucatinib",
  ],
  cyp1a2: [
    "erlotinib", "pomalidomide", "theophylline", "tizanidine", "vorasidenib",
  ],
  substrates: [
    "abemaciclib", "abiraterone", "acalabrutinib", "adagrasib", "alectinib", "alpelisib",
    "apalutamide", "apixaban", "asciminib", "avapritinib", "axitinib", "bortezomib",
    "bosutinib", "brentuximab-vedotin", "brigatinib", "cabazitaxel", "cabozantinib", "capivasertib",
    "capmatinib-tepotinib", "crizotinib", "cyclosporine", "dabrafenib", "dabrafenib-trametinib", "darolutamide",
    "dasatinib", "docetaxel", "doxorubicin", "elacestrant", "encorafenib", "enfortumab-vedotin",
    "entrectinib", "enzalutamide", "erlotinib", "etoposide", "everolimus", "exemestane",
    "fedratinib", "futibatinib", "gefitinib", "gilteritinib", "hormonal-contraceptive", "ibrutinib",
    "idelalisib", "imatinib", "irinotecan", "ivosidenib", "ixazomib", "lapatinib",
    "larotrectinib", "lazertinib", "lorlatinib", "lurbinectedin", "methadone", "midazolam",
    "midostaurin", "mirvetuximab-soravtansine", "neratinib", "nilotinib", "olaparib", "osimertinib",
    "paclitaxel", "pacritinib", "palbociclib", "pazopanib", "pemigatinib", "pirtobrutinib",
    "polatuzumab-vedotin", "pomalidomide", "ponatinib", "pralsetinib", "quizartinib", "regorafenib",
    "relacorilant", "repotrectinib", "revumenib", "ribociclib", "ripretinib", "romidepsin",
    "ruxolitinib", "selpercatinib", "simvastatin", "sotorasib", "sunitinib", "sunvozertinib",
    "tamoxifen", "trabectedin", "trastuzumab-emtansine", "tucatinib", "vemurafenib", "venetoclax",
    "vinblastine", "vincristine", "zanubrutinib",
  ],
  inducer: {
    "mitotane": "strong",
    "dabrafenib": "moderate",
    "lorlatinib": "moderate",
    "repotrectinib": "moderate",
    "sotorasib": "moderate",
    "dabrafenib-trametinib": "moderate",
    "tovorafenib": "moderate",
    "enzalutamide": "strong",
    "apalutamide": "strong",
    "ivosidenib": "moderate",
    "rifampicin": "strong",
    "carbamazepine": "strong",
    "st-johns-wort": "strong",
    "dexamethasone": "moderate",
    "phenytoin": "strong"
  },
  inhibitor: {
    "relacorilant": "strong",
    "crizotinib": "moderate",
    "adagrasib": "strong",
    "lapatinib": "moderate",
    "tucatinib": "strong",
    "ribociclib": "moderate",
    "idelalisib": "strong",
    "imatinib": "moderate",
    "nilotinib": "moderate",
    "ketoconazole": "strong",
    "posaconazole": "strong",
    "voriconazole": "strong",
    "fluconazole": "moderate",
    "clarithromycin": "strong",
    "ritonavir": "strong",
    "diltiazem": "moderate",
    "aprepitant": "moderate",
    "grapefruit": "moderate",
    "amiodarone": "moderate",
    "cyclosporine": "moderate",
    "atazanavir": "strong"
  },
  inr: [
    "adagrasib", "apalutamide", "capecitabine", "dabrafenib", "dabrafenib-trametinib", "enzalutamide",
    "erlotinib", "etoposide", "fluorouracil", "gefitinib", "imatinib", "mitotane",
    "regorafenib", "romidepsin", "rucaparib", "sorafenib", "tamoxifen", "vemurafenib",
    "venetoclax", "vorinostat",
  ],
};

const inhibitors = [
  ["pgp", "pgpComedication", "inhibitor", "pgp-inhibitor", "P-gp"],
  ["cyp2c8", "cyp2c8Comedication", "strong-inhibitor", "cyp2c8-inhibitor", "CYP2C8"],
  ["cyp1a2", "cyp1a2Comedication", "strong-inhibitor", "cyp1a2-inhibitor", "CYP1A2"],
] as const;

// Warfarin sodium, Drug Interactions, DailyMed setid 26b8e43e-1a87-6655-e063-6394a90a1eaf.
// Treatment-dose anticoagulation alone does not identify the anticoagulant.
const INR_REVIEW = "Confirm which blood thinner is being used. If it is warfarin, review whether the combination is appropriate. If continued, monitor INR more often when medicines start, stop or change dose.";

export function ddiWarnings(option: string, regimens: string[][], patient: Facts, index: DdiIndex = DDI_LITE): Warning[] {
  const out: Warning[] = [];
  function warn(gate: DdiGate, dimension: Dimension, values: readonly string[], drugs: string[], basis: string) {
    // OptionCard keys alerts by gate. Keep each pair named in the text when a gate matches multiple drugs.
    const previous = out.find(a => a.gate === gate);
    if (previous) {
      previous.drugs = [...new Set([...previous.drugs, ...drugs])];
      if (previous.basis !== basis) previous.basis += " " + basis;
      previous.detail = previous.basis;
    } else {
      out.push({ option, gate, kind: "contraindication", severity: "warning", dimension, values, drugs,
        deferredToModel: false, basis, detail: basis });
    }
  }

  // A disjunction including "none" is not a confirmed exposure. The fluorouracil cream is not systemic therapy.
  const acid = patient.acidReducer;
  const anticoagulation = patient.anticoagulation;
  for (const drug of new Set(regimens.flat())) {
    if (option === "bcc-fluorouracil" && drug === "fluorouracil") continue;
    if (Array.isArray(acid) && acid.length && acid.every(v => ["ppi", "h2", "antacid"].includes(v)) && Object.hasOwn(index.acid, drug)) {
      warn("acid-suppression", "acidReducer", acid, [drug], `Check the acid reducer with ${drug}. ${index.acid[drug]}`);
    }
    for (const [key, dimension, value, gate, name] of inhibitors) {
      const values = patient[dimension];
      if (Array.isArray(values) && values.length && values.every(v => v === value) && index[key].includes(drug)) {
        const strength = value === "inhibitor" ? "" : "strong ";
        warn(gate, dimension, values, [drug], `${drug} is a ${name} substrate. Ask the pharmacist to check the specific ${strength}${name} inhibitor against the product label.`);
      }
    }
    if (Array.isArray(anticoagulation) && anticoagulation.length && anticoagulation.every(v => v === "therapeutic") && index.inr.includes(drug)) {
      warn("warfarin-inr", "anticoagulation", anticoagulation, [drug], INR_REVIEW);
    }
  }

  // Never pair drugs across alternative backbones. A plan can contain a substrate that also acts on another
  // substrate. Keep both directions, but report a directed pair shared by several backbones only once.
  const seen = new Set<string>();
  for (const regimen of regimens) {
    if (regimen.length < 2) continue;
    for (const partner of regimen) for (const direction of ["inducer", "inhibitor"] as const) {
      if (!Object.hasOwn(index[direction], partner)) continue;
      const strength = index[direction][partner];
      for (const drug of regimen) {
        if (drug === partner || !index.substrates.includes(drug)) continue;
        // The prostate model lists both possible drugs for a switch. Only one is given at a time.
        if (option === "mprost-arpi-switch" && partner === "enzalutamide" && drug === "abiraterone") continue;
        const key = `${drug}/${partner}/${direction}`;
        if (seen.has(key)) continue;
        seen.add(key);
        // The plan supplies the pair. Do not assert an additional patient exposure or apply strong-drug dosing
        // rules to moderate partners. The size and even direction of an effect can depend on the specific pair.
        warn(`in-plan-cyp3a4-${direction}`, "cyp3a4Comedication", [], [drug, partner],
          `${partner} is a ${strength} CYP3A4 ${direction}. If the plan includes both drugs, ask the treating team and pharmacist to review the combination with ${drug}, a CYP3A4 substrate.`);
      }
    }
  }
  return out;
}
