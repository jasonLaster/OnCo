/**
 * Synthetic tumour boards over OnCo's published decision vocabulary. These are
 * tests of the encoded evidence and its limits, never treatment recommendations.
 * The patient facts and expected answers are independent of the eligibility rules.
 */
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { evaluateDecision, optionSituations, type DecisionModel } from "./decision";
import { evaluateEligibilityLite } from "./eligibility";
import { interventionDrugs } from "./intervention";
import { compareOptions, covariateOverlaps, validatePlan, type PlanIssue } from "./reasoner";
import { SituationSchema, within, type Dimension, type Situation } from "./situation";

type Visit = {
  patient: Situation;
  applies?: string[];
  excludes?: string[];
  unknown?: Record<string, Dimension[]>;
  // Both options must apply. Direct comparisons must name a randomized claim.
  pair?: [a: string, b: string, directClaim?: string];
  uncertainty?: [option: string, claim: string];
  open?: [option: string, defeater: string][];
  against?: [option: string, claim: string][];
  // Some scope limitations live on a graph claim only, outside option warnings.
  scope?: [claim: string, defeater: string, status: "open" | "residual", inPopulation: boolean][];
  overlaps?: boolean;
  select?: string[];
};
type Episode = {
  model: string;
  visits: Visit[];
  prior?: string[];
  errors?: [option: string, kind: PlanIssue["kind"], detail: string][];
  warnings?: [option: string, kind: PlanIssue["kind"], detail: string][];
};
type Case = [id: string, question: string, ...episodes: Episode[]];

const single = (model: string, patient: Situation, checks: Omit<Visit, "patient">): Episode =>
  ({ model, visits: [{ patient, ...checks }] });
const choice = (patient: Situation, ...select: string[]): Visit => ({ patient, select });
const conflict = (model: string, patient: Situation, a: string, b: string): Episode =>
  ({ model, visits: [choice(patient, a, b)], errors: [[a, "conflict", b]] });
const prerequisite = (model: string, patient: Situation, option: string, ...drugs: string[]): Episode =>
  ({ model, visits: [choice(patient, option)], errors: drugs.map(drug => [option, "requires-prior", drug]) });

const her2 = "her2-residual-adjuvant-decision";
const mHer2 = "metastatic-her2-decision";
const hr = "hr-positive-cdk46-adjuvant-decision";
const mHr = "metastatic-hrpos-sequencing-decision";
const tn = "tnbc-residual-adjuvant-decision";
const mTn = "metastatic-tnbc-sequencing-decision";
const lung = "metastatic-nsclc-1l-decision";
const mel = "melanoma-stage-iii-perioperative-decision";
const advancedMel = "melanoma-io-decision";
const prostate = "prostate-localised-decision";
const mProstate = "metastatic-prostate-decision";
const ovarian = "ovarian-maintenance-decision";
const ovarianRecurrentModel = "ovarian-recurrent-decision";
const thyroidModel = "thyroid-treatment-decision";
const resistantOvarian: Situation = { cancer: "platinum-resistant-ovarian-cancer", ovarianGrade: ["high-grade"], priorBevacizumab: ["not-given"] };
const gbm = "glioblastoma-1l-decision";
const incidental = "incidental-gallbladder-decision";
const biliary = "biliary-tract-treatment-decision";
const pancreas = "pancreatic-first-decision";
const hnscc = "hnscc-treatment-decision";
const hnFirst: Situation = { cancer: "recurrent-metastatic-hnscc", phase: ["metastatic-first-line"], hnsccPlatinumStatus: ["not-refractory"] };
const mcrc = "metastatic-colorectal-decision";
const crcFirst: Situation = { cancer: "colorectal", phase: ["metastatic-first-line"] };
const wildCrc: Situation = { ...crcFirst, mismatchRepair: ["proficient"], rasStatus: ["wild-type"], brafStatus: ["wild-type"] };
const sclcModel = "sclc-treatment-decision";
const cmlModel = "cml-treatment-decision";
const cllModel = "cll-treatment-decision";
const csccModel = "cutaneous-scc-decision";
const npcModel = "nasopharyngeal-carcinoma-decision";
const npcCurative: Situation = { cancer: "nasopharyngeal", npcSetting: ["locoregionally-advanced-untreated"], npcRiskGroup: ["n2-3-or-t4n1"] };
const npcFirst: Situation = { cancer: "nasopharyngeal", npcSetting: ["recurrent-or-metastatic"], npcPriorSystemic: ["none"], npcPriorPd1: ["none"] };
const npcLater: Situation = { ...npcFirst, npcPriorSystemic: ["platinum"] };
const npcAntibodies = ["npc-toripalimab-gp", "npc-camrelizumab-gp", "npc-tislelizumab-gp"];
const npcRecurrent = ["npc-gp-first-line", ...npcAntibodies, "npc-pembrolizumab-later", "npc-toripalimab-later"];
const merkelModel = "merkel-cell-decision";
const merkelFirst: Situation = { cancer: "merkel-cell-carcinoma", mccSetting: ["metastatic"], mccPriorSystemic: ["none"] };
const amlModel = "aml-mds-treatment-decision";

const residual: Situation = {
  cancer: "breast-cancer", receptorStatus: ["her2-positive"], clinicalStage: ["II"], phase: ["post-neoadjuvant"],
  hormoneReceptor: ["positive"], pathologicResponse: ["rcb-ii"], neoadjuvantHer2Therapy: ["dual"],
};
const nodePositive: Situation = { ...residual, residualNodes: ["ypn-positive"] };
const extended: Situation = { ...nodePositive, phase: ["extended-adjuvant"], adjuvantHer2Therapy: ["trastuzumab-emtansine"] };
const active: Situation = {
  cancer: "breast-cancer", receptorStatus: ["her2-positive"], clinicalStage: ["IV"],
  phase: ["metastatic-later-line"], cnsMetastasisStatus: ["active-progressing"],
};
const highRisk: Situation = {
  cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"], clinicalStage: ["III"],
  axillaryNodes: ["4-or-more"], phase: ["adjuvant-after-primary-surgery"],
};
const firstHr: Situation = {
  cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"], clinicalStage: ["IV"], phase: ["metastatic-first-line"],
};
const laterHr: Situation = { ...firstHr, phase: ["metastatic-later-line"] };
const dual: Situation = { ...laterHr, esr1Mutation: ["mutated"], pi3kAktPten: ["pik3ca-mutated"] };
const low: Situation = { ...dual, her2LowStatus: ["her2-low"] };
const residualTn: Situation = {
  cancer: "breast-cancer", receptorStatus: ["triple-negative"], clinicalStage: ["III"], pathologicResponse: ["rcb-ii"],
  phase: ["post-neoadjuvant"], neoadjuvantImmunotherapy: ["given"],
};
const firstTn: Situation = {
  cancer: "breast-cancer", receptorStatus: ["triple-negative"], clinicalStage: ["IV"],
  phase: ["metastatic-first-line"], checkpointEligibility: ["eligible"],
};
const cpsHigh: Situation = { ...firstTn, pdl1Cps: ["10-or-more"] };
const lungFirst: Situation = { cancer: "nsclc", clinicalStage: ["IV"], phase: ["metastatic-first-line"], nsclcHistology: ["non-squamous"] };
const egfr: Situation = { ...lungFirst, driverAlteration: ["egfr-sensitizing"] };
const noDriver: Situation = { ...lungFirst, driverAlteration: ["no-egfr-alk"], pdl1TumourCells: ["50-or-more"] };
const resectedMel: Situation = { cancer: "melanoma", clinicalStage: ["III"], melanomaPrimary: ["cutaneous"], phase: ["adjuvant-after-primary-surgery"] };
const firstMel: Situation = { ...resectedMel, clinicalStage: ["IV"], phase: ["metastatic-first-line"], brafV600: ["mutant"] };
const laterMel: Situation = { ...firstMel, phase: ["metastatic-later-line"] };
const local: Situation = { cancer: "prostate", radicalTreatment: ["considering"] };
const sensitive: Situation = { cancer: "prostate", prostateDiseaseState: ["mhspc"], metastaticVolume: ["high"], mhspcPresentation: ["de-novo"] };
const resistant: Situation = { cancer: "prostate", prostateDiseaseState: ["mcrpc"], priorArpi: ["given"], priorTaxane: ["given"] };
const responder: Situation = {
  cancer: "ovarian", clinicalStage: ["IV"], ovarianGrade: ["high-grade"],
  platinumResponse: ["complete-or-partial"], firstLineBevacizumab: ["not-given"],
};
const initial: Situation = { cancer: "glioblastoma", gbmSetting: ["initial"], treatmentFitness: ["fit"] };
const indexSurgery: Situation = {
  cancer: "incidental-gallbladder-cancer", gallbladderOperation: ["after-cholecystectomy"],
  cysticDuctMargin: ["clear"], treatmentFitness: ["fit"], resectability: ["resectable"],
};
const operable: Situation = { cancer: "pancreatic", phase: ["neoadjuvant"], treatmentFitness: ["fit"], performanceStatus: ["0-1"] };

const tdxd = "opt-her2-tdxd", tdm1 = "opt-her2-tdm1", neratinib = "opt-her2-neratinib";
const abema = "opt-hrpos-abemaciclib", ribo = "opt-hrpos-ribociclib";
const elacestrant = "mhrpos-elacestrant-after-ribociclib", alpelisib = "mhrpos-alpelisib-after-ribociclib";
const capivasertib = "mhrpos-capivasertib-after-ribociclib";
const pembro = "opt-tnbc-adjuvant-pembrolizumab", cape = "opt-tnbc-adjuvant-capecitabine";
const flaura2 = "opt-mnsclc-flaura2", mariposa = "opt-mnsclc-mariposa";
const kn189 = "opt-mnsclc-keynote-189", kn407 = "opt-mnsclc-keynote-407";
const io = "opt-mel-first-nivo-ipi", relatlimab = "opt-mel-first-nivo-relatlimab";
const secondTargeted = "opt-mel-second-braf-mek-after-io", secondIo = "opt-mel-second-io-after-braf-mek";
const adjuvantTargeted = "opt-mel-adjuvant-dabrafenib-trametinib";
const daro = "mprost-triplet-darolutamide", abi = "mprost-triplet-abiraterone", card = "mprost-cabazitaxel";

const stageThree = "nsclc-stage3-decision";
const postConcurrent: Situation = { cancer: "nsclc", clinicalStage: ["III"], lungStage: ["IIIB"], resectability: ["locally-advanced"],
  nsclcCrt: ["after-concurrent-stable"] };

const gist = "gist-treatment-decision", mpn = "mpn-treatment-decision";
const kit11: Situation = { cancer: "gist", gistGenotype: ["kit-exon-11"] };
const secondGist: Situation = { ...kit11, gistSetting: ["after-imatinib"] };
const jakNaive: Situation = { cancer: "primary-myelofibrosis", mfRisk: ["high"], mfPriorJak: ["naive"], mfAnaemia: ["not-anaemic"] };
const pvNaive: Situation = { cancer: "polycythaemia-vera", pvHydroxyurea: ["naive"], pvPhlebotomy: ["not-dependent"] };

const missing: Case[] = [
  ["gist-line-missing", "With KIT exon 11 confirmed, can we choose between adjuvant, first-line and salvage evidence without a treatment history?",
    single(gist, kit11, { unknown: { "gist-adjuvant-three": ["gistSetting"], "gist-imatinib-standard": ["gistSetting"],
      "gist-sunitinib": ["gistSetting"], "gist-ripretinib-fourth": ["gistSetting"] }, excludes: ["gist-avapritinib", "gist-imatinib-high"] })],
  ["mpn-pv-history-missing", "Which decisions still depend on hydroxyurea history when polycythaemia vera requires phlebotomy?",
    single(mpn, { cancer: "polycythaemia-vera", pvPhlebotomy: ["dependent"] },
      { applies: ["mpn-haematocrit-below-45", "mpn-rusfertide"], unknown: { "mpn-ropeginterferon": ["pvHydroxyurea"],
        "mpn-hydroxyurea": ["pvHydroxyurea"], "mpn-ruxolitinib-polycythaemia": ["pvHydroxyurea"] }, excludes: ["mpn-ruxolitinib-myelofibrosis"] })],
  ["sts-histology-missing", "Which first-line comparisons can be applied before the soft-tissue sarcoma subtype is known?",
    single("soft-tissue-sarcoma-decision", { cancer: "extremity-soft-tissue-sarcoma", stsSetting: ["advanced-first-line"] },
      { unknown: { "sts-lms-combination": ["stsHistology"], "sts-ifosfamide": ["stsHistology"], "sts-doxorubicin": ["stsHistology"], "sts-geddis": ["stsHistology"] },
        excludes: ["sts-afami-cel", "sts-eribulin", "sts-standard"] })],
  ["skin-setting-pending", "Skin squamous cell or Merkel cell carcinoma with the stage of care not yet stated",
    single(csccModel, { cancer: "cutaneous-scc" }, { unknown: {
      "csccm-adjuvant-cemiplimab": ["csccSetting"], "csccm-cemiplimab-advanced": ["csccSetting"], "csccm-pembrolizumab-advanced": ["csccSetting"],
    } }),
    single(merkelModel, { cancer: "merkel-cell-carcinoma" }, { unknown: {
      "csccm-adjuvant-nivolumab-merkel": ["mccSetting"], "csccm-avelumab-first-line": ["mccSetting", "mccPriorSystemic"],
    } })],
  ["stage-three-markers", "After concurrent chemoradiotherapy without progression, driver testing and tumour staining pending",
    single(stageThree, postConcurrent, { unknown: { "siii-pacific": ["driverAlteration", "pdl1TumourCells"], "siii-laura": ["driverAlteration"] } })],
  ["mcrc-pending", "Which first-line decisions wait for mismatch repair and RAS results?",
    single(mcrc, { ...crcFirst, checkpointEligibility: ["eligible"], primarySide: ["left"], brafStatus: ["wild-type"] },
      { unknown: { "mcrc-pembrolizumab": ["mismatchRepair"], "mcrc-panitumumab": ["mismatchRepair", "rasStatus"] } })],
  ["db05-nodes", "Stage II after dual blockade, nodal pathology pending",
    single(her2, residual, { unknown: { [tdxd]: ["residualNodes"] }, applies: [tdm1] })],
  ["emerald-esr1", "After ribociclib and letrozole, ESR1 testing pending", {
    ...single(mHr, { ...laterHr, pi3kAktPten: ["unaltered"] }, { unknown: { [elacestrant]: ["esr1Mutation"] }, excludes: [alpelisib], select: [elacestrant] }),
    prior: ["ribociclib", "letrozole"], warnings: [[elacestrant, "eligibility-undetermined", "esr1Mutation"]],
  }],
  ["db06-ihc", "After endocrine progression, HER2 staining not reported",
    single(mHr, laterHr, { unknown: {
      "mhrpos-tdxd-low": ["her2LowStatus"], "mhrpos-tdxd-ultralow": ["her2LowStatus"], "mhrpos-tdxd-after-chemo": ["her2LowStatus"],
    } })],
  ["cps-pending", "First-line TNBC, checkpoint eligible but CPS pending",
    single(mTn, firstTn, { unknown: { "mtnbc-pembro-chemo": ["pdl1Cps"], "mtnbc-pembro-sg": ["pdl1Cps"], "mtnbc-first-sg": ["pdl1Cps"] } })],
  ["mgmt-pending", "Older, less fit at diagnosis, MGMT pending",
    single(gbm, { ...initial, gbmAgeGroup: ["65-or-older"], treatmentFitness: ["less-fit"], performanceStatus: ["2"] },
      { unknown: { "tmz-alone": ["mgmtMethylation"], "rt-alone": ["mgmtMethylation"] }, applies: ["short"] })],
  ["combi-ad-braf", "Resected cutaneous stage III, V600 untested",
    single(mel, resectedMel, { unknown: { [adjuvantTargeted]: ["brafV600"] }, applies: ["opt-mel-adjuvant-nivolumab"] })],
  ["vision-pet", "Castration resistance after ARPI and taxane, PET pending",
    single(mProstate, resistant, { unknown: { "mprost-lu-psma-after-taxane": ["psmaPet"] }, excludes: ["mprost-lu-psma-before-taxane"] })],
  ["solo-prima", "Stage IV platinum response without bevacizumab, both BRCA tests and HRD pending",
    single(ovarian, responder, { unknown: { "ovarian-olaparib": ["germlineBrca", "tumourBrca"], "ovarian-niraparib": ["hrdStatus"] }, excludes: ["ovarian-combination"] })],
  ["paola-hrd", "Bevacizumab given, either tumour BRCA or HRD could qualify",
    single(ovarian, { ...responder, firstLineBevacizumab: ["given"] }, { unknown: { "ovarian-combination": ["hrdStatus", "tumourBrca"] }, applies: ["ovarian-bevacizumab"] })],
  ["ovrec-fra-pending", "Platinum-resistant high-grade disease, folate receptor alpha result not reported",
    single(ovarianRecurrentModel, resistantOvarian,
      { unknown: { "ovrec-mirvetuximab-soravtansine": ["folateReceptorAlpha"] }, applies: ["ovrec-bevacizumab-with-chemotherapy"], excludes: ["ovrec-relacorilant-nab-paclitaxel"] })],
  ["polyp-morphology", "First asymptomatic polyp at most 5 mm, risk factors unrecorded",
    single("gallbladder-polyp-decision", {
      cancer: "gallbladder", polypSizeBand: ["le5"], polypGrowth: ["first"], polypSymptoms: ["absent-or-explained"], polypSurgery: ["fit-undecided"],
    }, { unknown: { discharge: ["polypRiskFactors"], surveillance: ["polypRiskFactors"] }, applies: ["ultrasound"] })],
  ["lung-panel", "Metastatic non-squamous NSCLC, EGFR, ALK and PD-L1 pending",
    single(lung, lungFirst, { unknown: {
      "opt-mnsclc-osimertinib": ["driverAlteration"], [flaura2]: ["driverAlteration"], [mariposa]: ["driverAlteration"],
      "opt-mnsclc-alectinib": ["driverAlteration"], "opt-mnsclc-lorlatinib": ["driverAlteration"],
      "opt-mnsclc-pembrolizumab": ["driverAlteration", "pdl1TumourCells"],
    }, excludes: [kn407] })],
  ["colon-mmr", "Resected T1–3 N1 colon cancer, repair status pending",
    single("colon-adjuvant-decision", { cancer: "colorectal", primarySite: ["colon"], phase: ["adjuvant-after-primary-surgery"],
      clinicalStage: ["III"], stageIIIRiskGroup: ["t1-3-n1"] },
    { unknown: { "opt-colon-atomic": ["mismatchRepair"], "opt-colon-capox-3m": ["mismatchRepair"] }, excludes: ["opt-colon-doublet-6m", "opt-colon-dynamic"] })],
  ["ihc-zero-unsplit", "IHC 0 without a membrane staining qualifier",
    single(mHr, { ...laterHr, her2LowStatus: ["her2-zero", "her2-ultralow"] },
      { unknown: { "mhrpos-tdxd-ultralow": ["her2LowStatus"] }, excludes: ["mhrpos-tdxd-low"] })],
  ["nsm-margin-pending", "Stage II breast cancer with conservation feasible, tumour-to-nipple distance and nipple margin unrecorded",
    single("mastectomy-type-decision", { cancer: "breast-cancer", clinicalStage: ["II"], conservationWithRt: ["feasible"] },
      { unknown: { "mst-nsm": ["tumourToNippleDistance", "nippleMargin"] }, applies: ["mst-ssm", "mst-bct"] })],
  ["b51-criteria-pending", "Post-neoadjuvant cN1 downstaged to ypN0 after mastectomy, B-51 eligibility criteria unrecorded",
    single("breast-axilla-nodal-rt-decision", { cancer: "breast-cancer", clinicalStage: ["II"], phase: ["post-neoadjuvant"],
      baselineNodalStatus: ["cN1"], postNeoadjuvantPathNodes: ["ypN0"], breastProcedure: ["mastectomy"] },
      { unknown: { "omit-pmrt": ["breastB51Criteria"] } })],
  ["thyroid-ret-pending", "Progressive medullary thyroid cancer with RET testing not yet reported",
    single(thyroidModel, { cancer: "medullary-thyroid-cancer", thyroidDiseaseCourse: ["progressive-or-symptomatic"] },
      { unknown: { "thy-selpercatinib": ["mtcRetStatus"] }, applies: ["thy-cabozantinib-or-vandetanib"], excludes: ["thy-lenvatinib", "thy-no-radioiodine"] })],
  ["mpn-platelets-and-prior-jak-missing", "Can myelofibrosis trial evidence be matched before the platelet count and earlier JAK inhibitor use are recorded?",
    single("mpn-treatment-decision", { cancer: "primary-myelofibrosis", mfRisk: ["intermediate-2"], mfAnaemia: ["not-anaemic"] },
      { unknown: { "mpn-ruxolitinib-myelofibrosis": ["mfPlatelets", "mfPriorJak"], "mpn-pelabresib-ruxolitinib": ["mfPlatelets", "mfPriorJak"],
        "mpn-fedratinib-first-line": ["mfPlatelets", "mfPriorJak"], "mpn-fedratinib": ["mfPlatelets", "mfPriorJak"], "mpn-pacritinib": ["mfPlatelets"] }, excludes: ["mpn-momelotinib", "mpn-danazol", "mpn-rusfertide"] })],
];

