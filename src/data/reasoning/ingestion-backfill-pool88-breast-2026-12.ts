import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { first, metastatic } from "./metastatic-tnbc/situations";
import { STAGE_II_III_TNBC } from "./tnbc-residual/situations";

// Europe PMC fullTextXML, SHA-256 of each response before parsing.
// PMC7426881 65cf91d1e61f74ceb3c0d09e051b525fc5417fb4844bf8e8bf5b635851cf964b
// PMC10652156 fd431bfd811160998925cd820d3cd9930caa0174f6d26dfcace78875624483aa
// PMC11393332 632e5babc81927f5162f987936c39d32e8bb1eb61017a4c25270262111d11e63
// PMC10767305 c373e65fd62c23d18d4be5e6f18a5ee19632837423629790bd800d550dbf0d93
// Reuse the registered trial and safety sets. Response at surgery in the
// survival analysis is distinct from the earlier, smaller pCR analysis.
const cohorts: SliceAddition["cohorts"] = [
  { id: "p88-pat-brca", description: "Germline BRCA1 or BRCA2 variant carriers.", containedIn: "wave10h-pattern-brca-assessed", n: 66 },
  { id: "p88-pat-no-brca", description: "No germline BRCA1 or BRCA2 variant detected.", containedIn: "wave10h-pattern-brca-assessed", n: 472 },
  { id: "p88-pat-hrr", description: "Carriers of deleterious homologous recombination repair variants, including BRCA1 or BRCA2.", containedIn: "p88-pat-panel", n: 120 },
  { id: "p88-pat-other", description: "Carriers of a repair gene variant outside BRCA1 and BRCA2.", containedIn: ["p88-pat-hrr", "p88-pat-no-brca"], n: 54 },
  { id: "p88-pat-no-hrr", description: "No deleterious variant detected on the repair gene panel.", containedIn: ["p88-pat-no-brca", "p88-pat-panel"], n: 401 },
  { id: "p88-pat-panel", description: "Patients classified for the homologous recombination repair comparison. Some DNA samples were unavailable.", containedIn: "wave10h-pattern-brca-assessed", n: 521 },
  { id: "p88-early-adjuvant", description: "Asian participants who started the adjuvant phase, 112 pembrolizumab and 68 placebo.", containedIn: "keynote-522-asia-safety", n: 180, trial: "keynote-522" },
  { id: "p88-early-pcr-positive", description: "First interim response analysis in Asia, PD-L1 CPS at least 1.", containedIn: "keynote-522-asia-pcr-analysis", n: 93, trial: "keynote-522" },
  { id: "p88-early-pcr-negative", description: "First interim response analysis in Asia, PD-L1 CPS below 1.", containedIn: "keynote-522-asia-pcr-analysis", n: 32, trial: "keynote-522" },
  { id: "p88-early-pcr", description: "Participants with a pathologic complete response at surgery in the survival analysis.", containedIn: "keynote-522-asia", n: 118, trial: "keynote-522" },
  { id: "p88-early-residual", description: "Participants without a pathologic complete response at surgery in the survival analysis.", containedIn: "keynote-522-asia", n: 98, trial: "keynote-522" },
  { id: "p88-adv-low", description: "Patients enrolled in Asia whose tumours had PD-L1 CPS below ten.", containedIn: "keynote-355-asia", n: 104, trial: "keynote-355" },
  { id: "p88-cnp-responders", description: "Complete or partial response on imaging.", containedIn: "chemo-pembro-met-orr-cohort", n: 13, trial: "nct03121352" },
  { id: "p88-cnp-pdl1", description: "Enough tumour tissue to determine PD-L1 status.", containedIn: "chemo-pembro-met-os-cohort", n: 14, trial: "nct03121352" },
  { id: "p88-cnp-high", description: "PD-L1 combined positive score of at least ten.", containedIn: "p88-cnp-pdl1", n: 3, trial: "nct03121352" },
  { id: "p88-cnp-high-evaluable", description: "PD-L1 high and evaluable for radiologic response.", containedIn: ["p88-cnp-high", "chemo-pembro-met-orr-cohort"], n: 2, trial: "nct03121352" },
  { id: "p88-cnp-rna", description: "Pretreatment tissue studied by bulk RNA sequencing.", containedIn: "chemo-pembro-met-os-cohort", trial: "nct03121352" },
];

