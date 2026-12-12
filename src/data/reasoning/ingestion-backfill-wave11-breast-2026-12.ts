import type { ClaimInput, Defeater } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { scans } from "./breast-survivorship/bindings";
import { chemotherapy, positive, surveillance } from "./breast-survivorship/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { bct, nipple, skin } from "./mastectomy-type/bindings";
import { brca, breast, nsm } from "./mastectomy-type/situations";
import { RESIDUAL_AFTER_IO, STAGE_II_III_TNBC } from "./tnbc-residual/situations";

type Evidence = NonNullable<ClaimInput["evidence"]>[number];

const tnbc: SliceAddition = { claims: [], defeaters: [], bindings: [], cohorts: [] };
const mastectomy: SliceAddition = { claims: [], defeaters: [], bindings: [], cohorts: [] };
const survivorship: SliceAddition = { claims: [], defeaters: [], bindings: [], cohorts: [] };

/**
 * Wave 11I additive reasoning backfill for early breast cancer real-world evaluation coverage:
 * wires newly ingested papers (39883436, 35044810, 33208340, 23129741, 37535354, 38025838),
 * newly extracted typed results on existing corpus papers (26242363, 30182349, 32243226, 35809752,
 * 40106739, 10235147), uncited/unsuperseded results on existing papers (33300950, 32101663,
 * 37133584, 7848404), and the CAPPA (NCT05973864) combination absence search without editing any
 * hand-built slice folder.
 */
export const wave11iBreastBackfill: Record<string, SliceAddition> = {
  "tnbc-residual": tnbc,
  "mastectomy-type": mastectomy,
  "breast-survivorship": survivorship,
};

const ON = "2026-12-11";

function supports(result: string, inference: Evidence["inference"], applicability: Evidence["applicability"] = {}): Evidence {
  return { result, direction: "supports", inference, applicability };
}

function quoteLine(label: string, url: string, text: string, inference: Evidence["inference"] = "guideline"): Evidence {
  return { direction: "supports", inference, quote: { label, url, text, checkedOn: ON } };
}

function limit(
  slice: SliceAddition,
  claim: string,
  result: string,
  statement: string,
  kind: Defeater["kind"] = "undercutting",
  suffix = "limitation",
  status: Defeater["status"] = "residual",
) {
  slice.defeaters.push({
    id: `${claim}-${suffix}`,
    kind,
    target: { claim },
    basis: { result },
    statement,
    status,
  });
}

/* -------------------------------------------------------------------------
 * 1. tnbc-residual additions (Q1, Q2, Q5, Q6, Q15)
 * ------------------------------------------------------------------------- */

tnbc.cohorts.push(
  {
    id: "wave11i-impassion030-itt",
    n: 2199,
    trial: "impassion030",
    description: "ALEXANDRA/IMpassion030 randomized population undergoing upfront surgery for stage II or III triple-negative breast cancer (NCT03498716).",
  },
  {
    id: "wave11i-neostop-itt",
    n: 100,
    description: "NeoSTOP randomized population with stage I to III triple-negative breast cancer comparing carboplatin plus docetaxel against paclitaxel plus carboplatin followed by doxorubicin and cyclophosphamide (NCT02413320).",
  },
  {
    id: "wave11i-goodman-melanoma-anti-pd1",
    n: 318,
    description: "Extended follow-up multicenter cohort of patients with resected advanced or metastatic melanoma treated with adjuvant anti-PD-1 across six US and Australian institutions.",
  },
  {
    id: "wave11i-marhold-etnbc-pembro",
    n: 35,
    description: "Patients with early triple-negative breast cancer treated with neoadjuvant pembrolizumab plus chemotherapy who underwent primary tumour resection at three centers in Austria and England.",
  },
  {
    id: "wave11i-esmo-ctdna-working-group",
    description: "ESMO Precision Medicine Working Group evaluation of plasma circulating tumour DNA assay validity and clinical utility across cancer stages.",
  },
);

const surgeryFirstTnbc: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative"],
  phase: ["adjuvant-after-primary-surgery"],
};
const surgeryFirstStage23Tnbc: Situation = {
  ...surgeryFirstTnbc,
  clinicalStage: ["II", "III"],
};