const boundaries: Case[] = [
  ["gist-exon-nine-dose", "Does advanced KIT exon 9 disease match the higher starting dose and its subgroup limitation?",
    single(gist, { cancer: "gist", gistGenotype: ["kit-exon-9"], gistSetting: ["advanced-first-line"] },
      { applies: ["gist-imatinib-high"], excludes: ["gist-imatinib-standard", "gist-avapritinib", "gist-sunitinib"],
        scope: [["gist-meta-exon9", "gist-meta-survival", "residual", true]] })],
  ["gist-wild-type-resection", "Does high recurrence risk alone qualify a KIT and PDGFRA wild-type tumour for either imatinib course?",
    single(gist, { cancer: "gist", gistGenotype: ["kit-pdgfra-wild-type"], gistSetting: ["resected-high-risk"] },
      { excludes: ["gist-adjuvant-one", "gist-adjuvant-three", "gist-adjuvant-six"] })],
  ["mpn-middle-platelet-band", "Which trial populations cover high-risk, JAK-naive myelofibrosis with platelets between 50 and 99?",
    single(mpn, { ...jakNaive, mfPlatelets: ["50-to-99"] },
      { applies: ["mpn-ruxolitinib-myelofibrosis", "mpn-fedratinib-first-line", "mpn-pacritinib"],
        excludes: ["mpn-pelabresib-ruxolitinib", "mpn-danazol", "mpn-momelotinib"],
        scope: [["mpn-persist2-spleen", "mpn-d-persist2-population", "residual", true]] })],
  ["cml-monitored-remission", "Does a deep response alone suffice to apply the treatment-free remission evidence?",
    { model: cmlModel, visits: [
      { patient: { cancer: "cml-chronic-phase", cmlSetting: ["considering-discontinuation"], cmlTfrHistory: ["euro-ski"] },
        unknown: { "cml-tfr": ["cmlMonitoring"] }, excludes: ["cml-tfr-imatinib", "cml-imatinib"] },
      { patient: { cancer: "cml-chronic-phase", cmlSetting: ["considering-discontinuation"], cmlTfrHistory: ["euro-ski"], cmlMonitoring: ["unavailable"] },
        excludes: ["cml-tfr", "cml-tfr-imatinib"] },
      { patient: { cancer: "cml-chronic-phase", cmlSetting: ["considering-discontinuation"], cmlTfrHistory: ["euro-ski-and-stim1"], cmlMonitoring: ["available"] },
        applies: ["cml-tfr-imatinib"], open: [["cml-tfr-imatinib", "cml-stim1-remission-no-control"], ["cml-tfr-imatinib", "cml-euro-ski-36m-no-control"]] },
    ] }],
  ["sts-later-liposarcoma", "Which later-line trials included liposarcoma after an anthracycline and another regimen?",
    single("soft-tissue-sarcoma-decision", { cancer: "liposarcoma", stsHistology: ["liposarcoma"], stsSetting: ["advanced-after-anthracycline-and-another"], stsAngiogenesisInhibitor: ["naive"] },
      { applies: ["sts-trabectedin", "sts-eribulin", "sts-dacarbazine"], pair: ["sts-eribulin", "sts-dacarbazine", "sts-eri-lipo-os"],
        excludes: ["sts-pazopanib", "sts-lms-combination", "sts-afami-cel"] })],
  ["stage-three-pacific", "Unresectable disease without progression, no EGFR or ALK alteration and positive tumour staining",
    single(stageThree, { ...postConcurrent, driverAlteration: ["no-egfr-alk"], pdl1TumourCells: ["1-to-49"] },
      { applies: ["siii-pacific"], excludes: ["siii-laura", "siii-early", "siii-sequential"] })],
  ["stage-three-laura", "Sensitising EGFR mutation after concurrent chemoradiotherapy without progression",
    single(stageThree, { ...postConcurrent, driverAlteration: ["egfr-sensitizing"] },
      { applies: ["siii-laura"], excludes: ["siii-pacific", "siii-gem"], scope: [["wave9h-laura-os-hr-claim", "wave9h-laura-os-hr-limitation", "residual", true]] })],
  ["mcrc-side", "How does the side of a RAS and BRAF wild-type primary change the antibody comparison?",
    single(mcrc, { ...wildCrc, primarySide: ["left"] }, { applies: ["mcrc-panitumumab"], excludes: ["mcrc-bevacizumab"] }),
    single(mcrc, { ...wildCrc, primarySide: ["right"] }, { applies: ["mcrc-bevacizumab"], excludes: ["mcrc-panitumumab"] })],
  ["ovrec-fra-boundary", "How does folate receptor alpha expression change the choice in platinum-resistant ovarian cancer?",
    single(ovarianRecurrentModel, { ...resistantOvarian, folateReceptorAlpha: ["high"] },
      { applies: ["ovrec-mirvetuximab-soravtansine", "ovrec-bevacizumab-with-chemotherapy"], excludes: ["ovrec-relacorilant-nab-paclitaxel"] }),
    single(ovarianRecurrentModel, { ...resistantOvarian, folateReceptorAlpha: ["not-high"] },
      { applies: ["ovrec-bevacizumab-with-chemotherapy"], excludes: ["ovrec-mirvetuximab-soravtansine"] })],
  ["sclc-adriatic-after-crt", "Limited-stage disease without progression after concurrent chemoradiotherapy",
    single(sclcModel, { cancer: "limited-stage-sclc", sclcTreatmentPoint: ["after-concurrent-chemoradiotherapy"],
      platinumResponse: ["stable"], performanceStatus: ["0-1"] },
      { applies: ["sclc-durvalumab-consolidation"], excludes: ["sclc-thoracic-once-daily", "sclc-atezolizumab-induction"],
        unknown: { "sclc-limited-mri": ["cnsMetastasisStatus"] } })],
  ["gyn-cervical-cps", "Does a pending or negative combined positive score support pembrolizumab for recurrent cervical cancer?",
    { model: "gyn-cervical-decision", visits: [
      { patient: { cancer: "recurrent-metastatic-cervical-cancer", phase: ["metastatic-first-line"] },
        unknown: { "gyn-cervical-pembrolizumab": ["cervicalCps"] }, excludes: ["gyn-a18", "gyn-interlace"] },
      { patient: { cancer: "recurrent-metastatic-cervical-cancer", phase: ["metastatic-first-line"], cervicalCps: ["below-1"] },
        excludes: ["gyn-cervical-pembrolizumab"], scope: [["gyn-k826-os", "gyn-k826-low-cps", "residual", true]] },
    ] }],
  ["biliary-progression", "After gemcitabine with immunotherapy, which targeted evidence applies when the fusion test is pending?",
    single(biliary, {
      cancer: "cholangiocarcinoma", phase: ["metastatic-later-line"], resectability: ["metastatic"],
      performanceStatus: ["0-1"], priorBiliaryLines: ["one"], biliaryProgression: ["other-gemcitabine"],
      idh1Mutation: ["mutant"], priorIdhInhibitor: ["none"], priorSelectiveFgfrInhibitor: ["none"],
      biliaryHer2: ["amplified-ihc-2-plus"], priorHer2Targeted: ["none"],
    }, {
      applies: ["btc-ivosidenib"], excludes: ["btc-zanidatamab", "btc-folfox", "btc-durvalumab-gemcis"],
      unknown: { "btc-pemigatinib": ["fgfr2Alteration"] },
    })],
  ["sentinel-only", "Stage III before definitive surgery, only a microscopic sentinel finding",
    single(mel, { ...resectedMel, phase: ["neoadjuvant"], melanomaNodalPresentation: ["sentinel-node-only"] },
      { excludes: ["opt-mel-neoadjuvant-ipi-nivo", "opt-mel-perioperative-pembrolizumab"] })],
  ["low-volume-relapse", "Metachronous low-volume hormone-sensitive metastases",
    single(mProstate, { ...sensitive, metastaticVolume: ["low"], mhspcPresentation: ["metachronous"] },
      { excludes: [abi, "mprost-adt-docetaxel"], applies: ["mprost-adt-enzalutamide"] })],
  ["late-arpi", "Progression after more than a year on ARPI despite prior docetaxel",
    single(mProstate, { ...resistant, arpiProgression: ["after-12-months"] }, { excludes: [card], applies: ["mprost-arpi-switch"] })],
  ["card-docetaxel", "Early ARPI progression with a taxane history but no documented docetaxel",
    prerequisite(mProstate, { ...resistant, arpiProgression: ["within-12-months"] }, card, "docetaxel")],
  ["her2-zero", "Confirmed HER2-zero excludes both low and ultralow branches",
    single(mHr, { ...laterHr, her2LowStatus: ["her2-zero"] }, { excludes: ["mhrpos-tdxd-low", "mhrpos-tdxd-ultralow", "mhrpos-tdxd-after-chemo"] })],
  ["akt-without-pik3ca", "AKT1 or PTEN alteration without a PIK3CA mutation after ribociclib",
    { ...single(mHr, { ...laterHr, pi3kAktPten: ["akt1-or-pten-without-pik3ca"] }, { select: [capivasertib], excludes: [alpelisib] }),
      prior: ["ribociclib", "letrozole"] }],
  ["lung-backbone", "Histology determines the chemotherapy backbone without EGFR or ALK",
    single(lung, { ...noDriver, nsclcHistology: ["squamous"] }, { applies: [kn407], excludes: [kn189] }),
    single(lung, noDriver, { applies: [kn189], excludes: [kn407] })],
  ["neratinib-history", "Extended phase recorded but no prerequisite drug in the plan history",
    prerequisite(her2, extended, neratinib, "trastuzumab")],
  ["dreamseq-c", "DREAMseq arm C without the preceding immunotherapy doublet",
    prerequisite(advancedMel, laterMel, secondTargeted, "ipilimumab", "nivolumab")],
  ["dreamseq-d", "DREAMseq arm D after dabrafenib alone",
    { ...prerequisite(advancedMel, laterMel, secondIo, "trametinib"), prior: ["dabrafenib"] }],
  ["two-adcs", "Both residual HER2 conjugates selected together", conflict(her2, nodePositive, tdxd, tdm1)],
  ["two-cdk", "Two adjuvant CDK4/6 inhibitors selected together", conflict(hr, highRisk, abema, ribo)],
  ["two-io", "Two alternative nivolumab doublets selected together", conflict(advancedMel, firstMel, io, relatlimab)],
  ["two-egfr", "Both EGFR intensification regimens selected together", conflict(lung, egfr, flaura2, mariposa)],
  ["ef14-clock", "Fit at diagnosis before chemoradiation", single(gbm, initial, { applies: ["standard"], excludes: ["fields"] })],
  ["rectal-restaging", "Near-complete response vs complete response after neoadjuvant treatment", {
    model: "rectal-neoadjuvant-decision",
    visits: (["near-complete", "complete"] as const).map(response => ({
      patient: { cancer: "colorectal", primarySite: ["rectum"], clinicalStage: ["III"], phase: ["post-neoadjuvant"], rectalResponse: [response] },
      ...(response === "complete" ? { applies: ["rectal-surveillance"] } : { excludes: ["rectal-surveillance"] }),
    })),
  }],
  ["axillary-omission", "Two sentinel macrometastases after conservation without planned whole-breast RT and systemic therapy",
    single("breast-surgery-decision", { cancer: "breast-cancer", breastProcedure: ["conservation"], phase: ["adjuvant-after-primary-surgery"],
      axillaryFinding: ["sentinel-1-2-macro"], wholeBreastRtWithSystemic: ["not-planned"] },
    { excludes: ["no-further-axilla"], applies: ["clearance", "axillary-rt"] })],
  ["recurrent-face", "High-risk recurrent facial BCC despite declining standard excision",
    single("bcc-treatment-decision", { cancer: "basal-cell-carcinoma", bccSite: ["face"], bccPresentation: ["recurrent"],
      bccRisk: ["high"], bccExcision: ["unsuitable-or-declined"], bccSubtype: ["superficial"] },
    { applies: ["bcc-mohs"], excludes: ["bcc-imiquimod", "bcc-fluorouracil", "bcc-excision"] })],
  ["prima-surgery", "HRD-positive stage III after complete upfront resection",
    single(ovarian, { ...responder, clinicalStage: ["III"], hrdStatus: ["hrd-positive"], ovarianSurgery: ["upfront-complete"], tumourBrca: ["mutated"] },
      { applies: ["ovarian-olaparib"], excludes: ["ovarian-niraparib"] })],
  ["rcc-non-clear-cell", "Non-clear-cell metastatic renal cell carcinoma excluded from clear-cell first-line trials",
    single("rcc-treatment-decision", { cancer: "rcc", phase: ["metastatic-first-line"], rccHistology: ["non-clear-cell"], imdcRisk: ["intermediate"] },
      { excludes: ["opt-rcc-1l-nivolumab-ipilimumab", "opt-rcc-1l-nivolumab-cabozantinib", "opt-rcc-1l-pembrolizumab-axitinib", "opt-rcc-1l-lenvatinib-pembrolizumab"] })],
  ["dlbcl-late-relapse", "Second-line DLBCL relapsing after 12 months is excluded from ZUMA-7, TRANSFORM and BELINDA",
    single("dlbcl-treatment-decision", { cancer: "dlbcl", dlbclLine: ["second-line"], dlbclRelapseTiming: ["relapse-after-12-months"], transplantEligibility: ["eligible"] },
      { excludes: ["dlbcl-axi-cel-second-line", "dlbcl-liso-cel-second-line", "dlbcl-tisa-cel-second-line", "dlbcl-salvage-transplant"] })],
  ["gge-negative-score", "HER2-positive metastatic gastric cancer with PD-L1 CPS below one",
    single("gastric-gej-treatment-decision", { cancer: "gastric", phase: ["metastatic-first-line"], resectability: ["metastatic"],
      gastricHer2: ["ihc-2-ish-positive"], gastricCps: ["below-1"], checkpointEligibility: ["eligible"], cldn182: ["positive"] },
      { applies: ["gge-trastuzumab"], excludes: ["gge-trastuzumab-pembrolizumab", "gge-zolbetuximab", "gge-nivolumab", "gge-pembrolizumab"] })],
  ["uro-carbo-excludes-cm901", "Cisplatin-ineligible metastatic urothelial cancer fits EV plus pembrolizumab, not CheckMate 901",
    single("urothelial-treatment-decision", { cancer: "urothelial", phase: ["metastatic-first-line"], platinumFitness: ["carboplatin-only"] },
      { applies: ["uro-ev-pembrolizumab"], excludes: ["uro-nivolumab-gc"] })],
  ["hcc-varices", "Untreated high-risk varices without prior gastrointestinal bleeding before first systemic treatment",
    single("hcc-treatment-decision", { cancer: "hcc", hccSetting: ["unresectable-first-line"], childPugh: ["a"], performanceStatus: ["0-1"],
      hccVarices: ["untreated-high-risk"], hccGiBleeding: ["none-within-year"] },
      { applies: ["hcc-stride", "hcc-nivo-ipi"], excludes: ["hcc-atezo-bev", "hcc-tace-durva-bev", "hcc-surveillance"] })],
  ["mm-prior-bcma-excludes-cart", "Prior BCMA CAR-T excludes CARTITUDE-4, KarMMa-3 and MajesTEC-1 BCMA-naive cohorts",
    single("myeloma-treatment-decision", { cancer: "multiple-myeloma", myelomaSetting: ["relapsed-refractory"], priorMyelomaLines: ["three"], myelomaExposure: ["triple-class-refractory"], priorBcma: ["car-t"], performanceStatus: ["0-1"], lenalidomideRefractory: ["yes"], lastRegimenRefractory: ["yes"] },
      { applies: ["mm-teclistamab-after-bcma"], excludes: ["mm-cilta-cel", "mm-ide-cel", "mm-teclistamab", "mm-elranatamab"] })],
  ["b51-ypn-macro-excludes-omit", "Post-neoadjuvant residual macrometastasis excludes omission of dissection or postmastectomy radiation",
    single("breast-axilla-nodal-rt-decision", { cancer: "breast-cancer", clinicalStage: ["II"], phase: ["post-neoadjuvant"],
      baselineNodalStatus: ["cN1"], postNeoadjuvantClinicalNodes: ["ycN0"], postNeoadjuvantPathNodes: ["ypN-macro"],
      axillaryStagingMethod: ["targeted-axillary-dissection"], breastProcedure: ["mastectomy"], breastB51Criteria: ["outside"] },
      { applies: ["alnd", "high-risk-pmrt"], excludes: ["omit-alnd", "omit-pmrt"], uncertainty: ["alnd", "axrt-residual-pending"] })],
  ["rt-omission-excludes-tnbc", "Stage I TNBC after breast-conserving surgery fits five-fraction whole-breast radiation and excludes omission",
    single("breast-radiotherapy-decision", { cancer: "breast-cancer", clinicalStage: ["I"], phase: ["adjuvant-after-primary-surgery"],
      receptorStatus: ["triple-negative"], breastProcedure: ["conservation"], breastRtField: ["whole-breast"],
      breastRtSchedule: ["ultra-hypofractionated-5f"], breastRtOmission: ["outside-ng101"] },
      { applies: ["wbi-5f"], excludes: ["omit-rt", "wbi-15f"] })],
  ["positive-pause-excludes-tnbc", "Premenopausal hormone-negative early breast cancer fits ovarian protection and fertility freezing, not POSITIVE endocrine pause",
    single("breast-survivorship-decision", { cancer: "breast-cancer", clinicalStage: ["II"], phase: ["adjuvant-after-primary-surgery"],
      receptorStatus: ["triple-negative"], hormoneReceptor: ["negative"], menopausalStatus: ["premenopausal"], fertilityGoal: ["future-pregnancy"] },
      { applies: ["bsurv-goserelin", "bsurv-cryopreservation"], excludes: ["bsurv-pause", "bsurv-tamoxifen", "bsurv-exemestane"] })],
];