const limits = {
  pat: "This was a secondary endpoint. Most participants had node-negative disease and the trial compared two whole regimens after surgery.",
  os: "There were few deaths. The authors said that longer follow-up would be needed to assess overall survival.",
  crude: "These event counts do not account for differences in follow-up or censoring.",
  first: "Only the first qualifying event is counted. A later relapse or death after another event is absent from this breakdown.",
  dose: "Completing treatment or needing a dose change does not show how changing a dose affects survival.",
  brca: "The body prints a confidence interval that excludes its own point estimate. The abstract disagrees, and the interaction test did not establish a difference by BRCA status.",
  repair: "The repair gene analysis was exploratory, with missing samples and few events. The interaction test did not establish that the treatment effect varied by carrier status.",
  trend: "The text describes an exploratory subgroup pattern. It supplies no interaction estimate here and cannot support choosing treatment by this feature.",
  tox: "Safety was assessed in women starting chemotherapy. The main text gives no event-specific percentages here. It directs readers to a separate supplement.",
  earlyMarker: "This early analysis covered only patients eligible at the first cutoff. The estimates are imprecise and cannot establish whether benefit differs by PD-L1 status.",
  early: "The trial assigned no significance threshold to this regional subgroup. The survival analysis was interim and included few events.",
  response: "Response was measured after randomisation and could itself change with treatment. The two groups within this response category are no longer randomised comparisons.",
  global: "The introduction cites the global trial. Its participants include the Asian subgroup and its significance tests apply only to the global analysis.",
  low: "The discussion reports directions only for this subgroup and no formal tests. Similar estimates cannot establish equivalence.",
  adv: "The regional analysis was exploratory with no allocated significance threshold. The PD-L1 groups overlap and cannot provide independent confirmation.",
  trialSafety: "These are descriptive rates among treated participants at Asian sites. The safety analysis cannot isolate the contribution of each drug.",
  immune: "The investigators grouped immune-mediated events and infusion reactions. Counts in this regional safety population are small and individual categories can overlap.",
  doseMod: "The denominator includes the whole treated arm. Chemotherapy choice varied and a modification could mean interruption, withdrawal or reduction.",
  post: "Only patients reaching postoperative treatment contributed. Prior treatment and selection into this phase prevent isolating the effect of the postoperative drug.",
  cnp: "The investigators assessed response locally and some enrolled patients could not be evaluated.",
  dur: "Only responders contributed. Duration starts at response, while the study measured survival from biopsy.",
  cnpTime: "Survival was measured from biopsy. Subsequent treatment information was incomplete and could affect interpretation of survival.",
  cnpSafety: "The small cohort cannot reliably estimate rare harms or separate the contributions of the three drugs.",
  tissue: "Tissue for PD-L1 testing was often unavailable. Only two patients with high scores could be assessed for response.",
  rna: "These associations came from a small exploratory analysis of pretreatment biopsies. They cannot establish which patients benefit from pembrolizumab.",
};

