import type { ClaimInput } from "@/lib/reasoning/argument";
import { AFTER_CAR_T, EARLY_FAILURE_ELIGIBLE, FIRST_LINE, POLARIX_POP } from "./situations";

/**
 * What has not been tested, with the searches that looked. Run on 11 December 2026 against the ClinicalTrials.gov v2
 * API and PubMed; every record returned was read by title, status and arms, and the few that bore on the question were
 * read in full. A search that reads "none" returned nothing, not nothing relevant.
 */
const ON = "2026-12-11";
const ctgov = (cond: string, intr: string, term: string | undefined, randomized: boolean) => {
  const q = [`query.cond=${encodeURIComponent(cond)}`, `query.intr=${encodeURIComponent(intr)}`, "pageSize=100"];
  if (term) q.push(`query.term=${encodeURIComponent(term)}`);
  if (randomized) q.push(`filter.advanced=${encodeURIComponent("AREA[DesignAllocation]RANDOMIZED")}`);
  return `https://clinicaltrials.gov/api/v2/studies?${q.join("&")}`;
};
const pubmed = (term: string) => `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(term)}`;
const AXI_LISO_PUBMED = "(axicabtagene[tiab] AND lisocabtagene[tiab]) AND (randomized controlled trial[pt] OR randomised[tiab]) AND (large B-cell[tiab] OR lymphoma[tiab]) AND second-line[tiab]";
const CART_BISPECIFIC_PUBMED = "(axicabtagene[tiab] OR lisocabtagene[tiab] OR \"CAR T\"[tiab] OR \"CAR-T\"[tiab]) AND (epcoritamab[tiab] OR glofitamab[tiab] OR bispecific[tiab]) AND (randomized controlled trial[pt]) AND (large B-cell[tiab] OR DLBCL[tiab])";
const POST_CART_PUBMED = "(\"CAR T\"[tiab] OR \"CAR-T\"[tiab] OR \"chimeric antigen receptor\"[tiab]) AND (failure[tiab] OR \"after CAR\"[tiab] OR relapse*[tiab]) AND (large B-cell lymphoma[tiab] OR DLBCL[tiab]) AND randomized controlled trial[pt]";
const COO_PUBMED = "polatuzumab[tiab] AND (\"cell of origin\"[tiab] OR \"cell-of-origin\"[tiab]) AND randomized controlled trial[pt]";
const BISPECIFIC_DRUGS = "(epcoritamab OR glofitamab OR mosunetuzumab OR odronextamab)";
const CART_DRUGS = "(axicabtagene ciloleucel OR lisocabtagene maraleucel OR tisagenlecleucel)";