const comparisons: Case[] = [
  ["gist-activation-loop", "After imatinib, does the exploratory INTRIGUE analysis apply to KIT exon 11 with secondary mutations only in exons 17 or 18?",
    single(gist, { ...secondGist, gistResistance: ["exon-17-18-only"] },
      { pair: ["gist-sunitinib", "gist-ripretinib-second", "gist-intrigue-pfs"], uncertainty: ["gist-ripretinib-second", "gist-insight-pending"],
        scope: [["gist-intrigue-loop", "gist-intrigue-confirmation", "open", true]] })],
  ["gist-binding-pocket", "Does the activation-loop finding extend to KIT exon 11 with secondary mutations confined to exons 13 or 14?",
    single(gist, { ...secondGist, gistResistance: ["exon-13-14-only"] },
      { pair: ["gist-sunitinib", "gist-ripretinib-second", "gist-intrigue-pfs"], excludes: ["gist-ripretinib-fourth"],
        scope: [["gist-intrigue-loop", "gist-intrigue-confirmation", "open", false]] })],
  ["mpn-proud-pv", "What direct evidence compares ropeginterferon with hydroxyurea before cytoreduction for polycythaemia vera?",
    single(mpn, pvNaive, { pair: ["mpn-ropeginterferon", "mpn-hydroxyurea", "mpn-proud-12m"],
      uncertainty: ["mpn-ropeginterferon", "mpn-no-ropeginterferon-vs-ruxolitinib"],
      excludes: ["mpn-ruxolitinib-polycythaemia", "mpn-rusfertide"], scope: [["mpn-proud-36m", "mpn-d-proud-per-protocol", "residual", true]] })],
  ["cml-first-line", "Does the initial molecular response comparison establish a survival advantage in chronic-phase CML?",
    single(cmlModel, { cancer: "cml-chronic-phase", cmlSetting: ["newly-diagnosed"] },
      { applies: ["cml-dasatinib", "cml-nilotinib", "cml-bosutinib"], pair: ["cml-asciminib-first", "cml-imatinib", "cml-asc4first-imatinib"],
        open: [["cml-asciminib-first", "cml-asc4first-os-maturity"]], uncertainty: ["cml-dasatinib", "cml-no-second-generation-os"],
        excludes: ["cml-asciminib-later", "cml-ponatinib-t315i", "cml-tfr"] })],
  ["cml-ascembl", "Which trial directly compared asciminib with bosutinib after multiple inhibitors without T315I or V299L?",
    single(cmlModel, { cancer: "cml-chronic-phase", cmlSetting: ["resistant-or-intolerant-after-multiple"], cmlMutation: ["neither"] },
      { pair: ["cml-asciminib-later", "cml-bosutinib-later", "cml-ascembl-96w"], applies: ["cml-ponatinib-later"],
        open: [["cml-asciminib-later", "cml-ascembl-os-maturity"], ["cml-ponatinib-later", "cml-pace-aoe-no-control"]],
        excludes: ["cml-asciminib-first", "cml-asciminib-t315i-option", "cml-tfr"] })],
  ["cml-t315i", "Can a T315I cohort and a ponatinib dose trial establish which drug works better?",
    single(cmlModel, { cancer: "cml-chronic-phase", cmlSetting: ["resistant-or-intolerant-after-one"], cmlMutation: ["t315i"] },
      { pair: ["cml-asciminib-t315i-option", "cml-ponatinib-t315i"], uncertainty: ["cml-ponatinib-t315i", "cml-no-t315i-head-to-head"],
        open: [["cml-asciminib-t315i-option", "cml-asciminib-t315i-no-control"], ["cml-ponatinib-t315i", "cml-optic-subgroup"]],
        excludes: ["cml-asciminib-later", "cml-bosutinib-later", "cml-imatinib"] })],
  ["sts-first-lms", "In metastatic leiomyosarcoma, were the two first-line doxorubicin combinations compared directly?",
    single("soft-tissue-sarcoma-decision", { cancer: "leiomyosarcoma", stsHistology: ["leiomyosarcoma"], stsSetting: ["advanced-first-line"] },
      { applies: ["sts-lms-combination", "sts-ifosfamide", "sts-geddis", "sts-doxorubicin"], pair: ["sts-lms-combination", "sts-ifosfamide"],
        uncertainty: ["sts-lms-combination", "sts-no-lms-doublets"], excludes: ["sts-eribulin", "sts-trabectedin", "sts-pazopanib"] })],
  ["sts-retroperitoneal", "Did STRASS establish better abdominal disease control with radiation before surgery in resectable retroperitoneal sarcoma?",
    single("soft-tissue-sarcoma-decision", { cancer: "retroperitoneal-sarcoma", stsHistology: ["liposarcoma"], stsSetting: ["resectable-retroperitoneal"] },
      { pair: ["sts-radiotherapy", "sts-surgery", "sts-strass-rfs"], scope: [["sts-strass-rfs", "sts-strass-subgroup", "residual", true]],
        excludes: ["sts-standard", "sts-doxorubicin", "sts-eribulin"] })],
  ["cscc-adjuvant", "High-risk skin squamous cell carcinoma after surgery and radiotherapy: what did adjuvant cemiplimab show?",
    single(csccModel, { cancer: "cutaneous-scc", csccSetting: ["high-risk-resected-irradiated"] },
      { applies: ["csccm-adjuvant-cemiplimab"], excludes: ["csccm-neoadjuvant-cemiplimab", "csccm-cemiplimab-advanced", "csccm-pembrolizumab-advanced"] })],
  ["cscc-advanced", "Did any trial compare cemiplimab with pembrolizumab in advanced skin squamous cell carcinoma?",
    single(csccModel, { cancer: "cutaneous-scc", csccSetting: ["recurrent-or-metastatic"] },
      { pair: ["csccm-cemiplimab-advanced", "csccm-pembrolizumab-advanced"], uncertainty: ["csccm-cemiplimab-advanced", "csccm-no-cemiplimab-vs-pembrolizumab"],
        open: [["csccm-cemiplimab-advanced", "csccm-emp-mets-orr-no-control"], ["csccm-pembrolizumab-advanced", "csccm-kn629-rm-orr-no-control"]],
        excludes: ["csccm-adjuvant-cemiplimab", "csccm-neoadjuvant-cemiplimab"] })],
  ["merkel-first-line", "Did any trial compare avelumab with pembrolizumab as first treatment for metastatic Merkel cell carcinoma?",
    single(merkelModel, merkelFirst,
      { pair: ["csccm-avelumab-first-line", "csccm-pembrolizumab-first-line"], uncertainty: ["csccm-avelumab-first-line", "csccm-no-avelumab-vs-pembrolizumab"],
        open: [["csccm-avelumab-first-line", "csccm-jav-b-orr-no-control"], ["csccm-pembrolizumab-first-line", "csccm-kn17-orr-no-control"]],
        excludes: ["csccm-adjuvant-nivolumab-merkel", "csccm-avelumab-after-chemotherapy"] })],
  ["npc-curative-immunotherapy", "Did any trial compare sintilimab during curative treatment with camrelizumab afterwards in nasopharyngeal carcinoma?",
    single(npcModel, npcCurative,
      { applies: ["npc-cisplatin-radiotherapy", "npc-gp-induction", "npc-sintilimab-curative"], uncertainty: ["npc-sintilimab-curative", "npc-no-sintilimab-vs-adjuvant-camrelizumab"],
        open: [["npc-sintilimab-curative", "npc-cont-survival"], ["npc-sintilimab-curative", "npc-cont-setting"]],
        excludes: ["npc-camrelizumab-adjuvant", ...npcRecurrent] })],
  ["npc-adjuvant-camrelizumab", "Nasopharyngeal carcinoma after induction and chemoradiotherapy: has adjuvant camrelizumab been shown to lengthen life?",
    single(npcModel, { cancer: "nasopharyngeal", npcSetting: ["after-induction-chemoradiotherapy"], npcRiskGroup: ["n2-3-or-t4n1"] },
      { applies: ["npc-camrelizumab-adjuvant"], open: [["npc-camrelizumab-adjuvant", "npc-dipper-survival"], ["npc-camrelizumab-adjuvant", "npc-dipper-setting"]],
        excludes: ["npc-cisplatin-radiotherapy", "npc-gp-induction", "npc-sintilimab-curative", ...npcRecurrent] })],
  ["npc-first-line-antibodies", "Did any trial compare toripalimab, camrelizumab and tislelizumab with each other for recurrent nasopharyngeal carcinoma?",
    single(npcModel, npcFirst,
      { applies: ["npc-gp-first-line", ...npcAntibodies], pair: ["npc-toripalimab-gp", "npc-tislelizumab-gp"],
        uncertainty: ["npc-toripalimab-gp", "npc-no-first-line-antibody-comparison"],
        excludes: ["npc-camrelizumab-adjuvant", "npc-pembrolizumab-later", "npc-toripalimab-later"] })],
  ["npc-after-platinum", "After platinum, did a PD-1 antibody alone beat chemotherapy in nasopharyngeal carcinoma?",
    single(npcModel, npcLater,
      { applies: ["npc-pembrolizumab-later", "npc-toripalimab-later"], open: [["npc-toripalimab-later", "npc-polaris-orr-no-control"]],
        excludes: ["npc-gp-first-line", ...npcAntibodies, "npc-gp-induction"] })],
  ["chl-favourable", "Can radiotherapy be dropped after a negative scan following short-course ABVD?",
    single("hodgkin-lymphoma-decision", { cancer: "hodgkin-lymphoma", clinicalStage: ["II"], chlSetting: ["ghsg-favourable"], chlAge: ["18-60"], chlPetAfterAbvd: ["negative"] },
      { pair: ["chl-short-combined", "chl-omit-field", "chl-hd16-pfs"], excludes: ["chl-escalate", "chl-nivo-avd"] })],
  ["chl-advanced", "Did the trials compare nivolumab plus AVD directly with PET-guided BrECADD?",
    single("hodgkin-lymphoma-decision", { cancer: "hodgkin-lymphoma", clinicalStage: ["IV"], chlSetting: ["advanced-untreated"], chlAge: ["18-60"] },
      { pair: ["chl-nivo-avd", "chl-brecadd"], uncertainty: ["chl-nivo-avd", "chl-no-direct"], excludes: ["chl-drop-bleomycin"] })],
  ["chl-relapse", "Which agents were compared for relapse after autologous transplant?",
    single("hodgkin-lymphoma-decision", { cancer: "hodgkin-lymphoma", chlSetting: ["relapse-after-asct"], chlAge: ["61-70"], performanceStatus: ["0-1"], chlPriorBv: ["none"], chlPriorCheckpoint: ["none"] },
      { pair: ["chl-pembro", "chl-bv-relapse", "chl-keynote-pfs"], excludes: ["chl-consolidation", "chl-nivo-avd"] })],
  ["chl-unknown", "Can advanced first-line evidence be applied before stage and setting are known?",
    single("hodgkin-lymphoma-decision", { cancer: "hodgkin-lymphoma", chlAge: ["18-60"] },
      { unknown: { "chl-nivo-avd": ["clinicalStage", "chlSetting"], "chl-brecadd": ["clinicalStage", "chlSetting"] } })],
  ["gist-high-risk-resection", "How did three years compare with one year after high-risk KIT exon eleven GIST resection?",
    single("gist-treatment-decision", { cancer: "gist", gistSetting: ["resected-high-risk"], gistGenotype: ["kit-exon-11"] },
      { pair: ["gist-adjuvant-three", "gist-adjuvant-one", "gist-ssg-os"], excludes: ["gist-adjuvant-six", "gist-imatinib-standard", "gist-avapritinib"] })],
  ["gist-d842v", "Which first-line evidence fits metastatic PDGFRA D842V disease?",
    single("gist-treatment-decision", { cancer: "gist", gistSetting: ["advanced-first-line"], gistGenotype: ["pdgfra-d842v"] },
      { applies: ["gist-avapritinib"], open: [["gist-avapritinib", "gist-navigator-no-control"]],
        excludes: ["gist-imatinib-standard", "gist-imatinib-high", "gist-adjuvant-three"] })],
  ["gist-post-imatinib", "Did INTRIGUE compare ripretinib directly with sunitinib after imatinib failure?",
    single("gist-treatment-decision", { cancer: "gist", gistSetting: ["after-imatinib"], gistGenotype: ["kit-exon-11"] },
      { pair: ["gist-ripretinib-second", "gist-sunitinib", "gist-intrigue-pfs"], uncertainty: ["gist-ripretinib-second", "gist-insight-pending"],
        excludes: ["gist-regorafenib", "gist-ripretinib-fourth"] })],
  ["gist-genotype-missing", "Can a first-line drug or dose be selected before the mutation result?",
    single("gist-treatment-decision", { cancer: "gist", gistSetting: ["advanced-first-line"] },
      { unknown: { "gist-imatinib-standard": ["gistGenotype"], "gist-imatinib-high": ["gistGenotype"], "gist-avapritinib": ["gistGenotype"] },
        excludes: ["gist-sunitinib", "gist-adjuvant-one"] })],
  ["all-mrd-negative-consolidation", "Should blinatumomab be added to consolidation when no residual disease can be measured?",
    single("all-treatment-decision", { cancer: "all-leukemia", allSetting: ["consolidation"], allLineage: ["b-cell"], allPhStatus: ["ph-negative"], allMrd: ["negative"], allAge: ["32-to-65"] },
      { pair: ["all-blina-consolidation", "all-chemo-consolidation", "all-e1910-os"], excludes: ["all-blina-relapse", "all-ponatinib-blina"] })],
  ["all-ph-positive-first-line", "Was dasatinib with blinatumomab compared directly with ponatinib and chemotherapy for new Philadelphia-positive disease?",
    single("all-treatment-decision", { cancer: "all-leukemia", allSetting: ["newly-diagnosed"], allLineage: ["b-cell"], allPhStatus: ["ph-positive"], allAge: ["32-to-65"] },
      { pair: ["all-ponatinib-chemo", "all-dasatinib-blina"], uncertainty: ["all-dasatinib-blina", "all-no-dasatinib-ponatinib"],
        open: [["all-dasatinib-blina", "all-dalba-no-control"]], applies: ["all-ponatinib-blina", "all-imatinib-chemo"], excludes: ["all-blina-consolidation", "all-inotuzumab"] })],
  ["all-relapsed-antibodies", "Were blinatumomab and inotuzumab ozogamicin compared head to head after relapse?",
    single("all-treatment-decision", { cancer: "all-leukemia", allSetting: ["relapsed-refractory"], allLineage: ["b-cell"], allPhStatus: ["ph-negative"], allAge: ["32-to-65"] },
      { pair: ["all-blina-relapse", "all-inotuzumab"], uncertainty: ["all-inotuzumab", "all-no-blina-ino"],
        applies: ["all-chemo-relapse", "all-brexu"], excludes: ["all-tisa", "all-blina-consolidation"] })],
  ["all-ph-status-missing", "Can first-line evidence be applied before Philadelphia chromosome status is known?",
    single("all-treatment-decision", { cancer: "all-leukemia", allSetting: ["newly-diagnosed"], allLineage: ["b-cell"], allAge: ["32-to-65"] },
      { unknown: { "all-ponatinib-chemo": ["allPhStatus"], "all-imatinib-chemo": ["allPhStatus"], "all-ponatinib-blina": ["allPhStatus"], "all-dasatinib-blina": ["allPhStatus"] },
        excludes: ["all-blina-consolidation", "all-inotuzumab"] })],
  ["thyroid-low-risk-ablation", "After total thyroidectomy for low-risk papillary thyroid cancer, was leaving out radioactive iodine compared directly with ablation?",
    single(thyroidModel, { cancer: "papillary-thyroid-cancer", thyroidSurgery: ["total-thyroidectomy"], phase: ["adjuvant-after-primary-surgery"], dtcPathT: ["t1b"], dtcNodes: ["n0-or-nx"] },
      { applies: ["thy-no-radioiodine", "thy-low-activity-radioiodine"], pair: ["thy-no-radioiodine", "thy-low-activity-radioiodine", "thy-estimabl2-noninferior"] })],
  ["thyroid-rai-refractory-first-line", "Do the radioiodine-refractory trials rank lenvatinib against sorafenib?",
    single(thyroidModel, { cancer: "follicular-thyroid-cancer", raiRefractory: ["refractory"], thyroidDiseaseCourse: ["progressive-or-symptomatic"], thyroidPriorTki: ["none"] },
      { pair: ["thy-lenvatinib", "thy-sorafenib"], applies: ["thy-lenvatinib", "thy-sorafenib"], excludes: ["thy-cabozantinib-after-vegfr", "thy-selpercatinib"],
        uncertainty: ["thy-lenvatinib", "thy-no-lenvatinib-vs-sorafenib"] })],
  ["thyroid-ret-mutant-medullary", "Was selpercatinib compared directly with cabozantinib or vandetanib in RET-mutant medullary thyroid cancer?",
    single(thyroidModel, { cancer: "medullary-thyroid-cancer", thyroidDiseaseCourse: ["progressive-or-symptomatic"], mtcRetStatus: ["ret-mutant"], thyroidPriorTki: ["none"] },
      { applies: ["thy-selpercatinib", "thy-cabozantinib-or-vandetanib"], pair: ["thy-selpercatinib", "thy-cabozantinib-or-vandetanib", "thy-l531-pfs"],
        uncertainty: ["thy-selpercatinib", "thy-no-after-selpercatinib"], excludes: ["thy-lenvatinib"] })],
  ["net-first-lower-grade", "Lower-proliferation receptor-positive midgut tumours in the first-line analogue trials",
    single("neuroendocrine-treatment-decision", { cancer: "neuroendocrine", netSetting: ["metastatic-first-line"],
      netPrimary: ["midgut"], netGrade: ["grade-2"], netKi67: ["below-10"], netSstr: ["positive"], netFunctional: ["nonfunctioning"] },
      { pair: ["net-lanreotide", "net-octreotide"], excludes: ["net-first-line-dotatate", "net-midgut-dotatate"] })],
  ["net-first-higher-grade", "First-line receptor-positive higher-grade gastroenteropancreatic tumours and the direct octreotide comparison",
    { model: "neuroendocrine-treatment-decision", visits: [
      { patient: { cancer: "neuroendocrine", netSetting: ["metastatic-first-line"], netPrimary: ["pancreas"],
        netGrade: ["grade-2"], netKi67: ["10-through-20"], netSstr: ["positive"] },
        pair: ["net-first-line-dotatate", "net-first-line-high-dose-octreotide", "net-netter2-pfs"], excludes: ["net-lanreotide", "net-octreotide"] },
      { patient: { cancer: "neuroendocrine", netSetting: ["unresectable-first-line"], netPrimary: ["midgut"],
        netGrade: ["grade-3"], netKi67: ["above-20-through-55"], netSstr: ["positive"] },
        applies: ["net-first-line-dotatate"], excludes: ["net-lanreotide", "net-octreotide"] },
    ] }],
  ["net-midgut-progression", "Progressive midgut disease after octreotide and a qualifying later-line treatment",
    single("neuroendocrine-treatment-decision", { cancer: "neuroendocrine", netSetting: ["metastatic-progressive"],
      netPrimary: ["midgut"], netGrade: ["grade-2"], netSstr: ["positive"], netFunctional: ["nonfunctioning"],
      netPriorOctreotide: ["progressed-on-fixed-dose-octreotide"], netPriorPrrt: ["no-prrt-after-systemic-treatment"],
      netCabinetPrior: ["qualifying-prior-therapy"] },
      { pair: ["net-midgut-dotatate", "net-gi-lung-everolimus"], applies: ["net-extrapancreatic-cabozantinib"],
        excludes: ["net-pancreatic-cabozantinib", "net-first-line-dotatate"] })],
  ["net-missing-sstr", "Missing receptor imaging leaves first-line radioligand eligibility undetermined",
    single("neuroendocrine-treatment-decision", { cancer: "neuroendocrine", netSetting: ["metastatic-first-line"],
      netPrimary: ["pancreas"], netGrade: ["grade-3"], netKi67: ["above-20-through-55"] },
      { unknown: { "net-first-line-dotatate": ["netSstr"], "net-first-line-high-dose-octreotide": ["netSstr"] },
        excludes: ["net-lanreotide", "net-octreotide", "net-midgut-dotatate"] })],

  ["meso-non-epithelioid", "First-line dual immunotherapy and pembrolizumab with chemotherapy in sarcomatoid or biphasic disease",
    single("pleural-mesothelioma-decision", { cancer: "pleural-mesothelioma", mesoSetting: ["unresectable-first-line"],
      performanceStatus: ["0-1"], mesoHistology: ["non-epithelioid"] },
      { pair: ["meso-dual-non", "meso-pembro-non"], uncertainty: ["meso-dual-non", "meso-no-direct-comparison"],
        excludes: ["meso-dual-epi", "meso-pembro-epi", "meso-surgery", "meso-salvage"] })],
  ["meso-epithelioid", "Uncertain subgroup benefits in epithelioid disease and the bevacizumab comparison",
    single("pleural-mesothelioma-decision", { cancer: "pleural-mesothelioma", mesoSetting: ["unresectable-first-line"],
      performanceStatus: ["0-1"], mesoHistology: ["epithelioid"], mesoBevacizumab: ["eligible"] },
      { applies: ["meso-dual-epi", "meso-pembro-epi"], pair: ["meso-bevacizumab", "meso-cisplatin-pemetrexed", "meso-maps-os"],
        open: [["meso-dual-epi", "meso-cm-uncertain"], ["meso-pembro-epi", "meso-kn-uncertain"]],
        excludes: ["meso-dual-non", "meso-pembro-non"] })],
  ["meso-resectable", "MARS 2 found worse survival when radical surgery was added after induction chemotherapy",
    single("pleural-mesothelioma-decision", { cancer: "pleural-mesothelioma", mesoSetting: ["resectable-after-induction"],
      mesoSurgicalFitness: ["fit"] }, { pair: ["meso-surgery", "meso-no-surgery", "meso-mars-os"],
        scope: [["meso-mars-os", "meso-mars-horizon", "residual", true]], excludes: ["meso-dual-epi", "meso-pembro-non", "meso-salvage"] })],
  ["meso-missing-histology", "Missing cell type leaves the histology-specific first-line comparisons undetermined",
    single("pleural-mesothelioma-decision", { cancer: "pleural-mesothelioma", mesoSetting: ["unresectable-first-line"],
      performanceStatus: ["0-1"] }, { unknown: { "meso-dual-epi": ["mesoHistology"], "meso-pembro-epi": ["mesoHistology"],
        "meso-dual-non": ["mesoHistology"], "meso-pembro-non": ["mesoHistology"] }, excludes: ["meso-surgery", "meso-salvage"] })],

  ["tnbc-neoadjuvant-backbone", "Do the neoadjuvant TNBC trials compare anthracycline-sparing docetaxel-carboplatin directly against the KEYNOTE-522 backbone?",
    single("tnbc-neoadjuvant-backbone-decision", { cancer: "breast-cancer", receptorStatus: ["triple-negative"], clinicalStage: ["II"], phase: ["neoadjuvant"] },
      { pair: ["opt-tnbc-neoadjuvant-anthracycline", "opt-tnbc-neoadjuvant-neopact"], uncertainty: ["opt-tnbc-neoadjuvant-neopact", "no-rct-anthracycline-free-pembrolizumab"] })],
  ["stage-three-planning", "Planning concurrent treatment, early durvalumab lacks a consolidation-only control and dose escalation shortened survival",
    single(stageThree, { cancer: "nsclc", clinicalStage: ["III"], resectability: ["locally-advanced"], nsclcCrt: ["planning-concurrent"] },
      { applies: ["siii-early"], excludes: ["siii-pacific", "siii-laura"], pair: ["siii-high", "siii-standard", "siii-dose-os"],
        scope: [["siii-early-pfs", "siii-early-control", "residual", true]] })],
  ["fl-first-antibody", "Do the first-line antibody regimens have a direct comparison in advanced follicular lymphoma?",
    single("follicular-lymphoma-decision", { cancer: "follicular-lymphoma", flSetting: ["advanced-untreated-needing-treatment"] },
      { pair: ["fl-obinutuzumab-chemo", "fl-rituximab-chemo", "iml-gallium-pfs"], applies: ["fl-lenalidomide-first"], excludes: ["fl-axi-cel"] })],
  ["fl-cart-bispecific", "Can the later-line follicular lymphoma trials rank a CAR T-cell product against mosunetuzumab?",
    single("follicular-lymphoma-decision", { cancer: "follicular-lymphoma", flSetting: ["relapsed-after-two-or-more-lines"], flPriorChemoimmunotherapy: ["anti-cd20-and-alkylator"], performanceStatus: ["0-1"] },
      { pair: ["fl-axi-cel", "fl-mosunetuzumab"], uncertainty: ["fl-axi-cel", "iml-fl-no-car-t-bispecific-comparison"],
        open: [["fl-axi-cel", "iml-zuma5-no-control"], ["fl-mosunetuzumab", "iml-mosun-no-control"]] })],
  ["mcl-triangle-transplant", "Did TRIANGLE directly test adding transplant after ibrutinib-containing induction?",
    single("mantle-cell-lymphoma-decision", { cancer: "mantle-cell-lymphoma", mclLine: ["first-line"], mclFrontlineGroup: ["age-18-to-65-transplant-fit"], clinicalStage: ["IV"], performanceStatus: ["0-1"] },
      { pair: ["mcl-triangle-ibrutinib-transplant", "mcl-triangle-ibrutinib-no-transplant", "iml-triangle-ai-i"], excludes: ["mcl-acalabrutinib-br"] })],
  ["mcl-after-covalent-btk", "Do the trials rank CAR-T first versus pirtobrutinib first after covalent BTK inhibition?",
    single("mantle-cell-lymphoma-decision", { cancer: "mantle-cell-lymphoma", mclLine: ["relapsed-refractory"], mclPriorTargeted: ["covalent-btk-inhibitor"], performanceStatus: ["0-1"] },
      { pair: ["mcl-brexu-cel", "mcl-pirtobrutinib"], uncertainty: ["mcl-pirtobrutinib", "iml-mcl-no-post-btk-sequence"], excludes: ["mcl-ibrutinib-venetoclax"] })],
  ["mcrc-deficient", "Does the nivolumab comparison rank dual therapy against pembrolizumab?",
    single(mcrc, { ...crcFirst, mismatchRepair: ["deficient"], checkpointEligibility: ["eligible"] },
      { pair: ["mcrc-pembrolizumab", "mcrc-nivo-ipi"], uncertainty: ["mcrc-nivo-ipi", "mcrc-no-direct-io"], excludes: ["mcrc-panitumumab"] })],
  ["sclc-first-line-indirect", "Atezolizumab and durvalumab improved survival against separate first-line controls",
    single(sclcModel, { cancer: "extensive-stage-sclc", phase: ["metastatic-first-line"], performanceStatus: ["0-1"] },
      { pair: ["sclc-atezolizumab-induction", "sclc-durvalumab-induction"], uncertainty: ["sclc-atezolizumab-induction", "sclc-no-head-to-head"] })],
  ["sclc-tarlatamab-after-platinum", "Progression after first-line platinum and ECOG performance status of one",
    single(sclcModel, { cancer: "extensive-stage-sclc", phase: ["metastatic-later-line"], performanceStatus: ["0-1"],
      platinumResponse: ["progressed"], sclcPriorLines: ["one"] },
      { pair: ["sclc-tarlatamab", "sclc-investigator-choice-chemotherapy", "sclc-dellphi304-os"],
        excludes: ["sclc-lurbinectedin-maintenance"] })],
  ["gyn-first-line", "Can first-line immunotherapy regimens be ranked for untreated advanced endometrial cancer with deficient repair?",
    single("gyn-endometrial-decision", {
      cancer: "advanced-recurrent-endometrial-cancer", phase: ["metastatic-first-line"], endometrialHistory: ["untreated"], mismatchRepair: ["deficient"],
    }, {
      pair: ["gyn-ruby-d", "gyn-gy018-d"], applies: ["gyn-ola-d", "gyn-duo-d"],
      excludes: ["gyn-ruby-p", "gyn-gy018-p", "gyn-lenvatinib-pembrolizumab"],
      uncertainty: ["gyn-ola-d", "gyn-no-head-to-head"],
    })],
  ["biliary-first", "Can the first-line checkpoint combinations be ranked against each other?",
    single(biliary, {
      cancer: "gallbladder", phase: ["metastatic-first-line"], resectability: ["locally-advanced"],
      performanceStatus: ["0-1"], platinumFitness: ["cisplatin"], checkpointEligibility: ["eligible"],
    }, {
      applies: ["btc-gemcis"], pair: ["btc-durvalumab-gemcis", "btc-pembrolizumab-gemcis"],
      uncertainty: ["btc-durvalumab-gemcis", "btc-no-head-to-head"], excludes: ["btc-folfox", "btc-zanidatamab"],
    })],
  ["cdk-indirect", "monarchE and NATALEE in high-risk node-positive disease",
    single(hr, highRisk, { pair: [abema, ribo], uncertainty: [abema, "hrpos-no-cdk46-head-to-head"] })],
  ["egfr-indirect", "FLAURA2 and MARIPOSA share an osimertinib control",
    single(lung, egfr, { pair: [flaura2, mariposa], uncertainty: [mariposa, "mnsclc-no-egfr-head-to-head"] })],
  ["alk-indirect", "ALEX and CROWN share a crizotinib control",
    single(lung, { ...lungFirst, driverAlteration: ["alk-rearranged"] },
      { pair: ["opt-mnsclc-alectinib", "opt-mnsclc-lorlatinib"], uncertainty: ["opt-mnsclc-lorlatinib", "mnsclc-no-alk-head-to-head"] })],
  ["active-cns", "Progressing brain lesions after T-DM1, no immediate local retreatment needed",
    single(mHer2, active, { pair: ["mher2-tdxd-active", "mher2-tucatinib-progressing"], uncertainty: ["mher2-tdxd-active", "mher2-no-active-head-to-head"],
      scope: [["mher2-db12-active", "mher2-no-indirect-ranking", "residual", true]] })],
  ["mel-doublets", "CheckMate 067 and RELATIVITY-047 doublets",
    single(advancedMel, firstMel, { pair: [io, relatlimab], uncertainty: [io, "mel-no-rct-relatlimab-vs-ipi-nivo"] })],
  ["parp-indirect", "SOLO1 and PRIMA in a BRCA-mutated HRD-positive responder",
    single(ovarian, { ...responder, tumourBrca: ["mutated"], hrdStatus: ["hrd-positive"] },
      { pair: ["ovarian-olaparib", "ovarian-niraparib"], uncertainty: ["ovarian-niraparib", "ovarian-no-head-to-head"] })],
  ["gbrca-residual", "Residual gBRCA TNBC after immunotherapy, CREATE-X vs OlympiA",
    single(tn, { ...residualTn, germlineBrca: ["pathogenic-variant"] }, { pair: [cape, "opt-tnbc-adjuvant-olaparib"] })],
  ["triplets", "ARASENS and PEACE-1 in de novo high-volume disease",
    single(mProstate, sensitive, { pair: [daro, abi] })],
  ["rcc-1l-indirect", "CheckMate 214 and CheckMate 9ER share a sunitinib control in clear-cell RCC",
    single("rcc-treatment-decision", { cancer: "rcc", phase: ["metastatic-first-line"], rccHistology: ["clear-cell"], imdcRisk: ["intermediate"] },
      { pair: ["opt-rcc-1l-nivolumab-ipilimumab", "opt-rcc-1l-nivolumab-cabozantinib"], uncertainty: ["opt-rcc-1l-nivolumab-ipilimumab", "rcc-no-checkpoint-tki-versus-checkpoint-pair-head-to-head"] })],
  ["dlbcl-cart-indirect", "ZUMA-7 and TRANSFORM share a salvage-transplant control in early second-line DLBCL",
    single("dlbcl-treatment-decision", { cancer: "dlbcl", dlbclLine: ["second-line"], dlbclRelapseTiming: ["primary-refractory"], transplantEligibility: ["eligible"] },
      { pair: ["dlbcl-axi-cel-second-line", "dlbcl-liso-cel-second-line"], uncertainty: ["dlbcl-axi-cel-second-line", "dlbcl-no-axi-cel-vs-liso-cel-randomized"] })],
  ["oes-adenocarcinoma", "Operable adenocarcinoma has a direct comparison before surgery and a separate decision after chemoradiation",
    single("oesophageal-treatment-decision", { cancer: "esophageal", phase: ["neoadjuvant"], resectability: ["resectable"], oesophagealHistology: ["adenocarcinoma"] },
      { pair: ["oes-flot", "oes-cross-ad", "oes-eso-os"], excludes: ["oes-cross-sq", "oes-adjuvant"], uncertainty: ["oes-flot", "oes-no-sequence"] }),
    single("oesophageal-treatment-decision", { cancer: "esophageal", phase: ["post-neoadjuvant"], clinicalStage: ["III"], oesophagealHistology: ["adenocarcinoma"],
      checkpointEligibility: ["eligible"], oesophagealPretreatment: ["chemoradiation"], oesophagealMargins: ["r0"], oesophagealPathology: ["residual"] },
      { applies: ["oes-adjuvant"], excludes: ["oes-flot", "oes-cross-ad", "oes-chemo"] })],
  ["oes-squamous-indirect", "Positive combined score and tumour-cell staining leave two first-line immunotherapy strategies without a direct comparison",
    single("oesophageal-treatment-decision", { cancer: "esophageal", phase: ["metastatic-first-line"], resectability: ["metastatic"], oesophagealHistology: ["squamous"],
      checkpointEligibility: ["eligible"], oesophagealCps: ["10-or-more"], pdl1TumourCells: ["1-to-49"] },
      { pair: ["oes-pembro", "oes-dual"], applies: ["oes-nivo-chemo", "oes-chemo"], excludes: ["oes-adjuvant", "oes-flot"],
        unknown: { "oes-tisle": ["oesophagealTap"] }, uncertainty: ["oes-dual", "oes-no-pembro-vs-dual"] })],
  ["gge-overlap-indirect", "CLDN18.2 and PD-L1 positive unresectable gastric cancer has no direct comparison between the two antibody strategies",
    single("gastric-gej-treatment-decision", { cancer: "gastric", phase: ["metastatic-first-line"], resectability: ["locally-advanced"],
      gastricHer2: ["negative"], gastricCps: ["5-to-9"], checkpointEligibility: ["eligible"], cldn182: ["positive"] },
      { applies: ["gge-nivolumab", "gge-pembrolizumab", "gge-zolbetuximab"], excludes: ["gge-trastuzumab"],
        pair: ["gge-zolbetuximab", "gge-nivolumab"], uncertainty: ["gge-zolbetuximab", "gge-no-zol-vs-cm"] })],
  ["uro-1l-indirect", "EV-302 and CheckMate 901 share platinum chemotherapy controls in cisplatin-eligible urothelial cancer",
    single("urothelial-treatment-decision", { cancer: "urothelial", phase: ["metastatic-first-line"], platinumFitness: ["cisplatin"] },
      { pair: ["uro-ev-pembrolizumab", "uro-nivolumab-gc"], uncertainty: ["uro-ev-pembrolizumab", "uro-no-head-to-head"] })],
  ["hcc-first-line-indirect", "Preserved liver function and completed variceal assessment leave the first-line combinations unranked",
    single("hcc-treatment-decision", { cancer: "hcc", hccSetting: ["unresectable-first-line"], childPugh: ["a"], performanceStatus: ["0-1"],
      hccVarices: ["screened-and-managed"], hccGiBleeding: ["none-within-year"] },
      { pair: ["hcc-atezo-bev", "hcc-stride"], applies: ["hcc-nivo-ipi"], uncertainty: ["hcc-atezo-bev", "hcc-no-im150-vs-stride"] })],
  ["mm-bcma-indirect", "CARTITUDE-4 and KarMMa-3 use different standard-of-care comparators and cannot rank cilta-cel vs ide-cel",
    single("myeloma-treatment-decision", { cancer: "multiple-myeloma", myelomaSetting: ["relapsed-refractory"], priorMyelomaLines: ["two"], lenalidomideRefractory: ["yes"], myelomaExposure: ["triple-class-refractory"], lastRegimenRefractory: ["yes"], priorBcma: ["none"], performanceStatus: ["0-1"] },
      { pair: ["mm-cilta-cel", "mm-ide-cel"], uncertainty: ["mm-cilta-cel", "mm-no-bcma-head-to-head"] })],
  ["db05-direct", "DESTINY-Breast05 in ypN-positive disease", single(her2, nodePositive, { pair: [tdxd, tdm1, "her2-tdxd-idfs-vs-tdm1"] })],
  ["cm067-direct", "CheckMate 067 randomized arms, descriptive comparison with nivolumab alone",
    single(advancedMel, { ...firstMel, brafV600: ["wild-type"] }, { pair: [io, "opt-mel-first-nivolumab", "mel-nivo-ipi-vs-nivo"] })],
  ["flaura2-direct", "FLAURA2 against osimertinib alone", single(lung, egfr, { pair: [flaura2, "opt-mnsclc-osimertinib", "mnsclc-flaura2-os"] })],
  ["ascent04-direct", "ASCENT-04 changes the partner of pembrolizumab at high CPS",
    single(mTn, cpsHigh, { pair: ["mtnbc-pembro-chemo", "mtnbc-pembro-sg", "mtnbc-ascent-04-pfs"] })],
  ["bcc-direct", "Superficial low-risk BCC after declining excision, two topical arms",
    single("bcc-treatment-decision", { cancer: "basal-cell-carcinoma", bccRisk: ["low"], bccSubtype: ["superficial"], bccExcision: ["unsuitable-or-declined"] },
      { pair: ["bcc-imiquimod", "bcc-fluorouracil", "bcc-imi-fu"] })],
  ["nsm-vs-bct-indirect", "Nipple-sparing mastectomy and breast conservation with radiation have no direct randomized comparison",
    single("mastectomy-type-decision", { cancer: "breast-cancer", clinicalStage: ["II"], conservationWithRt: ["feasible"],
      tumourToNippleDistance: ["1-to-2cm"], nippleMargin: ["negative"] },
      { pair: ["mst-nsm", "mst-bct"], uncertainty: ["mst-nsm", "mst-no-direct-trial"] })],
  ["hnscc-mono-vs-combo", "KEYNOTE-048 never randomised pembrolizumab alone against pembrolizumab with chemotherapy in a score of 20 or more",
    single(hnscc, { ...hnFirst, hnsccCps: ["20-or-more"] },
      { pair: ["hn-pembrolizumab-alone", "hn-pembrolizumab-chemotherapy"], uncertainty: ["hn-pembrolizumab-alone", "hn-no-mono-vs-combo"] })],
  ["cll-zanubrutinib-vs-acalabrutinib", "No trial randomised zanubrutinib against acalabrutinib in relapsed chronic lymphocytic leukaemia, though each was compared with ibrutinib",
    single(cllModel, { cancer: "cll", cllLine: ["relapsed-refractory"], cllPriorTargeted: ["targeted-therapy-naive"] },
      { pair: ["cll-zanubrutinib-relapsed", "cll-acalabrutinib-relapsed"], uncertainty: ["cll-zanubrutinib-relapsed", "cll-no-zanubrutinib-vs-acalabrutinib"] })],
  ["cll-zanubrutinib-vs-ibrutinib", "ALPINE randomised zanubrutinib against ibrutinib directly in relapsed chronic lymphocytic leukaemia",
    single(cllModel, { cancer: "cll", cllLine: ["relapsed-refractory"], cllPriorTargeted: ["targeted-therapy-naive"] },
      { pair: ["cll-zanubrutinib-relapsed", "cll-ibrutinib-relapsed", "cll-alpine-pfs"] })],
  ["soft-text-direct", "SOFT and TEXT compare exemestane versus tamoxifen with ovarian suppression directly in premenopausal HR-positive disease",
    single("breast-survivorship-decision", { cancer: "breast-cancer", clinicalStage: ["II"], phase: ["adjuvant-after-primary-surgery"],
      receptorStatus: ["hr-positive-her2-negative"], hormoneReceptor: ["positive"], menopausalStatus: ["premenopausal"] },
      { pair: ["bsurv-exemestane", "bsurv-tamoxifen", "bsurv-combined-dfs"] })],
  ["aml-ivosidenib-vs-venetoclax", "No trial randomised ivosidenib with azacitidine against venetoclax with azacitidine in IDH1-mutated AML, though each was compared with azacitidine alone",
    single(amlModel, { cancer: "aml", amlSetting: ["newly-diagnosed"], treatmentFitness: ["not-fit"], idh1Mutation: ["mutant"] },
      { pair: ["aml-venetoclax-azacitidine-unfit", "aml-ivosidenib-azacitidine"], uncertainty: ["aml-ivosidenib-azacitidine", "aml-no-ivosidenib-azacitidine-vs-venetoclax-azacitidine"] })],
  ["aml-midostaurin-vs-quizartinib", "No trial randomised midostaurin against quizartinib in newly diagnosed FLT3-ITD-positive AML, though each was compared with placebo",
    single(amlModel, { cancer: "aml", amlSetting: ["newly-diagnosed"], treatmentFitness: ["fit"], flt3Status: ["itd-positive"] },
      { pair: ["aml-midostaurin-chemotherapy", "aml-quizartinib-chemotherapy"], uncertainty: ["aml-quizartinib-chemotherapy", "aml-no-midostaurin-vs-quizartinib"] })],
  ["aml-venetoclax-azacitidine-vs-induction", "Only a randomised phase II trial compared azacitidine with venetoclax against induction chemotherapy, in fit adults without FLT3 mutation",
    single(amlModel, { cancer: "aml", amlSetting: ["newly-diagnosed"], treatmentFitness: ["fit"], flt3Status: ["wild-type"] },
      { applies: ["aml-venetoclax-azacitidine-fit"], uncertainty: ["aml-venetoclax-azacitidine-fit", "aml-no-phase-iii-venetoclax-azacitidine-vs-induction"] })],
  ["mpn-jak-naive-adequate-counts", "Which first-line myelofibrosis treatments were compared directly when blood counts are adequate?",
    single("mpn-treatment-decision", { cancer: "primary-myelofibrosis", mfRisk: ["intermediate-2"], mfPlatelets: ["100-or-more"], mfAnaemia: ["not-anaemic"], mfPriorJak: ["naive"] },
      { applies: ["mpn-ruxolitinib-myelofibrosis", "mpn-pelabresib-ruxolitinib", "mpn-fedratinib-first-line"], pair: ["mpn-pelabresib-ruxolitinib", "mpn-ruxolitinib-myelofibrosis", "mpn-manifest-spleen"],
        excludes: ["mpn-momelotinib", "mpn-danazol", "mpn-pacritinib", "mpn-ruxolitinib-polycythaemia"] })],
  ["mpn-anaemic-after-jak", "What was compared directly in anaemic myelofibrosis after a JAK inhibitor?",
    single("mpn-treatment-decision", { cancer: "primary-myelofibrosis", mfRisk: ["intermediate-2"], mfPlatelets: ["100-or-more"], mfAnaemia: ["anaemic"], mfPriorJak: ["exposed"] },
      { applies: ["mpn-momelotinib", "mpn-danazol", "mpn-fedratinib"], pair: ["mpn-momelotinib", "mpn-danazol", "mpn-momentum-symptoms"],
        excludes: ["mpn-ruxolitinib-myelofibrosis", "mpn-pelabresib-ruxolitinib", "mpn-pacritinib"] })],
  ["mpn-severe-thrombocytopenia", "With platelets below 50, has momelotinib been compared with pacritinib?",
    single("mpn-treatment-decision", { cancer: "primary-myelofibrosis", mfRisk: ["high"], mfPlatelets: ["below-50"], mfAnaemia: ["anaemic"], mfPriorJak: ["exposed"] },
      { applies: ["mpn-pacritinib", "mpn-momelotinib"], pair: ["mpn-momelotinib", "mpn-pacritinib"], uncertainty: ["mpn-pacritinib", "mpn-no-momelotinib-vs-pacritinib"],
        excludes: ["mpn-ruxolitinib-myelofibrosis", "mpn-pelabresib-ruxolitinib", "mpn-fedratinib-first-line", "mpn-fedratinib"] })],
  ["mpn-pv-hydroxyurea-resistant", "What was compared directly in polycythaemia vera after hydroxyurea failed?",
    single("mpn-treatment-decision", { cancer: "polycythaemia-vera", pvHydroxyurea: ["resistant-or-intolerant"], pvSpleen: ["enlarged"], pvPhlebotomy: ["dependent"] },
      { applies: ["mpn-ruxolitinib-polycythaemia", "mpn-best-available-after-hydroxyurea", "mpn-rusfertide", "mpn-haematocrit-below-45"],
        pair: ["mpn-ruxolitinib-polycythaemia", "mpn-best-available-after-hydroxyurea", "mpn-response-haematocrit"],
        excludes: ["mpn-ropeginterferon", "mpn-hydroxyurea", "mpn-ruxolitinib-myelofibrosis", "mpn-momelotinib"] })],
  ["anal-scc-local", "For localised anal cancer, how does mitomycin and fluorouracil with radiation compare with cisplatin or radiation alone?",
    { model: "anal-scc-decision", visits: [
      { patient: { cancer: "localised-anal-cancer", clinicalStage: ["III"] },
        pair: ["anal-scc-mitomycin-crt", "anal-scc-cisplatin-crt", "anal-scc-act-ii-cr"],
        scope: [["anal-scc-rtog-os", "anal-scc-rtog-os-induction", "residual", true]],
        excludes: ["anal-scc-retifanlimab-cp", "anal-scc-carboplatin-paclitaxel", "anal-scc-treat-hsil"] },
      { patient: { cancer: "localised-anal-cancer", clinicalStage: ["I"] },
        pair: ["anal-scc-mitomycin-crt", "anal-scc-rt-alone", "anal-scc-act-local"] },
    ] }],
  ["anal-scc-first", "Which first-line comparisons support adding retifanlimab and choosing carboplatin and paclitaxel?",
    { model: "anal-scc-decision", visits: [
      { patient: { cancer: "metastatic-anal-cancer", phase: ["metastatic-first-line"], analExtent: ["metastatic"], analPriorPd1: ["none"], performanceStatus: ["0-1"] },
        pair: ["anal-scc-retifanlimab-cp", "anal-scc-carboplatin-paclitaxel", "anal-scc-podium-pfs"],
        open: [["anal-scc-retifanlimab-cp", "anal-scc-podium-pfs-os"]],
        excludes: ["anal-scc-mitomycin-crt", "anal-scc-nivolumab", "anal-scc-pembrolizumab", "anal-scc-treat-hsil"] },
      { patient: { cancer: "metastatic-anal-cancer", phase: ["metastatic-first-line"], analExtent: ["metastatic"] },
        pair: ["anal-scc-carboplatin-paclitaxel", "anal-scc-cisplatin-fu", "anal-scc-interaact-os"],
        open: [["anal-scc-carboplatin-paclitaxel", "anal-scc-interaact-os-secondary"]] },
      { patient: { cancer: "metastatic-anal-cancer", phase: ["metastatic-first-line"], analExtent: ["inoperable-local-recurrence"], analPriorPd1: ["none"], performanceStatus: ["0-1"] },
        applies: ["anal-scc-retifanlimab-cp"], excludes: ["anal-scc-nivolumab"] },
    ] }],
  ["anal-scc-refractory", "Can the single-arm studies rank nivolumab and pembrolizumab or support switching after retifanlimab?",
    { model: "anal-scc-decision", visits: [
      { patient: { cancer: "metastatic-anal-cancer", phase: ["metastatic-later-line"], analExtent: ["metastatic"], analPriorPd1: ["none"] },
        pair: ["anal-scc-nivolumab", "anal-scc-pembrolizumab"],
        open: [["anal-scc-nivolumab", "anal-scc-nci-orr-no-control"], ["anal-scc-pembrolizumab", "anal-scc-keynote-orr-no-control"]],
        excludes: ["anal-scc-retifanlimab-cp", "anal-scc-carboplatin-paclitaxel", "anal-scc-cisplatin-fu", "anal-scc-treat-hsil"] },
      { patient: { cancer: "metastatic-anal-cancer", phase: ["metastatic-later-line"], analExtent: ["metastatic"], analPriorPd1: ["given"] },
        excludes: ["anal-scc-nivolumab", "anal-scc-pembrolizumab"] },
    ] }],
  ["anal-scc-hsil", "Which evidence concerns prevention after a biopsy shows anal HSIL without invasive cancer?",
    { model: "anal-scc-decision", visits: [
      { patient: { cancer: "anal-hsil-precursor", analHsilPopulation: ["hiv-age-35-plus-biopsy-confirmed"] },
        applies: ["anal-scc-treat-hsil"], scope: [["anal-scc-anchor-incidence", "anal-scc-anchor-incidence-scope", "residual", true]],
        excludes: ["anal-scc-mitomycin-crt", "anal-scc-cisplatin-crt", "anal-scc-rt-alone", "anal-scc-retifanlimab-cp",
          "anal-scc-carboplatin-paclitaxel", "anal-scc-cisplatin-fu", "anal-scc-nivolumab", "anal-scc-pembrolizumab"] },
      { patient: { cancer: "anal-hsil-precursor" }, unknown: { "anal-scc-treat-hsil": ["analHsilPopulation"] },
        excludes: ["anal-scc-mitomycin-crt", "anal-scc-carboplatin-paclitaxel"] },
      { patient: { cancer: "anal-hsil-precursor", analHsilPopulation: ["outside-anchor"] }, excludes: ["anal-scc-treat-hsil"] },
    ] }],
];

