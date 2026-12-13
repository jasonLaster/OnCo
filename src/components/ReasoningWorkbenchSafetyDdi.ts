import { METHOTREXATE_INTERACTIONS, MODERATE_CYP3A4, mtxReview } from "@/lib/reasoning/safety-rules-compiled";
import type { AtomicValues } from "@/lib/reasoning/situation";

/** Shared screening rules. The browser needs only the projection below, never the graph or interaction corpus. */
export type DdiGate = typeof METHOTREXATE_INTERACTIONS[number]["gate"] | "acid-suppression" | "pgp-inhibitor" | "pgp-inducer" | "cyp2c8-inhibitor" | "cyp1a2-inhibitor"
  | "in-plan-cyp3a4-inducer" | "in-plan-cyp3a4-inhibitor" | "warfarin-inr" | "methotrexate-ppi";

export const DDI_EXPOSURES = ["acidReducer", "pgpComedication", "cyp2c8Comedication", "cyp1a2Comedication"] as const;
type Dimension = typeof METHOTREXATE_INTERACTIONS[number]["atom"] | typeof DDI_EXPOSURES[number] | "anticoagulation" | "cyp3a4Comedication";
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
    "lenalidomide", "pomalidomide", "pralsetinib", "romidepsin", "sirolimus", "talazoparib", "venetoclax",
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

/**
 * Drugs outside the interaction table whose own US label avoids a strong CYP3A4 inhibitor and a strong inducer alike
 * (DailyMed, read 2026-12-12): sirolimus and thiotepa. They are stated-exposure targets in both directions, not
 * substrates of the in-plan screen, whose substrates carry management text in the table.
 */
export const CYP3A4_LABEL_TARGETS: readonly string[] = ["sirolimus", "thiotepa"];
const CYP3A4_LABEL_QUOTES = "The sirolimus and thiotepa labels ask to avoid both (DailyMed, read 2026-12-12). \"Avoid concomitant use of sirolimus with strong inhibitors of CYP3A4 and/or P-gp (such as ketoconazole, voriconazole, itraconazole, erythromycin, telithromycin, or clarithromycin) or strong inducers of CYP3A4 and/or P-gp (such as rifampin or rifabutin)\" (sirolimus, 5.20). \"Avoid coadministration of strong CYP3A4 inhibitors (e.g., itraconazole, clarithromycin, ritonavir) and strong CYP3A4 inducers (e.g., rifampin, phenytoin) with thiotepa due to the potential effects on efficacy and toxicity\" (thiotepa, 7.1).";

const PACRITINIB_CYP3A4 = "the pacritinib label (Vonjo, section 4) says: \"VONJO is contraindicated in patients concomitantly using strong CYP3A4 inhibitors or inducers\"";

type CypSetting = { cancer: string; parents?: ReadonlyMap<string, string> };
function within(setting: CypSetting | undefined, family: string) {
  const seen = new Set<string>();
  for (let id = setting?.cancer; id && !seen.has(id); id = setting?.parents?.get(id)) {
    if (id === family) return true;
    seen.add(id);
  }
  return false;
}

// A stated exposure can exclude an option, unlike the in-plan pair review below.
// Both surfaces use the same rules. Only the server appends per-drug label notes.
export function statedCyp3a4Gates(
  inducerTargets: readonly string[], inhibitorTargets: readonly string[],
  guidanceFor?: (drugs: string[], value: "strong-inhibitor" | "strong-inducer", cancer?: string) => string | undefined,
) {
  return [
    {
      id: "drug-interaction-cyp3a4", kind: "contraindication", dimension: "cyp3a4Comedication", when: ["strong-inducer"],
      match: (drugs: readonly string[]) => {
        const found = drugs.filter(d => inducerTargets.includes(d));
        if (!found.length) return undefined;
        const guidance = guidanceFor?.(found, "strong-inducer");
        const barred = [
          found.includes("lorlatinib") && "the lorlatinib label contraindicates a strong CYP3A inducer, for liver toxicity",
          found.includes("pacritinib") && PACRITINIB_CYP3A4,
        ].filter(Boolean);
        return barred.length
          ? { drugs: found, severity: "contraindicated" as const, note: [...barred, guidance].filter(Boolean).join("; ") }
          : { drugs: found, severity: "warning" as const, note: guidance };
      },
      basis: `A strong CYP3A4 inducer lowers the exposure of drugs cleared by CYP3A4 (the substrates and inducer guidance of the interaction table, src/data/interactions.ts), so the dose the trials tested may not reach the effect they measured. Their labels avoid the combination or adjust the dose; a pharmacist reviews the medicines before starting. The lorlatinib label contraindicates a strong CYP3A inducer, for liver toxicity, and the pacritinib label (Vonjo, section 4) a strong CYP3A4 inhibitor or inducer. ${CYP3A4_LABEL_QUOTES}`,
    },
    {
      id: "drug-interaction-cyp3a4", kind: "contraindication", dimension: "cyp3a4Comedication", when: ["strong-inhibitor"],
      match: (drugs: readonly string[], setting?: CypSetting) => {
        const found = drugs.filter(d => inhibitorTargets.includes(d));
        if (!found.length) return undefined;
        const guidance = guidanceFor?.(found, "strong-inhibitor", setting?.cancer);
        if (found.includes("pacritinib")) return { drugs: found, severity: "contraindicated" as const, note: [PACRITINIB_CYP3A4, guidance].filter(Boolean).join("; ") };
        if (!found.includes("venetoclax")) return { drugs: found, severity: "warning" as const, note: guidance };
        if (within(setting, "aml")) {
          return { drugs: found, severity: "warning" as const, note: "in AML the venetoclax label does not bar a strong CYP3A inhibitor such as an azole antifungal: it gives a reduced ramp-up and dose (10, 20 and 50 mg, then 70 mg with posaconazole or 100 mg with another strong inhibitor), and the full dose 2 to 3 days after the inhibitor stops" };
        }
        return within(setting, "cll")
          ? { drugs: found, severity: "hold" as const, note: "the venetoclax label contraindicates a strong CYP3A inhibitor at initiation and during the dose ramp-up in CLL/SLL, for tumour lysis syndrome" }
          : { drugs: found, severity: "hold" as const, note: "the venetoclax label contraindicates a strong CYP3A inhibitor at initiation and during ramp-up in CLL/SLL and gives a reduced ramp-up for AML; for this cancer it gives neither, so the interaction is reviewed before starting" };
      },
      basis: `A strong CYP3A4 inhibitor raises the exposure of drugs cleared by CYP3A4 (the substrates and inhibitor guidance of the interaction table, src/data/interactions.ts), and with it their toxicity. Their labels avoid the combination or reduce the dose; a pharmacist reviews the medicines before starting. For venetoclax the US label (Venclexta, sections 2.6, 4 and 7.1) contraindicates a strong CYP3A inhibitor at initiation and during ramp-up in CLL/SLL, for tumour lysis syndrome, and in AML reduces the dose instead. For pacritinib the US label (Vonjo, section 4) contraindicates a strong CYP3A4 inhibitor or inducer. ${CYP3A4_LABEL_QUOTES}`,
    },
    {
      id: "drug-interaction-cyp3a4", kind: "contraindication", dimension: "cyp3a4Comedication", when: ["moderate-inhibitor"],
      match: (drugs: readonly string[]) => {
        const found = MODERATE_CYP3A4.drugs.filter(d => drugs.includes(d));
        if (found.length) return { drugs: found, severity: "warning" as const, note: MODERATE_CYP3A4.review };
      },
      basis: `${MODERATE_CYP3A4.review} ${MODERATE_CYP3A4.basis}`,
    },
  ] as const;
}