// PMID 39883436 — ALEXANDRA/IMpassion030 (Q1)
tnbc.bindings.push(
  {
    result: "wave11i-impassion030-idfs-hr",
    population: surgeryFirstStage23Tnbc,
    endpoint: "invasive-disease-free-survival",
    intervention: ["atezolizumab"],
    comparator: [],
    comparatorKind: "observation",
  },
  {
    result: "wave11i-impassion030-trae-grade3-4",
    population: surgeryFirstStage23Tnbc,
    endpoint: "adverse-event",
    intervention: ["atezolizumab"],
    comparator: [],
    comparatorKind: "observation",
  },
);
tnbc.claims.push(
  {
    id: "wave11i-impassion030-adjuvant-idfs",
    kind: "effect",
    situation: surgeryFirstStage23Tnbc,
    intervention: ["atezolizumab"],
    outcome: { endpoint: "invasive-disease-free-survival", timeOrigin: "randomization" },
    statement: "In ALEXANDRA/IMpassion030 after upfront surgery for stage II or III triple-negative breast cancer, adding postoperative atezolizumab to chemotherapy did not improve invasive disease-free survival (hazard ratio 1.11, 95% CI 0.87 to 1.42).",
    evidence: [
      supports("wave11i-impassion030-idfs-hr", "randomized-comparison", {
        imprecise: "The confidence interval crosses no effect after enrollment and atezolizumab treatment were stopped early following the interim futility analysis.",
      }),
    ],
  },
  {
    id: "wave11i-impassion030-adjuvant-trae",
    kind: "safety",
    situation: surgeryFirstStage23Tnbc,
    intervention: ["atezolizumab"],
    outcome: { endpoint: "adverse-event" },
    statement: "In ALEXANDRA/IMpassion030, severe treatment-related adverse events occurred in 54% of patients assigned to postoperative atezolizumab plus chemotherapy compared with 44% on chemotherapy alone.",
    evidence: [supports("wave11i-impassion030-trae-grade3-4", "randomized-comparison")],
  },
);
limit(
  tnbc,
  "wave11i-impassion030-adjuvant-idfs",
  "wave11i-impassion030-idfs-hr",
  "IMpassion-era adjuvant immunotherapy initiated checkpoint blockade only after primary tumour resection, so its null result does not answer whether continuing pembrolizumab started before surgery adds benefit.",
);

// PMID 33300950 — SYSUCC-001 primary 5-year report (Q2)
tnbc.bindings.push({
  result: "sysucc-001-dfs-5y-fas-2021",
  population: surgeryFirstTnbc,
  endpoint: "disease-free-survival",
  intervention: ["capecitabine"],
  comparator: [],
  comparatorKind: "observation",
});
tnbc.claims.push({
  id: "wave11i-sysucc001-primary-5y-dfs",
  kind: "effect",
  situation: surgeryFirstTnbc,
  intervention: ["capecitabine"],
  outcome: { endpoint: "disease-free-survival", timeOrigin: "randomization" },
  statement: "In the primary SYSUCC-001 report after standard adjuvant chemotherapy, low-dose capecitabine maintenance raised estimated 5-year disease-free survival to 82.8% compared with 73.0% under observation.",
  evidence: [
    supports("sysucc-001-dfs-5y-fas-2021", "randomized-comparison", {
      analysis: "The full analysis set excluded randomized participants who did not complete baseline eligibility or follow-up initiation.",
    }),
  ],
});
limit(
  tnbc,
  "wave11i-sysucc001-primary-5y-dfs",
  "sysucc-001-dfs-5y-fas-2021",
  "SYSUCC maintenance enrolled patients after standard treatment without preoperative immunotherapy and predominantly after upfront surgery, so it cannot isolate capecitabine benefit by residual cancer burden class after pembrolizumab.",
);