const dreamseq: Episode = {
  model: advancedMel, visits: [choice(firstMel, io), choice(laterMel, secondTargeted)],
  warnings: [[io, "open-defeater", "dreamseq-excluded-adjuvant-pd1"], [secondTargeted, "open-defeater", "dreamseq-excluded-adjuvant-pd1"]],
};
const endocrineCourse = (middle: string): Episode => ({
  model: mHr, visits: [
    choice(firstHr, "mhrpos-first-ribociclib"),
    { ...choice(dual, middle), applies: [alpelisib, capivasertib, elacestrant], open: [[alpelisib, "mhrpos-solar-transport"]] },
    { ...choice(low, "mhrpos-tdxd-low"), excludes: ["mhrpos-tdxd-ultralow"], scope: [["mhrpos-tdxd-low-before-chemo", "mhrpos-db06-entry", "residual", true]] },
  ],
  warnings: [["mhrpos-tdxd-low", "uncertainty", "mhrpos-no-adc-order"]],
});

const sequencing: Case[] = [
  ["gist-extension-after-three", "When does the extension trial apply after high-risk resection and three tolerated years of imatinib?", {
    model: gist, visits: [
      { ...choice({ ...kit11, gistSetting: ["resected-high-risk"] }, "gist-adjuvant-three"), excludes: ["gist-adjuvant-six"] },
      { ...choice({ ...kit11, gistSetting: ["after-three-adjuvant-years"] }, "gist-adjuvant-six"), excludes: ["gist-adjuvant-three", "gist-adjuvant-one"],
        scope: [["gist-imadgist-dfs", "gist-extension-selection", "residual", true]] },
    ],
  }],
  ["mpn-jak-to-anaemia", "How does the comparison change when anaemia develops after ruxolitinib?", {
    model: mpn, visits: [
      { ...choice({ ...jakNaive, mfPlatelets: ["100-or-more"] }, "mpn-ruxolitinib-myelofibrosis"), excludes: ["mpn-momelotinib"] },
      { ...choice({ ...jakNaive, mfPlatelets: ["50-to-99"], mfPriorJak: ["exposed"], mfAnaemia: ["anaemic"] }, "mpn-momelotinib"),
        pair: ["mpn-momelotinib", "mpn-danazol", "mpn-momentum-symptoms"], excludes: ["mpn-ruxolitinib-myelofibrosis"],
        uncertainty: ["mpn-momelotinib", "mpn-no-momelotinib-vs-pacritinib"] },
    ],
  }],
  ["mpn-pv-loss-of-control", "What changes after hydroxyurea resistance with renewed phlebotomy dependence but no spleen enlargement?", {
    model: mpn, visits: [
      { ...choice(pvNaive, "mpn-hydroxyurea"), excludes: ["mpn-ruxolitinib-polycythaemia", "mpn-rusfertide"] },
      { ...choice({ ...pvNaive, pvHydroxyurea: ["resistant-or-intolerant"], pvPhlebotomy: ["dependent"], pvSpleen: ["not-enlarged"] },
        "mpn-ruxolitinib-polycythaemia"), applies: ["mpn-rusfertide"], excludes: ["mpn-ropeginterferon", "mpn-hydroxyurea"] },
    ], warnings: [["mpn-ruxolitinib-polycythaemia", "uncertainty", "mpn-no-ropeginterferon-vs-ruxolitinib"]],
  }],
  ["mcrc-braf-sequence", "Does the later-line doublet trial cover progression after first-line encorafenib and cetuximab?",
    single(mcrc, { ...wildCrc, brafStatus: ["v600e"] }, { applies: ["mcrc-breakwater"], excludes: ["mcrc-beacon"] }),
    single(mcrc, { cancer: "colorectal", phase: ["metastatic-later-line"], brafStatus: ["v600e"], priorCrcLines: ["one"], priorRafMekEgfr: ["given"] },
      { excludes: ["mcrc-beacon", "mcrc-breakwater"] })],
  ["extended-adc", "T-DM1 followed by extended neratinib carries a class warning and an evidence gap", {
    model: her2, visits: [choice(nodePositive, tdm1), choice(extended, neratinib)],
    warnings: [[neratinib, "requires-prior-class", "trastuzumab-emtansine"], [neratinib, "uncertainty", "her2-no-rct-neratinib-after-adc"]],
  }],
  ["tn-combination", "Concurrent pembrolizumab and capecitabine after neoadjuvant immunotherapy", {
    model: tn, visits: [choice(residualTn, pembro, cape)],
    warnings: [[cape, "untested-combination", "no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab"],
      [cape, "combination-safety-evidence", "capecitabine-plus-pembrolizumab-toxicity"]],
  }],
  ["dreamseq-order", "Immunotherapy first and BRAF/MEK inhibition at progression", dreamseq],
  ["endocrine-order", "Ribociclib and letrozole, then capivasertib, then HER2-low ADC before chemotherapy", endocrineCourse(capivasertib)],
  ["covariates", "Residual TNBC with RCB-II, LVI and treatment delay, audit proposed risk multipliers",
    single(tn, residualTn, { applies: [cape], overlaps: true })],
  ["incidental-t1b", "Clear-margin T1b, contested surveillance and completion surgery",
    single(incidental, { ...indexSurgery, gallbladderT: ["t1b"] }, {
      applies: ["t1b-resection", "t1b-surveillance"], excludes: ["completion"], uncertainty: ["t1b-resection", "igbc-t1b-trial"],
      open: [["t1b-surveillance", "igbc-no-equivalence"], ["t1b-resection", "igbc-mortality-choice"]],
      scope: [["igbc-sequence", "igbc-opt-in-scope", "residual", false]],
    })],
  ["incidental-t2", "T2 after cholecystectomy, selection bias and unanswered OPT-IN question",
    single(incidental, { ...indexSurgery, gallbladderT: ["t2"] }, {
      applies: ["completion"], excludes: ["t1b-surveillance", "t1b-resection"], uncertainty: ["completion", "igbc-opt-in"],
      open: [["completion", "igbc-registry-selection"]], scope: [["igbc-sequence", "igbc-opt-in-scope", "residual", true]],
    })],
  ["borderline-pancreas", "Borderline resectable and fit, preoperative trial routing",
    single(pancreas, { ...operable, resectability: ["borderline"] }, { applies: ["panc-borderline-first"], excludes: ["panc-surgery-first", "panc-perioperative"],
      open: [["panc-borderline-first", "panc-borderline-routing"]] })],
  ["resectable-pancreas", "Resectable, distinguish moving cycles earlier from postoperative evidence",
    single(pancreas, { ...operable, resectability: ["resectable"] }, { applies: ["panc-perioperative", "panc-surgery-first"], excludes: ["panc-borderline-first"],
      uncertainty: ["panc-perioperative", "panc-await-sequence"], scope: [["panc-adjuvant-os", "panc-perioperative-extrapolation", "residual", false]] }),
    single(pancreas, { ...operable, phase: ["adjuvant-after-primary-surgery"] }, { applies: ["panc-postop-modified", "panc-postop-gemcap"],
      open: [["panc-postop-gemcap", "panc-cycle-length"]] })],
  ["hnscc-cps-below-1", "Recurrent head and neck cancer with a combined positive score below 1 fits chemotherapy combinations and excludes pembrolizumab alone and second-line single agents",
    single(hnscc, { ...hnFirst, hnsccCps: ["below-1"] },
      { applies: ["hn-pembrolizumab-chemotherapy", "hn-cetuximab-chemotherapy"],
        excludes: ["hn-pembrolizumab-alone", "hn-nivolumab-after-platinum", "hn-pembrolizumab-after-platinum", "hn-radiotherapy-cisplatin"] })],
  ["cll-after-covalent-btk", "Relapsed chronic lymphocytic leukaemia after a covalent BTK inhibitor and no venetoclax fits venetoclax with rituximab and excludes the BTK inhibitors tested only in BTK-naive disease",
    single(cllModel, { cancer: "cll", cllLine: ["relapsed-refractory"], cllPriorTargeted: ["btk-inhibitor-exposed"] },
      { applies: ["cll-venetoclax-rituximab", "cll-pirtobrutinib-venetoclax-rituximab"],
        excludes: ["cll-zanubrutinib-relapsed", "cll-acalabrutinib-relapsed", "cll-ibrutinib-relapsed", "cll-venetoclax-obinutuzumab", "cll-zanubrutinib-first-line"] })],
  ["cll-tp53-older-first-line", "An older first-line patient with a TP53 deletion keeps venetoclax with obinutuzumab and the BTK inhibitors, and drops the regimens built for fit patients without a TP53 aberration",
    single(cllModel, { cancer: "cll", cllLine: ["first-line"], cllFitness: ["older-or-comorbid"], cllTp53Status: ["del17p-or-tp53-mutated"] },
      { applies: ["cll-venetoclax-obinutuzumab", "cll-acalabrutinib-obinutuzumab", "cll-zanubrutinib-first-line", "cll-ibrutinib-venetoclax"],
        excludes: ["cll-chemoimmunotherapy", "cll-venetoclax-obinutuzumab-ibrutinib", "cll-ibrutinib-venetoclax-mrd-guided"] })],
  ["protect-low", "CPG 1 with curative options, ProtecT monitoring and mortality limitations",
    single(prostate, { ...local, prostateCpg: ["1"] }, { applies: ["opt-prostate-surveillance"], excludes: ["opt-prostate-ebrt-high"],
      open: [["opt-prostate-surveillance", "prostate-cpg1-unsuitable"]],
      scope: [["prostate-protect-deaths", "prostate-no-equivalence", "residual", true],
        ["prostate-protect-spread", "prostate-monitoring-protocol", "residual", true],
        ["prostate-docetaxel", "prostate-docetaxel-routing", "open", false]] })],
  ["protect-high", "CPG 4 or 5, pooled ProtecT and limits of CPG alone for docetaxel",
    single(prostate, { ...local, prostateCpg: ["4", "5"] }, { applies: ["opt-prostate-ebrt-extended"], excludes: ["opt-prostate-surveillance"],
      open: [["opt-prostate-ebrt-extended", "prostate-high-risk-measured"]], scope: [["prostate-docetaxel", "prostate-docetaxel-routing", "open", true]] })],
  ["surveillance-conflict", "Routine clinical follow-up and scheduled intensive systemic imaging conflict in asymptomatic survivorship",
    conflict("breast-survivorship-decision", { cancer: "breast-cancer", clinicalStage: ["II"], surveillanceContext: ["asymptomatic-curative-follow-up"] },
      "bsurv-standard", "bsurv-intensive")],
  ["aml-unfit-idh1-first-line", "Newly diagnosed IDH1-mutated AML in a person not fit for intensive chemotherapy fits the three lower-intensity regimens and excludes the induction, relapse and fit-adult options",
    single(amlModel, { cancer: "aml", amlSetting: ["newly-diagnosed"], treatmentFitness: ["not-fit"], idh1Mutation: ["mutant"] },
      { applies: ["aml-venetoclax-azacitidine-unfit", "aml-ivosidenib-azacitidine", "aml-venetoclax-low-dose-cytarabine"],
        excludes: ["aml-midostaurin-chemotherapy", "aml-quizartinib-chemotherapy", "aml-liposomal-chemotherapy", "aml-venetoclax-azacitidine-fit", "aml-gilteritinib"] })],
  ["aml-fit-flt3-itd-first-line", "A fit adult with newly diagnosed FLT3-ITD-positive AML fits midostaurin and quizartinib with chemotherapy and excludes the lower-intensity options and venetoclax with azacitidine, which excluded FLT3 mutations",
    single(amlModel, { cancer: "aml", amlSetting: ["newly-diagnosed"], treatmentFitness: ["fit"], flt3Status: ["itd-positive"] },
      { applies: ["aml-midostaurin-chemotherapy", "aml-quizartinib-chemotherapy"],
        excludes: ["aml-venetoclax-azacitidine-fit", "aml-venetoclax-azacitidine-unfit", "aml-ivosidenib-azacitidine", "aml-venetoclax-low-dose-cytarabine"] })],
  ["aml-relapsed-flt3", "Relapsed FLT3-mutated AML fits gilteritinib and leaves the menin inhibitor options undetermined until KMT2A and NPM1 status is known",
    single(amlModel, { cancer: "aml", amlSetting: ["relapsed-refractory"], flt3Status: ["itd-positive"] },
      { applies: ["aml-gilteritinib"], excludes: ["aml-midostaurin-chemotherapy", "aml-venetoclax-azacitidine-unfit", "aml-oral-azacitidine-maintenance"],
        unknown: { "aml-revumenib-kmt2a": ["kmt2aNpm1Status"], "aml-revumenib-npm1": ["kmt2aNpm1Status"] } })],
  ["aml-missing-fitness", "Newly diagnosed AML with no fitness assessment leaves every first-line option undetermined and keeps the relapse and remission options out",
    single(amlModel, { cancer: "aml", amlSetting: ["newly-diagnosed"] },
      { excludes: ["aml-oral-azacitidine-maintenance", "aml-gilteritinib", "aml-revumenib-kmt2a", "aml-revumenib-npm1"],
        unknown: {
          "aml-venetoclax-azacitidine-unfit": ["treatmentFitness"], "aml-venetoclax-low-dose-cytarabine": ["treatmentFitness"],
          "aml-ivosidenib-azacitidine": ["treatmentFitness", "idh1Mutation"], "aml-midostaurin-chemotherapy": ["treatmentFitness", "flt3Status"],
          "aml-quizartinib-chemotherapy": ["treatmentFitness", "flt3Status"], "aml-liposomal-chemotherapy": ["treatmentFitness", "amlOrigin"],
          "aml-venetoclax-azacitidine-fit": ["treatmentFitness", "flt3Status"],
        } })],
];

