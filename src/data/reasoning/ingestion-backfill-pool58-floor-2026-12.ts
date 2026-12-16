import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms as ovarian } from "./ovarian-recurrent/bindings";
import { arms as thyroid } from "./thyroid-treatment/bindings";
import { hilo } from "./thyroid-treatment/situations";
import results from "../paper-results-fulltext-pool58-floor-2026-12.json";

// SHA-256 of the Europe PMC fullTextXML responses. Both spans are literal XML substrings.
// PMC10730032 f85bb5b679e57bf42db4676bfa136f22f9538b68e57bed463293be57bdc2eb55
// PMC12496205 d6f92e97311bbec3f3072fa99ed7a994f051fa557727d693381a87b2d2a54ac7
// PMC10401300 3a659dedfdfdf153eb00dd5c31b221268e232dadcd47893449bf24352c088022
// PMC6299255 be2e5e0cb320641ea08309b9e220247a59f386506838894a74cfa17173f78b9e

const limits = {
  response: "The same patients had investigator and independent review. Tumour shrinkage alone cannot establish a survival benefit.",
  site: "Each cohort was small. The two reviews of the same scans are dependent, and response rates across cancer types cannot establish comparative benefit.",
  ihc: "Central HER2 staining defined an exploratory subgroup. These results cannot establish whether HER2 expression predicts treatment benefit.",
  prior: "Prior HER2 therapy was not randomly assigned. The reported subgroups do not account for all treated patients.",
  survival: "The estimate pools different cancer types and prior treatments. It cannot establish how long an individual with ovarian cancer would live.",
  duration: "Only patients with a confirmed response contributed. This estimate starts at response and excludes time before it.",
  toxicity: "These figures combine different cancer types. Investigators judged whether events were related to treatment.",
  lung: "An independent committee assessed lung toxicity. The small number of severe cases limits precision for any one tumour type.",
  charts: "Clinicians identified events from medical records. Some patients were still receiving treatment, so later events may be missing.",
  phase: "Only some participants started adjuvant treatment. The two phases had different follow-up, and the same patient could have events in both.",
  management: "The analysis concerns patients with toxicity. Management data were incomplete, and the choice to restart treatment depended on clinical judgement.",
  association: "Both groups received pembrolizumab with chemotherapy. Toxicity arose during follow-up and could occur after surgery, so the comparison cannot show that toxicity improved response.",
  selection: "The cohort required extended follow-up after stopping treatment. The reported proportions cannot represent everyone starting adjuvant therapy.",
  acute: "Chart review can miss symptoms. Acute events arose during treatment, while delayed events arose after treatment ended.",
  chronic: "Chronic events persisted for at least three months after treatment ended. Recovery depended on the length of observation.",
  organ: "The denominator includes only patients with this toxicity. Patients could have several toxicities, and small counts make these percentages uncertain.",
  retreat: "Only selected patients with chronic toxicity received further immunotherapy. A flare and a new toxicity could occur in the same patient.",
  resolution: "Time to recovery describes events that resolved. It does not predict when persistent symptoms will end.",
  recurrence: "Recurrence was a secondary outcome. Few events occurred, and the analyses included persistent disease.",
  preparation: "Few recurrences occurred late in follow-up. The trial did not establish non-inferiority of the preparation methods for recurrence.",
  persistent: "This sensitivity analysis censored persistent disease at detection. Limited early imaging made it difficult to distinguish persistence from recurrence.",
  retreatment: "Excluding people who received another ablation selected patients after randomisation and could bias the comparison.",
  classification: "This sensitivity analysis excluded a suspected second cancer whose classification remained uncertain.",
  risk: "Few recurrences occurred in each subgroup. The paper reports no interaction test showing that the effect of dose varies between subgroups.",
  repeat: "Clinicians differed in when they repeated ablation. The centres did not report any repeat ablations for recurrence.",
  second: "Second cancers were recorded separately. HiLo did not collect general adverse-event data during follow-up, and the few cases cannot establish causation.",
};