// PMID 35044810 — CALGB 40603 long-term outcomes (Q5)
tnbc.bindings.push({
  result: "wave11i-calgb40603-efs-carboplatin-hr",
  population: STAGE_II_III_TNBC,
  endpoint: "event-free-survival",
  intervention: ["carboplatin"],
  comparator: [],
  comparatorKind: "observation",
});
tnbc.claims.push({
  id: "wave11i-calgb40603-long-term-efs",
  kind: "effect",
  situation: STAGE_II_III_TNBC,
  intervention: ["carboplatin"],
  outcome: { endpoint: "event-free-survival", timeOrigin: "not-stated" },
  statement: "At long-term follow-up of CALGB 40603, adding carboplatin to preoperative paclitaxel and anthracycline chemotherapy did not establish an event-free survival improvement (hazard ratio 0.94, 95% CI 0.67 to 1.32).",
  evidence: [
    supports("wave11i-calgb40603-efs-carboplatin-hr", "randomized-comparison", {
      analysis: "Long-term survival was analysed in the modified intention-to-treat population that initiated study therapy.",
      imprecise: "The factorial phase two trial was powered for pathologic complete response rather than event-free survival, leaving a wide confidence interval across both benefit and harm.",
    }),
  ],
});
limit(
  tnbc,
  "wave11i-calgb40603-long-term-efs",
  "wave11i-calgb40603-efs-carboplatin-hr",
  "The factorial neoadjuvant trial was not sized to detect moderate survival differences from carboplatin and was conducted without perioperative checkpoint blockade.",
);

// PMID 33208340 — NeoSTOP (Q5)
const neoStage123Tnbc: Situation = {
  ...STAGE_II_III_TNBC,
  clinicalStage: ["I", "II", "III"],
};
const neostopCbd = ["carboplatin", "docetaxel"];
const neostopCbpAc = ["paclitaxel", "carboplatin", "doxorubicin", "cyclophosphamide"];

tnbc.bindings.push(
  {
    result: "wave11i-neostop-pcr-arms",
    population: neoStage123Tnbc,
    endpoint: "pathologic-complete-response",
    intervention: neostopCbd,
    comparator: neostopCbpAc,
    comparatorKind: "active",
  },
  {
    result: "wave11i-neostop-febrile-neutropenia",
    population: neoStage123Tnbc,
    endpoint: "adverse-event",
    intervention: neostopCbd,
    comparator: neostopCbpAc,
    comparatorKind: "active",
  },
);
tnbc.claims.push({
  id: "wave11i-neostop-anthracycline-free-pcr",
  kind: "effect",
  situation: neoStage123Tnbc,
  intervention: neostopCbd,
  comparator: neostopCbpAc,
  outcome: { endpoint: "pathologic-complete-response" },
  statement: "In NeoSTOP, preoperative carboplatin plus docetaxel produced a 54% pathologic complete response rate (matching 54% with paclitaxel plus carboplatin followed by doxorubicin and cyclophosphamide) with less severe febrile neutropenia (0% versus 19%).",
  evidence: [
    supports("wave11i-neostop-pcr-arms", "randomized-comparison", {
      imprecise: "Confidence intervals in this randomized phase two trial remain too wide to establish formal non-inferiority between the anthracycline-free and anthracycline-containing carboplatin regimens.",
    }),
    {
      ...supports("wave11i-neostop-febrile-neutropenia", "randomized-comparison", {
        endpoint: "Severe febrile neutropenia measures hematologic toxicity rather than pathologic complete response.",
      }),
      overlapNote: "Counts severe febrile neutropenia across the same randomized NeoSTOP treatment arms.",
    },
  ],
});
limit(
  tnbc,
  "wave11i-neostop-anthracycline-free-pcr",
  "wave11i-neostop-pcr-arms",
  "NeoSTOP randomized a modest phase two sample without pembrolizumab, so it cannot establish whether omitting anthracyclines preserves event-free survival on a chemo-immunotherapy backbone.",
);

// PMID 32101663 — KEYNOTE-522 primary pCR comparison (Q5)
tnbc.bindings.push({
  result: "keynote-522-pcr-first-602",
  population: STAGE_II_III_TNBC,
  endpoint: "pathologic-complete-response",
  intervention: ["pembrolizumab"],
  comparator: [],
  comparatorKind: "placebo",
});
tnbc.claims.push({
  id: "wave11i-keynote522-first602-pcr",
  kind: "effect",
  situation: STAGE_II_III_TNBC,
  intervention: ["pembrolizumab"],
  outcome: { endpoint: "pathologic-complete-response" },
  statement: "In the primary pathologic response analysis of KEYNOTE-522, adding pembrolizumab to neoadjuvant platinum-taxane and anthracycline chemotherapy increased pathologic complete response to 64.8% from 51.2% with placebo plus chemotherapy.",
  evidence: [supports("keynote-522-pcr-first-602", "randomized-comparison")],
});
limit(
  tnbc,
  "wave11i-keynote522-first602-pcr",
  "keynote-522-pcr-first-602",
  "Both randomized groups received carboplatin, paclitaxel and an anthracycline with cyclophosphamide, so the comparison demonstrates pembrolizumab benefit on that four-drug chemotherapy backbone rather than testing anthracycline omission.",
);