// A visit is a fresh assessment. Only drugs selected at earlier visits (and
// explicit prior history) cross model boundaries. A plan passing does not
// establish efficacy after a prior adjuvant exposure.
const journeys: Case[] = [
  ["tn-progression", "Residual TNBC, checkpoint-ineligible recurrence despite high CPS, then HER2-low progression",
    single(tn, residualTn, { select: [pembro] }), {
      model: mTn, visits: [
        { ...choice({ ...cpsHigh, checkpointEligibility: ["ineligible"] }, "mtnbc-first-sg"), excludes: ["mtnbc-pembro-chemo", "mtnbc-pembro-sg"] },
        { ...choice({ ...firstTn, phase: ["metastatic-later-line"], checkpointEligibility: ["ineligible"], her2Expression: ["low"] }, "mtnbc-sg-to-tdxd"),
          excludes: ["mtnbc-first-sg"] },
      ], warnings: [["mtnbc-sg-to-tdxd", "open-defeater", "mtnbc-sequence-selection"]],
    }],
  ["hr-progression", "High-risk HR-positive disease, metastatic CDK4/6 therapy, ESR1 and PIK3CA mutations, then HER2-low progression",
    single(hr, highRisk, { applies: [abema, ribo], select: ["opt-hrpos-endocrine-alone"] }), endocrineCourse(elacestrant)],
  ["her2-progression", "Dual neoadjuvant blockade and adjuvant T-DM1, then metastatic THP and active CNS progression",
    single(her2, nodePositive, { select: [tdm1] }), {
      model: mHer2, visits: [
        choice({ ...active, phase: ["metastatic-first-line"], cnsMetastasisStatus: ["none"] }, "mher2-thp"),
        { ...choice(active, "mher2-tucatinib-progressing"), excludes: ["mher2-tucatinib-stable", "mher2-tdxd-after-docetaxel"] },
      ], warnings: [["mher2-tucatinib-progressing", "uncertainty", "mher2-no-active-head-to-head"]],
    }],
  ["egfr-relapse", "Resected EGFR-positive stage II, adjuvant chemotherapy alone, first metastatic assessment",
    single("nsclc-resected-adjuvant-decision", { cancer: "nsclc", driverAlteration: ["egfr-sensitizing"], phase: ["adjuvant-after-primary-surgery"],
      lungStage: ["II"], stagingEdition: ["ajcc-7"], adjuvantChemotherapy: ["not-given"] },
    { applies: ["opt-nsclc-osimertinib"], excludes: ["opt-nsclc-alectinib"], select: ["opt-nsclc-cisplatin"],
      uncertainty: ["opt-nsclc-osimertinib", "nsclc-no-rct-osimertinib-instead-of-chemotherapy"] }),
    single(lung, egfr, { select: [flaura2], applies: [mariposa], excludes: [kn189, "opt-mnsclc-alectinib"] })],
  ["prostate-relapse", "Localised CPG 4, metachronous high-volume mHSPC, then early ARPI failure in mCRPC",
    single(prostate, { ...local, prostateCpg: ["4"] }, { select: ["opt-prostate-surgery"], excludes: ["opt-prostate-surveillance"] }), {
      model: mProstate, visits: [
        { ...choice({ ...sensitive, mhspcPresentation: ["metachronous"] }, daro), excludes: [abi, card] },
        { ...choice({ ...resistant, arpiProgression: ["within-12-months"], psmaPet: ["negative"] }, card),
          excludes: [daro, "mprost-lu-psma-after-taxane"] },
      ],
    }],
  ["mel-relapse", "Resected stage III with adjuvant PD-1 exposure, then metastatic V600E and the DREAMseq exclusion",
    single(mel, { ...resectedMel, brafV600: ["mutant"] }, { select: ["opt-mel-adjuvant-nivolumab"], applies: [adjuvantTargeted] }), dreamseq],
];

// Testicular germ cell tumours. Seminoma and non-seminoma evidence never crosses, and none of it reaches the
// precursor lesion (germ cell neoplasia in situ).
const tgctModel = "testicular-gct-decision";
const tgctStageOne = ["tgct-surveillance-seminoma", "tgct-carboplatin-seminoma", "tgct-radiotherapy-seminoma"];
const tgctNsStageOne = ["tgct-surveillance-non-seminoma", "tgct-bep-one-cycle"];
const tgctMetastatic = ["tgct-bep-three-cycles", "tgct-ep-four-cycles", "tgct-bep-four-cycles", "tgct-dose-dense"];
const tgctGood: Situation = { cancer: "non-seminoma", tgctSetting: ["metastatic-first-line"], tgctIgcccg: ["good"] };
const tgctPoor: Situation = { cancer: "non-seminoma", tgctSetting: ["metastatic-first-line"], tgctIgcccg: ["poor"], tgctBleomycin: ["suitable"] };

boundaries.push(
  ["tgct-stage-one-seminoma", "Stage I seminoma after orchidectomy: surveillance or one dose of carboplatin, and not the non-seminoma cycle of BEP?",
    single(tgctModel, { cancer: "seminoma", tgctSetting: ["stage-i"] },
      { applies: tgctStageOne, uncertainty: ["tgct-carboplatin-seminoma", "tgct-no-surveillance-vs-carboplatin"],
        open: [["tgct-surveillance-seminoma", "tgct-surv-dss-5y-no-control"]],
        excludes: [...tgctNsStageOne, ...tgctMetastatic, "tgct-tip-second-line"] }),
    single(tgctModel, { cancer: "germ-cell-neoplasia-in-situ", tgctSetting: ["stage-i"] }, { excludes: [...tgctStageOne, ...tgctNsStageOne] })],
  ["tgct-high-risk-stage-one-nsgct", "Stage I non-seminoma with vascular invasion: what supports one cycle of BEP, and does carboplatin apply?",
    single(tgctModel, { cancer: "non-seminoma", tgctSetting: ["stage-i"], tgctLvi: ["present"], tgctBleomycin: ["suitable"] },
      { applies: tgctNsStageOne, open: [["tgct-bep-one-cycle", "tgct-111-recurrence-2y-no-control"]],
        excludes: [...tgctStageOne, ...tgctMetastatic] })],
  ["tgct-good-risk-bleomycin", "Good-prognosis metastatic testicular cancer: three cycles of BEP, or four of EP when bleomycin is unsafe?",
    single(tgctModel, { ...tgctGood, tgctBleomycin: ["suitable"] },
      { applies: ["tgct-bep-three-cycles", "tgct-ep-four-cycles"], excludes: ["tgct-bep-four-cycles", "tgct-dose-dense", ...tgctNsStageOne] }),
    single(tgctModel, { ...tgctGood, tgctBleomycin: ["unsuitable"] },
      { applies: ["tgct-ep-four-cycles"], excludes: ["tgct-bep-three-cycles", "tgct-bep-four-cycles", "tgct-dose-dense"] })],
  ["tgct-poor-risk-slow-decline", "Poor-prognosis non-seminoma with slowly falling markers after one cycle: dose-dense treatment or continued BEP?",
    single(tgctModel, { ...tgctPoor, tgctMarkerDecline: ["unfavourable"] },
      { applies: ["tgct-bep-four-cycles", "tgct-dose-dense"], open: [["tgct-dose-dense", "tgct-getug13-survival"]],
        excludes: ["tgct-bep-three-cycles", "tgct-ep-four-cycles", "tgct-tip-second-line"] }),
    single(tgctModel, { ...tgctPoor, tgctMarkerDecline: ["favourable"] },
      { applies: ["tgct-bep-four-cycles"], excludes: ["tgct-dose-dense"] })],
);

const boneModel = "bone-sarcoma-decision";
const osteoOptions = ["map-poor", "mapie", "map-good", "mtp", "regorafenib", "cabo-osteo"].map(k => "bone-sarcoma-" + k);
const ewingOptions = ["vdc-ie", "three-week", "vide", "metastatic-vdc-ie", "bumel", "vai-lung", "cabo-ewing"].map(k => "bone-sarcoma-" + k);
const localEwing: Situation = { cancer: "ewing-sarcoma", boneSarcomaSetting: ["localised-at-diagnosis"] };
const progressiveOsteo: Situation = { cancer: "osteosarcoma", boneSarcomaSetting: ["progressive-metastatic-after-chemotherapy"],
  performanceStatus: ["0-1"], boneSarcomaAge: ["adult"] };

boundaries.push(
  ["bone-sarcoma-poor-response", "After a poor response to MAP in localised osteosarcoma, did adding ifosfamide and etoposide justify the extra toxicity?",
    single(boneModel, { cancer: "osteosarcoma", boneSarcomaSetting: ["localised-after-map-and-surgery"], osteosarcomaResponse: ["at-least-10-percent-viable"] },
      { select: ["bone-sarcoma-map-poor"], pair: ["bone-sarcoma-map-poor", "bone-sarcoma-mapie", "bone-sarcoma-mapie-efs"],
        open: [["bone-sarcoma-map-poor", "bone-sarcoma-mapie-efs-os"]], excludes: [...ewingOptions, "bone-sarcoma-map-good"] }),
    single(boneModel, { cancer: "osteosarcoma", boneSarcomaSetting: ["localised-after-map-and-surgery"] },
      { unknown: { "bone-sarcoma-map-poor": ["osteosarcomaResponse"], "bone-sarcoma-map-good": ["osteosarcomaResponse"] } })],
  ["bone-sarcoma-local-ewing", "Which trials favour interval-compressed VDC/IE over VIDE or a three-week schedule for localised Ewing sarcoma?",
    single(boneModel, localEwing, { select: ["bone-sarcoma-vdc-ie"], pair: ["bone-sarcoma-vdc-ie", "bone-sarcoma-vide", "bone-sarcoma-euro-efs"],
      excludes: [...osteoOptions, "bone-sarcoma-metastatic-vdc-ie", "bone-sarcoma-bumel", "bone-sarcoma-vai-lung"] }),
    single(boneModel, localEwing, { pair: ["bone-sarcoma-vdc-ie", "bone-sarcoma-three-week", "bone-sarcoma-interval-efs"] })],
  ["bone-sarcoma-progressive-osteo", "Can we rank regorafenib and cabozantinib for metastatic osteosarcoma progressing after chemotherapy?",
    single(boneModel, progressiveOsteo, { pair: ["bone-sarcoma-regorafenib", "bone-sarcoma-cabo-osteo"],
      open: [["bone-sarcoma-regorafenib", "bone-sarcoma-rego-control-os"], ["bone-sarcoma-regorafenib", "bone-sarcoma-sarc-pfs-os"],
        ["bone-sarcoma-cabo-osteo", "bone-sarcoma-cabo-osteo-orr-no-control"]],
      excludes: [...ewingOptions, "bone-sarcoma-map-poor", "bone-sarcoma-map-good", "bone-sarcoma-mapie"] }),
    single(boneModel, { ...progressiveOsteo, boneSarcomaAge: ["under-12"] }, { excludes: ["bone-sarcoma-regorafenib", "bone-sarcoma-cabo-osteo"] })],
  ["bone-sarcoma-subtypes", "Does changing only the diagnosis exclude the other subtype’s options and keep soft-tissue sarcoma separate?",
    single(boneModel, { cancer: "osteosarcoma" }, { excludes: ewingOptions }),
    single(boneModel, { cancer: "ewing-sarcoma" }, { excludes: osteoOptions }),
    single(boneModel, { ...progressiveOsteo, cancer: "ewing-sarcoma" }, { applies: ["bone-sarcoma-cabo-ewing"],
      open: [["bone-sarcoma-cabo-ewing", "bone-sarcoma-cabo-ewing-orr-no-control"]], excludes: osteoOptions }),
    single(boneModel, { cancer: "synovial-sarcoma" }, { excludes: [...osteoOptions, ...ewingOptions] })],
);

// IDH-mutant glioma. Astrocytoma (1p/19q intact) and oligodendroglioma (1p/19q codeleted) options never cross.
const idhgModel = "idh-mutant-glioma-decision";
const idhgAstro = "idh-mutant-astrocytoma", idhgOligo = "oligodendroglioma";
const idhgGrade2 = (key: string) => ["vorasidenib", "surveillance", "rt-pcv", "rt-alone", "tmz-alone"].map(o => `idhg-${o}-${key}`);
const idhgAstro3 = ["idhg-rt-adjuvant-tmz-grade3-astrocytoma", "idhg-rt-alone-grade3-astrocytoma"];
const idhgOligo3 = ["idhg-rt-pcv-grade3-oligodendroglioma", "idhg-rt-alone-grade3-oligodendroglioma", "idhg-tmz-alone-grade3-oligodendroglioma"];
const idhgWait: Omit<Situation, "cancer"> = { idhgGrade: ["2"], idhgPriorTherapy: ["surgery-only"], idhgTumourRemaining: ["residual-or-recurrent"], idhgTreatmentNeed: ["can-wait"] };
const idhgNow: Omit<Situation, "cancer"> = { idhgGrade: ["2"], idhgPriorTherapy: ["surgery-only"], idhgTreatmentNeed: ["needed-now"], idhgRisk: ["high-risk"] };

boundaries.push(
  ["idhg-grade-two-can-wait", "Residual grade 2 IDH-mutant glioma that does not yet need radiotherapy or chemotherapy: vorasidenib or active surveillance?",
    single(idhgModel, { cancer: idhgAstro, ...idhgWait },
      { pair: ["idhg-vorasidenib-astrocytoma", "idhg-surveillance-astrocytoma", "idhg-indigo-pfs-astrocytoma"],
        excludes: [...idhgGrade2("astrocytoma").slice(2), ...idhgGrade2("oligodendroglioma"), ...idhgAstro3, ...idhgOligo3] }),
    single(idhgModel, { cancer: idhgOligo, ...idhgWait },
      { pair: ["idhg-vorasidenib-oligodendroglioma", "idhg-surveillance-oligodendroglioma", "idhg-indigo-pfs-oligodendroglioma"],
        excludes: [...idhgGrade2("oligodendroglioma").slice(2), ...idhgGrade2("astrocytoma"), ...idhgAstro3, ...idhgOligo3] })],
  ["idhg-high-risk-grade-two", "High-risk grade 2 IDH-mutant glioma that needs treatment now: does adding PCV to radiotherapy beat radiotherapy alone?",
    single(idhgModel, { cancer: idhgAstro, ...idhgNow },
      { applies: ["idhg-tmz-alone-astrocytoma"], pair: ["idhg-rt-pcv-astrocytoma", "idhg-rt-alone-astrocytoma", "idhg-r9802-os-astrocytoma"],
        excludes: ["idhg-vorasidenib-astrocytoma", "idhg-surveillance-astrocytoma", ...idhgGrade2("oligodendroglioma"), ...idhgAstro3] }),
    single(idhgModel, { cancer: idhgOligo, ...idhgNow },
      { applies: ["idhg-tmz-alone-oligodendroglioma"], pair: ["idhg-rt-pcv-oligodendroglioma", "idhg-rt-alone-oligodendroglioma", "idhg-r9802-os-oligodendroglioma"],
        excludes: ["idhg-vorasidenib-oligodendroglioma", "idhg-surveillance-oligodendroglioma", ...idhgGrade2("astrocytoma"), ...idhgOligo3] })],
  ["idhg-grade-three-astrocytoma", "Grade 3 IDH-mutant astrocytoma after surgery: radiotherapy then temozolomide, and not the codeleted-tumour regimens?",
    single(idhgModel, { cancer: idhgAstro, idhgGrade: ["3"], idhgPriorTherapy: ["surgery-only"] },
      { pair: ["idhg-rt-adjuvant-tmz-grade3-astrocytoma", "idhg-rt-alone-grade3-astrocytoma", "idhg-catnon-adjuvant-os"],
        excludes: [...idhgOligo3, ...idhgGrade2("astrocytoma"), ...idhgGrade2("oligodendroglioma")] }),
    single(idhgModel, { cancer: idhgAstro, idhgGrade: ["4"], idhgPriorTherapy: ["surgery-only"] },
      { excludes: [...idhgAstro3, ...idhgOligo3, ...idhgGrade2("astrocytoma")] })],
  ["idhg-grade-three-oligodendroglioma", "Grade 3 1p/19q-codeleted oligodendroglioma: radiotherapy with PCV, radiotherapy alone, or temozolomide alone?",
    single(idhgModel, { cancer: idhgOligo, idhgGrade: ["3"], idhgPriorTherapy: ["surgery-only"] },
      { applies: ["idhg-tmz-alone-grade3-oligodendroglioma"],
        pair: ["idhg-rt-pcv-grade3-oligodendroglioma", "idhg-rt-alone-grade3-oligodendroglioma", "idhg-pcv-codeleted-os"],
        excludes: [...idhgAstro3, ...idhgGrade2("oligodendroglioma"), ...idhgGrade2("astrocytoma")] }),
    // PCV has not been compared with temozolomide alone, so that pair must not read as a direct comparison.
    single(idhgModel, { cancer: idhgOligo, idhgGrade: ["3"], idhgPriorTherapy: ["surgery-only"] },
      { pair: ["idhg-rt-pcv-grade3-oligodendroglioma", "idhg-tmz-alone-grade3-oligodendroglioma"] })],
);

// Waldenström macroglobulinaemia. A missing MYD88 test must not be read as wild type.
const wmModel = "waldenstrom-treatment-decision";
const wmFirst: Situation = { cancer: "waldenstrom", wmSetting: ["symptomatic-first-line"] };
const wmAfter: Situation = { cancer: "waldenstrom", wmSetting: ["relapsed-after-covalent-btk"], performanceStatus: ["0-1"] };
const wmRandomized = ["wm-zanubrutinib", "wm-ibrutinib"];
const wmFrontline = ["wm-ibrutinib-rituximab", "wm-bendamustine-rituximab", "wm-drc"];
const wmSalvage = ["wm-pirtobrutinib", "wm-venetoclax"];

boundaries.push(
  ["wm-first-mutated", "With symptomatic MYD88 L265P disease, which BTK inhibitors did ASPEN compare directly and which had less atrial fibrillation?",
    single(wmModel, { ...wmFirst, wmMyd88: ["l265p"] }, {
      pair: ["wm-zanubrutinib", "wm-ibrutinib", "wm-aspen-primary"], applies: wmFrontline,
      excludes: ["wm-watchful-waiting", "wm-zanubrutinib-wild", ...wmSalvage],
      scope: [["wm-aspen-af", "wm-aspen-af-selection", "residual", true]],
      open: [["wm-zanubrutinib", "wm-aspen-bleeding-anticoagulation"], ["wm-ibrutinib-rituximab", "wm-innovate-pfs-surrogate"],
        ["wm-bendamustine-rituximab", "wm-stil-pfs-surrogate"], ["wm-drc", "wm-drc-response-no-control"]],
    })],
  ["wm-first-wild", "Does wild-type MYD88 lead to the separate zanubrutinib cohort and leave first-line chemoimmunotherapy available?",
    single(wmModel, { ...wmFirst, wmMyd88: ["wild-type"] }, {
      applies: ["wm-zanubrutinib-wild", ...wmFrontline], excludes: [...wmRandomized, ...wmSalvage, "wm-watchful-waiting"],
      scope: [["wm-aspen-af", "wm-aspen-af-selection", "residual", false]],
      open: [["wm-zanubrutinib-wild", "wm-aspen-wild-deep-no-control"]],
    }),
    single(wmModel, wmFirst, { unknown: { "wm-zanubrutinib": ["wmMyd88"], "wm-ibrutinib": ["wmMyd88"], "wm-zanubrutinib-wild": ["wmMyd88"] } })],
  ["wm-relapsed-after-btk", "After a covalent BTK inhibitor, can the single-arm studies rank pirtobrutinib against venetoclax?",
    single(wmModel, { ...wmAfter, wmMyd88: ["l265p"] }, {
      pair: ["wm-pirtobrutinib", "wm-venetoclax"], excludes: [...wmRandomized, ...wmFrontline, "wm-zanubrutinib-wild", "wm-watchful-waiting"],
      open: [["wm-pirtobrutinib", "wm-bruin-response-no-control"], ["wm-venetoclax", "wm-venetoclax-response-no-control"]],
    }),
    single(wmModel, { ...wmAfter, wmMyd88: ["wild-type"] }, { applies: ["wm-pirtobrutinib"], excludes: ["wm-venetoclax", "wm-zanubrutinib-wild"] })],
  ["wm-asymptomatic", "Without symptoms, impaired blood production or critically elevated IgM, does observation exclude all drug options?",
    single(wmModel, { cancer: "waldenstrom", wmSetting: ["asymptomatic-observation"] }, {
      applies: ["wm-watchful-waiting"], excludes: [...wmRandomized, ...wmFrontline, ...wmSalvage, "wm-zanubrutinib-wild"],
    })],
);