const additions: Record<string, SliceAddition> = {
  "ovarian-recurrent": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p58-tdxd-high", description: "DESTINY-PanTumor02, centrally confirmed HER2 IHC 3+ across all tumour cohorts", containedIn: "ovrec-dpt02-all", n: 75, trial: "destiny-pantumor02" },
      { id: "p58-tdxd-endometrial", description: "DESTINY-PanTumor02, endometrial cancer", containedIn: "ovrec-dpt02-gyn", trial: "destiny-pantumor02" },
      { id: "p58-tdxd-endometrial-high", description: "DESTINY-PanTumor02, endometrial cancer with central HER2 IHC 3+", containedIn: "p58-tdxd-endometrial", n: 13, trial: "destiny-pantumor02" },
      { id: "p58-tdxd-cervical", description: "DESTINY-PanTumor02, cervical cancer", containedIn: "ovrec-dpt02-gyn", trial: "destiny-pantumor02" },
      { id: "p58-tdxd-cervical-high", description: "DESTINY-PanTumor02, cervical cancer with central HER2 IHC 3+", containedIn: "p58-tdxd-cervical", n: 8, trial: "destiny-pantumor02" },
      { id: "p58-tdxd-urothelial", description: "DESTINY-PanTumor02, bladder cancer", containedIn: "ovrec-dpt02-all", trial: "destiny-pantumor02" },
      { id: "p58-tdxd-urothelial-high", description: "DESTINY-PanTumor02, bladder cancer with central HER2 IHC 3+", containedIn: "p58-tdxd-urothelial", n: 16, trial: "destiny-pantumor02" },
      { id: "p58-tdxd-biliary-tract-cancer", description: "DESTINY-PanTumor02, biliary tract cancer", containedIn: "ovrec-dpt02-all", trial: "destiny-pantumor02" },
      { id: "p58-tdxd-biliary-tract-cancer-high", description: "DESTINY-PanTumor02, biliary tract cancer with central HER2 IHC 3+", containedIn: "p58-tdxd-biliary-tract-cancer", n: 16, trial: "destiny-pantumor02" },
      { id: "p58-tdxd-other", description: "DESTINY-PanTumor02, other solid tumours", containedIn: "ovrec-dpt02-all", trial: "destiny-pantumor02" },
      { id: "p58-tdxd-other-high", description: "DESTINY-PanTumor02, other solid tumours with central HER2 IHC 3+", containedIn: "p58-tdxd-other", n: 9, trial: "destiny-pantumor02" },
      { id: "p58-tdxd-pancreatic", description: "DESTINY-PanTumor02, pancreatic cancer", containedIn: "ovrec-dpt02-all", n: 25, trial: "destiny-pantumor02" },
      { id: "p58-tdxd-pancreatic-high", description: "DESTINY-PanTumor02, pancreatic cancer with central HER2 IHC 3+", containedIn: "p58-tdxd-pancreatic", n: 2, trial: "destiny-pantumor02" },
      { id: "p58-tdxd-prior", description: "DESTINY-PanTumor02 patients with previous HER2 therapy", containedIn: "ovrec-dpt02-all", n: 38, trial: "destiny-pantumor02" },
      { id: "p58-tdxd-naive", description: "DESTINY-PanTumor02 patients without previous HER2 therapy", containedIn: "ovrec-dpt02-all", n: 227, trial: "destiny-pantumor02" },
      { id: "p58-tdxd-responders", description: "DESTINY-PanTumor02, investigator-confirmed responders", containedIn: "ovrec-dpt02-all", n: 99, trial: "destiny-pantumor02" },
      { id: "p58-tdxd-high-responders", description: "DESTINY-PanTumor02 responders with centrally confirmed HER2 IHC 3+", containedIn: "p58-tdxd-high", trial: "destiny-pantumor02" },
    ],
  },
  "tnbc-residual": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p58-neo-affected", description: "Neo-Real participants with an immune-related adverse event", containedIn: "neo-real-irae-cohort", n: 114 },
      { id: "p58-neo-management", description: "Neo-Real participants with immune-related toxicity and available management data", containedIn: "p58-neo-affected", n: 103 },
      { id: "p58-neo-before", description: "Neo-Real participants with immune-related toxicity before surgery", containedIn: "p58-neo-affected", n: 83 },
      { id: "p58-neo-after", description: "Neo-Real participants who started adjuvant pembrolizumab", containedIn: "neo-real-irae-cohort", n: 284 },
      { id: "p58-neo-after-ae", description: "Neo-Real participants with immune-related toxicity during adjuvant pembrolizumab", containedIn: "p58-neo-after", n: 32 },
      { id: "p58-neo-stopped", description: "Neo-Real participants who permanently stopped pembrolizumab because of immune-related toxicity", containedIn: "p58-neo-affected", n: 59 },
    ],
  },
  "melanoma-io": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p58-mel-chronic", description: "Melanoma patients with immune-related toxicity lasting at least three months after treatment cessation", containedIn: "wave11i-goodman-melanoma-anti-pd1", n: 147 },
      { id: "p58-mel-persistent", description: "Melanoma patients with ongoing chronic toxicity at last follow-up", containedIn: "p58-mel-chronic", n: 93 },
      { id: "p58-mel-retreated", description: "Melanoma patients with chronic toxicity who received additional immunotherapy", containedIn: "p58-mel-chronic", n: 37 },
      { id: "p58-mel-acute", description: "Melanoma patients with acute immune-related adverse events during treatment", containedIn: "wave11i-goodman-melanoma-anti-pd1", n: 226 },
      { id: "p58-mel-cases-adrenal", description: "Melanoma patients with acute or delayed immune-related adrenal insufficiency", containedIn: "wave11i-goodman-melanoma-anti-pd1", n: 10 },
      { id: "p58-mel-cases-pituitary", description: "Melanoma patients with acute or delayed immune-related hypophysitis", containedIn: "wave11i-goodman-melanoma-anti-pd1", n: 8 },
      { id: "p58-mel-cases-thyroid", description: "Melanoma patients with acute or delayed immune-related thyroiditis or hypothyroidism", containedIn: "wave11i-goodman-melanoma-anti-pd1", n: 56 },
      { id: "p58-mel-cases-nerve", description: "Melanoma patients with acute or delayed immune-related neuropathy", containedIn: "wave11i-goodman-melanoma-anti-pd1", n: 7 },
      { id: "p58-mel-cases-kidney", description: "Melanoma patients with acute or delayed immune-related nephritis", containedIn: "wave11i-goodman-melanoma-anti-pd1", n: 5 },
      { id: "p58-mel-cases-bowel", description: "Melanoma patients with acute or delayed immune-related colitis or diarrhoea", containedIn: "wave11i-goodman-melanoma-anti-pd1", n: 40 },
      { id: "p58-mel-cases-skin", description: "Melanoma patients with acute or delayed immune-related dermatitis or itching", containedIn: "wave11i-goodman-melanoma-anti-pd1", n: 95 },
      { id: "p58-mel-cases-liver", description: "Melanoma patients with acute or delayed immune-related hepatitis", containedIn: "wave11i-goodman-melanoma-anti-pd1", n: 22 },
      { id: "p58-mel-cases-lung", description: "Melanoma patients with acute or delayed immune-related pneumonitis", containedIn: "wave11i-goodman-melanoma-anti-pd1", n: 18 },
      { id: "p58-mel-resolved", description: "Melanoma patients whose chronic immune-related toxicity resolved during follow-up", containedIn: "p58-mel-chronic", n: 54 },
    ],
  },
  "thyroid-treatment": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p58-hilo-no-repeat", description: "HiLo patients who did not receive another ablation", containedIn: "thy-hilo-follow-up", trial: "hilo" },
      { id: "p58-hilo-intermediate", description: "HiLo participants with intermediate-risk disease", containedIn: "thy-hilo-follow-up", n: 147, trial: "hilo" },
      { id: "p58-hilo-low", description: "HiLo participants with low-risk disease", containedIn: "thy-hilo-follow-up", n: 287, trial: "hilo" },
      { id: "p58-hilo-papillary", description: "HiLo participants with papillary thyroid cancer", containedIn: "thy-hilo-follow-up", n: 229, trial: "hilo" },
      { id: "p58-hilo-follicular", description: "HiLo participants with follicular or Hürthle cell cancer", containedIn: "thy-hilo-follow-up", n: 171, trial: "hilo" },
    ],
  },
};