// PMID 35809752 — ESMO ctDNA working group recommendations (Q6)
const ctdnaDetectedTnbc: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative"],
  phase: ["post-neoadjuvant", "adjuvant-after-primary-surgery"],
  ctdna: ["detected"],
};
const ctdnaMrdStrategy = { kind: "strategy" as const, id: "routine-ctdna-mrd-surveillance" };

tnbc.bindings.push({
  result: "wave11i-esmo-ctdna-mrd-utility-comparison",
  population: ctdnaDetectedTnbc,
  endpoint: "ctdna-detection",
  intervention: [ctdnaMrdStrategy],
  comparator: [],
  comparatorKind: "none",
});
tnbc.claims.push({
  id: "wave11i-esmo-ctdna-mrd-practice",
  kind: "practice",
  situation: ctdnaDetectedTnbc,
  intervention: [ctdnaMrdStrategy],
  outcome: { endpoint: "ctdna-detection" },
  statement: "The ESMO Precision Medicine Working Group recognizes high clinical validity for post-treatment circulating tumour DNA relapse detection in early-stage cancers, but advises against routine clinical use to direct treatment because clinical utility has not yet been demonstrated.",
  evidence: [
    supports("wave11i-esmo-ctdna-mrd-utility-comparison", "guideline"),
    quoteLine(
      "ESMO Precision Medicine Working Group ctDNA recommendations (PMID 35809752)",
      "https://pubmed.ncbi.nlm.nih.gov/35809752/",
      "Molecular residual disease/molecular relapse detection cannot be recommended in routine clinical practice, as currently there is no evidence for clinical utility in directing treatment.",
    ),
  ],
});

// PMID 37535354 — Goodman 2023 extended follow-up of chronic irAEs in resected melanoma (Q15)
const melanomaAdjuvant: Situation = {
  cancer: "melanoma",
  disease: ["melanoma"],
  phase: ["adjuvant-after-primary-surgery"],
};
const earlyPembrolizumab: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative"],
  phase: ["neoadjuvant", "post-neoadjuvant"],
};
const adjuvantAntiPd1 = { kind: "strategy" as const, id: "adjuvant-anti-pd-1" };
const melanomaApplicability = {
  cancer: "Melanoma, not breast cancer.",
  receptorStatus: "Melanoma carries no breast receptor subtype.",
  phase: "Adjuvant monotherapy after complete resection of melanoma, without preoperative chemo-immunotherapy.",
};

tnbc.bindings.push(
  {
    result: "wave11i-goodman-melanoma-chronic-irae",
    population: melanomaAdjuvant,
    endpoint: "adverse-event",
    intervention: [adjuvantAntiPd1],
    comparator: [],
    comparatorKind: "none",
  },
  {
    result: "wave11i-goodman-melanoma-persistent-last-followup",
    population: melanomaAdjuvant,
    endpoint: "adverse-event",
    intervention: [adjuvantAntiPd1],
    comparator: [],
    comparatorKind: "none",
  },
);
tnbc.claims.push({
  id: "wave11i-goodman-chronic-irae-melanoma-extended",
  kind: "translation",
  situation: earlyPembrolizumab,
  intervention: ["pembrolizumab"],
  statement: "In extended follow-up of resected melanoma treated with adjuvant anti-PD-1, 147 of 318 patients developed chronic immune-related adverse events and 93 of 318 retained persistent toxicity at last follow-up.",
  assumption: "Extrapolating extended melanoma anti-PD-1 persistence to early triple-negative breast cancer assumes comparable chronicity and late resolution after pembrolizumab given with and after cytotoxic chemotherapy.",
  evidence: [
    supports("wave11i-goodman-melanoma-chronic-irae", "cross-trial", melanomaApplicability),
    {
      ...supports("wave11i-goodman-melanoma-persistent-last-followup", "cross-trial", melanomaApplicability),
      overlapNote: "Counts persistent unresolved toxicity at last follow-up within the same 318-patient melanoma cohort.",
    },
  ],
});
limit(
  tnbc,
  "wave11i-goodman-chronic-irae-melanoma-extended",
  "wave11i-goodman-melanoma-chronic-irae",
  "Eligibility required resected melanoma and extended evaluable follow-up after single-agent checkpoint inhibitor cessation, without concurrent neoadjuvant chemotherapy.",
);