// Uveal melanoma. Its options never cross into cutaneous melanoma, and tebentafusp turns on the HLA type.
const umModel = "uveal-melanoma-decision";
const um = (...keys: string[]) => keys.map(k => `um-${k}`);
const umEye = um("plaque-brachytherapy", "enucleation");
const umLiver = um("isolated-perfusion", "perfusion-ipilimumab-nivolumab", "perfusion-alone", "perfusion-after-treatment");
const umA02 = um("tebentafusp", "tebentafusp-later", "investigators-choice");
const umSpread: Omit<Situation, "cancer"> = {
  umSetting: ["metastatic"], umPriorTherapy: ["untreated"], performanceStatus: ["0-1"],
  umLiverSpread: ["liver-only"], umLiverInvolvement: ["half-or-less"],
};

boundaries.push(
  ["um-medium-choroidal", "A medium-sized choroidal melanoma that has not spread: radiation plaque or removal of the eye?",
    single(umModel, { cancer: "uveal-melanoma", umSetting: ["primary-localised"], umTumourSize: ["medium"] },
      { pair: ["um-plaque-brachytherapy", "um-enucleation", "um-coms-5y-os"], excludes: [...umA02, ...umLiver, ...um("nivolumab-ipilimumab")] })],
  ["um-a02-positive-first-line", "Untreated HLA-A*02:01-positive spread uveal melanoma: tebentafusp or the investigator's choice?",
    single(umModel, { cancer: "uveal-melanoma", umHlaA0201: ["positive"], ...umSpread },
      { pair: ["um-tebentafusp", "um-investigators-choice", "um-202-os"],
        excludes: [...umEye, ...um("tebentafusp-later", "nivolumab-ipilimumab")] })],
  ["um-a02-negative", "Untreated HLA-A*02:01-negative uveal melanoma spread to the liver: what remains without tebentafusp?",
    single(umModel, { cancer: "uveal-melanoma", umHlaA0201: ["negative"], ...umSpread },
      { applies: um("isolated-perfusion", "perfusion-ipilimumab-nivolumab", "perfusion-alone", "nivolumab-ipilimumab"),
        excludes: [...umA02, ...umEye, ...um("perfusion-after-treatment")],
        open: [["um-nivolumab-ipilimumab", "um-gem-os-no-control"]] }),
    single(umModel, { cancer: "uveal-melanoma", umSetting: ["metastatic"], umHlaA0201: ["negative"], umPriorTherapy: ["previously-treated"],
      umLiverSpread: ["liver-predominant"], umLiverInvolvement: ["half-or-less"] },
      { applies: um("perfusion-after-treatment"), excludes: [...umA02, ...um("isolated-perfusion", "nivolumab-ipilimumab")],
        open: [["um-perfusion-after-treatment", "um-focus-orr-no-control"]] })],
);
missing.push(
  ["um-hla-unknown", "Spread uveal melanoma with no HLA result yet: is tebentafusp an option?",
    single(umModel, { cancer: "uveal-melanoma", ...umSpread },
      { unknown: { "um-tebentafusp": ["umHlaA0201"], "um-investigators-choice": ["umHlaA0201"] }, excludes: umEye })],
);

const earlyLungModel = "nsclc-early-local-decision";
const lungReview = "nsclc-early-lung-function-tests";
const lobectomy = "nsclc-early-lobectomy";
const smaller = "nsclc-early-sublobar-or-sabr";
const sabr = "nsclc-early-sabr-declining-surgery";
const radicalCrt = "nsclc-early-radical-crt";
const radicalRt = "nsclc-early-radical-rt";
const operableLung: Situation = { cancer: "nsclc", lungStage: ["IB"], resectability: ["resectable"], lungFunctionAssessment: ["normal"] };
const inoperableLung: Situation = { cancer: "nsclc", lungStage: ["IIIB"], resectability: ["locally-advanced"] };

boundaries.push(
  ["nsclc-early-surgery-choice", "With good lung function, what changes if a person with stage I disease declines all surgery?",
    single(earlyLungModel, { ...operableLung, lungSurgeryStance: ["considering"] },
      { applies: [lungReview, lobectomy], excludes: [smaller, sabr, radicalCrt, radicalRt] }),
    single(earlyLungModel, { ...operableLung, lungSurgeryStance: ["decline"] },
      { applies: [lungReview, sabr], excludes: [lobectomy, smaller, radicalCrt, radicalRt] })],
  ["nsclc-early-limited-reserve", "With reduced reserve at stage IIA, which alternatives can be discussed if a full lobectomy is unsuitable?",
    single(earlyLungModel, { ...operableLung, lungStage: ["IIA"], lungSurgeryStance: ["considering"], lungFunctionAssessment: ["reduced"] },
      { applies: [lungReview, smaller], excludes: [lobectomy, sabr, radicalCrt, radicalRt] })],
  ["nsclc-early-definitive-treatment", "When surgery is unsuitable or declined, what changes if only radiotherapy can be tolerated?",
    single(earlyLungModel, { ...operableLung, lungStage: ["IIB"], lungSurgeryStance: ["decline"], nsclcCrt: ["suitable"] },
      { applies: [lungReview, radicalCrt], excludes: [lobectomy, smaller, sabr, radicalRt] }),
    single(earlyLungModel, { ...inoperableLung, lungStage: ["IIB"], nsclcCrt: ["radiotherapy-only"] },
      { applies: [lungReview], excludes: [radicalCrt, radicalRt] }),
    single(earlyLungModel, { ...inoperableLung, nsclcCrt: ["planning-concurrent"] },
      { applies: [lungReview, radicalCrt], excludes: [lobectomy, smaller, sabr, radicalRt] }),
    single(earlyLungModel, { ...inoperableLung, nsclcCrt: ["radiotherapy-only"] },
      { applies: [lungReview, radicalRt], excludes: [lobectomy, smaller, sabr, radicalCrt] }),
    single(earlyLungModel, { ...inoperableLung, nsclcCrt: ["neither"] },
      { applies: [lungReview], excludes: [radicalCrt, radicalRt] })],
);
missing.push(
  ["nsclc-early-assessment-pending", "What remains open without a surgery preference, breathing results or assessment for combined treatment?",
    single(earlyLungModel, { cancer: "nsclc", lungStage: ["IA"], resectability: ["resectable"] },
      { applies: [lungReview], excludes: [radicalCrt, radicalRt], unknown: {
        [lobectomy]: ["lungSurgeryStance", "lungFunctionAssessment"],
        [smaller]: ["lungSurgeryStance", "lungFunctionAssessment"],
        [sabr]: ["lungSurgeryStance"],
      } }),
    single(earlyLungModel, inoperableLung,
      { applies: [lungReview], excludes: [lobectomy, smaller, sabr], unknown: { [radicalCrt]: ["nsclcCrt"], [radicalRt]: ["nsclcCrt"] } })],
);

// CTCL has a systemic PTCL navigation parent. Include contradictory settings to exercise the diagnosis guard itself.
const tclModel = "t-cell-lymphoma-decision";
const tclFirst: Situation = {
  cancer: "peripheral-t-cell-lymphoma", tclSetting: ["untreated-ptcl"], performanceStatus: ["0-1"],
  tclAge: ["61-67"], tclHistology: ["ptcl-nos"], tclTransplant: ["eligible"],
};
const tclLater: Situation = { ...tclFirst, tclSetting: ["relapsed-refractory-ptcl"] };
const tclSkin: Situation = {
  cancer: "mycosis-fungoides", tclAge: ["61-67"], tclSetting: ["ctcl-after-multiple-systemic"], tclSkinStage: ["ib-iva"],
  performanceStatus: ["0-1"], tclBexarotene: ["received"],
};
const tclSkinOptions = ["tcl-bv-skin", "tcl-skin-choice", "tcl-mogamulizumab", "tcl-vorinostat-control", "tcl-vorinostat"];
const tclSystemic = ["tcl-bv-chp", "tcl-chop", "tcl-ro-chop", "tcl-act", "tcl-nlg", "tcl-auto", "tcl-allo",
  "tcl-alisertib", "tcl-azacitidine", "tcl-pralatrexate", "tcl-romidepsin", "tcl-belinostat"];

missing.push(
  ["tcl-first-cd30", "Which untreated peripheral T-cell lymphomas match the brentuximab vedotin plus CHP comparison?",
    single(tclModel, { ...tclFirst, tclCd30: ["positive"] },
      { pair: ["tcl-bv-chp", "tcl-chop", "tcl-echelon-os"], excludes: tclSkinOptions }),
    single(tclModel, tclFirst, { unknown: { "tcl-bv-chp": ["tclCd30"], "tcl-chop": ["tclCd30"] } }),
    single(tclModel, { ...tclFirst, tclCd30: ["negative"] }, { excludes: ["tcl-bv-chp", "tcl-chop"] })],
);
boundaries.push(
  ["tcl-negative-trials", "What argues against adding romidepsin or alemtuzumab to CHOP, or using alisertib at relapse?",
    single(tclModel, tclFirst, { applies: ["tcl-ro-chop", "tcl-act"], excludes: ["tcl-alisertib"],
      against: [["tcl-ro-chop", "tcl-ro-pfs"], ["tcl-ro-chop", "tcl-ro-platelets"], ["tcl-act", "tcl-act-os"], ["tcl-act", "tcl-act-infection"]] }),
    single(tclModel, { ...tclFirst, tclAge: ["18-60"] }, { excludes: ["tcl-act"] }),
    single(tclModel, tclLater, { applies: ["tcl-alisertib"], excludes: ["tcl-ro-chop", "tcl-act", "tcl-azacitidine"],
      against: [["tcl-alisertib", "tcl-lumiere-pfs"], ["tcl-alisertib", "tcl-lumiere-orr"]] }),
    single(tclModel, { ...tclLater, cancer: "angioimmunoblastic-t-cell-lymphoma", tclHistology: ["tfh"] },
      { applies: ["tcl-azacitidine"], against: [["tcl-azacitidine", "tcl-oracle-pfs"]], open: [["tcl-azacitidine", "tcl-oracle-pfs-primary"]] })],
  ["tcl-cutaneous-comparisons", "Which comparisons apply after systemic treatment for CD30-positive mycosis fungoides?",
    single(tclModel, { ...tclSkin, tclCd30: ["positive"] }, { pair: ["tcl-bv-skin", "tcl-skin-choice", "tcl-alcanza-orr4"],
      excludes: tclSystemic, open: [["tcl-bv-skin", "tcl-alcanza-orr4-surrogate"]] }),
    single(tclModel, { ...tclSkin, tclCd30: ["positive"] }, { pair: ["tcl-mogamulizumab", "tcl-vorinostat-control", "tcl-mavoric-pfs"],
      open: [["tcl-mogamulizumab", "tcl-mavoric-pfs-surrogate"]] }),
    single(tclModel, tclSkin, { unknown: { "tcl-bv-skin": ["tclCd30"], "tcl-skin-choice": ["tclCd30"] }, applies: ["tcl-mogamulizumab"] }),
    single(tclModel, { ...tclSkin, tclCd30: ["negative"] }, { excludes: ["tcl-bv-skin", "tcl-skin-choice"] }),
    single(tclModel, { ...tclSkin, cancer: "primary-cutaneous-anaplastic-large-cell-lymphoma", tclCd30: ["positive"], tclSetting: ["ctcl-after-radiation-only"] },
      { applies: ["tcl-bv-skin"], excludes: ["tcl-mogamulizumab", "tcl-vorinostat", ...tclSystemic] })],
  ["tcl-disjoint-uncontrolled", "Which single-arm studies lack a control, and where must systemic and skin lymphoma evidence stay separate?",
    single(tclModel, tclFirst, { applies: ["tcl-nlg"], open: [["tcl-nlg", "tcl-nlg-os-no-control"]] }),
    single(tclModel, tclLater, { applies: ["tcl-pralatrexate", "tcl-romidepsin", "tcl-belinostat"], excludes: tclSkinOptions,
      open: [["tcl-pralatrexate", "tcl-propel-orr-no-control"], ["tcl-romidepsin", "tcl-romidepsin-orr-no-control"], ["tcl-belinostat", "tcl-belief-orr-no-control"]] }),
    single(tclModel, { ...tclSkin, cancer: "sezary-syndrome", tclCd30: ["positive"] }, { applies: ["tcl-vorinostat", "tcl-mogamulizumab"],
      excludes: ["tcl-bv-skin", "tcl-skin-choice", ...tclSystemic], open: [["tcl-vorinostat", "tcl-vorinostat-orr-no-control"]] }),
    single(tclModel, { ...tclSkin, tclSetting: ["ctcl-after-one-systemic"] }, { applies: ["tcl-mogamulizumab"], excludes: ["tcl-vorinostat"] }),
    single(tclModel, { ...tclFirst, tclAge: ["18-60"], tclSetting: ["first-consolidation"] },
      { pair: ["tcl-allo", "tcl-auto", "tcl-aatt-os"], open: [["tcl-allo", "tcl-aatt-harm-selection"]] }),
    ...["cutaneous-t-cell-lymphoma", "mycosis-fungoides", "sezary-syndrome", "extranodal-nk-t-cell-lymphoma"].flatMap(cancer => [
      single(tclModel, { ...tclFirst, cancer, tclCd30: ["positive"] }, { excludes: tclSystemic }),
      single(tclModel, { ...tclLater, cancer }, { excludes: tclSystemic }),
    ]),
    single(tclModel, { ...tclSkin, cancer: "alk-negative-anaplastic-large-cell-lymphoma", tclCd30: ["positive"] }, { excludes: tclSkinOptions }),
    single(tclModel, { ...tclFirst, cancer: "alk-positive-anaplastic-large-cell-lymphoma", tclHistology: ["alk-positive-alcl"] },
      { excludes: ["tcl-nlg", "tcl-ro-chop", "tcl-act"] })],
);

// Adrenocortical carcinoma. The randomised trial after surgery covers lower-risk tumours only, and the later-line
// drugs have single-group evidence.
const accModel = "adrenocortical-carcinoma-decision";
const acc = (...keys: string[]) => keys.map(k => `acc-${k}`);
const accLow = acc("surveillance-low-risk", "mitotane-low-risk");
const accFirst = acc("edp-mitotane", "streptozocin-mitotane", "mitotane-alone");
const accLater = acc("cabozantinib", "pembrolizumab", "gemcitabine-fluoropyrimidine", "nivolumab", "linsitinib");
const accResected: Situation = { cancer: "adrenocortical", accSetting: ["resected"] };

boundaries.push(
  ["acc-low-risk-adjuvant", "A completely removed stage I or II adrenocortical carcinoma with Ki-67 of 10% or less: mitotane or surveillance?",
    single(accModel, { ...accResected, accResectionMargin: ["r0"], accKi67: ["10-or-less"], accStage: ["i-ii"] },
      { applies: accLow, pair: ["acc-surveillance-low-risk", "acc-mitotane-low-risk", "acc-adiuvo-rfs-hr"],
        excludes: [...acc("mitotane-high-risk"), ...accFirst, ...accLater] })],
  ["acc-later-line", "Advanced adrenocortical carcinoma after platinum treatment: what has only single-group evidence?",
    single(accModel, { cancer: "adrenocortical", accSetting: ["previously-treated"], accPriorPlatinum: ["given"] },
      { applies: [...accLater, ...acc("avelumab")], excludes: [...accLow, ...accFirst],
        uncertainty: ["acc-cabozantinib", "acc-no-salvage-comparison"],
        open: [["acc-cabozantinib", "acc-cabo-pfs-4m-no-control"], ["acc-pembrolizumab", "acc-pembro-npr-27w-no-control"]] })],
);
missing.push(
  ["acc-adjuvant-risk-unknown", "After surgery for adrenocortical carcinoma with Ki-67 or the margin still unknown: which adjuvant choices can be judged?",
    single(accModel, { ...accResected, accResectionMargin: ["r0"], accStage: ["i-ii"] },
      { unknown: { "acc-surveillance-low-risk": ["accKi67"], "acc-mitotane-low-risk": ["accKi67"], "acc-mitotane-high-risk": ["accKi67"] },
        excludes: accFirst }),
    single(accModel, { ...accResected, accKi67: ["10-or-less"], accStage: ["i-ii"] },
      { unknown: { "acc-surveillance-low-risk": ["accResectionMargin"], "acc-mitotane-low-risk": ["accResectionMargin"], "acc-mitotane-high-risk": ["accResectionMargin"] } }),
    single(accModel, { ...accResected, accResectionMargin: ["r0"], accKi67: ["over-10"], accStage: ["i-ii"] },
      { applies: acc("mitotane-high-risk"), excludes: accLow, uncertainty: ["acc-mitotane-high-risk", "acc-no-high-risk-adjuvant-rct"],
        open: [["acc-mitotane-high-risk", "acc-terzolo-hr-italy-confounded"]] })],
);
comparisons.push(
  ["acc-first-line", "Advanced adrenocortical carcinoma, first treatment: what did the randomised comparison show, and what did it not?",
    single(accModel, { cancer: "adrenocortical", accSetting: ["advanced-first-line"] },
      { applies: accFirst, excludes: [...accLow, ...accLater],
        pair: ["acc-edp-mitotane", "acc-streptozocin-mitotane", "acc-firmact-pfs-hr"],
        uncertainty: ["acc-mitotane-alone", "acc-no-mitotane-alone-comparison"],
        open: [["acc-edp-mitotane", "acc-firmact-pfs-not-survival"]] })],
);

// Primary CNS lymphoma. The regimen and response determine which consolidation comparisons apply.
const pcnslModel = "pcnsl-treatment-decision";
const pcnslFirst: Situation = { cancer: "primary-cns-lymphoma", pcnslSetting: ["untreated"], pcnslFitness: ["transplant-fit"], pcnslAge: ["18-59"] };
const pcnslAfter: Situation = { ...pcnslFirst, pcnslSetting: ["consolidation"], pcnslInduction: ["matrix"], pcnslResponse: ["partial-or-complete"] };
const pcnslOlder: Situation = { ...pcnslFirst, pcnslAge: ["71-75"], performanceStatus: ["0-1"] };
const pcnslInitialOptions = ["pcnsl-matrix", "pcnsl-triplet", "pcnsl-doublet", "pcnsl-mtx", "pcnsl-r-mbvp"];
const pcnslLaterOptions = ["pcnsl-asct", "pcnsl-r-devic", "pcnsl-other-asct", "pcnsl-wbrt", "pcnsl-precis-asct", "pcnsl-precis-wbrt",
  "pcnsl-alliance-asct", "pcnsl-ea", "pcnsl-low-dose", "pcnsl-omit-wbrt"];
const pcnslOlderOptions = ["pcnsl-mpva", "pcnsl-mtx-tmz"];

boundaries.push(
  ["pcnsl-induction", "Which initial regimens did the trial compare directly, and does adding rituximab help with every combination?",
    single(pcnslModel, pcnslFirst, {
      pair: ["pcnsl-matrix", "pcnsl-doublet", "pcnsl-matrix-doublet"], applies: ["pcnsl-triplet", "pcnsl-r-mbvp", "pcnsl-mtx"],
      excludes: [...pcnslLaterOptions, ...pcnslOlderOptions, "pcnsl-marta", "pcnsl-ibrutinib"],
      against: [["pcnsl-r-mbvp", "pcnsl-hovon-efs"]], open: [["pcnsl-doublet", "pcnsl-cytarabine-cr-surrogate"]],
    }),
    single(pcnslModel, pcnslFirst, { pair: ["pcnsl-matrix", "pcnsl-triplet", "pcnsl-matrix-triplet"] }),
    single(pcnslModel, { ...pcnslFirst, pcnslAge: ["66-70"] }, { unknown: { "pcnsl-matrix": ["performanceStatus"] } })],
  ["pcnsl-consolidation", "Which consolidation data apply after response to MATRix, after stable disease or after a different induction?",
    single(pcnslModel, pcnslAfter, {
      pair: ["pcnsl-asct", "pcnsl-r-devic", "pcnsl-ielsg43-pfs"], applies: ["pcnsl-wbrt"],
      against: [["pcnsl-wbrt", "pcnsl-ielsg32-cognition"], ["pcnsl-asct", "pcnsl-ielsg43-harm"]],
      excludes: [...pcnslInitialOptions, "pcnsl-other-asct", "pcnsl-low-dose", "pcnsl-ea", "pcnsl-ibrutinib"],
    }),
    single(pcnslModel, { ...pcnslAfter, pcnslResponse: ["stable"] }, {
      pair: ["pcnsl-other-asct", "pcnsl-wbrt", "pcnsl-ielsg32-pfs"], excludes: ["pcnsl-asct", "pcnsl-r-devic"],
    }),
    single(pcnslModel, { ...pcnslAfter, pcnslInduction: ["r-mbvp-r-ara-c"] }, {
      applies: ["pcnsl-precis-asct", "pcnsl-precis-wbrt"], against: [["pcnsl-precis-wbrt", "pcnsl-precis-cognition"]],
      excludes: ["pcnsl-low-dose", "pcnsl-asct"],
    }),
    single(pcnslModel, { ...pcnslAfter, pcnslInduction: ["r-mpv"] }, {
      applies: ["pcnsl-low-dose"], against: [["pcnsl-low-dose", "pcnsl-rtog-os"]], excludes: ["pcnsl-precis-wbrt", "pcnsl-wbrt"],
    }),
    single(pcnslModel, { ...pcnslAfter, pcnslInduction: ["mtr-ara-c"] }, {
      pair: ["pcnsl-alliance-asct", "pcnsl-ea", "pcnsl-alliance-pfs"], against: [["pcnsl-alliance-asct", "pcnsl-alliance-landmark"]],
    }),
    single(pcnslModel, { ...pcnslAfter, pcnslInduction: ["mtx-with-or-without-ifosfamide"] }, {
      applies: ["pcnsl-omit-wbrt"], open: [["pcnsl-omit-wbrt", "pcnsl-g-final-os-noninferiority"]],
    })],
  ["pcnsl-older", "Does transplant fitness change which evidence applies to an older adult?",
    single(pcnslModel, { ...pcnslOlder, pcnslFitness: ["methotrexate-without-transplant"] }, {
      applies: pcnslOlderOptions, excludes: [...pcnslInitialOptions, ...pcnslLaterOptions, "pcnsl-marta", "pcnsl-ibrutinib"],
      open: [["pcnsl-mpva", "pcnsl-anocef-pfs-surrogate"]],
    }),
    single(pcnslModel, pcnslOlder, { applies: ["pcnsl-marta"], excludes: [...pcnslOlderOptions, ...pcnslInitialOptions],
      open: [["pcnsl-marta", "pcnsl-marta-pfs-no-control"]], against: [["pcnsl-marta", "pcnsl-marta-deaths"]] }),
    single(pcnslModel, { ...pcnslOlder, pcnslFitness: ["unfit-for-methotrexate"] }, { excludes: [...pcnslOlderOptions, "pcnsl-marta"] })],
  ["pcnsl-relapse", "After relapse, can the uncontrolled ibrutinib study establish comparative benefit?",
    single(pcnslModel, { cancer: "primary-cns-lymphoma", pcnslSetting: ["relapsed-refractory"], pcnslAge: ["61-64"] }, {
      applies: ["pcnsl-ibrutinib"], excludes: [...pcnslInitialOptions, ...pcnslLaterOptions, ...pcnslOlderOptions, "pcnsl-marta"],
      open: [["pcnsl-ibrutinib", "pcnsl-iloc-cr-no-control"]], against: [["pcnsl-ibrutinib", "pcnsl-iloc-infection"]],
    })],
);

// Kaposi sarcoma. Four different diseases in one name: AIDS-related, after a transplant, classic and endemic. Each
// keeps its own evidence, and single-group results stay labelled as such.
const ksModel = "kaposi-sarcoma-decision";
const ks = (...keys: string[]) => keys.map(k => `ks-${k}`);
const ksOption = (key: string) => `ks-${key}`;
const kaposi: Situation = { cancer: "kaposi-sarcoma" };
const ksHiv: Situation = { ...kaposi, ksType: ["hiv-associated"] };
const ksT1: Situation = { ...ksHiv, ksStage: ["t1"] };
const ksTransplant: Situation = { ...kaposi, ksType: ["transplant-related"] };
const ksClassic: Situation = { ...kaposi, ksType: ["classic"] };
const ksArtLimited = ks("art-alone", "art-immediate-etoposide");
const ksArtChemo = ks("art-pld", "art-paclitaxel", "art-liposomal-daunorubicin");
const ksArtAdvancedOnly = ks("art-bleomycin-vincristine", "art-oral-etoposide");
const ksGraftOptions = ks("immunosuppression-reduction", "sirolimus-switch");
const ksCheckpoints = ks("pembrolizumab", "nivolumab-ipilimumab");
const ksNonHiv = [...ks("local-therapy", "classic-pld", "classic-paclitaxel"), ...ksCheckpoints];

