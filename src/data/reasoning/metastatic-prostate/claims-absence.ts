import type { ClaimInput } from "@/lib/reasoning/argument";
import { AFTER_ARPI, MHSPC, PSMA_AFTER_TAXANE } from "./situations";

const on = "2026-12-11";
function pubmed(query: string, found: number, reading: string) {
  return { registry: "pubmed" as const, query, url: "https://pubmed.ncbi.nlm.nih.gov/?term=" + encodeURIComponent(query), on, found, reading };
}
function registry(params: Record<string, string>, found: number, reading: string, ongoingTrials?: string[]) {
  const query = new URLSearchParams({ ...params, "filter.advanced": "AREA[DesignAllocation]RANDOMIZED", countTotal: "true", pageSize: "100" }).toString();
  return { registry: "clinicaltrials.gov" as const, query: decodeURIComponent(query.replaceAll("+", " ")),
    url: "https://clinicaltrials.gov/api/v2/studies?" + query, on, found, reading, ongoingTrials };
}
const arpi = "(abiraterone[tiab] OR enzalutamide[tiab] OR apalutamide[tiab] OR darolutamide[tiab])";
const lutetium = "(lutetium[tiab] OR 177Lu[tiab] OR Lu-PSMA*[tiab] OR PSMA-617[tiab] OR vipivotide[tiab])";

export const absenceClaims: ClaimInput[] = [
  {
    id: "mprost-no-triplet-vs-arpi-doublet", kind: "absence", situation: MHSPC, intervention: ["docetaxel"],
    statement: "The searches found no reported randomised trial comparing ADT, docetaxel and a hormone-pathway drug with ADT and the same hormone-pathway drug without docetaxel.",
    searches: [
      registry({ "query.cond": "metastatic hormone-sensitive prostate cancer", "query.intr": "docetaxel AND (darolutamide OR abiraterone OR enzalutamide OR apalutamide)" }, 17,
        "NCT06931340 (ASPIRE) and NCT06592924 are recruiting phase 3 trials that randomise docetaxel added to ADT and a hormone-pathway drug, with overall survival as the primary endpoint. NCT07333066 (REINFORCE) adds docetaxel after a PSA response that is not deep. NCT06060587, a phase 2 low-volume comparison, was withdrawn with no one enrolled. None has posted results; the other records test schedules, other settings or other drugs.",
        ["NCT06931340", "NCT06592924", "NCT07333066"]),
      pubmed(`prostat*[tiab] AND docetaxel[tiab] AND ${arpi} AND (hormone-sensitive[tiab] OR castration-sensitive[tiab]) AND randomized controlled trial[pt]`, 45,
        "The records are reports, subgroups and secondary analyses of ARASENS, PEACE-1, ENZAMET, ARCHES and TITAN, with one target trial emulation. ENZAMET allowed concurrent docetaxel but randomised enzalutamide, not docetaxel. None randomised docetaxel on top of ADT and a hormone-pathway drug."),
    ],
  },
  {
    id: "mprost-no-lu-vs-cabazitaxel-os-rct", kind: "absence", situation: PSMA_AFTER_TAXANE, intervention: ["pluvicto"], comparator: ["cabazitaxel"],
    statement: "The searches found no phase 3 trial comparing Lu-PSMA-617 with cabazitaxel for survival; TheraP, the only completed randomised comparison, was phase 2 with PSA response as its primary endpoint.",
    searches: [
      registry({ "query.cond": "prostate cancer", "query.intr": "(Lu-PSMA OR 177Lu OR lutetium OR PSMA-617 OR vipivotide OR PNT2002 OR PSMA-I&T) AND cabazitaxel" }, 5,
        "NCT03392428 is TheraP, completed. NCT06738303 (CATCH-177) is a recruiting phase 2 trial of cabazitaxel with carboplatin against Lu-PSMA-617 with PSA response as its primary endpoint. NCT07611110 and NCT06855277 test actinium-225 PSMA agents against a standard-care choice that includes cabazitaxel or Lu-PSMA-617, and NCT07852195 tests high-dose testosterone. None is a survival trial of Lu-PSMA-617 against cabazitaxel."),
      pubmed(`prostat*[tiab] AND ${lutetium} AND cabazitaxel[tiab] AND randomized controlled trial[pt]`, 6,
        "Four records are TheraP: the primary report, the survival update and its PET biomarker and circulating tumour DNA analyses. One studies clonal haematopoiesis after Lu-PSMA-617, and one compares TheraP's patients with survival curves reconstructed from VISION. None is a phase 3 comparison."),
    ],
  },
];