const sites = ["endometrial", "cervical", "ovarian", "urothelial", "biliary-tract-cancer", "pancreatic"] as const;
type Route = typeof sites[number] | "other" | "tdxd" | "neo" | "mel" | "hilo" | "prep";
type Reading = [Route, Endpoint, keyof typeof limits, string];
const readings: Record<string, Reading> = {
  "p58-tdxd-orr": ["tdxd", "objective-response", "response", "Across the tumour cohorts in DESTINY-PanTumor02, investigators confirmed a response to trastuzumab deruxtecan in 37.1% of treated patients."],
  "p58-tdxd-central": ["tdxd", "objective-response", "response", "Across the tumour cohorts in DESTINY-PanTumor02, independent central reviewers confirmed a response to trastuzumab deruxtecan in 37.5% of treated patients."],
  "p58-tdxd-endometrial-orr": ["endometrial", "objective-response", "site", "Investigators reported a 57.5% response rate to trastuzumab deruxtecan in the DESTINY-PanTumor02 endometrial cancer cohort."],
  "p58-tdxd-endometrial-central": ["endometrial", "objective-response", "site", "Independent central reviewers reported a 57.5% response rate to trastuzumab deruxtecan in the DESTINY-PanTumor02 endometrial cancer cohort."],
  "p58-tdxd-endometrial-high": ["endometrial", "objective-response", "ihc", "Investigators reported an 84.6% response rate to trastuzumab deruxtecan in the DESTINY-PanTumor02 endometrial cancer cohort with central HER2 IHC 3+."],
  "p58-tdxd-cervical-orr": ["cervical", "objective-response", "site", "Investigators reported a 50% response rate to trastuzumab deruxtecan in the DESTINY-PanTumor02 cervical cancer cohort."],
  "p58-tdxd-cervical-central": ["cervical", "objective-response", "site", "Independent central reviewers reported a 37.5% response rate to trastuzumab deruxtecan in the DESTINY-PanTumor02 cervical cancer cohort."],
  "p58-tdxd-cervical-high": ["cervical", "objective-response", "ihc", "Investigators reported a 75% response rate to trastuzumab deruxtecan in the DESTINY-PanTumor02 cervical cancer cohort with central HER2 IHC 3+."],
  "p58-tdxd-ovarian-orr": ["ovarian", "objective-response", "site", "Investigators reported a 45% response rate to trastuzumab deruxtecan in the DESTINY-PanTumor02 ovarian cancer cohort."],
  "p58-tdxd-ovarian-central": ["ovarian", "objective-response", "site", "Independent central reviewers reported a 42.5% response rate to trastuzumab deruxtecan in the DESTINY-PanTumor02 ovarian cancer cohort."],
  "p58-tdxd-ovarian-high": ["ovarian", "objective-response", "ihc", "Investigators reported a 63.6% response rate to trastuzumab deruxtecan in the DESTINY-PanTumor02 ovarian cancer cohort with central HER2 IHC 3+."],
  "p58-tdxd-urothelial-orr": ["urothelial", "objective-response", "site", "Investigators reported a 39% response rate to trastuzumab deruxtecan in the DESTINY-PanTumor02 bladder cancer cohort."],
  "p58-tdxd-urothelial-central": ["urothelial", "objective-response", "site", "Independent central reviewers reported a 41.5% response rate to trastuzumab deruxtecan in the DESTINY-PanTumor02 bladder cancer cohort."],
  "p58-tdxd-urothelial-high": ["urothelial", "objective-response", "ihc", "Investigators reported a 56.3% response rate to trastuzumab deruxtecan in the DESTINY-PanTumor02 bladder cancer cohort with central HER2 IHC 3+."],
  "p58-tdxd-biliary-tract-cancer-orr": ["biliary-tract-cancer", "objective-response", "site", "Investigators reported a 22% response rate to trastuzumab deruxtecan in the DESTINY-PanTumor02 biliary tract cancer cohort."],
  "p58-tdxd-biliary-tract-cancer-central": ["biliary-tract-cancer", "objective-response", "site", "Independent central reviewers reported a 26.8% response rate to trastuzumab deruxtecan in the DESTINY-PanTumor02 biliary tract cancer cohort."],
  "p58-tdxd-biliary-tract-cancer-high": ["biliary-tract-cancer", "objective-response", "ihc", "Investigators reported a 56.3% response rate to trastuzumab deruxtecan in the DESTINY-PanTumor02 biliary tract cancer cohort with central HER2 IHC 3+."],
  "p58-tdxd-other-orr": ["other", "objective-response", "site", "Investigators reported a 30% response rate to trastuzumab deruxtecan in the DESTINY-PanTumor02 cohort of other solid tumours."],
  "p58-tdxd-other-central": ["other", "objective-response", "site", "Independent central reviewers reported a 35% response rate to trastuzumab deruxtecan in the DESTINY-PanTumor02 cohort of other solid tumours."],
  "p58-tdxd-other-high": ["other", "objective-response", "ihc", "Investigators reported a 44.4% response rate to trastuzumab deruxtecan in the DESTINY-PanTumor02 cohort of other solid tumours with central HER2 IHC 3+."],
  "p58-tdxd-pancreatic-orr": ["pancreatic", "objective-response", "site", "Investigators reported a 4% response rate to trastuzumab deruxtecan in the DESTINY-PanTumor02 pancreatic cancer cohort."],
  "p58-tdxd-pancreatic-central": ["pancreatic", "objective-response", "site", "Independent central reviewers reported a 12% response rate to trastuzumab deruxtecan in the DESTINY-PanTumor02 pancreatic cancer cohort."],
  "p58-tdxd-pancreatic-high": ["pancreatic", "objective-response", "ihc", "Investigators reported a 0% response rate to trastuzumab deruxtecan in the DESTINY-PanTumor02 pancreatic cancer cohort with central HER2 IHC 3+."],
  "p58-tdxd-prior": ["tdxd", "objective-response", "prior", "Across DESTINY-PanTumor02 tumour cohorts, 36.8% of patients with previous HER2 therapy responded to trastuzumab deruxtecan."],
  "p58-tdxd-naive": ["tdxd", "objective-response", "prior", "Across DESTINY-PanTumor02 tumour cohorts, 37.4% of patients without previous HER2 therapy responded to trastuzumab deruxtecan."],
  "p58-tdxd-pfs": ["tdxd", "progression-free-survival", "survival", "Across DESTINY-PanTumor02 tumour cohorts, median progression-free survival from first dose was 6.9 months."],
  "p58-tdxd-pfs-high": ["tdxd", "progression-free-survival", "ihc", "Across DESTINY-PanTumor02 tumour cohorts with central HER2 IHC 3+, median progression-free survival from first dose was 11.9 months."],
  "p58-tdxd-os": ["tdxd", "overall-survival", "survival", "Across DESTINY-PanTumor02 tumour cohorts, median overall survival from first dose was 13.4 months."],
  "p58-tdxd-os-high": ["tdxd", "overall-survival", "ihc", "Across DESTINY-PanTumor02 tumour cohorts with central HER2 IHC 3+, median overall survival from first dose was 21.1 months."],
  "p58-tdxd-dor": ["tdxd", "objective-response", "duration", "Across DESTINY-PanTumor02 tumour cohorts, median response duration was 11.3 months among responders."],
  "p58-tdxd-dor-high": ["tdxd", "objective-response", "duration", "Across DESTINY-PanTumor02 tumour cohorts, median response duration was 22.1 months among responders with central HER2 IHC 3+."],
  "p58-tdxd-any": ["tdxd", "adverse-event", "toxicity", "Across DESTINY-PanTumor02 tumour cohorts, investigators reported any drug-related adverse event in 84.6% of treated patients."],
  "p58-tdxd-severe": ["tdxd", "adverse-event", "toxicity", "Across DESTINY-PanTumor02 tumour cohorts, investigators reported grade 3 or higher drug-related adverse events in 40.8% of treated patients."],
  "p58-tdxd-neutropenia": ["tdxd", "adverse-event", "toxicity", "Across DESTINY-PanTumor02 tumour cohorts, investigators reported grade 3 or higher drug-related neutropenia in 10.9% of treated patients."],
  "p58-tdxd-anaemia": ["tdxd", "adverse-event", "toxicity", "Across DESTINY-PanTumor02 tumour cohorts, investigators reported grade 3 or higher drug-related anaemia in 10.9% of treated patients."],
  "p58-tdxd-serious": ["tdxd", "adverse-event", "toxicity", "Across DESTINY-PanTumor02 tumour cohorts, investigators reported serious drug-related adverse events in 13.5% of treated patients."],
  "p58-tdxd-stop": ["tdxd", "treatment-discontinuation", "toxicity", "Across DESTINY-PanTumor02 tumour cohorts, investigators reported treatment discontinuation due to drug-related adverse events in 8.6% of treated patients."],
  "p58-tdxd-reduce": ["tdxd", "adverse-event", "toxicity", "Across DESTINY-PanTumor02 tumour cohorts, investigators reported dose reduction due to drug-related adverse events in 20.2% of treated patients."],
  "p58-tdxd-death": ["tdxd", "adverse-event", "toxicity", "Across DESTINY-PanTumor02 tumour cohorts, investigators reported fatal drug-related adverse events in 1.5% of treated patients."],
  "p58-tdxd-unrelated": ["tdxd", "adverse-event", "toxicity", "Across DESTINY-PanTumor02 tumour cohorts, investigators reported fatal adverse events judged unrelated to treatment in 7.1% of treated patients."],
  "p58-tdxd-ild-one": ["tdxd", "adverse-event", "lung", "Across DESTINY-PanTumor02 tumour cohorts, investigators reported grade 1 adjudicated drug-related interstitial lung disease or pneumonitis in 2.6% of treated patients."],
  "p58-tdxd-ild-two": ["tdxd", "adverse-event", "lung", "Across DESTINY-PanTumor02 tumour cohorts, investigators reported grade 2 adjudicated drug-related interstitial lung disease or pneumonitis in 6.4% of treated patients."],
  "p58-tdxd-ild-three": ["tdxd", "adverse-event", "lung", "Across DESTINY-PanTumor02 tumour cohorts, investigators reported grade 3 adjudicated drug-related interstitial lung disease or pneumonitis in 0.4% of treated patients."],
  "p58-tdxd-ild-fatal": ["tdxd", "adverse-event", "lung", "Across DESTINY-PanTumor02 tumour cohorts, investigators reported fatal adjudicated drug-related interstitial lung disease or pneumonitis in 1.1% of treated patients."],
  "p58-tdxd-nausea": ["tdxd", "adverse-event", "toxicity", "Across DESTINY-PanTumor02 tumour cohorts, investigators reported drug-related nausea in 55.1% of treated patients."],
  "p58-tdxd-low-hb": ["tdxd", "adverse-event", "toxicity", "Across DESTINY-PanTumor02 tumour cohorts, investigators reported drug-related anaemia in 27.7% of treated patients."],
  "p58-tdxd-diarrhoea": ["tdxd", "adverse-event", "toxicity", "Across DESTINY-PanTumor02 tumour cohorts, investigators reported drug-related diarrhoea in 25.8% of treated patients."],
  "p58-tdxd-vomiting": ["tdxd", "adverse-event", "toxicity", "Across DESTINY-PanTumor02 tumour cohorts, investigators reported drug-related vomiting in 24.7% of treated patients."],
  "p58-tdxd-fatigue": ["tdxd", "adverse-event", "toxicity", "Across DESTINY-PanTumor02 tumour cohorts, investigators reported drug-related fatigue in 24.7% of treated patients."],
  "p58-neo-endocrine": ["neo", "adverse-event", "charts", "In Neo-Real, 12.8% of patients developed immune-related endocrine toxicity during pembrolizumab treatment."],
  "p58-neo-skin": ["neo", "adverse-event", "charts", "In Neo-Real, 7.6% of patients developed immune-related skin toxicity during pembrolizumab treatment."],
  "p58-neo-gastrointestinal": ["neo", "adverse-event", "charts", "In Neo-Real, 7.1% of patients developed immune-related gastrointestinal toxicity during pembrolizumab treatment."],
  "p58-neo-pulmonary": ["neo", "adverse-event", "charts", "In Neo-Real, 4.1% of patients developed immune-related pulmonary toxicity during pembrolizumab treatment."],
  "p58-neo-musculoskeletal": ["neo", "adverse-event", "charts", "In Neo-Real, 2.4% of patients developed immune-related musculoskeletal toxicity during pembrolizumab treatment."],
  "p58-neo-thyroiditis": ["neo", "adverse-event", "charts", "In Neo-Real (early-stage triple-negative breast cancer treated with pembrolizumab plus chemotherapy), 34 patients (9.2%) developed immune-related thyroiditis."],
  "p58-neo-adrenal-insufficiency": ["neo", "adverse-event", "charts", "In Neo-Real (early-stage triple-negative breast cancer treated with pembrolizumab plus chemotherapy), 7 patients (1.9%) developed immune-related adrenal insufficiency."],
  "p58-neo-hypophysitis": ["neo", "adverse-event", "charts", "In Neo-Real (early-stage triple-negative breast cancer treated with pembrolizumab plus chemotherapy), 5 patients (1.4%) developed immune-related hypophysitis."],
  "p58-neo-diabetes-mellitus": ["neo", "adverse-event", "charts", "In Neo-Real (early-stage triple-negative breast cancer treated with pembrolizumab plus chemotherapy), 1 patient (0.3%) developed immune-related diabetes mellitus."],
  "p58-neo-hepatitis": ["neo", "adverse-event", "charts", "In Neo-Real (early-stage triple-negative breast cancer treated with pembrolizumab plus chemotherapy), 16 patients (4.3%) developed immune-related hepatitis."],
  "p58-neo-colitis": ["neo", "adverse-event", "charts", "In Neo-Real (early-stage triple-negative breast cancer treated with pembrolizumab plus chemotherapy), 9 patients (2.4%) developed immune-related colitis."],
  "p58-neo-pancreatitis": ["neo", "adverse-event", "charts", "In Neo-Real (early-stage triple-negative breast cancer treated with pembrolizumab plus chemotherapy), 1 patient (0.3%) developed immune-related pancreatitis."],
  "p58-neo-severe-gastrointestinal": ["neo", "adverse-event", "charts", "In Neo-Real, 4.6% of patients developed grade 3 or higher immune-related gastrointestinal toxicity during pembrolizumab treatment."],
  "p58-neo-severe-hepatitis": ["neo", "adverse-event", "charts", "In Neo-Real, 3.2% of patients developed grade 3 or higher immune-related hepatitis during pembrolizumab treatment."],
  "p58-neo-severe-colitis": ["neo", "adverse-event", "charts", "In Neo-Real, 1.4% of patients developed grade 3 or higher immune-related colitis during pembrolizumab treatment."],
  "p58-neo-severe-endocrine": ["neo", "adverse-event", "charts", "In Neo-Real, 2.9% of patients developed grade 3 or higher immune-related endocrine toxicity during pembrolizumab treatment."],
  "p58-neo-severe-skin": ["neo", "adverse-event", "charts", "In Neo-Real, 2.2% of patients developed grade 3 or higher immune-related skin toxicity during pembrolizumab treatment."],
  "p58-neo-severe-pulmonary": ["neo", "adverse-event", "charts", "In Neo-Real, 2% of patients developed grade 3 or higher immune-related pulmonary toxicity during pembrolizumab treatment."],
  "p58-neo-steroids": ["neo", "adverse-event", "management", "Among patients with management data, 56% needed corticosteroids for immune-related toxicity in Neo-Real."],
  "p58-neo-infliximab": ["neo", "adverse-event", "management", "Among patients with management data, 2 of 103 needed infliximab for immune-related toxicity in Neo-Real."],
  "p58-neo-stop": ["neo", "treatment-discontinuation", "charts", "Immune-related toxicity led 16% of all patients to stop pembrolizumab permanently in Neo-Real."],
  "p58-neo-stop-affected": ["neo", "treatment-discontinuation", "management", "Among patients with immune-related toxicity, 51.8% stopped pembrolizumab permanently in Neo-Real."],
  "p58-neo-stop-severity": ["neo", "adverse-event", "management", "Among patients who permanently stopped pembrolizumab for immune-related toxicity, 59.3% experienced grade 3 or 4 events in Neo-Real."],
  "p58-neo-before": ["neo", "adverse-event", "phase", "In Neo-Real (early-stage triple-negative breast cancer treated with pembrolizumab plus chemotherapy), 83 patients (22.6% of the whole cohort) had any-grade immune-related adverse events during the neoadjuvant phase."],
  "p58-neo-before-severe": ["neo", "adverse-event", "phase", "Before surgery, 8.4% of all patients had grade 3 or higher immune-related toxicity in Neo-Real."],
  "p58-neo-before-restart": ["neo", "adverse-event", "phase", "Of patients with immune-related toxicity before surgery, 56.7% could restart pembrolizumab in Neo-Real."],
  "p58-neo-before-stop": ["neo", "treatment-discontinuation", "phase", "Before surgery, 11.1% of all patients stopped pembrolizumab permanently for immune-related toxicity in Neo-Real."],
  "p58-neo-after": ["neo", "adverse-event", "phase", "In Neo-Real (early-stage triple-negative breast cancer), 32 of 284 patients who started adjuvant pembrolizumab (11.3%) developed pembrolizumab-related immune-related adverse events during the adjuvant phase."],
  "p58-neo-after-severe": ["neo", "adverse-event", "phase", "Of 32 patients with immune-related toxicity on adjuvant pembrolizumab, 9 had grade 3 or higher events in Neo-Real."],
  "p58-neo-after-resolved": ["neo", "adverse-event", "phase", "Of 32 patients with immune-related toxicity during adjuvant treatment, 15 had resolution in Neo-Real."],
  "p58-neo-after-restart": ["neo", "adverse-event", "phase", "Of 32 patients with immune-related toxicity during adjuvant treatment, 12 restarted pembrolizumab in Neo-Real."],
  "p58-neo-after-stop": ["neo", "treatment-discontinuation", "phase", "Of 32 patients with immune-related toxicity during adjuvant treatment, 17 stopped pembrolizumab permanently in Neo-Real."],
  "p58-neo-pcr-all": ["neo", "pathologic-complete-response", "association", "In Neo-Real, pathological complete response was 66.1% among patients with immune-related events at any time and 60.8% among those without such events (P = 0.402)."],
  "p58-neo-pcr-neo": ["neo", "pathologic-complete-response", "association", "In Neo-Real, pathological complete response was 59.2% among patients with immune-related events before surgery and 63.3% among those without such events (P = 0.582)."],
  "p58-neo-pcr-thyroid": ["neo", "pathologic-complete-response", "association", "In Neo-Real, pathological complete response was 66.7% among patients with immune-related events involving the thyroid and 62% among those without such events."],
  "p58-mel-regional": ["mel", "locoregional-recurrence", "selection", "In the adjuvant melanoma cohort, investigators recorded regional-only recurrence in 17.6% of patients."],
  "p58-mel-distant": ["mel", "distant-metastasis", "selection", "In the adjuvant melanoma cohort, investigators recorded metastatic recurrence in 21.7% of patients."],
  "p58-mel-no-recurrence": ["mel", "recurrence-free-survival", "selection", "In the adjuvant melanoma cohort, investigators recorded no recorded recurrence in 60.7% of patients."],
  "p58-mel-progression": ["mel", "treatment-discontinuation", "selection", "In the adjuvant melanoma cohort, investigators recorded treatment discontinuation for progression in 17.6% of patients."],
  "p58-mel-toxicity": ["mel", "treatment-discontinuation", "selection", "In the adjuvant melanoma cohort, investigators recorded treatment discontinuation for toxicity in 23.9% of patients."],
  "p58-mel-other": ["mel", "treatment-discontinuation", "selection", "In the adjuvant melanoma cohort, investigators recorded treatment discontinuation for other reasons in 5% of patients."],
  "p58-mel-complete": ["mel", "treatment-received", "selection", "In the adjuvant melanoma cohort, investigators recorded completion of 12 months of treatment in 53.5% of patients."],
  "p58-mel-alive": ["mel", "overall-survival", "selection", "In the adjuvant melanoma cohort, 89.3% were alive at last follow-up, with median follow-up of 1057 days."],
  "p58-mel-acute": ["mel", "adverse-event", "acute", "In the melanoma cohort, 226 of 318 patients (71.1%) had acute immune-related toxicity during adjuvant therapy."],
  "p58-mel-acute-skin": ["mel", "adverse-event", "acute", "In the melanoma cohort, 28.6% developed immune-related dermatitis or itching during adjuvant therapy."],
  "p58-mel-acute-thyroid": ["mel", "adverse-event", "acute", "In the melanoma cohort, 15.4% developed immune-related thyroiditis or hypothyroidism during adjuvant therapy."],
  "p58-mel-acute-joint": ["mel", "adverse-event", "acute", "In the melanoma cohort, 14.5% developed immune-related arthritis or joint pain during adjuvant therapy."],
  "p58-mel-acute-bowel": ["mel", "adverse-event", "acute", "In the melanoma cohort, 10.4% developed immune-related colitis or diarrhoea during adjuvant therapy."],
  "p58-mel-acute-moderate": ["mel", "adverse-event", "acute", "Among melanoma patients with acute toxicity, investigators recorded grade 2 or higher acute toxicity in 63.7%."],
  "p58-mel-acute-steroids": ["mel", "adverse-event", "acute", "Among melanoma patients with acute toxicity, investigators recorded steroid use for acute toxicity in 50.4%."],
  "p58-mel-moderate": ["mel", "adverse-event", "chronic", "Among melanoma patients with chronic toxicity, investigators recorded grade 2 or higher chronic toxicity in 50.3%."],
  "p58-mel-severe": ["mel", "adverse-event", "chronic", "Among melanoma patients with chronic toxicity, investigators recorded grade 3 to 5 chronic toxicity in 4.1%."],
  "p58-mel-steroids": ["mel", "adverse-event", "chronic", "Among melanoma patients with chronic toxicity, investigators recorded corticosteroid use for chronic toxicity in 38.1%."],
  "p58-mel-symptoms": ["mel", "adverse-event", "chronic", "Among melanoma patients with chronic toxicity, investigators recorded symptomatic chronic toxicity in 68%."],
  "p58-mel-resolution": ["mel", "adverse-event", "chronic", "Among melanoma patients with chronic toxicity, investigators recorded resolution of chronic toxicity in 36.7%."],
  "p58-mel-persist-moderate": ["mel", "adverse-event", "chronic", "Among melanoma patients with ongoing toxicity at last follow-up, investigators recorded grade 2 or higher persistent toxicity in 59.1%."],
  "p58-mel-persist-symptoms": ["mel", "adverse-event", "chronic", "Among melanoma patients with ongoing toxicity at last follow-up, investigators recorded symptomatic persistent toxicity in 44.1%."],
  "p58-mel-flare": ["mel", "adverse-event", "retreat", "Among melanoma patients with chronic toxicity who received further immunotherapy, investigators recorded a flare of existing toxicity in 32.4%."],
  "p58-mel-distinct": ["mel", "adverse-event", "retreat", "Among melanoma patients with chronic toxicity who received further immunotherapy, investigators recorded a distinct immune-related event in 54.1%."],
  "p58-mel-unchanged": ["mel", "adverse-event", "retreat", "Among melanoma patients with chronic toxicity who received further immunotherapy, investigators recorded no change in existing toxicity in 67.6%."],
  "p58-mel-chronic-adrenal": ["mel", "adverse-event", "organ", "Among melanoma patients who developed immune-related adrenal insufficiency, toxicity became chronic in 8 of 10 (80%)."],
  "p58-mel-chronic-pituitary": ["mel", "adverse-event", "organ", "Among melanoma patients who developed immune-related hypophysitis, toxicity became chronic in 8 of 8 (100%)."],
  "p58-mel-chronic-thyroid": ["mel", "adverse-event", "organ", "Among melanoma patients who developed immune-related thyroiditis or hypothyroidism, toxicity became chronic in 48 of 56 (85.7%)."],
  "p58-mel-chronic-nerve": ["mel", "adverse-event", "organ", "Among melanoma patients who developed immune-related neuropathy, toxicity became chronic in 6 of 7 (85.7%)."],
  "p58-mel-chronic-kidney": ["mel", "adverse-event", "organ", "Among melanoma patients who developed immune-related nephritis, toxicity became chronic in 4 of 5 (80%)."],
  "p58-mel-chronic-bowel": ["mel", "adverse-event", "organ", "Among melanoma patients who developed immune-related colitis or diarrhoea, toxicity became chronic in 5 of 40 (12.5%)."],
  "p58-mel-chronic-skin": ["mel", "adverse-event", "organ", "Among melanoma patients who developed immune-related dermatitis or itching, toxicity became chronic in 21 of 95 (22.1%)."],
  "p58-mel-chronic-liver": ["mel", "adverse-event", "organ", "Among melanoma patients who developed immune-related hepatitis, toxicity became chronic in 4 of 22 (18.2%)."],
  "p58-mel-chronic-lung": ["mel", "adverse-event", "organ", "Among melanoma patients who developed immune-related pneumonitis, toxicity became chronic in 8 of 18 (44.4%)."],
  "p58-mel-resolution-start": ["mel", "adverse-event", "resolution", "In the melanoma cohort, median time to resolution of chronic toxicity was 19.7 months from treatment start."],
  "p58-mel-resolution-stop": ["mel", "adverse-event", "resolution", "In the melanoma cohort, median time to resolution of chronic toxicity was 11.2 months from treatment cessation."],
  "p58-hilo-activity-3y": ["hilo", "time-to-recurrence", "recurrence", "In HiLo, estimated recurrence at 3 years was 1.5% with low-dose radioiodine and 2.1% with high-dose radioiodine."],
  "p58-hilo-activity-7y": ["hilo", "time-to-recurrence", "recurrence", "In HiLo, estimated recurrence at 7 years was 5.9% with low-dose radioiodine and 7.3% with high-dose radioiodine."],
  "p58-hilo-preparation-3y": ["prep", "time-to-recurrence", "preparation", "In HiLo, estimated recurrence at 3 years was 1.5% with recombinant human TSH and 2.1% with thyroid hormone withdrawal."],
  "p58-hilo-preparation-5y": ["prep", "time-to-recurrence", "preparation", "In HiLo, estimated recurrence at 5 years was 2.1% with recombinant human TSH and 2.7% with thyroid hormone withdrawal."],
  "p58-hilo-preparation-7y": ["prep", "time-to-recurrence", "preparation", "In HiLo, estimated recurrence at 7 years was 8.3% with recombinant human TSH and 5% with thyroid hormone withdrawal."],
  "p58-hilo-persistent-3y": ["hilo", "time-to-recurrence", "persistent", "In HiLo after censoring persistent disease, estimated recurrence at 3 years was 0.5% with low-dose radioiodine and 1.1% with high-dose radioiodine."],
  "p58-hilo-persistent-5y": ["hilo", "time-to-recurrence", "persistent", "In HiLo after censoring persistent disease, estimated recurrence at 5 years was 1.1% with low-dose radioiodine and 1.7% with high-dose radioiodine."],
  "p58-hilo-persistent-7y": ["hilo", "time-to-recurrence", "persistent", "In HiLo after censoring persistent disease, estimated recurrence at 7 years was 4.9% with low-dose radioiodine and 6.3% with high-dose radioiodine."],
  "p58-hilo-persistent-hr": ["hilo", "time-to-recurrence", "persistent", "In HiLo after censoring persistent disease, the recurrence hazard ratio for low-dose versus high-dose radioiodine was 1.13 (95% CI 0.43 to 2.92, P = 0.81)."],
  "p58-hilo-no-repeat-3y": ["hilo", "time-to-recurrence", "retreatment", "In HiLo after excluding patients who had repeat ablation, estimated recurrence at 3 years was 1.1% with low-dose radioiodine and 1.1% with high-dose radioiodine."],
  "p58-hilo-no-repeat-5y": ["hilo", "time-to-recurrence", "retreatment", "In HiLo after excluding patients who had repeat ablation, estimated recurrence at 5 years was 1.1% with low-dose radioiodine and 1.7% with high-dose radioiodine."],
  "p58-hilo-no-repeat-7y": ["hilo", "time-to-recurrence", "retreatment", "In HiLo after excluding patients who had repeat ablation, estimated recurrence at 7 years was 3.7% with low-dose radioiodine and 5.5% with high-dose radioiodine."],
  "p58-hilo-no-repeat-hr": ["hilo", "time-to-recurrence", "retreatment", "In HiLo after excluding patients who had repeat ablation, the recurrence hazard ratio for low-dose versus high-dose radioiodine was 0.92 (95% CI 0.31 to 2.73, P = 0.87)."],
  "p58-hilo-uncertain-hr": ["hilo", "time-to-recurrence", "classification", "In HiLo after excluding a possible second malignancy, the recurrence hazard ratio for low-dose versus high-dose radioiodine was 0.99 (95% CI 0.41 to 2.39, P = 0.99)."],
  "p58-hilo-intermediate": ["hilo", "time-to-recurrence", "risk", "Among HiLo participants with intermediate-risk disease, recurrence was reported in 7.1% with low-dose radioiodine and 9.1% with high-dose radioiodine (P = 0.67)."],
  "p58-hilo-low": ["hilo", "time-to-recurrence", "risk", "Among HiLo participants with low-risk disease, recurrence was reported in 4.1% with low-dose radioiodine and 2.1% with high-dose radioiodine (P = 0.35)."],
  "p58-hilo-papillary": ["hilo", "time-to-recurrence", "risk", "Among HiLo participants with papillary thyroid cancer, recurrence was reported in 3.4% with low-dose radioiodine and 5.3% with high-dose radioiodine."],
  "p58-hilo-follicular": ["hilo", "time-to-recurrence", "risk", "Among HiLo participants with follicular or Hürthle cell cancer, recurrence was reported in 6% with low-dose radioiodine and 2.3% with high-dose radioiodine."],
  "p58-hilo-repeat": ["hilo", "treatment-received", "repeat", "In HiLo, 10% of the low-dose group and 4% of the high-dose group had further radioiodine treatment (P = 0.02)."],
  "p58-hilo-malignancy": ["hilo", "second-primary", "second", "In HiLo, three patients in the low-dose group and four in the high-dose group had a confirmed second malignancy."],
};