type Detail = [Endpoint, keyof typeof limits, string];
const claims: [string, ...Detail][] = [
  ["p88-pat-os-5y", "overall-survival", "os", "In PATTERN (early triple-negative breast cancer after primary surgery), 5-year overall survival was 93.4% with adjuvant paclitaxel plus carboplatin and 89.8% with CEF-T."],
  ["p88-pat-os-events", "overall-survival", "crude", "PATTERN recorded 23 overall survival events among 325 women on paclitaxel and carboplatin and 31 among 322 on CEF-T."],
  ["p88-pat-rfs-hr", "recurrence-free-survival", "pat", "In PATTERN (early triple-negative breast cancer after primary surgery), the relapse-free survival hazard ratio for paclitaxel plus carboplatin versus CEF-T was 0.54 (95% CI 0.34 to 0.88)."],
  ["p88-pat-rfs-5y", "recurrence-free-survival", "pat", "In PATTERN (early triple-negative breast cancer after primary surgery), 5-year relapse-free survival was 91.2% with paclitaxel plus carboplatin and 84.4% with CEF-T."],
  ["p88-pat-rfs-events", "recurrence-free-survival", "crude", "PATTERN recorded 26 relapse-free survival events among 325 women on paclitaxel and carboplatin and 46 among 322 on CEF-T."],
  ["p88-pat-ddfs-hr", "distant-disease-free-survival", "pat", "In PATTERN (early triple-negative breast cancer after primary surgery), the distant disease-free survival hazard ratio for paclitaxel plus carboplatin versus CEF-T was 0.59 (95% CI 0.35 to 0.999)."],
  ["p88-pat-ddfs-5y", "distant-disease-free-survival", "pat", "In PATTERN (early triple-negative breast cancer after primary surgery), 5-year distant disease-free survival was 92.6% with paclitaxel plus carboplatin and 87.9% with CEF-T."],
  ["p88-pat-ddfs-events", "distant-disease-free-survival", "crude", "PATTERN recorded 22 distant disease-free survival events among 325 women on paclitaxel and carboplatin and 36 among 322 on CEF-T."],
  ["p88-pat-first-local", "locoregional-recurrence", "first", "When counting only the first disease-free survival event, PATTERN recorded local or regional recurrence in 4 of 325 women with paclitaxel and carboplatin and 10 of 322 with CEF-T."],
  ["p88-pat-first-contra", "contralateral-breast-cancer", "first", "When counting only the first disease-free survival event, PATTERN recorded a contralateral breast tumour in 9 of 325 women with paclitaxel and carboplatin and 8 of 322 with CEF-T."],
  ["p88-pat-first-distant", "distant-metastasis", "first", "When counting only the first disease-free survival event, PATTERN recorded distant metastasis in 20 of 325 women with paclitaxel and carboplatin and 33 of 322 with CEF-T."],
  ["p88-pat-first-second", "second-primary", "first", "When counting only the first disease-free survival event, PATTERN recorded a second primary malignancy in 7 of 325 women with paclitaxel and carboplatin and 8 of 322 with CEF-T."],
  ["p88-pat-first-death", "disease-free-survival", "first", "When counting only the first disease-free survival event, PATTERN recorded death in 2 of 325 women with paclitaxel and carboplatin and 3 of 322 with CEF-T."],
  ["p88-pat-first-total", "disease-free-survival", "first", "When counting only the first disease-free survival event, PATTERN recorded any qualifying event in 42 of 325 women with paclitaxel and carboplatin and 62 of 322 with CEF-T."],
  ["p88-pat-completed", "treatment-received", "dose", "In PATTERN, 302 of 325 women on paclitaxel and carboplatin and 305 of 322 on CEF-T completed chemotherapy."],
  ["p88-pat-reduced", "treatment-received", "dose", "In PATTERN, 28 of 325 women on paclitaxel and carboplatin and 30 of 322 on CEF-T needed dose reductions."],
  ["p88-pat-brca-dfs", "disease-free-survival", "brca", "In PATTERN (early triple-negative breast cancer after primary surgery), among germline BRCA variant carriers the disease-free survival hazard ratio for adjuvant paclitaxel plus carboplatin versus CEF-T was 0.44 (P = 0.14); the abstract and body disagree on the confidence interval."],
  ["p88-pat-no-brca-dfs", "disease-free-survival", "repair", "In PATTERN (early triple-negative breast cancer), among women without a germline BRCA variant, the disease-free survival hazard ratio for paclitaxel plus carboplatin versus CEF-T was 0.68 (95% CI 0.43 to 1.08)."],
  ["p88-pat-other-dfs", "disease-free-survival", "repair", "In PATTERN (early triple-negative breast cancer), among carriers of a repair gene variant outside BRCA, the disease-free survival hazard ratio for paclitaxel plus carboplatin versus CEF-T was 0.12 (95% CI 0.02 to 1.28)."],
  ["p88-pat-hrr-dfs", "disease-free-survival", "repair", "In PATTERN (early triple-negative breast cancer), among carriers of a deleterious homologous recombination repair variant, the disease-free survival hazard ratio for paclitaxel plus carboplatin versus CEF-T was 0.39 (95% CI 0.15 to 0.99)."],
  ["p88-pat-hrr-rates", "disease-free-survival", "repair", "In PATTERN (early triple-negative breast cancer), among carriers of a deleterious homologous recombination repair variant, reported disease-free survival was 88.4% with paclitaxel plus carboplatin and 76.3% with CEF-T."],
  ["p88-pat-no-hrr-dfs", "disease-free-survival", "repair", "In PATTERN (early triple-negative breast cancer), among women with no variant detected on the repair panel, the disease-free survival hazard ratio for paclitaxel plus carboplatin versus CEF-T was 0.7 (95% CI 0.42 to 1.14)."],
  ["p88-pat-no-hrr-rates", "disease-free-survival", "repair", "In PATTERN (early triple-negative breast cancer), among women with no variant detected on the repair panel, reported disease-free survival was 85.9% with paclitaxel plus carboplatin and 81.2% with CEF-T."],
  ["p88-pat-panel-test", "disease-free-survival", "repair", "In PATTERN (early triple-negative breast cancer), the interaction test for a difference in treatment effect by homologous recombination repair variant status gave P = 0.08."],
  ["p88-pat-by-age", "disease-free-survival", "trend", "In PATTERN exploratory subgroup analyses (early triple-negative breast cancer after primary surgery), younger women appeared to derive a larger disease-free survival benefit from adjuvant paclitaxel plus carboplatin versus CEF-T."],
  ["p88-pat-by-grade", "disease-free-survival", "trend", "In PATTERN exploratory subgroup analyses (early triple-negative breast cancer after primary surgery), patients with high-grade tumours appeared to derive a larger disease-free survival benefit from adjuvant paclitaxel plus carboplatin versus CEF-T."],
  ["p88-pat-anaemia", "adverse-event", "tox", "In PATTERN (early triple-negative breast cancer after primary surgery), grade 3 or 4 anaemia occurred more often with adjuvant paclitaxel plus carboplatin than with cyclophosphamide, epirubicin and fluorouracil followed by docetaxel (CEF-T; event rates in supplement)."],
  ["p88-pat-thrombocytopenia", "adverse-event", "tox", "In PATTERN (early triple-negative breast cancer after primary surgery), grade 3 or 4 thrombocytopenia occurred more often with adjuvant paclitaxel plus carboplatin than with cyclophosphamide, epirubicin and fluorouracil followed by docetaxel (CEF-T; event rates in supplement)."],
  ["p88-pat-peripheral-neuropathy", "adverse-event", "tox", "In PATTERN (early triple-negative breast cancer after primary surgery), grade 3 or 4 peripheral neuropathy occurred more often with adjuvant paclitaxel plus carboplatin than with cyclophosphamide, epirubicin and fluorouracil followed by docetaxel (CEF-T; event rates in supplement)."],
  ["p88-pat-febrile-neutropenia", "adverse-event", "tox", "In PATTERN (early triple-negative breast cancer after primary surgery), grade 3 or 4 febrile neutropenia occurred more often with cyclophosphamide, epirubicin and fluorouracil followed by docetaxel (CEF-T) than with adjuvant paclitaxel plus carboplatin (event rates in supplement)."],
  ["p88-pat-fatal", "adverse-event", "tox", "In PATTERN (early triple-negative breast cancer after primary surgery), neither adjuvant paclitaxel plus carboplatin nor cyclophosphamide, epirubicin and fluorouracil followed by docetaxel (CEF-T) had a reported treatment-related death or life-threatening event."],
  ["p88-early-pcr-positive", "pathologic-complete-response", "earlyMarker", "In the KEYNOTE-522 Asia subgroup (PD-L1 CPS at least 1, first interim analysis), pathologic complete response was 61.4% with pembrolizumab and 41.7% with placebo, both with chemotherapy."],
  ["p88-early-pcr-negative", "pathologic-complete-response", "earlyMarker", "In the KEYNOTE-522 Asia subgroup (PD-L1 CPS below 1, first interim analysis), pathologic complete response was 50% with pembrolizumab and 35.7% with placebo, both with chemotherapy."],
  ["p88-early-distant", "distant-metastasis", "early", "In the KEYNOTE-522 Asia subgroup, distant recurrence was the first event in 8 of 136 patients assigned pembrolizumab and 15 of 80 assigned placebo."],
  ["p88-early-median", "event-free-survival", "early", "In the KEYNOTE-522 Asia subgroup, median event-free survival had not been reached in either group at the interim analysis."],
  ["p88-early-pcr-events", "event-free-survival", "response", "In the KEYNOTE-522 Asia subgroup with a pathologic complete response, 1 of 82 in the pembrolizumab group and 2 of 36 in the placebo group had an event."],
  ["p88-early-residual-events", "event-free-survival", "response", "In the KEYNOTE-522 Asia subgroup without a pathologic complete response, 12 of 54 in the pembrolizumab group and 18 of 44 in the placebo group had an event."],
  ["p88-early-deaths", "overall-survival", "early", "In the KEYNOTE-522 Asia subgroup, 4.4% of patients assigned pembrolizumab and 17.5% assigned placebo had died by the interim analysis."],
  ["p88-early-fatal", "adverse-event", "trialSafety", "In the KEYNOTE-522 Asia subgroup, no treatment-related deaths were reported in either group during the combined phases."],
  ["p88-adv-grade34", "adverse-event", "trialSafety", "Among treated patients in Asia, grade 3 or 4 treatment-related events occurred in 88 patients (77.9%) with pembrolizumab and 37 (78.7%) with placebo, both with chemotherapy."],
  ["p88-adv-fatal-immune", "adverse-event", "immune", "No deaths in either group in Asia were attributed to immune-mediated events or infusion reactions."],
  ["p88-adv-cps1-pfs", "progression-free-survival", "adv", "At 6 months in Asia (PD-L1 CPS of 1 or more), progression-free survival was 64.2% with pembrolizumab plus chemotherapy and 48.3% with placebo plus chemotherapy."],
  ["p88-adv-cps1-pfs-events", "progression-free-survival", "adv", "Among patients in Asia with PD-L1 CPS of 1 or more, 56 of 81 with pembrolizumab and 32 of 36 with placebo had progression or died."],
  ["p88-adv-itt-pfs", "progression-free-survival", "adv", "At 6 months in Asia (all randomised patients), progression-free survival was 64.2% with pembrolizumab plus chemotherapy and 51.9% with placebo plus chemotherapy."],
  ["p88-adv-cps10-os", "overall-survival", "adv", "At 12 months in Asia (PD-L1 CPS of 10 or more), overall survival was 78.9% with pembrolizumab plus chemotherapy and 66.7% with placebo plus chemotherapy."],
  ["p88-adv-cps1-os", "overall-survival", "adv", "At 12 months in Asia (PD-L1 CPS of 1 or more), overall survival was 79% with pembrolizumab plus chemotherapy and 63.9% with placebo plus chemotherapy."],
  ["p88-adv-cps1-os-events", "overall-survival", "adv", "Among patients in Asia with PD-L1 CPS of 1 or more, 61 of 81 with pembrolizumab and 31 of 36 with placebo had died."],
  ["p88-adv-global-pfs", "progression-free-survival", "global", "The authors cite the global trial in patients with PD-L1 CPS of at least 10. The hazard ratio for progression-free survival with pembrolizumab plus chemotherapy versus placebo plus chemotherapy was 0.65 (95% CI 0.49 to 0.86, P = 0.0012)."],
  ["p88-adv-global-median-pfs", "progression-free-survival", "global", "In the global trial with PD-L1 CPS of at least 10, median progression-free survival was 9.7 months with pembrolizumab plus chemotherapy and 5.6 months with placebo plus chemotherapy."],
  ["p88-adv-global-os", "overall-survival", "global", "The authors cite the global trial in patients with PD-L1 CPS of at least 10. The hazard ratio for overall survival with pembrolizumab plus chemotherapy versus placebo plus chemotherapy was 0.73 (95% CI 0.55 to 0.95, P = 0.0093)."],
  ["p88-adv-global-median-os", "overall-survival", "global", "In the global trial with PD-L1 CPS of at least 10, median overall survival was 23 months with pembrolizumab plus chemotherapy and 16.1 months with placebo plus chemotherapy."],
  ["p88-adv-cps10-pfs-cox", "progression-free-survival", "adv", "In Asia (PD-L1 CPS of at least 10), the descriptive hazard ratio for progression-free survival with pembrolizumab plus chemotherapy versus placebo plus chemotherapy was 0.48 (95% CI 0.24 to 0.98)."],
  ["p88-adv-cps1-pfs-cox", "progression-free-survival", "adv", "In Asia (PD-L1 CPS of at least 1), the descriptive hazard ratio for progression-free survival with pembrolizumab plus chemotherapy versus placebo plus chemotherapy was 0.58 (95% CI 0.37 to 0.91)."],
  ["p88-adv-itt-pfs-cox", "progression-free-survival", "adv", "In Asia (all randomised patients), the descriptive hazard ratio for progression-free survival with pembrolizumab plus chemotherapy versus placebo plus chemotherapy was 0.66 (95% CI 0.44 to 0.99)."],
  ["p88-adv-cps10-os-cox", "overall-survival", "adv", "In Asia (PD-L1 CPS of at least 10), the descriptive hazard ratio for overall survival with pembrolizumab plus chemotherapy versus placebo plus chemotherapy was 0.54 (95% CI 0.28 to 1.04)."],
  ["p88-adv-cps1-os-cox", "overall-survival", "adv", "In Asia (PD-L1 CPS of at least 1), the descriptive hazard ratio for overall survival with pembrolizumab plus chemotherapy versus placebo plus chemotherapy was 0.62 (95% CI 0.4 to 0.97)."],
  ["p88-adv-itt-os-cox", "overall-survival", "adv", "In Asia (all randomised patients), the descriptive hazard ratio for overall survival with pembrolizumab plus chemotherapy versus placebo plus chemotherapy was 0.57 (95% CI 0.39 to 0.84)."],
  ["p88-adv-low-median-pfs", "progression-free-survival", "low", "Among patients in Asia with PD-L1 CPS below 10, the authors described median progression-free survival as similar in both groups."],
  ["p88-adv-low-pfs-6", "progression-free-survival", "low", "Among patients in Asia with PD-L1 CPS below 10, the authors described 6-month progression-free survival as similar in both groups."],
  ["p88-adv-low-median-os", "overall-survival", "low", "Among patients in Asia with PD-L1 CPS below 10, the authors described median overall survival as higher with pembrolizumab."],
  ["p88-adv-low-os-6", "overall-survival", "low", "Among patients in Asia with PD-L1 CPS below 10, the authors described 6-month overall survival as higher with pembrolizumab."],
  ["p88-cnp-cr", "complete-response", "cnp", "Among 27 evaluable patients on carboplatin, nab-paclitaxel and pembrolizumab, 2 had complete response."],
  ["p88-cnp-pr", "objective-response", "cnp", "Among 27 evaluable patients on carboplatin, nab-paclitaxel and pembrolizumab, 11 had partial response."],
  ["p88-cnp-sd", "objective-response", "cnp", "Among 27 evaluable patients on carboplatin, nab-paclitaxel and pembrolizumab, 8 had stable disease."],
  ["p88-cnp-pd", "clinical-progression", "cnp", "Among 27 evaluable patients on carboplatin, nab-paclitaxel and pembrolizumab, 6 had progressive disease."],
  ["p88-cnp-pfs", "progression-free-survival", "cnpTime", "Median progression-free survival from biopsy was 5.8 months (95% CI 4.7 to 8.5) in 30 patients."],
  ["p88-cnp-os", "overall-survival", "cnpTime", "Median overall survival from biopsy was 13.4 months (95% CI 8.9 to 17.3) in 30 patients."],
  ["p88-cnp-dor", "objective-response", "dur", "Median duration of response was 6.4 months (95% CI 4 to 8.5) in 13 responders."],
  ["p88-cnp-alive", "overall-survival", "cnpTime", "Four of the 30 patients were still alive at the survival cutoff, two with complete and two with partial responses."],
  ["p88-cnp-any", "adverse-event", "cnpSafety", "Treatment-related adverse events were reported in 24 of 30 patients on the combination."],
  ["p88-cnp-stop-pneumonitis", "treatment-discontinuation", "cnpSafety", "2 of 30 patients stopped treatment because of immune-related pneumonitis. One case was grade 2 and one was grade 3."],
  ["p88-cnp-stop-neutropenia", "treatment-discontinuation", "cnpSafety", "1 of 30 patients stopped treatment because of prolonged grade 3 neutropenia."],
  ["p88-cnp-stop-fatal", "adverse-event", "cnpSafety", "There were no reported treatment-related deaths among 30 patients."],
  ["p88-cnp-pain-severe", "adverse-event", "cnpSafety", "Grade 3 or 4 pain was reported in 13% on the combination."],
  ["p88-cnp-dyspnea-severe", "adverse-event", "cnpSafety", "Grade 3 or 4 breathlessness was reported in 10% on the combination."],
  ["p88-cnp-muscle-severe", "adverse-event", "cnpSafety", "Grade 3 or 4 muscle weakness was reported in 10% on the combination."],
  ["p88-cnp-pdl1-cr", "complete-response", "tissue", "Both evaluable patients with PD-L1 CPS of at least 10 had complete responses. Only two of three patients with that score were evaluable."],
  ["p88-cnp-reactome", "complete-response", "rna", "Pretreatment tumours from complete responders showed greater enrichment of B-cell receptor, PD-1, T-cell receptor and antigen presentation pathways than the other response groups."],
  ["p88-cnp-partial", "objective-response", "rna", "Compared with stable disease, partial response was associated with lower enrichment of signalling through PD-1 and T-cell and B-cell receptors, telomere extension and CD28 costimulation."],
  ["p88-cnp-stable", "objective-response", "rna", "Stable disease was associated with greater enrichment of pathways involving cellular senescence, apoptosis and programmed cell death."],
  ["p88-cnp-hallmark", "complete-response", "rna", "Complete responders showed greater enrichment of the allograft rejection signature than partial responders and patients with progression, and greater interferon gamma response than partial responders."],
  ["p88-cnp-metabolism", "objective-response", "rna", "Partial responders showed greater enrichment of xenobiotic metabolism and late oestrogen response than patients with progression, and of bile acid and fatty acid metabolism than those with stable disease."],
  ["p88-cnp-genes", "objective-response", "rna", "In responders, CAMP, LINC020616 and MAGEA12 expression was higher and CRHR1, GABRA5, KRT5, OTOP1 and TFAP2D expression was lower than in stable or progressive disease."],
  ["p88-cnp-ighg1", "progression-free-survival", "rna", "Progression-free survival tended to be longer with high tumour IGHG1 expression. The difference did not reach statistical significance."],
  ["p88-cnp-infiltration", "objective-response", "rna", "Only the five tumours with the highest IGHG1 expression showed concurrent enrichment of B cells and follicular helper T cells."],
  ["p88-cnp-durable", "objective-response", "rna", "The greatest IGHG1 enrichment occurred in both complete responders, followed by three partial responders, two still progression-free at last analysis."],
  ["p88-cnp-ighg1-os", "overall-survival", "rna", "Overall survival differed between patients in the highest IGHG1 expression tertile and the lower tertiles (P = 0.045)."],
  ["p88-cnp-expression", "objective-response", "rna", "The groups defined by IGHG1 expression differed on that same measure (Wilcoxon P = 0.00067)."],
  ["p88-cnp-tcell", "complete-response", "rna", "Genes enriched in complete compared with partial responses included GZMA, IL2RB, PRF1, HLA-DRB1, HLA-B and CD38."],
  ["p88-cnp-progression", "complete-response", "rna", "Genes enriched in complete response compared with progression included IFNG, CD3D, CCR2, CCR5 and CXCL9."],
  ["p88-cnp-stable-genes", "objective-response", "rna", "Genes enriched in stable disease compared with progression included inflammatory and epithelial mesenchymal transition genes."],
  ["p88-cnp-partial-genes", "objective-response", "rna", "The authors linked partial response to enrichment of genes involved in coagulation and xenobiotic and fatty acid metabolism."],
];
const details = new Map(claims.map(([id, ...detail]) => [id, detail] as const));