// Directions with label guidance beyond the substrate list. These do not
// establish substrate status for the separate in-plan interaction screen.
export const STATED_CYP3A4_LITE = statedCyp3a4Gates(
  [...DDI_LITE.substrates, "fruquintinib", "vandetanib", ...CYP3A4_LABEL_TARGETS],
  [...DDI_LITE.substrates, "sacituzumab-govitecan", ...CYP3A4_LABEL_TARGETS],
);

const inhibitors = [
  ["pgp", "pgpComedication", "inhibitor", "pgp-inhibitor", "P-gp"],
  ["cyp2c8", "cyp2c8Comedication", "strong-inhibitor", "cyp2c8-inhibitor", "CYP2C8"],
  ["cyp1a2", "cyp1a2Comedication", "strong-inhibitor", "cyp1a2-inhibitor", "CYP1A2"],
] as const;

// Warfarin sodium, Drug Interactions, DailyMed setid 26b8e43e-1a87-6655-e063-6394a90a1eaf.
// Treatment-dose anticoagulation alone does not identify the anticoagulant.
const INR_REVIEW = "Confirm which blood thinner is being used. If it is warfarin, review whether the combination is appropriate. If continued, monitor INR more often when medicines start, stop or change dose.";

// RAPAMUNE §7 identifies sirolimus as a P-gp substrate. The stated inhibitor has no strength attached.
const SIROLIMUS_PGP = 'Ask the pharmacist to check the strength of the P-gp interaction before starting sirolimus. “Avoid concomitant use of Rapamune with strong inhibitors of CYP3A4 and/or P-gp (such as ketoconazole, voriconazole, itraconazole, erythromycin, telithromycin, or clarithromycin) or strong inducers of CYP3A4 and/or P-gp (such as rifampin or rifabutin)” [FDA label RAPAMUNE §5.20, DailyMed 3275b824-3f82-4151-2ab2-0036a9ba0acc]';

export function ddiWarnings(option: string, regimens: string[][], patient: Facts, index: DdiIndex = DDI_LITE, atoms: AtomicValues = {}): Warning[] {
  const pgpExposure = atoms.pgpComedication;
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
    if (drug === "methotrexate") {
      if (atoms.activePpi === "active" || (Array.isArray(acid) && acid.length && acid.every(v => v === "ppi"))) {
        warn("methotrexate-ppi", "acidReducer", ["ppi"], [drug], mtxReview("proton pump inhibitors"));
      }
      for (const { atom, gate, name } of METHOTREXATE_INTERACTIONS) {
        if (atoms[atom] === "active") warn(gate, atom, ["active"], [drug], mtxReview(name));
      }
    }
    // Situation only represents P-gp inhibition. An explicit strong inducer can be supplied as an atom.
    // Do not infer transporter activity from a CYP3A4 exposure.
    if (drug === "sirolimus" && (pgpExposure === "strong-inducer" || pgpExposure === "strong-inhibitor")) {
      warn(pgpExposure === "strong-inducer" ? "pgp-inducer" : "pgp-inhibitor", "pgpComedication", [pgpExposure], [drug], SIROLIMUS_PGP);
    }
    for (const [key, dimension, value, gate, name] of inhibitors) {
      const values = patient[dimension];
      if (Array.isArray(values) && values.length && values.every(v => v === value) && index[key].includes(drug)) {
        const strength = value === "inhibitor" ? "" : "strong ";
        warn(gate, dimension, values, [drug], key === "pgp" && drug === "sirolimus" ? SIROLIMUS_PGP
          : `${drug} is a ${name} substrate. Ask the pharmacist to check the specific ${strength}${name} inhibitor against the product label.`);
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
