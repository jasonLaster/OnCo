import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { SituationOrUnion } from "@/lib/reasoning/situation";
import {
  BRCA_ATM, CARD, DE_NOVO, HIGH_VOLUME, LATITUDE, LOW_VOLUME, MHSPC,
  METACHRONOUS_LOW_VOLUME, PROSTATE, PSMA_AFTER_TAXANE, PSMA_BEFORE_TAXANE, SYNCHRONOUS_LOW_VOLUME, THERAP,
} from "./situations";

// ADT is background in every mHSPC arm and has no single drug id. A drug given to both arms is
// listed in both, as in PEACE-1's docetaxel population and ARASENS.
const os = "overall-survival";
const rpfs = "radiographic-progression-free-survival";
const ae = "adverse-event";

function comparison(intervention: string[], comparatorKind: ResultBindingInput["comparatorKind"], comparator: string[] = [], regimen?: string) {
  return (population: SituationOrUnion, endpoint: Endpoint, ...ids: string[]): ResultBindingInput[] =>
    ids.map(result => ({ result, population, endpoint, intervention, comparator, comparatorKind, regimen }));
}

/** Said so this metastatic result is not read against the docetaxel trial in disease that had not spread. */
export const lowVolumeRegimen = "docetaxel-for-low-volume-metastatic-disease";
const docetaxel = comparison(["docetaxel"], "active");
const abiraterone = comparison(["abiraterone"], "placebo");
const stampede = comparison(["abiraterone"], "active");
// ENZAMET's control was a nonsteroidal antiandrogen, which has no corpus drug id in this slice.
const enzamet = comparison(["enzalutamide"], "active");
const enzalutamide = comparison(["enzalutamide"], "placebo");
const apalutamide = comparison(["apalutamide"], "placebo");
const peace1 = comparison(["abiraterone", "docetaxel"], "active", ["docetaxel"]);
const arasens = comparison(["darolutamide", "docetaxel"], "placebo", ["docetaxel"]);
const switchArpi = ["abiraterone", "enzalutamide"];
const card = comparison(["cabazitaxel"], "active", switchArpi);
const profound = comparison(["olaparib"], "active", switchArpi);
const vision = comparison(["pluvicto"], "active", [], "lu-psma-plus-standard-care-vs-standard-care");
const psmafore = comparison(["pluvicto"], "active", switchArpi);
const therap = comparison(["pluvicto"], "active", ["cabazitaxel"]);

// These are alternatives across trials, never a combination or a drug-specific estimate.
export const stopcap = {
  intervention: ["abiraterone", "enzalutamide", "apalutamide"], regimen: "pooled-arpi-plus-standard-care-vs-standard-care",
};
export const bindings: ResultBindingInput[] = [
  { result: "stopcap-arpi-os", population: MHSPC, endpoint: os, ...stopcap, comparator: [], comparatorKind: "active" },
  ...docetaxel(MHSPC, os, "chaarted-os-2015", "chaarted-os-2018", "chaarted-os-10y"),
  ...docetaxel(HIGH_VOLUME, os, "chaarted-os-high-volume-2018", "chaarted-os-high-volume-10y"),
  ...docetaxel(LOW_VOLUME, os, "chaarted-os-low-volume-2018").map(b => ({ ...b, regimen: lowVolumeRegimen })),
  ...docetaxel(SYNCHRONOUS_LOW_VOLUME, os, "chaarted-os-synchronous-low-volume-10y").map(b => ({ ...b, regimen: lowVolumeRegimen })),
  ...docetaxel(METACHRONOUS_LOW_VOLUME, os, "chaarted-os-metachronous-low-volume-10y").map(b => ({ ...b, regimen: lowVolumeRegimen })),
  ...abiraterone(LATITUDE, os, "latitude-os-final"),
  // STAMPEDE randomised high-risk nonmetastatic and metastatic hormone-naive disease together.
  ...stampede(PROSTATE, os, "stampede-abiraterone-os-2017"),
  ...enzamet(MHSPC, os, "enzamet-os-2023", "enzamet-os-2026"),
  ...enzalutamide(MHSPC, os, "arches-os-2022", "arches-os-5y"),
  ...apalutamide(MHSPC, os, "titan-os-final"),
  ...peace1(DE_NOVO, os, "peace1-os-docetaxel"),
  ...peace1(DE_NOVO, rpfs, "peace1-rpfs-docetaxel"),
  ...peace1(DE_NOVO, ae, "peace1-grade3-ae-docetaxel"),
  ...arasens(MHSPC, os, "arasens-os"),
  ...arasens(MHSPC, ae, "arasens-grade3-4-ae"),
  ...arasens(HIGH_VOLUME, os, "arasens-os-high-volume"),
  ...arasens(LOW_VOLUME, os, "arasens-os-low-volume"),

  ...card(CARD, rpfs, "card-rpfs"),
  ...card(CARD, os, "card-os"),
  ...card(CARD, ae, "card-grade3-ae"),
  ...profound(BRCA_ATM, rpfs, "profound-rpfs-cohort-a"),
  ...profound(BRCA_ATM, os, "profound-os-cohort-a"),
  ...vision(PSMA_AFTER_TAXANE, os, "vision-os"),
  ...vision(PSMA_AFTER_TAXANE, rpfs, "vision-rpfs"),
  ...vision(PSMA_AFTER_TAXANE, ae, "vision-grade3-ae"),
  ...psmafore(PSMA_BEFORE_TAXANE, rpfs, "psmafore-rpfs-primary", "psmafore-rpfs-updated"),
  ...psmafore(PSMA_BEFORE_TAXANE, os, "psmafore-os-final", "psmafore-os-crossover-adjusted"),
  ...therap(THERAP, "psa-response", "therap-psa-response"),
  ...therap(THERAP, os, "therap-os-rmst", "therap-os-hr"),
  ...therap(THERAP, ae, "therap-grade3-4-ae"),
];