type Treatment = Omit<ResultBindingInput, "result" | "endpoint">;
function treatment(route: Route): [string, Situation, Treatment] {
  if (route === "hilo" || route === "prep") {
    const arms = route === "hilo" ? thyroid.hiloActivity : thyroid.hiloPreparation;
    return ["thyroid-treatment", hilo, { population: hilo, ...arms, comparatorKind: "active" }];
  }
  if (route === "neo") {
    const population: Situation = { cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["neoadjuvant", "post-neoadjuvant"] };
    return ["tnbc-residual", population, {
      population, intervention: ["pembrolizumab"], comparatorKind: "none",
      regimen: "Neoadjuvant pembrolizumab with chemotherapy, with adjuvant pembrolizumab in a subset",
    }];
  }
  if (route === "mel") {
    const population: Situation = { cancer: "melanoma", disease: ["melanoma"], phase: ["adjuvant-after-primary-surgery"] };
    return ["melanoma-io", population, {
      population, intervention: [{ kind: "strategy", id: "adjuvant-anti-pd-1" }], comparatorKind: "none",
      regimen: "Adjuvant nivolumab or pembrolizumab after melanoma resection",
    }];
  }
  // The ovarian slice owns the pooled trial. Keep the multi-cancer population on the binding
  // and flag the gap on every pooled line, including safety. The seventh cohort mixed histologies.
  const situation = { cancer: route === "tdxd" ? "ovarian" : route === "other" ? "salivary-gland" : route };
  const other = ["salivary-gland", "cancer-of-unknown-primary", "melanoma", "head-and-neck", "esophageal", "appendiceal", "testicular", "vulvar"];
  const population = route === "tdxd"
    ? [...sites, ...other].map(cancer => ({ cancer }))
    : route === "other" ? other.map(cancer => ({ cancer }))
    : situation;
  return ["ovarian-recurrent", situation, {
    population, ...ovarian.trastuzumabDeruxtecan, comparatorKind: "none",
    assay: "Local or central HER2 testing for eligibility. Central reassessment used HER2 HercepTest (DAKO) with gastric scoring criteria.",
  }];
}

