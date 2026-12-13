import type { DecisionModelInput, DecisionOptionInput } from "@/lib/reasoning/decision";
import {
  AFTER_ARPI, BRCA_ATM, CARD, DE_NOVO, HIGH_VOLUME, MHSPC, PROSTATE, PSMA_AFTER_TAXANE, PSMA_BEFORE_TAXANE,
} from "./situations";

// Evidence for discussion, not a prescribing rule. Two choices: what to add to ADT when metastatic disease is
// hormone-sensitive, and what to give once it is castration-resistant after a hormone-pathway drug.
// Eligibility follows the trial populations: PEACE-1 only de novo, CHAARTED's docetaxel doublet only high volume,
// CARD only after docetaxel and progression within 12 months on the first hormone-pathway drug.
const noTriplet = "mprost-no-triplet-vs-arpi-doublet";
const noLuVsCabazitaxel = "mprost-no-lu-vs-cabazitaxel-os-rct";

const hormoneSensitive: DecisionOptionInput[] = [
  {
    id: "mprost-adt-alone", label: "ADT alone",
    appliesTo: MHSPC,
    argumentsAgainst: [
      { claim: "mprost-arches-os", summary: "Adding enzalutamide lengthened survival." },
      { claim: "mprost-titan-os", summary: "Adding apalutamide lengthened survival." },
      { claim: "mprost-stampede-abiraterone-os", summary: "Adding abiraterone reduced deaths." },
    ],
  },
  {
    id: "mprost-adt-docetaxel", label: "ADT plus docetaxel in high-volume disease",
    appliesTo: HIGH_VOLUME, intervention: ["docetaxel"],
    argumentsFor: [{ claim: "mprost-chaarted-high-volume", summary: "Longer survival in high-volume disease, sustained at ten years." }],
    argumentsAgainst: [
      { claim: "mprost-arasens-high-volume", summary: "Adding darolutamide to docetaxel lengthened survival further in high-volume disease." },
      { claim: "mprost-chaarted-low-volume", summary: "No benefit shown once volume is low, which is why this option is limited to high volume." },
    ],
    uncertainties: [noTriplet],
  },
  {
    id: "mprost-adt-abiraterone", label: "ADT plus abiraterone and prednisone",
    appliesTo: MHSPC, intervention: ["abiraterone"],
    coAdministered: [["prednisone"]], // Zytiga §1 (DailyMed setid 4e338e89-3cf2-48eb-b6e2-a06c608c6513).
    argumentsFor: [
      { claim: "mprost-latitude-os", summary: "Longer survival in newly diagnosed high-risk disease." },
      { claim: "mprost-stampede-abiraterone-os", summary: "Fewer deaths in men starting long-term hormone therapy." },
    ],
    uncertainties: [noTriplet],
  },
  {
    id: "mprost-adt-enzalutamide", label: "ADT plus enzalutamide",
    appliesTo: MHSPC, intervention: ["enzalutamide"],
    argumentsFor: [
      { claim: "mprost-arches-os", summary: "Longer survival against placebo." },
      { claim: "mprost-enzamet-os", summary: "Longer survival against an older antiandrogen." },
    ],
    uncertainties: [noTriplet],
  },
  {
    id: "mprost-adt-apalutamide", label: "ADT plus apalutamide",
    appliesTo: MHSPC, intervention: ["apalutamide"],
    argumentsFor: [{ claim: "mprost-titan-os", summary: "Longer survival against placebo." }],
    uncertainties: [noTriplet],
  },
  {
    id: "mprost-triplet-darolutamide", label: "ADT, docetaxel and darolutamide",
    appliesTo: MHSPC, intervention: ["darolutamide", "docetaxel"],
    argumentsFor: [
      { claim: "mprost-arasens-os", summary: "Longer survival than ADT and docetaxel." },
      { claim: "mprost-arasens-high-volume", summary: "The benefit held in high-volume disease." },
    ],
    argumentsAgainst: [
      { claim: "mprost-arasens-low-volume", summary: "In low-volume disease the interval includes no effect." },
      { claim: "mprost-arasens-harms", summary: "Severe adverse events were frequent in both arms because of docetaxel." },
      { claim: "mprost-triplet-bridge", summary: "Not tested against darolutamide without docetaxel." },
    ],
    uncertainties: [noTriplet],
  },
  {
    id: "mprost-triplet-abiraterone", label: "ADT, docetaxel and abiraterone in de novo disease",
    appliesTo: DE_NOVO, intervention: ["abiraterone", "docetaxel"],
    argumentsFor: [
      { claim: "mprost-peace1-os", summary: "Longer survival than ADT and docetaxel in de novo disease." },
      { claim: "mprost-peace1-rpfs", summary: "Radiographic progression delayed." },
    ],
    argumentsAgainst: [
      { claim: "mprost-peace1-harms", summary: "More severe adverse events, mostly hypertension." },
      { claim: "mprost-triplet-bridge", summary: "Not tested against abiraterone without docetaxel." },
    ],
    uncertainties: [noTriplet],
  },
];