export const absenceClaims: ClaimInput[] = [
  {
    id: "dlbcl-zuma23-no-posted-results", kind: "absence", situation: FIRST_LINE,
    intervention: ["axicabtagene-ciloleucel"],
    statement: "The ZUMA-23 registry entry has no posted results comparing first-line axicabtagene ciloleucel with standard care in high-risk large B-cell lymphoma.",
    searches: [{
      registry: "clinicaltrials.gov", query: "NCT05605899", on: ON, found: 1,
      url: "https://clinicaltrials.gov/api/v2/studies/NCT05605899", ongoingTrials: ["NCT05605899"],
      reading: "Active, no longer recruiting, with no results posted. ZUMA-23 requires an International Prognostic Index of 4 or 5 at diagnosis and one cycle of rituximab with chemotherapy. The broader first-line population includes people outside these criteria.",
    }],
  },
  {
    id: "dlbcl-no-axi-cel-vs-liso-cel-randomized", kind: "absence", situation: EARLY_FAILURE_ELIGIBLE,
    intervention: ["axicabtagene-ciloleucel", "lisocabtagene-maraleucel"],
    statement: "No randomized trial has compared axicabtagene ciloleucel with lisocabtagene maraleucel as second-line treatment of early-failing large B-cell lymphoma; the choice between them rests on ZUMA-7 and TRANSFORM, which each compared a product with salvage chemoimmunotherapy and transplant in different people.",
    searches: [
      { registry: "clinicaltrials.gov", query: "condition: large B-cell lymphoma; intervention: axicabtagene ciloleucel AND lisocabtagene maraleucel; randomized allocation",
        url: ctgov("large B-cell lymphoma", "axicabtagene ciloleucel AND lisocabtagene maraleucel", undefined, true), on: ON, found: 2,
        ongoingTrials: ["NCT07188558"],
        reading: "NCT07188558 (recruiting, started January 2026) randomizes ronde-cel against an investigator's choice of axicabtagene ciloleucel or lisocabtagene maraleucel in the second line: the two products share one arm, so it cannot separate them. NCT05633615 randomizes mosunetuzumab and polatuzumab vedotin after CAR T-cell therapy, not one product against the other." },
      { registry: "clinicaltrials.gov", query: "condition: lymphoma; intervention: axicabtagene ciloleucel AND lisocabtagene maraleucel; any allocation",
        url: ctgov("lymphoma", "axicabtagene ciloleucel AND lisocabtagene maraleucel", undefined, false), on: ON, found: 6,
        reading: "Six records: two randomized (the two above), four not randomized (NT-I7 after CAR T-cell therapy, emapalumab to prevent toxicity, low-dose total body irradiation with CAR T-cell therapy, E7777 before CAR T-cell therapy). None compares the products with each other. NCT07479797 (active, not recruiting) randomizes KITE-753 against axicabtagene ciloleucel, which is a new product against one existing product." },
      { registry: "pubmed", query: AXI_LISO_PUBMED, url: pubmed(AXI_LISO_PUBMED), on: ON, found: 0,
        reading: "No record. Indirect comparisons exist (a matching-adjusted indirect comparison, PMID 40708270, found on a separate title search of Europe PMC) but are not a randomized trial." },
    ],
  },
  {
    id: "dlbcl-no-car-t-vs-bispecific-randomized", kind: "absence", situation: { cancer: "dlbcl", dlbclLine: ["second-line", "third-line-or-later"] },
    intervention: ["epcoritamab", "glofitamab", "axicabtagene-ciloleucel", "lisocabtagene-maraleucel"],
    statement: "No randomized trial has compared a CAR T-cell product with a CD20xCD3 bispecific antibody in relapsed large B-cell lymphoma; the only registered randomized trial that tests a bispecific-based regimen against standard care in early-failing second-line disease sets it against salvage chemotherapy with transplant, not CAR T-cell therapy.",
    searches: [
      { registry: "clinicaltrials.gov", query: `condition: large B-cell lymphoma; intervention: ${BISPECIFIC_DRUGS} AND ${CART_DRUGS}; any allocation`,
        url: ctgov("large B-cell lymphoma", `${BISPECIFIC_DRUGS} AND ${CART_DRUGS}`, undefined, false), on: ON, found: 4,
        reading: "NCT07711483 (glofitamab with gemcitabine and oxaliplatin as a bridge to lisocabtagene maraleucel) and NCT06213311 (axicabtagene ciloleucel with glofitamab) are single-arm combinations, NCT07326371 (glofitamab with CAR T-cell therapy) is a single-arm combination, and NCT05633615 randomizes drugs after CAR T-cell therapy. None randomizes between a CAR T-cell product and a bispecific antibody." },
      { registry: "clinicaltrials.gov", query: "condition: diffuse large B-cell lymphoma; intervention: epcoritamab OR glofitamab; terms: second-line OR early relapse OR transplant-eligible; randomized allocation",
        url: ctgov("diffuse large B-cell lymphoma", "epcoritamab OR glofitamab", "second-line OR early relapse OR transplant-eligible", true), on: ON, found: 2,
        ongoingTrials: ["NCT07599423"],
        reading: "NCT07599423 (not yet recruiting, estimated start July 2026) randomizes glofitamab with gemcitabine and oxaliplatin against investigator-chosen salvage chemoimmunotherapy then autologous transplant in primary refractory or early-relapsed disease, with event-free survival primary. Its control arm is transplant-based, not CAR T-cell therapy. The other record, NCT05896163 (maplirpacept with glofitamab), was terminated." },
      { registry: "pubmed", query: CART_BISPECIFIC_PUBMED, url: pubmed(CART_BISPECIFIC_PUBMED), on: ON, found: 0, reading: "No record." },
    ],
  },
  {
    id: "dlbcl-no-randomized-trial-after-car-t-failure", kind: "absence", situation: AFTER_CAR_T,
    intervention: ["epcoritamab", "glofitamab"],
    statement: "No randomized trial has reported which treatment to give once CAR T-cell therapy has failed in large B-cell lymphoma; the bispecific results in that setting come from subgroups of single-arm trials, and the randomized trials that address it are still recruiting or not yet open.",
    searches: [
      { registry: "clinicaltrials.gov", query: `condition: large B-cell lymphoma; intervention: ${BISPECIFIC_DRUGS}; terms: CAR T; randomized allocation`,
        url: ctgov("large B-cell lymphoma", BISPECIFIC_DRUGS, "CAR T", true), on: ON, found: 6,
        ongoingTrials: ["NCT05633615", "NCT06414148", "NCT06238648", "NCT07602322"],
        reading: "Four trials bear on treatment after CAR T-cell therapy: NCT05633615 (recruiting; mosunetuzumab, polatuzumab vedotin or both), NCT06414148 (recruiting; epcoritamab alone or with lenalidomide and rituximab as consolidation for MRD-positive responders, randomized but non-comparative), NCT06238648 (recruiting; epcoritamab against observation for patients not in complete remission after CAR T-cell therapy) and NCT07602322 (not yet recruiting; a microenvironment-guided combination against glofitamab alone after CAR T-cell failure). The other two are NCT05896163 (terminated) and NCT07613788 (glofitamab with CAR T-cell therapy, not a post-failure comparison)." },
      { registry: "pubmed", query: POST_CART_PUBMED, url: pubmed(POST_CART_PUBMED), on: ON, found: 16,
        reading: "Sixteen records, read by title: the ZUMA-7, TRANSFORM and Westin or Kamdar follow-up papers and their secondary analyses, single-arm CAR T-cell studies (relma-cel), a cost model and an FDA summary. None reports a randomized comparison of treatments given after CAR T-cell failure." },
    ],
  },
  {
    id: "dlbcl-no-polatuzumab-cell-of-origin-trial", kind: "absence", situation: POLARIX_POP,
    intervention: ["polatuzumab-vedotin"],
    statement: "No randomized trial has tested polatuzumab vedotin with R-CHP against R-CHOP within a cell-of-origin group or stratified by one; the activated B-cell result comes from an exploratory subgroup of POLARIX.",
    searches: [
      { registry: "clinicaltrials.gov", query: "condition: diffuse large B-cell lymphoma; intervention: polatuzumab vedotin; terms: activated B-cell OR non-GCB OR ABC OR cell of origin; randomized allocation",
        url: ctgov("diffuse large B-cell lymphoma", "polatuzumab vedotin", "activated B-cell OR non-GCB OR ABC OR cell of origin", true), on: ON, found: 8,
        ongoingTrials: ["NCT06890884"],
        reading: "Eight randomized records, read by title and arms: POLARIX (NCT03274492, completed), glofitamab with R-CHOP or pola-R-CHP (NCT03467373), polatuzumab with pinatuzumab and rituximab (NCT01691898), polatuzumab with rituximab, gemcitabine and oxaliplatin (NCT04182204), polatuzumab with R-ICE (NCT04833114), mosunetuzumab consolidation (NCT03677154), R-miniCHOP against R-pola-miniCHP (NCT04332822, recruiting), a dexrazoxane trial (NCT07654426) and zilovertamab vedotin with R-CHP against polatuzumab vedotin with R-CHP (NCT06890884, recruiting). None restricts entry to a cell-of-origin group or names it as a stratification factor in its title or arms; the eligibility text of each was not read." },
      { registry: "clinicaltrials.gov", query: "condition: diffuse large B-cell lymphoma; intervention: polatuzumab vedotin AND R-CHP; randomized allocation",
        url: ctgov("diffuse large B-cell lymphoma", "polatuzumab vedotin AND R-CHP", undefined, true), on: ON, found: 6,
        reading: "POLARIX, the glofitamab trial, a 4-against-6-cycle trial (NCT07034508, not yet recruiting), NCT04332822, the zilovertamab trial and the dexrazoxane trial. NCT06890884 sets zilovertamab vedotin against polatuzumab vedotin in first-line R-CHP and could move the first-line choice, but not by cell of origin." },
      { registry: "pubmed", query: COO_PUBMED, url: pubmed(COO_PUBMED), on: ON, found: 0,
        reading: "No record. The cell-of-origin question is argued in a correspondence (PMID 37611128, no abstract) and a commentary (PMID 37797275), and in a real-world immunohistochemistry study (PMID 41143601), none of them a trial." },
    ],
  },
];