// PMID 38025838 — Marhold 2023 irAE emergence and pCR correlation in eTNBC (Q15)
const marholdNeoTnbc: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative"],
  phase: ["neoadjuvant"],
};

tnbc.bindings.push({
  result: "wave11i-marhold-pcr-by-irae",
  population: marholdNeoTnbc,
  endpoint: "pathologic-complete-response",
  intervention: ["pembrolizumab"],
  comparator: [],
  comparatorKind: "none",
  regimen: "Emergence of immune-related adverse events versus none on neoadjuvant pembrolizumab plus chemotherapy",
});
tnbc.claims.push({
  id: "wave11i-marhold-irae-pcr-association",
  kind: "prognosis",
  situation: marholdNeoTnbc,
  intervention: ["pembrolizumab"],
  outcome: { endpoint: "pathologic-complete-response" },
  statement: "In a retrospective multicenter early triple-negative breast cancer cohort given neoadjuvant pembrolizumab and chemotherapy, pathologic complete response was reported in 72.2% of patients developing immune-related adverse events compared with 30.8% without them.",
  evidence: [supports("wave11i-marhold-pcr-by-irae", "prognostic-association")],
});
limit(
  tnbc,
  "wave11i-marhold-irae-pcr-association",
  "wave11i-marhold-pcr-by-irae",
  "The retrospective series grouped preoperative and postoperative immune-related events together, could not adjust for tumour-infiltrating lymphocytes or germline BRCA status, and printed slightly discordant response percentages between prose and contingency table, leaving exposure-time bias and confounding open.",
  "undermining",
  "bias",
  "open",
);
limit(
  tnbc,
  "wave11i-marhold-irae-pcr-association",
  "wave11i-marhold-pcr-by-irae",
  "Observational correlation between toxicity and surgical response on a single regimen cannot establish whether continuing pembrolizumab after an immune-related adverse event improves recurrence-free survival.",
  "undercutting",
  "continuation-indirectness",
  "residual",
);

// NCT05973864 — CAPPA nonrandomized phase 2 combination absence claim (Q1)
tnbc.claims.push({
  id: "wave11i-cappa-capecitabine-pembrolizumab-absence",
  kind: "absence",
  situation: RESIDUAL_AFTER_IO,
  intervention: ["capecitabine"],
  comparator: ["pembrolizumab"],
  outcome: { endpoint: "invasive-disease-free-survival" },
  statement: "No completed prospective study has reported postoperative capecitabine combined with continued pembrolizumab against pembrolizumab alone for residual triple-negative breast cancer after neoadjuvant chemo-immunotherapy; the nonrandomized CAPPA trial (NCT05973864) is recruiting against an external pembrolizumab cohort.",
  searches: [
    {
      registry: "clinicaltrials.gov",
      on: ON,
      query: "condition: triple negative breast cancer; intervention: capecitabine AND pembrolizumab; terms: residual disease; any allocation",
      url: "https://clinicaltrials.gov/api/v2/studies?query.cond=triple%20negative%20breast%20cancer&query.intr=capecitabine%20AND%20pembrolizumab&query.term=residual%20disease&pageSize=100",
      found: 17,
      ongoingTrials: ["NCT05973864"],
      reading: "UNICANCER's open-label nonrandomized phase 2 CAPPA study (NCT05973864, UC-BCG-2211, recruiting, actual start March 2025, estimated primary completion August 2028, target 220 participants) assigns patients with residual triple-negative breast cancer after neoadjuvant pembrolizumab plus chemotherapy to 8 cycles of postoperative capecitabine alongside 9 cycles of pembrolizumab and compares 2-year invasive disease-free survival with an ambispective external standard-of-care pembrolizumab cohort; no results have been posted.",
    },
    {
      registry: "pubmed",
      on: ON,
      query: "(CAPPA[tiab] OR NCT05973864) AND capecitabine[tiab] AND pembrolizumab[tiab]",
      url: "https://pubmed.ncbi.nlm.nih.gov/?term=(CAPPA%5Btiab%5D%20OR%20NCT05973864)%20AND%20capecitabine%5Btiab%5D%20AND%20pembrolizumab%5Btiab%5D",
      found: 0,
      reading: "No published clinical efficacy or safety report from CAPPA (NCT05973864) was found on PubMed.",
    },
  ],
});