for (const rows of Object.values(results)) {
  for (const row of rows) {
    const result = row.id;
    const [route, endpoint, limit, statement] = readings[result];
    const [name, situation, binding] = treatment(route);
    const slice = additions[name];
    const { intervention, comparator, comparatorKind, regimen, assay } = binding;
    const uncontrolled = comparatorKind === "none";
    const safety = row.endpointType === "safety";
    const subgroup = "subgroup" in row && row.subgroup;
    const inference = !uncontrolled ? (subgroup ? "randomized-subgroup" : "randomized-comparison")
      : route !== "mel" && route !== "neo" ? "single-arm"
      : row.groupBasis === "observed-outcome" ? "observational-comparison" : "rate-description";
    const applicability: Record<string, string> = {};
    if (route === "tdxd") applicability.cancer = "This estimate pools seven tumour cohorts, including ovarian cancer. It is not an ovarian-specific estimate.";
    if (route === "other") applicability.cancer = "Salivary gland cancer was one of several diagnoses in the other tumours cohort. The pooled rate cannot be assigned to a single diagnosis.";
    if (subgroup) applicability.subgroup = limits[limit];
    if ("analysis" in row && row.analysis === "exploratory") applicability.analysis = limits[limit];
    if (row.kind === "relative-effect") applicability.imprecise = "The confidence interval includes both a lower and a higher recurrence hazard.";
    const id = result + "-claim";
    slice.bindings.push({ result, endpoint, ...binding });
    slice.claims.push({
      id, statement, situation, intervention, comparator, regimen, assay, outcome: { endpoint },
      kind: safety ? "safety" : uncontrolled ? "rate" : "effect",
      evidence: [{ result, direction: "supports", inference, applicability }],
    });
    slice.defeaters.push({
      id: result + (uncontrolled ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
      kind: "undercutting", status: uncontrolled ? "open" : "residual",
      statement: (uncontrolled ? "There was no control group receiving an alternative regimen. " : "") + limits[limit],
    });
  }
}

export function appendPool58(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
    cohorts: [...slice.cohorts, ...extra.cohorts],
  });
}