boundaries.push(
  ["ks-hiv-stage", "AIDS-related Kaposi sarcoma: when is HIV treatment alone the question, and when is chemotherapy?",
    single(ksModel, { ...ksHiv, ksStage: ["t0"], ksArt: ["starting"] },
      { applies: ksArtLimited, excludes: [...ksArtChemo, ...ksArtAdvancedOnly, ...ksGraftOptions, ...ksNonHiv, ksOption("pomalidomide")],
        pair: ["ks-art-alone", "ks-art-immediate-etoposide", "ks-a5264-response"],
        open: [["ks-art-alone", "ks-a5264-response-surrogate"]] }),
    single(ksModel, ksT1,
      { applies: [...ksArtChemo, ...ksArtAdvancedOnly], excludes: [...ksArtLimited, ...ksGraftOptions, ...ksNonHiv],
        unknown: { "ks-pomalidomide": ["ksArt"] }, pair: ["ks-art-pld", "ks-art-paclitaxel", "ks-cianfrocca-orr"] }),
    single(ksModel, { ...ksHiv, ksStage: ["t0"], ksArt: ["persisting-or-progressing"] },
      { applies: [...ksArtChemo, ksOption("pomalidomide")], excludes: [...ksArtLimited, ...ksArtAdvancedOnly, ...ksNonHiv] })],
  ["ks-transplant", "Kaposi sarcoma after an organ transplant: what changes, and what must not be offered?",
    single(ksModel, { ...ksTransplant, ksGraft: ["kidney"] },
      { applies: ksGraftOptions, excludes: [...ksArtLimited, ...ksArtChemo, ...ksArtAdvancedOnly, ...ksNonHiv, ksOption("pomalidomide")],
        uncertainty: ["ks-sirolimus-switch", "ks-no-transplant-rct"],
        open: [["ks-sirolimus-switch", "ks-stallone-remission-no-control"]] }),
    single(ksModel, { ...ksTransplant, ksGraft: ["liver"] },
      { applies: ks("immunosuppression-reduction"), excludes: [...ks("sirolimus-switch"), ...ksCheckpoints] })],
);
comparisons.push(
  ["ks-a5263", "Advanced AIDS-related Kaposi sarcoma where resources are limited: what was compared with paclitaxel?",
    single(ksModel, ksT1, { pair: ["ks-art-paclitaxel", "ks-art-bleomycin-vincristine", "ks-a5263-bv-pfs"],
      open: [["ks-art-paclitaxel", "ks-a5263-bv-pfs-surrogate"]] }),
    single(ksModel, ksT1, { pair: ["ks-art-paclitaxel", "ks-art-oral-etoposide", "ks-a5263-etop-pfs"],
      open: [["ks-art-paclitaxel", "ks-a5263-etop-pfs-surrogate"]] }),
    single(ksModel, ksT1, { pair: ["ks-art-pld", "ks-art-bleomycin-vincristine", "ks-stewart-orr"] })],
  ["ks-immune-drugs", "Classic or endemic Kaposi sarcoma: what has only single-group evidence?",
    single(ksModel, { ...ksClassic, ksExtent: ["extensive"], ksPriorSystemic: ["given"] },
      { applies: [...ks("pomalidomide", "classic-pld", "classic-paclitaxel"), ...ksCheckpoints],
        excludes: [...ksArtLimited, ...ksArtChemo, ...ksArtAdvancedOnly, ...ksGraftOptions, ...ks("local-therapy")],
        uncertainty: ["ks-pembrolizumab", "ks-no-immune-drug-rct"],
        open: [["ks-pomalidomide", "ks-pom-orr-no-control"], ["ks-pembrolizumab", "ks-delyon-orr-no-control"], ["ks-nivolumab-ipilimumab", "ks-zer-orr-no-control"]] }),
    single(ksModel, { ...kaposi, ksType: ["endemic"], ksExtent: ["extensive"] },
      { applies: ks("pomalidomide", "pembrolizumab"), excludes: ks("nivolumab-ipilimumab", "sirolimus-switch") }),
    single(ksModel, { ...ksClassic, ksExtent: ["localised"] },
      { applies: ks("local-therapy"), excludes: ks("classic-pld", "classic-paclitaxel", "pembrolizumab"),
        unknown: { "ks-nivolumab-ipilimumab": ["ksPriorSystemic"] } })],
);
missing.push(
  ["ks-type-unknown", "Kaposi sarcoma with the type, stage or organ not recorded: which choices can be judged?",
    single(ksModel, kaposi,
      { unknown: {
        "ks-art-alone": ["ksType", "ksStage", "ksArt"], "ks-art-pld": ["ksType", "ksStage", "ksArt"],
        "ks-art-bleomycin-vincristine": ["ksType", "ksStage"], "ks-immunosuppression-reduction": ["ksType"],
        "ks-sirolimus-switch": ["ksType", "ksGraft"], "ks-pembrolizumab": ["ksType", "ksExtent"],
        "ks-nivolumab-ipilimumab": ["ksType", "ksPriorSystemic"],
      } }),
    single(ksModel, ksHiv,
      { unknown: { "ks-art-alone": ["ksStage", "ksArt"], "ks-art-paclitaxel": ["ksStage", "ksArt"] },
        excludes: [...ksCheckpoints, ...ksGraftOptions] })],
);

const tetModel = "thymic-tumours-decision";
const tetFirst: Situation = { cancer: "thymic-epithelial", thymicSetting: ["advanced-first-line"] };
const tetLater: Situation = { cancer: "thymic-epithelial", thymicSetting: ["after-cisplatin"], thymicCheckpointHistory: ["neither"] };

boundaries.push(
  ["tet-pathology", "How does thymic tumour histology change the first chemotherapy studies and the use of postoperative evidence?",
    single(tetModel, { ...tetFirst, thymicHistology: ["thymoma"] },
      { applies: ["tet-cap", "tet-adoc", "tet-doublet-t"], excludes: ["tet-doublet-c", "tet-pembrolizumab", "tet-port"],
        open: [["tet-cap", "tet-cap-response-no-control"], ["tet-adoc", "tet-adoc-response-no-control"]] }),
    single(tetModel, { ...tetFirst, thymicHistology: ["thymic-carcinoma"] },
      { applies: ["tet-doublet-c"], excludes: ["tet-cap", "tet-adoc", "tet-doublet-t", "tet-lenvatinib"],
        open: [["tet-doublet-c", "tet-lemma-c-response-histology"]] }),
    single(tetModel, { ...tetFirst, thymicSetting: ["resected-ii-iii"], thymicHistology: ["thymoma"] },
      { applies: ["tet-port"], excludes: ["tet-cap"], open: [["tet-port", "tet-port-os-selection"]] }),
    single(tetModel, { ...tetFirst, thymicSetting: ["resected-ii-iii"], thymicHistology: ["thymic-carcinoma"] },
      { excludes: ["tet-port", "tet-doublet-c"] })],
  ["tet-checkpoint-safety", "In thymoma, does the warning remain visible even with active autoimmune disease?",
    single(tetModel, { ...tetLater, thymicHistology: ["thymoma"], thymicOctreotideScan: ["positive"], thymicCheckpointHistory: ["autoimmune-history"], immuneHistory: ["active-autoimmune-disease"] },
      { applies: ["tet-checkpoint-warning", "tet-octreotide", "tet-everolimus-t"],
        excludes: ["tet-pembrolizumab", "tet-sunitinib-c", "tet-lenvatinib"],
        against: [["tet-checkpoint-warning", "tet-cho-t-immune"], ["tet-checkpoint-warning", "tet-immune-overlap"]],
        open: [["tet-checkpoint-warning", "tet-cho-t-immune-no-control"]] }),
    single(tetModel, { ...tetLater, thymicHistology: ["thymoma"], thymicOctreotideScan: ["negative"] },
      { applies: ["tet-checkpoint-warning"], excludes: ["tet-pembrolizumab", "tet-octreotide"],
        against: [["tet-sunitinib-t", "tet-thomas-t-response"]] })],
);
missing.push(
  ["tet-missing-histology", "After platinum, can any drug be matched without the thymic tumour type?",
    single(tetModel, { ...tetLater, thymicOctreotideScan: ["positive"] },
      { unknown: {
        "tet-lenvatinib": ["thymicHistology"], "tet-pembrolizumab": ["thymicHistology"],
        "tet-sunitinib-t": ["thymicHistology"], "tet-sunitinib-c": ["thymicHistology"],
        "tet-everolimus-t": ["thymicHistology"], "tet-everolimus-c": ["thymicHistology"],
        "tet-octreotide": ["thymicHistology"], "tet-checkpoint-warning": ["thymicHistology"],
      }, excludes: ["tet-port", "tet-cap", "tet-adoc", "tet-doublet-c", "tet-doublet-t"] })],
);
sequencing.push(
  ["tet-carcinoma-after-platinum", "Which studies apply to thymic carcinoma after platinum, and how certain are they?",
    single(tetModel, { ...tetLater, thymicHistology: ["thymic-carcinoma"] },
      { applies: ["tet-lenvatinib", "tet-sunitinib-c", "tet-everolimus-c", "tet-pembrolizumab"],
        excludes: ["tet-cap", "tet-doublet-c", "tet-octreotide", "tet-checkpoint-warning", "tet-everolimus-t", "tet-sunitinib-t"],
        open: [["tet-lenvatinib", "tet-remora-response-no-control"], ["tet-sunitinib-c", "tet-thomas-c-response-no-control"],
          ["tet-everolimus-c", "tet-zucali-c-pfs-no-control"], ["tet-pembrolizumab", "tet-giaccone-response-no-control"]],
        against: [["tet-pembrolizumab", "tet-giaccone-heart"], ["tet-pembrolizumab", "tet-cho-c-immune"], ["tet-everolimus-c", "tet-zucali-pneumonitis"]] }),
    single(tetModel, { ...tetLater, thymicSetting: ["after-other-platinum"], thymicHistology: ["thymic-carcinoma"], thymicCheckpointHistory: ["autoimmune-history"], immuneHistory: ["active-autoimmune-disease"] },
      { applies: ["tet-lenvatinib", "tet-sunitinib-c"], excludes: ["tet-everolimus-c", "tet-pembrolizumab"] })],
);

const vulModel = "vulvar-cancer-decision";
const vulSquamous: Situation = { cancer: "vulvar", vulvarHistology: ["squamous"] };
const vulEarly: Situation = { ...vulSquamous, vulvarSetting: ["early-groin-staging"], vulvarEarlyTumour: ["unifocal-under-4cm-nodes-clear"] };
const vulSpread: Situation = { ...vulSquamous, vulvarSetting: ["recurrent-or-metastatic"] };
const vulChemoradiation = ["vul-cisplatin-chemoradiation", "vul-split-course", "vul-gemcitabine-chemoradiation"];
const vulGroin = ["vul-sentinel", "vul-groin-radiotherapy", "vul-groin-dissection", "vul-macro-radiotherapy-warning"];

boundaries.push(
  ["vul-sentinel-deposit-size", "How does the size of a sentinel node deposit change groin treatment for early vulvar cancer?",
    single(vulModel, { ...vulEarly, vulvarSentinelNode: ["micrometastasis"] },
      { applies: ["vul-groin-radiotherapy"],
        excludes: ["vul-sentinel", "vul-groin-dissection", "vul-macro-radiotherapy-warning", "vul-adjuvant-radiotherapy"],
        open: [["vul-groin-radiotherapy", "vul-v2-micro-no-control"]] }),
    single(vulModel, { ...vulEarly, vulvarSentinelNode: ["macrometastasis"] },
      { applies: ["vul-groin-dissection", "vul-macro-radiotherapy-warning"],
        excludes: ["vul-sentinel", "vul-groin-radiotherapy"],
        against: [["vul-macro-radiotherapy-warning", "vul-v2-macro"]],
        open: [["vul-macro-radiotherapy-warning", "vul-v2-macro-selection"]] })],
  ["vul-advanced-or-positive-nodes", "What differs between a vulvar tumour too advanced to remove and positive groin nodes after surgery?",
    single(vulModel, { ...vulSquamous, vulvarSetting: ["locally-advanced-unresectable"] },
      { applies: vulChemoradiation, excludes: ["vul-adjuvant-radiotherapy", "vul-pembrolizumab", ...vulGroin],
        open: [["vul-cisplatin-chemoradiation", "vul-gog205-ccr-no-control"], ["vul-gemcitabine-chemoradiation", "vul-gog279-pcr-no-control"]],
        against: [["vul-cisplatin-chemoradiation", "vul-gog205-stopped"]] }),
    single(vulModel, { ...vulSquamous, vulvarSetting: ["node-positive-after-groin-surgery"] },
      { applies: ["vul-adjuvant-radiotherapy"], excludes: [...vulChemoradiation, ...vulGroin],
        against: [["vul-adjuvant-radiotherapy", "vul-gog37-six-year"]],
        open: [["vul-adjuvant-radiotherapy", "vul-ago-pfs-selection"]] })],
);
missing.push(
  ["vul-sentinel-result-unknown", "Can groin treatment be chosen for early vulvar cancer without the sentinel node result?",
    single(vulModel, vulEarly,
      { unknown: {
        "vul-sentinel": ["vulvarSentinelNode"], "vul-groin-radiotherapy": ["vulvarSentinelNode"],
        "vul-groin-dissection": ["vulvarSentinelNode"], "vul-macro-radiotherapy-warning": ["vulvarSentinelNode"],
      }, excludes: ["vul-adjuvant-radiotherapy", "vul-pembrolizumab", ...vulChemoradiation] })],
);
sequencing.push(
  ["vul-returning-by-prior-treatment", "Which drug studies apply to returning vulvar cancer before and after earlier drug treatment?",
    single(vulModel, { ...vulSpread, vulvarPriorDrugTreatment: ["previous-drug-treatment"] },
      { applies: ["vul-pembrolizumab", "vul-nivolumab", "vul-paclitaxel"],
        excludes: ["vul-cisplatin-vinorelbine", "vul-adjuvant-radiotherapy", ...vulChemoradiation],
        open: [["vul-pembrolizumab", "vul-kn158-orr-no-control"], ["vul-nivolumab", "vul-cm358-orr-no-control"]],
        against: [["vul-pembrolizumab", "vul-kn158-toxicity"], ["vul-paclitaxel", "vul-paclitaxel-neutropenia"]] }),
    single(vulModel, { ...vulSpread, vulvarPriorDrugTreatment: ["none"] },
      { applies: ["vul-cisplatin-vinorelbine", "vul-nivolumab"], excludes: ["vul-pembrolizumab", ...vulChemoradiation],
        open: [["vul-cisplatin-vinorelbine", "vul-cormio-response-no-control"]] })],
);

const penileModel = "penile-cancer-decision";
const penile: Situation = { cancer: "penile", penileHistology: ["squamous"] };
const penileSpread: Situation = { ...penile, penileSetting: ["metastatic"] };
boundaries.push(
  ["pscc-primary-depth", "How does invasion beyond the glans affect the operation for penile squamous cell cancer?",
    single(penileModel, { ...penile, penileSetting: ["superficial"] },
      { applies: ["pscc-local-therapy"], excludes: ["pscc-glansectomy", "pscc-penectomy"],
        open: [["pscc-local-therapy", "pscc-local-no-control"]] }),
    single(penileModel, { ...penile, penileSetting: ["invasive-glans"] },
      { applies: ["pscc-glansectomy"], excludes: ["pscc-local-therapy", "pscc-penectomy"] }),
    single(penileModel, { ...penile, penileSetting: ["extensive"] },
      { applies: ["pscc-penectomy"], excludes: ["pscc-glansectomy", "pscc-local-therapy"],
        against: [["pscc-penectomy", "pscc-function"]] })],
  ["pscc-groin-burden", "How do clinically clear high-risk groins differ from mobile or fixed positive nodes?",
    single(penileModel, { ...penile, penileSetting: ["cn0-high"] },
      { applies: ["pscc-dsnb", "pscc-modified-ilnd"], excludes: ["pscc-surveillance", "pscc-ilnd", "pscc-neoadjuvant-tip"],
        open: [["pscc-dsnb", "pscc-missed-no-control"]] }),
    single(penileModel, { ...penile, penileSetting: ["mobile"] },
      { applies: ["pscc-ilnd"], excludes: ["pscc-dsnb", "pscc-neoadjuvant-tip"] }),
    single(penileModel, { ...penile, penileSetting: ["fixed-or-pelvic"] },
      { applies: ["pscc-neoadjuvant-tip"], excludes: ["pscc-ilnd", "pscc-metastatic-tip", "pscc-dsnb"],
        open: [["pscc-neoadjuvant-tip", "pscc-tip-response-no-control"]], against: [["pscc-neoadjuvant-tip", "pscc-tip-toxicity"]] })],
);
missing.push(
  ["pscc-after-platinum-marker", "What remains uncertain after platinum if the tumour test results are missing?",
    single(penileModel, { ...penileSpread, penilePrior: ["platinum"] },
      { applies: ["pscc-research"], excludes: ["pscc-hercules", "pscc-pf"],
        unknown: { "pscc-pembro-msi": ["penileMarker"], "pscc-pembro-tmb": ["penileMarker"] } })],
);
sequencing.push(
  ["pscc-advanced-lines", "Which advanced penile cancer studies apply before and after platinum or checkpoint treatment?",
    single(penileModel, { ...penileSpread, penilePrior: ["none"] },
      { applies: ["pscc-hercules", "pscc-pf", "pscc-metastatic-tip"], excludes: ["pscc-neoadjuvant-tip", "pscc-pembro-msi"],
        open: [["pscc-hercules", "pscc-hercules-response-no-control"]], against: [["pscc-hercules", "pscc-hercules-toxicity"]] }),
    single(penileModel, { ...penileSpread, penilePrior: ["platinum"], penileMarker: ["msi-high-or-dmmr"] },
      { applies: ["pscc-pembro-msi", "pscc-orpheus", "pscc-pericles"], excludes: ["pscc-pembro-tmb", "pscc-hercules", "pscc-pf"],
        open: [["pscc-pembro-msi", "pscc-basket-no-control"]] }),
    single(penileModel, { ...penileSpread, penilePrior: ["platinum-and-checkpoint"], penileMarker: ["msi-high-or-dmmr"] },
      { applies: ["pscc-research"], excludes: ["pscc-orpheus", "pscc-pericles", "pscc-pembro-msi", "pscc-hercules"] })],
);

const gtnModel = "gtn-treatment-decision";
const gtnFirst: Situation = { cancer: "gestational-trophoblastic", gtnCourse: ["untreated"] };
const gtnLow: Situation = { ...gtnFirst, gtnSetting: ["low"] };
const gtnHigh: Situation = { ...gtnFirst, gtnSetting: ["high"] };
const psttLocal: Situation = { ...gtnFirst, gtnSetting: ["pstt-local"] };
boundaries.push(
  ["gtn-risk", "How does initial GTN risk change the choice of single drugs, combination therapy or induction?",
    single(gtnModel, gtnLow, { applies: ["gtn-mtx-folinic", "gtn-weekly-mtx", "gtn-dactinomycin", "gtn-schedule-comparison"],
      excludes: ["gtn-ema-co", "gtn-upfront-review"], against: [["gtn-weekly-mtx", "gtn-weekly"]] }),
    single(gtnModel, { ...gtnFirst, gtnSetting: ["upper-low"] }, { applies: ["gtn-dactinomycin"], excludes: ["gtn-schedule-comparison"] }),
    single(gtnModel, { ...gtnFirst, gtnSetting: ["adverse"] }, { applies: ["gtn-upfront-review"], excludes: ["gtn-mtx-folinic", "gtn-dactinomycin"],
      open: [["gtn-upfront-review", "gtn-resistance-no-control"]] }),
    single(gtnModel, gtnHigh, { applies: ["gtn-ema-co"], excludes: ["gtn-ep-induction"], open: [["gtn-ema-co", "gtn-bower-no-control"]] }),
    single(gtnModel, { ...gtnFirst, gtnSetting: ["induction"] }, { applies: ["gtn-ep-induction"], excludes: ["gtn-ema-co"],
      open: [["gtn-ep-induction", "gtn-early-no-control"]] })],
);
sequencing.push(
  ["gtn-switch", "When can the team switch single drugs after resistance and when might it escalate?",
    single(gtnModel, { ...gtnLow, gtnCourse: ["switch-from-mtx"] }, { applies: ["gtn-switch-act", "gtn-avelumab"],
      excludes: ["gtn-switch-mtx", "gtn-escalation"], open: [["gtn-avelumab", "gtn-trophimmun-no-control"]],
      against: [["gtn-avelumab", "gtn-avelumab-limit"]] }),
    single(gtnModel, { ...gtnLow, gtnCourse: ["switch-from-act"] }, { applies: ["gtn-switch-mtx"], excludes: ["gtn-switch-act", "gtn-avelumab"] }),
    single(gtnModel, { ...gtnLow, gtnCourse: ["primary-mtx"] }, { applies: ["gtn-primary-ema-co"], excludes: ["gtn-switch-act"],
      open: [["gtn-primary-ema-co", "gtn-primary-no-control"]] }),
    single(gtnModel, { ...gtnLow, gtnCourse: ["escalate"] }, { applies: ["gtn-escalation"], excludes: ["gtn-switch-act", "gtn-switch-mtx"] })],
  ["gtn-salvage", "Which studies apply after EMA-CO and which after platinum salvage?",
    single(gtnModel, { ...gtnHigh, gtnCourse: ["after-ema-co"] }, { applies: ["gtn-ep-ema"], excludes: ["gtn-ema-co", "gtn-pembrolizumab", "gtn-avelumab"],
      open: [["gtn-ep-ema", "gtn-salvage-no-control"]] }),
    single(gtnModel, { ...gtnHigh, gtnCourse: ["after-platinum"] }, { applies: ["gtn-pembrolizumab"], excludes: ["gtn-ep-ema", "gtn-avelumab"],
      open: [["gtn-pembrolizumab", "gtn-pembro-no-control"]] })],
);
missing.push(
  ["gtn-pstt-interval", "What can a team discuss for PSTT or ETT before it knows the interval since pregnancy?",
    single(gtnModel, psttLocal, { applies: ["gtn-hysterectomy"], excludes: ["gtn-ema-co", "gtn-dactinomycin"], unknown: { "gtn-interval-review": ["gtnInterval"] } }),
    single(gtnModel, { ...psttLocal, gtnInterval: ["long"] }, { applies: ["gtn-hysterectomy", "gtn-interval-review"],
      open: [["gtn-interval-review", "gtn-interval-no-control"]] }),
    single(gtnModel, { ...gtnFirst, gtnSetting: ["pstt-spread"] }, { applies: ["gtn-advanced-pstt"], excludes: ["gtn-hysterectomy", "gtn-ema-co"] })],
);

const sgModel = "salivary-gland-decision";
const sgCase = (setting: NonNullable<Situation["salivarySetting"]>[number]): Situation =>
  ({ cancer: "salivary-gland", salivarySetting: [setting] });