/* -------------------------------------------------------------------------
 * 2. mastectomy-type additions (Q7, Q8)
 * ------------------------------------------------------------------------- */

mastectomy.cohorts.push(
  {
    id: "wave11i-delacruz-nsm-meta",
    n: 5594,
    description: "De La Cruz 2015 systematic review of 20 studies (5,594 patients, including 8 comparative observational studies) evaluating therapeutic nipple-sparing mastectomy versus skin-sparing or modified radical mastectomy.",
  },
  {
    id: "wave11i-opbc-nsm-panel",
    description: "Oncoplastic Breast Consortium 2018 consensus conference question set voted on by 44 breast surgeons and a patient advocate via modified Delphi methodology.",
  },
  {
    id: "wave11i-asco-hereditary-guideline-review",
    description: "Systematic review literature base informing the ASCO, ASTRO, and SSO hereditary breast cancer management guideline.",
  },
);

// PMID 26242363 — De La Cruz 2015 observational NSM synthesis (Q7)
mastectomy.bindings.push(
  {
    result: "wave11i-delacruz-nsm-os-rd",
    population: breast,
    endpoint: "overall-survival",
    intervention: nipple,
    comparator: skin,
    comparatorKind: "active",
  },
  {
    result: "wave11i-delacruz-nsm-lr-rd",
    population: breast,
    endpoint: "local-recurrence",
    intervention: nipple,
    comparator: skin,
    comparatorKind: "active",
  },
);
mastectomy.claims.push({
  id: "wave11i-delacruz-nsm-os",
  kind: "effect",
  situation: breast,
  intervention: nipple,
  comparator: skin,
  outcome: { endpoint: "overall-survival" },
  statement: "Across comparative observational studies synthesized by De La Cruz and colleagues, neither overall survival (3.4% risk difference) nor local recurrence (0.4% risk difference) differed significantly between nipple and skin preservation.",
  evidence: [
    supports("wave11i-delacruz-nsm-os-rd", "observational-comparison", {
      confounded: "Included comparative studies were nonrandomized series in which nipple preservation was selected for smaller, more peripheral tumours.",
    }),
    {
      ...supports("wave11i-delacruz-nsm-lr-rd", "observational-comparison", {
        endpoint: "Local recurrence risk difference was pooled alongside overall survival across the comparative cohorts.",
        confounded: "Observational surgical selection differed by tumour-to-nipple distance, stage and era of treatment across the pooled arms.",
      }),
      overlapNote: "Pools overlapping comparative observational cohorts from the same systematic review.",
    },
  ],
});
limit(
  mastectomy,
  "wave11i-delacruz-nsm-os",
  "wave11i-delacruz-nsm-os-rd",
  "The pooled risk differences combine unadjusted retrospective cohorts with heterogeneous follow-up and anatomical selection criteria.",
);

// PMID 30182349 — Oncoplastic Breast Consortium consensus on nipple margin and involvement (Q7)
mastectomy.bindings.push({
  result: "wave11i-opbc-nsm-consensus-questions",
  population: nsm,
  endpoint: "local-treatment-success",
  intervention: nipple,
  comparator: [],
  comparatorKind: "none",
});
mastectomy.claims.push({
  id: "wave11i-opbc-nipple-margin-consensus",
  kind: "practice",
  situation: nsm,
  intervention: nipple,
  outcome: { endpoint: "local-treatment-success" },
  statement: "Reaching consensus recommendations in 35 of 71 conference questions, the Oncoplastic Breast Consortium panel agreed that clinical signs of nipple involvement or positive cancer resection at the nipple margin contraindicate nipple preservation.",
  evidence: [
    supports("wave11i-opbc-nsm-consensus-questions", "guideline"),
    quoteLine(
      "Oncoplastic Breast Consortium NSM consensus conference (PMC6245050)",
      "https://pmc.ncbi.nlm.nih.gov/articles/PMC6245050/",
      "There was strong consensus that clinical signs of nipple involvement and any R1 resection at the nipple margin are contra-indications to nipple preservation (Fig. 3 and Supplementary Appendix 6).",
    ),
  ],
});