const castrationResistant: DecisionOptionInput[] = [
  {
    id: "mprost-arpi-switch", label: "Switch to the other hormone-pathway drug",
    appliesTo: AFTER_ARPI, intervention: ["abiraterone", "enzalutamide"],
    argumentsFor: [{ claim: "mprost-psmafore-os", summary: "No survival difference against Lu-PSMA-617 by intention to treat, after most crossed over." }],
    argumentsAgainst: [
      { claim: "mprost-cross-resistance", summary: "Lost to the alternative in all three trials that used it as the control." },
      { claim: "mprost-card-os", summary: "Shorter survival than cabazitaxel after docetaxel and early progression." },
      { claim: "mprost-profound-os", summary: "Shorter survival than olaparib with BRCA1, BRCA2 or ATM alterations." },
    ],
  },
  {
    id: "mprost-cabazitaxel", label: "Cabazitaxel after docetaxel and early progression on a hormone-pathway drug",
    appliesTo: CARD, intervention: ["cabazitaxel"], requiresPrior: ["docetaxel"],
    argumentsFor: [
      { claim: "mprost-card-os", summary: "Longer survival than switching hormone-pathway drug." },
      { claim: "mprost-card-rpfs", summary: "Imaging-based progression delayed." },
    ],
    argumentsAgainst: [
      { claim: "mprost-card-harms", summary: "Slightly more severe adverse events." },
      { claim: "mprost-therap-harms", summary: "More severe adverse events than Lu-PSMA-617 in TheraP." },
    ],
    uncertainties: [noLuVsCabazitaxel],
  },
  {
    id: "mprost-olaparib", label: "Olaparib with a BRCA1, BRCA2 or ATM alteration",
    appliesTo: BRCA_ATM, intervention: ["olaparib"],
    argumentsFor: [
      { claim: "mprost-profound-rpfs", summary: "Imaging-based progression delayed." },
      { claim: "mprost-profound-os", summary: "Longer survival despite crossover from the control arm." },
    ],
  },
  {
    id: "mprost-lu-psma-after-taxane", label: "Lu-PSMA-617 after a taxane in PSMA-positive disease",
    appliesTo: PSMA_AFTER_TAXANE, intervention: ["pluvicto"],
    argumentsFor: [
      { claim: "mprost-vision-os", summary: "Longer survival than standard care without chemotherapy." },
      { claim: "mprost-therap-psa", summary: "More PSA responses than cabazitaxel in a phase 2 trial." },
    ],
    argumentsAgainst: [
      { claim: "mprost-vision-harms", summary: "More severe adverse events than standard care alone." },
      { claim: "mprost-therap-os", summary: "Despite the PSA responses, average survival over three years was similar to cabazitaxel in TheraP." },
      { claim: "mprost-lu-or-cabazitaxel", summary: "Not compared with cabazitaxel for survival in a trial built to show it." },
    ],
    uncertainties: [noLuVsCabazitaxel],
  },
  {
    id: "mprost-lu-psma-before-taxane", label: "Lu-PSMA-617 before a taxane in PSMA-positive disease",
    appliesTo: PSMA_BEFORE_TAXANE, intervention: ["pluvicto"],
    argumentsFor: [{ claim: "mprost-psmafore-rpfs", summary: "Radiographic progression delayed against a hormone-pathway switch." }],
    argumentsAgainst: [{ claim: "mprost-psmafore-os", summary: "No survival difference by intention to treat." }],
  },
];

const exclusive = (group: DecisionOptionInput[]) =>
  group.map(option => ({ ...option, conflictsWith: group.filter(o => o.id !== option.id).map(o => o.id) }));

export const decisions: DecisionModelInput[] = [{
  id: "metastatic-prostate-decision",
  title: "Intensifying treatment for hormone-sensitive metastatic prostate cancer, and sequencing it once castration-resistant",
  situation: PROSTATE,
  options: [...exclusive(hormoneSensitive), ...exclusive(castrationResistant)],
}];