type Arms = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind">;
const immunotherapy: Arms = { intervention: ["pembrolizumab"], comparator: [], comparatorKind: "placebo" };
// NCT02819518 defines both survival clocks from randomisation. The regional
// estimates are descriptive. The introduction separately quotes the global
// co-primary analyses, which share participants with this subgroup.
const studies = [
  ["32789480", "tnbc-residual", {
    intervention: ["paclitaxel", "carboplatin"],
    comparator: ["cyclophosphamide", "epirubicin", "fluorouracil", "docetaxel"], comparatorKind: "active",
  }],
  ["37966841", "tnbc-residual", immunotherapy],
  ["39266535", "metastatic-tnbc", immunotherapy],
  ["37882661", "metastatic-tnbc", {
    intervention: ["carboplatin", "nab-paclitaxel", "pembrolizumab"], comparatorKind: "none",
  }],
] satisfies [string, string, Arms][];

function population(result: string, cohort: string): Situation {
  if (result.startsWith("p88-cnp-")) {
    return cohort === "p88-cnp-high-evaluable" ? { ...metastatic, pdl1Cps: ["10-or-more"] } : metastatic;
  }
  if (result.startsWith("p88-adv-")) {
    const advanced = { ...first, clinicalStage: undefined };
    if (cohort === "p88-adv-low") return { ...advanced, pdl1Cps: ["below-10"] };
    return cohort === "keynote-355-asia-cps10" || cohort === "mtnbc-keynote-355-cps10" ? { ...advanced, pdl1Cps: ["10-or-more"] } : advanced;
  }
  if (result.startsWith("p88-early-")) {
    const early = STAGE_II_III_TNBC;
    if (cohort === "p88-early-adjuvant") return { ...early, phase: ["post-neoadjuvant"] };
    if (cohort === "p88-early-pcr") return { ...early, pathologicResponse: ["pcr"] };
    if (cohort === "p88-early-residual") return { ...early, pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"] };
    return early;
  }
  const surgery: Situation = { cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["adjuvant-after-primary-surgery"] };
  if (cohort === "p88-pat-brca") return { ...surgery, germlineBrca: ["pathogenic-variant"] };
  if (["p88-pat-no-brca", "p88-pat-other", "p88-pat-no-hrr"].includes(cohort)) return { ...surgery, germlineBrca: ["no-variant"] };
  return surgery;
}

type Result = (typeof paperResults)[string][number];
// One claim per grade column. The same row supplies the any-grade and severe
// counts. The single-arm trial instead prints grades 1–2, 3 and 4 separately.
function tableClaim(r: Result): Detail {
  if (r.kind !== "reported-percentage" || !r.id || r.endpointType !== "safety" || !r.source.location?.startsWith("Table 2")) {
    throw new Error("Missing Pool 88 claim for " + r.source.location);
  }
  const grade = r.adverseEventGrade;
  const severity = !grade ? "" : grade.minimum === grade.maximum ? `grade ${grade.minimum}` : `grade ${grade.minimum} or ${grade.maximum}`;
  const event = r.endpoint.replace(/^[A-Z](?=[a-z])/, letter => letter.toLowerCase());
  const category = r.source.location.includes("Immune-mediated") && !event.startsWith("immune-mediated")
    ? `${event} in the immune-mediated and infusion reaction category` : event;
  const label = severity ? `${category} (${severity})` : category;
  const [a, b] = r.groups;
  const endpoint = r.endpoint.includes("discontinuation") ? "treatment-discontinuation" : "adverse-event";
  if (!b) {
    const count = a.numerator === 1 ? "1 patient" : `${a.numerator} patients`;
    return [endpoint, "cnpSafety", `The study reported ${label} in ${count} (${a.percent}%) on carboplatin, nab-paclitaxel and pembrolizumab.`];
  }
  const post = r.cohort === "p88-early-adjuvant";
  const trialName = r.id.startsWith("p88-early-") ? "KEYNOTE-522" : "KEYNOTE-355";
  const phase = post ? "adjuvant phase after surgery" : r.id.startsWith("p88-early-") ? "combined neoadjuvant and adjuvant phases" : "first-line metastatic treatment";
  const limit = post ? "post" : r.source.location.includes("Immune-mediated") ? "immune" : r.endpointDefinition ? "doseMod" : "trialSafety";
  const fmtArm = (g: typeof a) =>
    g.numerator != null ? `${g.percent}% (${g.numerator === 1 ? "1 patient" : `${g.numerator} patients`})` : `${g.percent}%`;
  return [endpoint, limit, `In the ${trialName} Asia subgroup (triple-negative breast cancer, ${phase}), the reported rates for ${label} were ${fmtArm(a)} with pembrolizumab and ${fmtArm(b)} with placebo.`];
}

export function appendPool88(name: string, slice: SliceAddition) {
  for (const [pmid, owner, treatment] of studies) {
    if (name !== owner) continue;
    const { comparatorKind, ...arms }: Arms = treatment;
    const single = comparatorKind === "none";
    for (const r of paperResults[pmid]) {
      if (!("id" in r) || !r.id?.startsWith("p88-")) continue;
      if (!r.cohort) throw new Error("Missing Pool 88 cohort for " + r.id);
      const result = r.id;
      const [endpoint, reason, statement] = details.get(result) ?? tableClaim(r);
      const situation = population(result, r.cohort);
      const limit = limits[reason];
      const safety = r.endpointType === "safety";
      const association = reason === "rna" || reason === "response";
      const rate = r.kind === "observed-proportion" || r.kind === "reported-percentage" || r.kind === "landmark-rate";
      const applicability: Record<string, string> = {};
      // Keep the within-arm biopsy selection warning on each CNP association (reasoner.test.ts).
      if (reason === "rna") applicability.confounded = limit;
      if (r.subgroup && !r.subgroup.prespecified) applicability.subgroup = limit;
      if (r.analysis === "exploratory") applicability.analysis = limit;
      if (r.maturity?.final === false) applicability.immature = limit;
      if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
        applicability.imprecise = "The interval includes both a decrease and an increase in risk.";
      }
      slice.bindings.push({ result, population: situation, endpoint, comparatorKind, ...arms });
      slice.claims.push({
        id: result, situation, ...arms, statement, outcome: { endpoint, timeOrigin: r.timeOrigin },
        kind: safety ? "safety" : association ? "prognosis" : rate || single ? "rate" : "effect",
        evidence: [{
          result, direction: "supports", applicability,
          // Response groups within the CNP arm are prognostic strata. Retain the
          // prognosis claim and its limitation, and grade it as single-arm evidence.
          inference: single ? "single-arm" : association ? "prognostic-association" : safety || rate ? "rate-description"
            : r.subgroup || r.kind === "interaction-test" ? "randomized-subgroup" : "randomized-comparison",
        }],
      });
      slice.defeaters.push({
        id: result + (single ? "-no-control" : "-limit"), target: { claim: result }, basis: { result },
        kind: "undercutting", status: single ? "open" : "residual",
        statement: single ? "The trial had no control arm. " + limit : limit,
      });
    }
  }
  if (name === "tnbc-residual" || name === "metastatic-tnbc") {
    slice.cohorts.push(...cohorts.filter(c => /^p88-(cnp|adv)-/.test(c.id) === (name === "metastatic-tnbc")));
  }
}