// PMID 32243226 — ASCO/ASTRO/SSO hereditary breast cancer guideline (Q8)
mastectomy.bindings.push({
  result: "wave11i-asco-hereditary-local-therapy-articles",
  population: brca,
  endpoint: "local-recurrence",
  intervention: bct,
  comparator: [],
  comparatorKind: "none",
});
mastectomy.claims.push({
  id: "wave11i-asco-hereditary-local-therapy-practice",
  kind: "practice",
  situation: brca,
  intervention: bct,
  outcome: { endpoint: "local-recurrence" },
  statement: "Based on 58 eligible local therapy articles, the ASCO, ASTRO and SSO hereditary breast cancer guideline advises that BRCA carriers with newly diagnosed breast cancer may be considered for breast-conserving therapy with radiation while discussing bilateral mastectomy for contralateral and new ipsilateral cancer risks.",
  evidence: [
    supports("wave11i-asco-hereditary-local-therapy-articles", "guideline"),
    quoteLine(
      "ASCO, ASTRO and SSO hereditary breast cancer guideline (PMID 32243226)",
      "https://pubmed.ncbi.nlm.nih.gov/32243226/",
      "Patients with newly diagnosed BC and BRCA1/2 mutations may be considered for breast-conserving therapy (BCT), with local control of the index cancer similar to that of noncarriers. The significant risk of a contralateral BC (CBC), especially in young women, and the higher risk of new cancers in the ipsilateral breast warrant discussion of bilateral mastectomy.",
    ),
  ],
});

/* -------------------------------------------------------------------------
 * 3. breast-survivorship additions (Q13, Q14)
 * ------------------------------------------------------------------------- */

survivorship.cohorts.push(
  {
    id: "wave11i-asco-2013-followup-review",
    description: "Publications from March 2006 through March 2012 meeting inclusion criteria for the ASCO 2013 breast cancer follow-up and management guideline update.",
  },
  {
    id: "wave11i-asco-2025-fertility-guideline",
    description: "Systematic review evidence base evaluated by the ASCO 2025 fertility preservation guideline update expert panel.",
  },
);

// PMID 40106739 — ASCO 2025 fertility preservation guideline (Q13)
const cryopreservationStrategy = { kind: "strategy" as const, id: "established-fertility-cryopreservation" };
const gnrhaStrategy = { kind: "strategy" as const, id: "gnrha-during-chemotherapy" };

survivorship.bindings.push({
  result: "wave11i-asco-2025-fertility-gnrha-comparison",
  population: chemotherapy,
  endpoint: "pregnancy-rate",
  intervention: [cryopreservationStrategy],
  comparator: [gnrhaStrategy],
  comparatorKind: "active",
});
survivorship.claims.push({
  id: "wave11i-asco-2025-fertility-practice",
  kind: "practice",
  situation: chemotherapy,
  intervention: [cryopreservationStrategy],
  comparator: [gnrhaStrategy],
  outcome: { endpoint: "pregnancy-rate" },
  statement: "The updated ASCO fertility preservation guideline recommends offering established embryo, oocyte or ovarian tissue cryopreservation before cancer-directed treatment and advises that gonadotropin-releasing hormone agonists should not replace established fertility preservation methods, though they may be offered as an adjunct in breast cancer.",
  evidence: [
    supports("wave11i-asco-2025-fertility-gnrha-comparison", "guideline"),
    quoteLine(
      "ASCO 2025 fertility preservation guideline update (PMID 40106739)",
      "https://pubmed.ncbi.nlm.nih.gov/40106739/",
      "Gonadotropin-releasing hormone agonist (GnRHa) should not be used in place of established FP methods but may be offered as an adjunct to females with breast cancer.",
    ),
  ],
});

// PMID 37133584 — POSITIVE 3-year distant recurrence safety (Q13)
const interruption = { kind: "strategy" as const, id: "temporary-endocrine-interruption" };
const hrPregnancy: Situation = {
  ...positive,
  receptorStatus: ["hr-positive-her2-negative"],
};

