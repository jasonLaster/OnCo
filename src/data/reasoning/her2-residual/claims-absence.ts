import type { ClaimInput } from "@/lib/reasoning/argument";
import { ENHERTU_DEATHS } from "./quotes";
import { RESIDUAL_HER2, RESIDUAL_HER2_AFTER_DUAL, RESIDUAL_HER2_HR_POSITIVE_AFTER_TDM1 } from "./situations";

/**
 * What has not been tested or reported, with the searches that looked. Registry searches use the ClinicalTrials.gov
 * v2 API with randomized allocation; PubMed searches use E-utilities. Read 2026-12-11.
 */
const ON = "2026-12-11";
const ctgov = (cond: string, intr: string, term: string) =>
  `https://clinicaltrials.gov/api/v2/studies?query.cond=${encodeURIComponent(cond)}&query.intr=${encodeURIComponent(intr)}${term ? `&query.term=${encodeURIComponent(term)}` : ""}&filter.advanced=${encodeURIComponent("AREA[DesignAllocation]RANDOMIZED")}&pageSize=100`;
const pubmed = (term: string) => `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(term)}`;

const TDXD_OS_PUBMED = "\"trastuzumab deruxtecan\"[tiab] AND residual[tiab] AND \"overall survival\"[tiab] AND randomized controlled trial[pt]";
const TDM1_HP_PUBMED = "\"trastuzumab emtansine\"[tiab] AND pertuzumab[tiab] AND residual[tiab] AND randomized controlled trial[pt]";
const NERATINIB_PUBMED = "neratinib[tiab] AND (emtansine[tiab] OR T-DM1[tiab] OR deruxtecan[tiab]) AND residual[tiab] AND randomized controlled trial[pt]";

export const absenceClaims: ClaimInput[] = [
  {
    id: "her2-no-reported-os-benefit-tdxd",
    statement: "No trial has shown that T-DXd lengthens survival against T-DM1 after residual disease: DESTINY-Breast05's published abstract and its US label give no overall-survival estimate, and 47 patients across both arms had died at its first analysis.",
    kind: "absence",
    situation: RESIDUAL_HER2,
    intervention: ["trastuzumab-deruxtecan"],
    comparator: ["trastuzumab-emtansine"],
    evidence: [{ quote: ENHERTU_DEATHS, direction: "supports", inference: "regulatory" }],
    searches: [
      { registry: "pubmed", query: TDXD_OS_PUBMED, url: pubmed(TDXD_OS_PUBMED), on: ON, found: 0,
        reading: "No randomized trial report of T-DXd in residual disease mentions overall survival in its title or abstract. The DESTINY-Breast05 report (PMID 41370739) lists overall survival among other end points and gives no estimate in its abstract." },
      { registry: "clinicaltrials.gov", query: "condition: HER2-positive breast cancer; intervention: trastuzumab deruxtecan; terms: residual disease; randomized allocation", url: ctgov("HER2-positive breast cancer", "trastuzumab deruxtecan", "residual disease"), on: ON, found: 6, ongoingTrials: ["NCT04622319"],
        reading: "DESTINY-Breast05 (NCT04622319) is the only randomized post-neoadjuvant trial of T-DXd and has posted no results; the other five randomize neoadjuvant treatment (DESTINY-Breast11, ARIADNE, ADAPTHER2-IV, EXTEND and I-SPY)." },
    ],
  },
  {
    id: "her2-no-rct-tdm1-vs-dual-adjuvant-blockade",
    statement: "No randomized trial has compared T-DM1 with trastuzumab plus pertuzumab after surgery for HER2-positive residual disease.",
    kind: "absence",
    situation: RESIDUAL_HER2_AFTER_DUAL,
    intervention: ["trastuzumab-emtansine"],
    comparator: ["trastuzumab", "pertuzumab"],
    searches: [
      { registry: "clinicaltrials.gov", query: "condition: HER2-positive breast cancer; intervention: trastuzumab emtansine AND pertuzumab; terms: residual disease; randomized allocation", url: ctgov("HER2-positive breast cancer", "trastuzumab emtansine AND pertuzumab", "residual disease"), on: ON, found: 9,
        reading: "None randomizes T-DM1 against trastuzumab plus pertuzumab after residual disease. They are neoadjuvant trials (I-SPY, TEAL, IMpassion050, NCT02131064, ADAPTHER2-IV, and NCT04398914, which randomizes the neoadjuvant regimen and lists either EC then trastuzumab plus pertuzumab or T-DM1 after residual disease in both arms, unrandomized), a HER2DX-guided strategy trial (DEFINITIVE, NCT06446882), a peptide vaccine trial after residual disease (NCT04197687) and a trial of home administration (ProHer)." },
      { registry: "pubmed", query: TDM1_HP_PUBMED, url: pubmed(TDM1_HP_PUBMED), on: ON, found: 7,
        reading: "KATHERINE's subgroup paper (PMID 33932503) compares T-DM1 with trastuzumab; the other six are neoadjuvant trials or their follow-up (IMpassion050, PEONY, PREDIX, TCbHP against T-DM1 plus pertuzumab, a neoadjuvant T-DM1 and lapatinib trial). None compares the two adjuvant regimens after residual disease. The one comparison found is observational (Jia 2026, PMID 43073908)." },
    ],
  },
  {
    id: "her2-no-rct-neratinib-after-adc",
    statement: "No randomized trial has tested neratinib after T-DM1 or T-DXd; the one randomized neratinib trial after neoadjuvant therapy found in the registry (NCT05760612) enrolled only RCB 0 or I and was terminated for poor accrual.",
    kind: "absence",
    situation: RESIDUAL_HER2_HR_POSITIVE_AFTER_TDM1,
    intervention: ["neratinib"],
    searches: [
      { registry: "clinicaltrials.gov", query: "condition: HER2-positive breast cancer; intervention: neratinib; terms: residual disease; randomized allocation", url: ctgov("HER2-positive breast cancer", "neratinib", "residual disease"), on: ON, found: 3,
        reading: "NCT05760612 randomized trastuzumab plus neratinib against trastuzumab plus pertuzumab in hormone receptor-positive disease with RCB 0 or I after neoadjuvant trastuzumab plus pertuzumab, and is terminated (\"Poor accrual\"). DIANER (NCT05252988) compares antidiarrhoeal strategies on neratinib. I-SPY is neoadjuvant." },
      { registry: "clinicaltrials.gov", query: "condition: HER2-positive breast cancer; intervention: neratinib AND trastuzumab emtansine; randomized allocation", url: ctgov("HER2-positive breast cancer", "neratinib AND trastuzumab emtansine", ""), on: ON, found: 1,
        reading: "Only I-SPY, a neoadjuvant platform; no trial gives neratinib after adjuvant T-DM1." },
      { registry: "pubmed", query: NERATINIB_PUBMED, url: pubmed(NERATINIB_PUBMED), on: ON, found: 0,
        reading: "No randomized trial report." },
    ],
  },
];