// The two bridges a planner crosses when no trial has answered the question directly.
export const translationClaims: ClaimInput[] = [
  {
    id: "mprost-triplet-bridge", kind: "translation", situation: MHSPC,
    statement: "ARASENS and PEACE-1 show that a hormone-pathway drug adds survival when docetaxel is given, but neither shows that docetaxel adds survival when a hormone-pathway drug is given.",
    premises: ["mprost-arasens-os", "mprost-peace1-os", "mprost-no-triplet-vs-arpi-doublet"],
    regimen: "triplet-versus-hormone-pathway-doublet",
    assumptions: [{
      id: "docetaxel-still-helps-on-modern-hormone-therapy", kind: "effect-homogeneity",
      statement: "The triplet trials' survival results are read for a choice between a triplet and a hormone-pathway doublet. Choosing a triplet over a hormone-pathway doublet assumes docetaxel still helps on top of modern hormone therapy. The triplet trials randomised the hormone-pathway drug, so they cannot test that.",
      from: ["mprost-arasens-os", "mprost-peace1-os"],
      bridges: ["regimen"], carries: "direction-only", failsTo: "no-effect",
      untestedPer: "mprost-no-triplet-vs-arpi-doublet",
    }],
  },
  {
    id: "mprost-cross-resistance", kind: "translation", situation: AFTER_ARPI,
    statement: "CARD, PROfound and PSMAfore each used a switch to the other hormone-pathway drug as the control, and in each the switch delayed progression less than the alternative.",
    premises: ["mprost-card-rpfs", "mprost-profound-rpfs", "mprost-psmafore-rpfs"],
    regimen: "hormone-pathway-switch-versus-a-different-mechanism",
    assumptions: [{
      id: "switch-shortfall-generalises-across-the-class", kind: "effect-homogeneity",
      statement: "The switch's shortfall against cabazitaxel, olaparib and Lu-PSMA-617 is read as one finding about switching hormone-pathway drug. Generalising from three selected populations (early progression after docetaxel, BRCA1, BRCA2 or ATM alterations, PSMA-positive disease before a taxane) treats the switch's shortfall as cross-resistance common to the drug class.",
      from: ["mprost-card-rpfs", "mprost-profound-rpfs", "mprost-psmafore-rpfs"],
      bridges: ["regimen"], carries: "direction-only", failsTo: "source-does-not-apply",
    }],
  },
  {
    id: "mprost-lu-or-cabazitaxel", kind: "translation", situation: PSMA_AFTER_TAXANE,
    statement: "After docetaxel, the survival case for Lu-PSMA-617 rests on VISION, whose standard care excluded chemotherapy, and on a phase 2 comparison with cabazitaxel that was not powered for survival.",
    premises: ["mprost-vision-os", "mprost-therap-os", "mprost-no-lu-vs-cabazitaxel-os-rct"],
    assumptions: [{
      id: "similar-survival-reads-as-equivalence", kind: "effect-homogeneity",
      statement: "Reading TheraP's similar survival as equivalence assumes a phase 2 trial with crossover after progression can rule out a difference.",
      from: ["mprost-therap-os"],
      bridges: ["priorArpi", "priorTaxane"], carries: "null-effect", failsTo: "unknown-direction",
      untestedPer: "mprost-no-lu-vs-cabazitaxel-os-rct",
    }],
  },
];