survivorship.bindings.push({
  result: "wave11i-positive-distant-recurrence-3y",
  population: positive,
  endpoint: "distant-metastasis",
  intervention: [interruption],
  comparator: [],
  comparatorKind: "none",
});
survivorship.claims.push({
  id: "wave11i-positive-distant-recurrence-safety",
  kind: "safety",
  situation: hrPregnancy,
  intervention: [interruption],
  outcome: { endpoint: "distant-metastasis", timeOrigin: "registration" },
  statement: "In POSITIVE, the 3-year cumulative incidence of distant recurrence after temporarily pausing endocrine therapy to attempt pregnancy was 4.5% (95% CI 2.7 to 6.4), compared with 5.8% in the matched external control cohort.",
  evidence: [
    supports("wave11i-positive-distant-recurrence-3y", "single-arm", {
      receptorStatus: "POSITIVE enrolled young women with hormone receptor-positive early breast cancer without requiring negative HER2 status, whereas this claim is scoped to hormone receptor-positive, HER2-negative disease.",
    }),
  ],
});
limit(
  survivorship,
  "wave11i-positive-distant-recurrence-safety",
  "wave11i-positive-distant-recurrence-3y",
  "POSITIVE was a single-group study compared against bootstrap-matched external trial controls over short-term follow-up, which cannot exclude late distant recurrences in hormone receptor-positive breast cancer.",
);

// PMID 23129741 — ASCO 2013 breast cancer follow-up guideline update (Q14)
const { situation: surveillancePop, ...surveillanceArms } = scans;

survivorship.bindings.push({
  result: "wave11i-asco-2013-followup-rct-evidence",
  population: surveillancePop,
  endpoint: "overall-survival",
  intervention: surveillanceArms.comparator,
  comparator: surveillanceArms.intervention,
  comparatorKind: "active",
});
survivorship.claims.push({
  id: "wave11i-asco-2013-followup-practice",
  kind: "practice",
  situation: surveillance,
  intervention: surveillanceArms.comparator,
  comparator: surveillanceArms.intervention,
  outcome: { endpoint: "overall-survival" },
  statement: "After evaluating 5 new randomized controlled trials alongside systematic reviews, the ASCO follow-up guideline update reaffirmed regular history, physical examination and mammography while advising against routine blood panels, serum tumour markers or systemic imaging in asymptomatic survivors.",
  evidence: [
    supports("wave11i-asco-2013-followup-rct-evidence", "guideline"),
    quoteLine(
      "ASCO 2013 breast cancer follow-up guideline update (PMID 23129741)",
      "https://pubmed.ncbi.nlm.nih.gov/23129741/",
      "Regular history, physical examination, and mammography are recommended for breast cancer follow-up.",
    ),
  ],
});

// PMID 10235147 — Palli 1999 10-year update of Italian NRC follow-up RCT (Q14)
survivorship.bindings.push({
  result: "wave11i-palli-10y-mortality-counts",
  population: surveillancePop,
  endpoint: "overall-survival",
  ...surveillanceArms,
  comparatorKind: "active",
});
survivorship.claims.push({
  id: "wave11i-palli-10y-overall-mortality",
  kind: "effect",
  ...scans,
  outcome: { endpoint: "overall-survival" },
  statement: "In the ten-year Palli update of the Italian National Research Council randomized follow-up trial, overall mortality was 222 of 622 with intensive chest X-ray and bone-scan surveillance versus 212 of 621 with clinical visits and mammography.",
  evidence: [supports("wave11i-palli-10y-mortality-counts", "randomized-comparison")],
});
limit(
  survivorship,
  "wave11i-palli-10y-overall-mortality",
  "wave11i-palli-10y-mortality-counts",
  "The trial tested scheduled chest radiographs and bone scans in an earlier systemic-therapy era rather than contemporary cross-sectional imaging or molecular surveillance.",
);

// PMID 7848404 — Rosselli Del Turco 1994 5-year primary report of Italian NRC follow-up RCT (Q14)
survivorship.bindings.push({
  result: "wave11i-del-turco-5y-mortality-comparison",
  population: surveillancePop,
  endpoint: "overall-survival",
  ...surveillanceArms,
  comparatorKind: "active",
});
survivorship.claims.push({
  id: "wave11i-del-turco-5y-mortality-effect",
  kind: "effect",
  ...scans,
  outcome: { endpoint: "overall-survival" },
  statement: "In the primary Italian National Research Council randomized trial report, adding semiannual chest roentgenography and bone scans to physical examination and mammography anticipated metastasis detection without reducing overall mortality.",
  evidence: [supports("wave11i-del-turco-5y-mortality-comparison", "randomized-comparison")],
});
limit(
  survivorship,
  "wave11i-del-turco-5y-mortality-effect",
  "wave11i-del-turco-5y-mortality-comparison",
  "Open-label surveillance allocation tested periodic chest radiography and bone scintigraphy before modern systemic therapies were available.",
);