const ductCase: Situation = { ...sgCase("duct"), salivaryAr: ["positive"], salivaryHer2: ["amplified"] };
boundaries.push(
  ["sgc-local", "How do the operation, margins and histology affect the discussion of radiation?",
    single(sgModel, sgCase("resectable"), { applies: ["sgc-surgery"], excludes: ["sgc-port", "sgc-cab"] }),
    single(sgModel, sgCase("high-risk"), { applies: ["sgc-port"], excludes: ["sgc-close", "sgc-doc"],
      uncertainty: ["sgc-port", "sgc-rtog"], open: [["sgc-port", "sgc-local-no-control"], ["sgc-port", "sgc-chemo-trial"]] }),
    single(sgModel, sgCase("close"), { applies: ["sgc-close"], excludes: ["sgc-port", "sgc-acc-port"] }),
    single(sgModel, sgCase("resected-acc"), { applies: ["sgc-acc-port"], excludes: ["sgc-watch", "sgc-len"] })],
  ["sgc-acc", "When does evidence for axitinib versus observation apply to adenoid cystic carcinoma?",
    single(sgModel, sgCase("acc-lung"), { applies: ["sgc-watch"], excludes: ["sgc-len", "sgc-axi", "sgc-comparison"] }),
    single(sgModel, sgCase("acc-symptoms"), { applies: ["sgc-len", "sgc-axi"], excludes: ["sgc-watch", "sgc-comparison"],
      open: [["sgc-len", "sgc-len-no-control"], ["sgc-axi", "sgc-axi-toxicity"]] }),
    single(sgModel, sgCase("acc-progressive"), { applies: ["sgc-comparison", "sgc-axi"], excludes: ["sgc-watch", "sgc-cab"],
      open: [["sgc-comparison", "sgc-kang-surrogate"]] })],
);
missing.push(
  ["sgc-fusion", "Can secretory histology alone establish a match to a TRK inhibitor?",
    single(sgModel, sgCase("secretory"), { applies: ["sgc-testing"], unknown: { "sgc-laro": ["salivaryNtrk"], "sgc-entre": ["salivaryNtrk"] } }),
    single(sgModel, { ...sgCase("secretory"), salivaryNtrk: ["fusion"] }, { applies: ["sgc-laro", "sgc-entre"],
      open: [["sgc-entre", "sgc-entre-no-control"]] }),
    single(sgModel, { ...sgCase("secretory"), salivaryNtrk: ["absent"] }, { excludes: ["sgc-laro", "sgc-entre"] })],
);
sequencing.push(
  ["sgc-duct", "Which findings change the discussion for dual-positive salivary duct carcinoma?",
    single(sgModel, { ...ductCase, salivaryPrior: ["no-alternative"] }, { applies: ["sgc-cab", "sgc-enza", "sgc-doc", "sgc-tdm"],
      excludes: ["sgc-dxd"], open: [["sgc-cab", "sgc-cab-comparison"], ["sgc-tdm", "sgc-tdm-no-control"]] }),
    single(sgModel, { ...ductCase, salivaryHer2: ["both"], salivaryPrior: ["other"] }, { applies: ["sgc-doc"], excludes: ["sgc-dxd"] }),
    single(sgModel, { ...ductCase, salivaryAr: ["negative"], salivaryHer2: ["ihc"], salivaryPrior: ["no-alternative"] },
      { applies: ["sgc-dxd"], excludes: ["sgc-cab", "sgc-enza", "sgc-tdm"], against: [["sgc-dxd", "sgc-lung"]] })],
);

const nmModel = "nmibc-treatment-decision";
const nmCase = (risk: NonNullable<Situation["nmibcRisk"]>[number],
  bcg: NonNullable<Situation["nmibcBcgStatus"]>[number] = "naive"): Situation =>
  ({ cancer: "non-muscle-invasive-bladder-cancer", nmibcRisk: [risk], nmibcBcgStatus: [bcg] });
const nmCis = nmCase("high", "unresponsive-cis");
boundaries.push(
  ["nmibc-resection", "After TURBT, when is a single immediate dose appropriate and when is a course discussed?",
    single(nmModel, { ...nmCase("low"), nmibcInstillation: ["safe"] }, { applies: ["nmibc-resection", "nmibc-gem", "nmibc-mmc"],
      excludes: ["nmibc-course-gem", "nmibc-short"] }),
    single(nmModel, { ...nmCase("low"), nmibcInstillation: ["avoid"] }, { applies: ["nmibc-resection"], excludes: ["nmibc-gem", "nmibc-mmc"] }),
    single(nmModel, nmCase("intermediate"), { applies: ["nmibc-resection", "nmibc-course-gem", "nmibc-course-mmc", "nmibc-short"],
      excludes: ["nmibc-long", "nmibc-potomac"] })],
  ["nmibc-first", "What changes with high-risk disease before any BCG?",
    single(nmModel, nmCase("high"), { applies: ["nmibc-long", "nmibc-potomac", "nmibc-crest"], excludes: ["nmibc-pembro", "nmibc-short"],
      against: [["nmibc-potomac", "nmibc-toxicity"]], open: [["nmibc-long", "nmibc-duration-subgroup"]] }),
    single(nmModel, nmCase("high", "other"), { excludes: ["nmibc-long", "nmibc-crest", "nmibc-pembro"] })],
  ["nmibc-cis", "After adequate BCG, how do carcinoma in situ and the decision about cystectomy affect the evidence?",
    single(nmModel, nmCis, { applies: ["nmibc-standard"], unknown: { "nmibc-pembro": ["nmibcSurgery"] } }),
    single(nmModel, { ...nmCis, nmibcSurgery: ["declined"] }, {
      applies: ["nmibc-standard", "nmibc-pembro", "nmibc-nado", "nmibc-quilt", "nmibc-device", "nmibc-bond", "nmibc-sequential"],
      excludes: ["nmibc-long", "nmibc-potomac"], open: [["nmibc-pembro", "nmibc-pembro-no-control"], ["nmibc-device", "p14-gu-sun-c2-cr-no-control"]],
    }),
    single(nmModel, { ...nmCase("high", "unresponsive-papillary"), nmibcSurgery: ["unfit"] }, {
      applies: ["nmibc-sequential"], excludes: ["nmibc-pembro", "nmibc-nado", "nmibc-device", "nmibc-bond"],
    })],
  ["nmibc-adverse", "Does persistent high-grade T1 or an aggressive variant prompt early cystectomy review?",
    single(nmModel, nmCase("very-high"), { applies: ["nmibc-resection", "nmibc-early"], excludes: ["nmibc-long", "nmibc-potomac", "nmibc-gem"] }),
    single(nmModel, nmCase("high"), { applies: ["nmibc-long"], excludes: ["nmibc-early"] })],
);

const cupModel = "cup-treatment-decision";
const cupCase = (pattern: NonNullable<Situation["cupPattern"]>[number]): Situation =>
  ({ cancer: "cancer-of-unknown-primary", cupPattern: [pattern] });
const cupFirst: Situation = { ...cupCase("non-squamous"), cupCourse: ["first"] };
const cupLater: Situation = { ...cupFirst, cupCourse: ["progression-no-alternative"], cupChemotherapy: ["yes"] };
boundaries.push(
  ["cup-pattern", "Which patterns need a specialist pathway before considering empirical CUP treatment?",
    single(cupModel, cupCase("axillary"), { applies: ["cup-breast"], excludes: ["cup-pc", "cup-ovary", "cup-guided"] }),
    single(cupModel, cupCase("midline"), { applies: ["cup-midline"], excludes: ["cup-nec", "cup-pc"] }),
    single(cupModel, cupCase("nec"), { applies: ["cup-nec"], excludes: ["cup-net", "cup-gc", "cup-guided"] }),
    single(cupModel, cupCase("net"), { applies: ["cup-net"], excludes: ["cup-nec"] })],
  ["cup-induction", "When does the randomised CUPISCO comparison apply?",
    single(cupModel, cupFirst, { applies: ["cup-profiling", "cup-pc", "cup-gc", "cup-classifier"], excludes: ["cup-guided"],
      against: [["cup-classifier", "cup-hayashi"], ["cup-classifier", "cup-gefcapi"]] }),
    single(cupModel, { ...cupFirst, cupCourse: ["controlled"], cupMarker: ["protocol"] }, {
      applies: ["cup-guided", "cup-protocol"], excludes: ["cup-pc", "cup-nivo"],
      against: [["cup-guided", "cup-survival"], ["cup-guided", "cup-toxicity"]], open: [["cup-guided", "cup-primary-selection"]] }),
    single(cupModel, { ...cupCase("other-unfavourable"), cupCourse: ["controlled"] }, { excludes: ["cup-guided", "cup-protocol"] })],
  ["cup-immunotherapy", "How do prior chemotherapy and the current US tumour mutational burden threshold affect discussion?",
    single(cupModel, { ...cupLater, cupMarker: ["tmb-study"] }, { applies: ["cup-nivo"], excludes: ["cup-guided", "cup-tmb"],
      open: [["cup-nivo", "cup-nivo-no-control"]] }),
    single(cupModel, { ...cupLater, cupMarker: ["tmb-high"], cupChemotherapy: ["no"] }, { applies: ["cup-tmb"], excludes: ["cup-nivo", "cup-msi"] }),
    single(cupModel, { ...cupLater, cupMarker: ["msi"] }, { applies: ["cup-msi"], excludes: ["cup-tmb", "cup-guided"] })],
  ["cup-match", "Which labelled options require prior treatment as well as no satisfactory alternative?",
    single(cupModel, { ...cupLater, cupMarker: ["ntrk"], cupCourse: ["progression"] }, { applies: ["cup-laro", "cup-entre"], excludes: ["cup-ret"] }),
    single(cupModel, { ...cupLater, cupMarker: ["her2"], cupCourse: ["no-alternative"] }, { excludes: ["cup-her2"] }),
    single(cupModel, { ...cupLater, cupMarker: ["her2"], cupCourse: ["prior-no-alternative"] }, {
      applies: ["cup-her2"], against: [["cup-her2", "cup-lung"]], excludes: ["cup-braf"] }),
    single(cupModel, cupLater, { unknown: { "cup-braf": ["cupMarker"], "cup-ret": ["cupMarker"] } })],
);

const nblModel = "neuroblastoma-treatment-decision";
const nblCase = (setting: NonNullable<Situation["nblSetting"]>[number], phase?: NonNullable<Situation["nblPhase"]>[number]): Situation =>
  ({ cancer: "neuroblastoma", nblSetting: [setting], ...(phase && { nblPhase: [phase] }) });
const afterAntibody = nblCase("high", "after-antibody");
boundaries.push(
  ["nbl-lower-risk", "How do infant observation, local surgery and intermediate-risk chemotherapy differ?",
    single(nblModel, nblCase("infant"), { applies: ["nbl-observation"], excludes: ["nbl-surgery", "nbl-induction"] }),
    single(nblModel, nblCase("local"), { applies: ["nbl-surgery"], excludes: ["nbl-observation", "nbl-intermediate"] }),
    single(nblModel, nblCase("intermediate"), { applies: ["nbl-intermediate"], excludes: ["nbl-tandem", "nbl-dfmo"] })],
  ["nbl-consolidation", "Which high-risk options come before and after induction?",
    single(nblModel, nblCase("high", "induction"), { applies: ["nbl-induction"], excludes: ["nbl-tandem", "nbl-immunotherapy", "nbl-dfmo"] }),
    single(nblModel, nblCase("high", "consolidation"), { applies: ["nbl-tandem"], excludes: ["nbl-induction", "nbl-immunotherapy"],
      against: [["nbl-tandem", "nbl-tandem-os"]], open: [["nbl-tandem", "nbl-tandem-selection"]] })],
  ["nbl-maintenance", "When can a family discuss eflornithine after anti-GD2 treatment?",
    single(nblModel, nblCase("high", "immunotherapy"), { applies: ["nbl-immunotherapy"], excludes: ["nbl-dfmo"],
      against: [["nbl-immunotherapy", "nbl-pregnancy"], ["nbl-immunotherapy", "nbl-pain"]] }),
    single(nblModel, afterAntibody, { unknown: { "nbl-dfmo": ["nblPostAntibodyResponse"] } }),
    single(nblModel, { ...afterAntibody, nblPostAntibodyResponse: ["less"] }, { excludes: ["nbl-dfmo"] }),
    single(nblModel, { ...afterAntibody, nblPostAntibodyResponse: ["partial-or-better"] }, { applies: ["nbl-dfmo"], excludes: ["nbl-immunotherapy"],
      open: [["nbl-dfmo", "nbl-dfmo-external"]], against: [["nbl-dfmo", "nbl-monitor"]] })],
  ["nbl-relapse", "Does first relapse or refractory disease supersede the previous maintenance plan?",
    single(nblModel, { ...nblCase("relapse", "after-antibody"), nblPostAntibodyResponse: ["partial-or-better"] }, {
      applies: ["nbl-relapse"], excludes: ["nbl-dfmo", "nbl-immunotherapy", "nbl-tandem"],
      open: [["nbl-relapse", "nbl-relapse-no-control"]], against: [["nbl-relapse", "nbl-relapse-pain"]] }),
    single(nblModel, nblCase("other"), { excludes: ["nbl-relapse", "nbl-induction"] })],
);

const egctModel = "extragonadal-germ-cell-decision";
const rpFirst: Situation = { cancer: "retroperitoneal-germ-cell-tumour", egctCourse: ["first"], egctHistology: ["nonseminoma"], egctBleomycin: ["suitable"] };
const chestFirst: Situation = { ...rpFirst, cancer: "mediastinal-germ-cell-tumour", egctBleomycin: ["avoid"] };
boundaries.push(
  ["egct-origin", "Can an apparent retroperitoneal primary still be a testicular tumour?",
    single(egctModel, { ...rpFirst, egctCourse: ["workup"], egctRisk: ["good"] }, {
      applies: ["egct-workup"], excludes: ["egct-bep-three", "egct-radiation"], open: [["egct-workup", "egct-origin-no-control"]] }),
    single(egctModel, rpFirst, { unknown: { "egct-bep-three": ["egctRisk"], "egct-bep-four": ["egctRisk"] } })],
  ["egct-seminoma", "Which seminomas have a local radiotherapy discussion?",
    single(egctModel, { ...rpFirst, egctHistology: ["seminoma"], egctRisk: ["good-local"] }, {
      applies: ["egct-radiation", "egct-bep-three"], excludes: ["egct-bep-four"], against: [["egct-radiation", "egct-progression"]],
      open: [["egct-radiation", "egct-progression-no-control"], ["egct-radiation", "egct-progression-surrogate"]] }),
    single(egctModel, { ...chestFirst, egctHistology: ["seminoma"], egctRisk: ["good"] }, {
      applies: ["egct-ep"], excludes: ["egct-radiation", "egct-mediastinal-vip"] }),
    single(egctModel, { ...chestFirst, egctHistology: ["seminoma"], egctRisk: ["intermediate"] }, {
      applies: ["egct-vip"], excludes: ["egct-ep", "egct-radiation"] })],
  ["egct-nonseminoma", "How do primary site and expected chest surgery affect the first regimen?",
    single(egctModel, chestFirst, { applies: ["egct-mediastinal-vip"], excludes: ["egct-ep", "egct-bep-three", "egct-mediastinal-bep"],
      open: [["egct-mediastinal-vip", "egct-respiratory-no-control"], ["egct-mediastinal-vip", "egct-blood-no-control"]],
      against: [["egct-mediastinal-vip", "egct-vip-harm"]] }),
    single(egctModel, { ...rpFirst, egctRisk: ["good"] }, { applies: ["egct-bep-three"], excludes: ["egct-bep-four"] }),
    single(egctModel, { ...rpFirst, egctRisk: ["poor"] }, { applies: ["egct-bep-four"], excludes: ["egct-bep-three", "egct-mediastinal-bep"] })],
  ["egct-residual", "When does salvage treatment replace the normal-marker residual mass pathway?",
    single(egctModel, { ...rpFirst, egctCourse: ["residual"] }, { applies: ["egct-nodes"], excludes: ["egct-observe", "egct-tip"] }),
    single(egctModel, { ...chestFirst, egctCourse: ["residual"] }, { applies: ["egct-thoracic"], excludes: ["egct-nodes", "egct-tip"] }),
    single(egctModel, { ...chestFirst, egctCourse: ["salvage"] }, { applies: ["egct-tip", "egct-veip", "egct-mediastinal-transplant"],
      excludes: ["egct-thoracic", "egct-mediastinal-vip"], uncertainty: ["egct-tip", "egct-tiger"],
      open: [["egct-mediastinal-transplant", "egct-salvage-os-no-control"]] })],
);

export const vignetteCategories = { missing, boundaries, comparisons, sequencing, journeys };
export type Category = keyof typeof vignetteCategories;
type Check = { label: string; expected: string; actual: string; passed: boolean; gap?: string };
export type VignetteResult = { category: Category; id: string; question: string; models: string[]; checks: Check[]; passed: boolean };


type Graph = ReturnType<typeof argumentGraph>;

// Exact false positives observed at 636285bc3. They still fail the benchmark.
// A fix removes the diagnostic automatically. New mismatches fail Vitest too.
const sensitiveOnly = ["mprost-adt-alone", "mprost-adt-docetaxel", "mprost-adt-abiraterone", "mprost-adt-enzalutamide", "mprost-adt-apalutamide", daro, abi];
const before = "mprost-lu-psma-before-taxane", after = "mprost-lu-psma-after-taxane";
const resistantOnly = ["mprost-arpi-switch", card, "mprost-olaparib", after, before];
const untestedRepair = "mprost-olaparib undetermined hrrAlteration";
const untestedPet = after + " undetermined psmaPet";
const excluded = (...ids: string[]) => ids.map(id => id + " ineligible");
const liteGaps: Record<string, string[]> = {
  "combi-ad-braf/1": [adjuvantTargeted + " undetermined brafV600"],
  "sentinel-only/1": excluded("opt-mel-neoadjuvant-ipi-nivo", "opt-mel-perioperative-pembrolizumab"),
  "cm067-direct/1": excluded("opt-mel-first-braf-mek"),
  "vision-pet/1": [...excluded(...sensitiveOnly, before), card + " undetermined arpiProgression", untestedRepair, untestedPet],
  "low-volume-relapse/1": excluded(...resistantOnly, "mprost-adt-docetaxel", abi),
  "late-arpi/1": [...excluded(...sensitiveOnly, card, before), untestedRepair, untestedPet],
  "card-docetaxel/1": [...excluded(...sensitiveOnly, before), untestedRepair, untestedPet],
  "triplets/1": excluded(...resistantOnly),
  "prostate-relapse/1": excluded(...resistantOnly, abi),
  "prostate-relapse/2": [...excluded(...sensitiveOnly, before, after), untestedRepair],
};


type CheckFn = (label: string, expected: string | boolean, actual: string | boolean, gap?: string) => void;

function checkPair(g: Graph, model: DecisionModel, patient: Situation, [a, b, direct]: NonNullable<Visit["pair"]>, check: CheckFn) {
  const { pairs, options } = compareOptions(g, model, patient);
  const pair = pairs.find(p => (p.a === a && p.b === b) || (p.a === b && p.b === a));
  if (!pair) throw new Error(`Missing pair ${a} / ${b}`);
  const label = `${a} vs ${b}`;
  if (direct) {
    check(label, "head-to-head", pair.relation);
    check(`${label} cites ${direct}`, true, pair.claims.includes(direct));
    for (const id of pair.claims) {
      const c = g.claims.get(id);
      check(`${id} has randomized support`, true, c?.kind === "effect" && c.evidence.some(l =>
        l.direction === "supports" && (l.inference === "randomized-comparison" || l.inference === "randomized-subgroup")
        && !!l.result && g.results.has(l.result)));
    }
  } else {
    const actual = [pair.relation, ...pair.claims].join(" ");
    const crossTrial = (a === flaura2 && b === mariposa && actual === "head-to-head mnsclc-egfr-comparison")
      || (a === "opt-mnsclc-alectinib" && b === "opt-mnsclc-lorlatinib" && actual === "head-to-head mnsclc-alk-comparison");
    check(label, "incomparable", actual, crossTrial ? "Cross-trial evidence treated as direct" : undefined);
    for (const [x, y] of [[a, b], [b, a]]) {
      check(`${x} dominated by ${y}`, false, options.find(o => o.id === x)!.dominatedBy.includes(y));
    }
  }
}

function checkOverlaps(g: Graph, check: CheckFn) {
  const rcb = "rcb-separates-outcome-without-io", lvi = "residual-lvi-prognosis", delay = "delay-to-adjuvant-chemotherapy";
  const { overlaps } = covariateOverlaps(g, [rcb, lvi, delay]);
  for (const [factor, adjusted, concept] of [[rcb, lvi, "rcb"], [lvi, delay, "lvi"]]) {
    check(`${factor} double-counted in ${adjusted}`, true, overlaps.some(o => o.kind === "double-count"
      && o.claims[0] === factor && o.claims[1] === adjusted && o.concepts.includes(concept)));
  }
  const joint = covariateOverlaps(g, ["rcb-still-prognostic-after-io"]);
  check("I-SPY2 adjusted coefficients", "2", String(joint.profiles[0].adjustedFor.length));
  check("I-SPY2 overlaps within one model", "0", String(joint.overlaps.length));
}

function checkVisit(g: Graph, model: DecisionModel, visit: Visit, key: string, check: CheckFn) {
  const patient = SituationSchema.parse(visit.patient);
  const evaluated = evaluateDecision(g, model, patient);
  function option(id: string) {
    const o = evaluated.find(item => item.id === id);
    if (!o) throw new Error(`Missing ${model.id} option ${id}`);
    return o;
  }
  const answer = (o: { eligibility: string; missingDimensions: string[] }) => [o.eligibility, ...o.missingDimensions].join(" ");
  // Include every option, even the ones the board did not choose. Compare
  // missing dimensions in schema order as well as the three-valued verdict.
  for (const o of model.options) {
    const full = option(o.id);
    const lite = evaluateEligibilityLite(optionSituations(o), patient, g.cancerParents);
    const omitted = answer(lite) === "applies" && liteGaps[key]?.includes(o.id + " " + answer(full));
    check(`lite ${o.id}`, answer(full), answer(lite), omitted ? "Lite ignores prostate or melanoma dimensions" : undefined);
  }
  const applies = new Set([...(visit.applies ?? []), ...(visit.select ?? [])]);
  if (visit.pair) applies.add(visit.pair[0]).add(visit.pair[1]);
  for (const id of applies) {
    if (!visit.unknown?.[id]) check(id, "applies", answer(option(id)));
  }
  for (const id of visit.excludes ?? []) check(id, "ineligible", answer(option(id)));
  for (const [id, missing] of Object.entries(visit.unknown ?? {})) check(id, ["undetermined", ...missing].join(" "), answer(option(id)));
  if (visit.pair) checkPair(g, model, patient, visit.pair, check);
  if (visit.uncertainty) {
    const [id, claim] = visit.uncertainty;
    check(`${id} uncertainty ${claim}`, true, option(id).uncertainties.some(u => u.claim === claim && !!u.statement) && g.claims.get(claim)?.kind === "absence");
  }
  for (const [id, claim] of visit.against ?? []) {
    check(`${id} against ${claim}`, true, option(id).argumentsAgainst.some(a => a.claim === claim) && !option(id).argumentsFor.some(a => a.claim === claim));
  }
  for (const [id, doubt] of visit.open ?? []) check(`${id} open ${doubt}`, true, option(id).openDefeaters.includes(doubt));
  for (const [claim, doubt, status, inside] of visit.scope ?? []) {
    const c = g.claims.get(claim);
    if (!c) throw new Error(`Missing scope claim ${claim}`);
    check(`${claim} / ${doubt}`, status, g.defeatersOn(claim).find(d => d.id === doubt)?.status ?? "missing");
    check(`within ${claim}`, inside, within(patient, c.situation, g.cancerParents));
  }
  if (visit.overlaps) checkOverlaps(g, check);
}

function checkPlan(g: Graph, model: DecisionModel, episode: Episode, history: string[], check: CheckFn) {
  const steps = episode.visits.flatMap(v => (v.select ?? []).map(id => ({ id, patient: v.patient })));
  if (!steps.length) return;
  const ids = steps.map(s => s.id);
  const plan = validatePlan(g, model, steps.map(s => s.patient), ids, history);
  const errors = episode.errors ?? [];
  check(`valid plan ${ids.join(" → ")}`, !errors.length, plan.valid);
  check("error count", String(errors.length), String(plan.issues.filter(i => i.severity === "error").length));
  for (const severity of ["error", "warning"] as const) {
    for (const [option, kind, detail] of (severity === "error" ? errors : episode.warnings ?? [])) {
      check(`${severity} ${option} ${kind} ${detail}`, true, plan.issues.some(i =>
        i.option === option && i.severity === severity && i.kind === kind && i.detail.includes(detail)));
      if (kind === "untested-combination" || kind === "combination-safety-evidence") {
        check(`${kind} linked to ${detail}`, true, plan.combinationWarnings.some(w =>
          w.kind === kind && w.options.join() === ids.join() && w.claims.includes(detail)));
      }
    }
  }
  if (plan.valid) for (const id of ids) history.push(...interventionDrugs(model.options.find(o => o.id === id)!.intervention));
}

export function runVignetteEval(): VignetteResult[] {
  const g = argumentGraph();
  return (Object.keys(vignetteCategories) as Category[]).flatMap(category =>
    vignetteCategories[category].map(([id, question, ...episodes]) => {
      const checks: Check[] = [];
      const history: string[] = [];
      for (const episode of episodes) {
        const model = decisionModels.find(m => m.id === episode.model);
        if (!model) throw new Error(`Missing model ${episode.model}`);
        const record = (prefix: string): CheckFn => (label, expected, actual, gap) => {
          const passed = expected === actual;
          checks.push({ label: prefix + label, expected: String(expected), actual: String(actual), passed, gap: passed ? undefined : gap });
        };
        episode.visits.forEach((visit, i) => checkVisit(g, model, visit, `${id}/${i + 1}`, record(`${model.id} #${i + 1} `)));
        history.push(...episode.prior ?? []);
        checkPlan(g, model, episode, history, record(model.id + " "));
      }
      return { category, id, question, models: episodes.map(e => e.model), checks, passed: checks.every(c => c.passed) };
    }));
}
