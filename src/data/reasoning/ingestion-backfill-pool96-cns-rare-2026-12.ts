import type { PaperResultInput } from "@/lib/paper-result";
import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import results from "../paper-results-fulltext-pool96-cns-rare-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// SHA-256 of the Europe PMC fullTextXML responses before parsing.
// PMC3422615 5e9b83933e15fcfde05e40600549f396928fafee4fcf9524c9d8026e85e9ef6e
// PMC5932163 4a842c8f7d363b1b0ef133d767311d790b0f8580dd0cc7256e527d2521acb291
// PMC6425465 dde7428e8a6884ba0cdfbf0f6c4e9a23b11d5175f154e1167a672d9795915784
// PMC10579055 d2a40e526630561494ec523502f85df33eaf07035d12e4fab37deafa449d54e2

const limits = {
  hist: "This series included atypical tumours and tissue obtained at autopsy. The wild-type group included long survivors. The paper does not define the survival clock explicitly.",
  wide: "The adjusted interval includes no association. The small sample cannot rule out clinically important associations.",
  tissue: "The investigators mixed biopsy and autopsy material. The number of samples available varied by assay. Mutation frequencies do not establish sensitivity to treatment.",
  location: "This comparison includes a previously described supratentorial series. Differences in tumour location and tissue selection limit generalisation.",
  age: "Age and tumour biology may vary together in this selected series. These observations cannot predict whether a treatment will work.",
  entry: "The study excluded children whose tumours had already progressed after radiotherapy. Vaccine production and delivery tell us little about tumour control.",
  withdrawal: "Progression prevented the last induction dose. This was not a withdrawal attributed to vaccine toxicity.",
  maintenance: "Maintenance depended on remaining free from progression. Follow-up was ongoing and the report did not estimate survival.",
  bleed: "The report does not assign a grade or establish that vaccination caused the haemorrhage.",
  bone: "The first infection occurred before immunotherapy. Investigators considered a vaccine cause unlikely. The table gives the maximum grade for this child.",
  immune: "Recognition of tumour material in blood does not demonstrate tumour shrinkage. One child already showed reactivity before vaccination.",
  csf: "The team could expand cells from very few samples. A response to the control protein alone does not establish tumour recognition.",
  cells: "These are laboratory readings from one child. A dash indicates no proliferation and an unmeasured sample is missing. Neither is entered as a numeric measurement.",
  laser: "Surgeons selected patients at one centre. Some had repeat procedures and subsequent therapies varied. Follow-up was incomplete.",
  line: "Patients treated upfront were often poor candidates for open surgery. Prior treatment and prognosis differed between groups. The location breakdown gives a different split by treatment setting.",
  selection: "Patients treated at recurrence had to survive until that procedure. Measuring from diagnosis counts this time and cannot identify a benefit of delaying surgery.",
  site: "Lesion location affected surgical selection. The counts by site disagree with the overall split between new and recurrent cases. The series included repeat procedures.",
  harm: "The detailed results count complications requiring additional care after procedures. The abstract gives a smaller total. Repeated treatments limit interpretation as a risk per person.",
  deaths: "The deaths followed bleeding and meningitis. The report links the infection to a processing problem. Risks may differ at other centres.",
  volume: "The groups were defined by a later complication. The study was too small to establish a safe tumour volume.",
  coverage: "Only cases with volume measurements contributed. The thermal boundary estimates tissue coverage and cannot show that viable tumour was eradicated.",
  blue: "The printed count and percentage do not agree with the stated size of the volumetric subset. The denominator remains uncertain.",
  marker: "Only cases with known marker status contributed. The study did not test whether the marker changed the benefit of ablation compared with another therapy.",
  vac: "This compassionate-use series included only adults with progressive disease. Physicians selected concomitant treatments, including checkpoint inhibition, so the vaccine’s contribution is uncertain.",
  pause: "The patient resumed treatment. The paper does not attribute this interruption to toxicity.",
  vacSafe: "The authors distinguished treatment-related events from events due to progression. This small series cannot exclude uncommon severe harms.",
  el: "A blood test showing a response to the peptide does not establish tumour control. Some participants also received checkpoint inhibition.",
  area: "The investigators counted transient decreases in enhancing area. They did not require a confirmed partial response.",
  remission: "This observation comes from one adult who had apparent progression before remission. It cannot establish how often remission would occur.",
  pseudo: "This individual imaging course illustrates uncertainty in interpreting early enlargement during immunotherapy.",
  small: "These tests used a small compassionate-use cohort. A non-significant association cannot establish independence or a treatment interaction.",
  onset: "Only patients with a detectable response contributed. People who progressed early had less time to develop a measurable response.",
  clones: "The team traced selected expanded clones in one person. Their presence in spinal fluid cannot establish that they caused the remission.",
  pla: "Only available tissue was tested. Selecting cases by their later outcome cannot validate a marker for choosing treatment.",
};

const cohorts: SliceAddition["cohorts"] = [
  { id: "p96-hist-both", description: "Paediatric pontine gliomas and supratentorial glioblastomas in the histone study" },
  { id: "p96-hist", description: "Children with radiologically or pathologically defined pontine glioma in the histone study", n: 42, containedIn: "p96-hist-both" },
  { id: "p96-hist-os", description: "Children with pontine glioma and both histone status and survival data", n: 39, containedIn: "p96-hist" },
  { id: "p96-dc-screen", description: "Children screened after radiotherapy for newly diagnosed pontine glioma", n: 20, trial: "nct02840123" },
  { id: "p96-dc", description: "Children with newly diagnosed pontine glioma vaccinated after responding to radiotherapy", n: 9, containedIn: "p96-dc-screen", trial: "nct02840123" },
  { id: "p96-laser", description: "Glioblastoma treated with MRI-guided laser ablation at one centre", n: 54 },
  { id: "p96-laser-front", description: "Frontline laser ablation for primary glioblastoma", n: 17, containedIn: "p96-laser" },
  { id: "p96-laser-volume", description: "Glioblastoma ablations with volumetric data", n: 50, containedIn: "p96-laser" },
  { id: "p96-laser-mgmt", description: "Glioblastoma treated with laser ablation and known MGMT promoter methylation status", n: 45, containedIn: "p96-laser" },
  { id: "p96-laser-egfr", description: "Glioblastoma treated with laser ablation and known EGFR amplification status", n: 27, containedIn: "p96-laser" },
  { id: "p96-vac", description: "Adults receiving the histone peptide vaccine for progressive diffuse midline glioma on compassionate use", n: 8 },
  { id: "p96-vac-responders", description: "Vaccinated adults with a detectable peripheral immune response", n: 5, containedIn: "p96-vac" },
  { id: "p96-vac-tissue", description: "Vaccinated adults with available primary tumour tissue", n: 7, containedIn: "p96-vac" },
];

// Immune and tissue assays describe the cohort. As in Pool 86, keep those
// profiles with treatment received and identify the assay explicitly. Only
// imaging responses and remissions enter the tumour response families.
type Reading = [Endpoint, string, keyof typeof limits, string?];
const readings: Record<string, Reading> = {
  "p96-hist-k27": ["treatment-received", "The K27M substitution in histone H3.3 was present in 30 of 42 pontine gliomas.", "tissue", "Tumour histone sequencing"],
  "p96-hist-hist1": ["treatment-received", "Investigators detected no HIST1H3B mutations in 29 tested tumours.", "tissue", "HIST1H3B sequencing"],
  "p96-hist-idhone": ["treatment-received", "Investigators detected no IDH1 mutations in 23 tested tumours.", "tissue", "IDH1 sequencing"],
  "p96-hist-idhtwo": ["treatment-received", "Investigators detected no IDH2 mutations in 20 tested tumours.", "tissue", "IDH2 sequencing"],
  "p96-hist-location": ["treatment-received", "The mutation occurred in 71% of pontine gliomas and 14% of supratentorial glioblastomas.", "location", "Tumour histone sequencing"],
  "p96-hist-atrx": ["treatment-received", "Two of 22 tested tumours had an ATRX mutation or loss of staining. Both also carried the histone substitution.", "tissue", "ATRX sequencing or immunohistochemistry"],
  "p96-hist-atrx-pons": ["treatment-received", "In the pontine series, mean age was 11.82 years with altered ATRX and 5.2 years with wild-type ATRX.", "age", "ATRX status"],
  "p96-hist-atrx-combined": ["treatment-received", "In the combined pontine and supratentorial series, mean age was 16.91 years with altered ATRX and 8 years with wild-type ATRX.", "age", "ATRX status"],
  "p96-hist-tp": ["treatment-received", "Sequencing found TP53 mutations in 17 of 22 tumours.", "tissue", "TP53 mutation status"],
  "p96-hist-tp-both": ["treatment-received", "Of the 17 samples with a TP53 mutation, 14 also carried the histone substitution.", "tissue", "Tumour histone sequencing"],
  "p96-hist-tp-hist": ["treatment-received", "TP53 mutations occurred in 78% of histone-mutant and 75% of wild-type tumours.", "tissue", "Tumour histone sequencing"],
  "p96-hist-pdgfra": ["treatment-received", "The study found PDGFRA gains or amplifications in 6 of 15 histone-mutant tumours tested.", "tissue", "PDGFRA copy number"],
  "p96-hist-median": ["overall-survival", "Median survival in the paediatric pontine glioma series was 0.83 years.", "hist"],
  "p96-hist-known": ["treatment-received", "Of 39 children with survival data, 27 had the histone mutation.", "hist", "Tumour histone sequencing"],
  "p96-hist-means": ["overall-survival", "Mean survival was 0.73 years with the histone mutation and 4.59 years with wild-type tumours.", "hist", "Tumour histone sequencing"],
  "p96-hist-km": ["overall-survival", "Survival was shorter in the histone-mutant group in the unstratified log-rank analysis (p = 0.0027). All long-term survivors were in the wild-type group.", "hist", "Tumour histone sequencing"],
  "p96-hist-strata": ["overall-survival", "Survival was shorter in the histone-mutant group in the histology-stratified log-rank analysis (p = 0.013).", "hist", "Tumour histone sequencing"],
  "p96-hist-age": ["treatment-received", "Mean age at diagnosis was 8.13 years in the histone-mutant group and 4.57 years in the wild-type group.", "age", "Tumour histone sequencing"],
  "p96-hist-cox-mutant": ["overall-survival", "The adjusted hazard ratio for death with the histone mutation versus wild type was 4.277.", "hist", "Tumour histone sequencing"],
  "p96-hist-cox-histology": ["overall-survival", "The adjusted hazard ratio for histology was 1.93. The table does not specify the reference category.", "wide", "Tumour histone sequencing"],
  "p96-hist-cox-age": ["overall-survival", "The adjusted hazard ratio for death per year of age at diagnosis was 0.96.", "wide", "Tumour histone sequencing"],

  "p96-dc-progression": ["clinical-progression", "Progression after radiotherapy excluded 11 of 20 children screened for vaccination.", "entry"],
  "p96-dc-production": ["treatment-received", "Investigators prepared vaccines for all nine enrolled children.", "entry"],
  "p96-dc-doses": ["treatment-received", "The children received 44 induction doses in total.", "entry"],
  "p96-dc-withdrawal": ["treatment-discontinuation", "One of nine children missed the final induction dose because the tumour progressed.", "withdrawal"],
  "p96-dc-maintenance": ["treatment-received", "Three children had received maintenance doses by the time of reporting.", "maintenance"],
  "p96-dc-boosts": ["treatment-received", "The team gave four maintenance doses in total.", "maintenance"],
  "p96-dc-ongoing": ["treatment-received", "Three children remained on study in the maintenance phase.", "maintenance"],
  "p96-dc-bleed": ["adverse-event", "An intratumoral haemorrhage during induction delayed doses 3 and 4.", "bleed"],
  "p96-dc-bone": ["adverse-event", "The safety table lists grade 3 osteomyelitis in a child with recurrent biopsy-tract infection.", "bone"],
  "p96-dc-blood": ["treatment-received", "Blood cells from eight of nine children recognised tumour lysate during vaccination.", "immune", "Blood T cell proliferation after stimulation"],
  "p96-dc-csf": ["treatment-received", "Investigators detected an immune response in cerebrospinal fluid in 2 of 9 children.", "csf", "Cerebrospinal fluid T cell proliferation"],
  "p96-dc-specific": ["treatment-received", "The team identified a tumour-specific response in cerebrospinal fluid in one child.", "csf", "Cerebrospinal fluid T cell proliferation"],
  "p96-dc-proliferation-1-lysate": ["treatment-received", "For DIPG-DC001, the last numeric reading for tumour lysate stimulation was 3.2% proliferating T cells.", "cells", "Blood T cell proliferation after stimulation"],
  "p96-dc-proliferation-1-klh": ["treatment-received", "For DIPG-DC001, the last numeric reading for KLH stimulation was 3.5% proliferating T cells.", "cells", "Blood T cell proliferation after stimulation"],
  "p96-dc-proliferation-2-lysate": ["treatment-received", "For DIPG-DC002, the last numeric reading for tumour lysate stimulation was 4% proliferating T cells.", "cells", "Blood T cell proliferation after stimulation"],
  "p96-dc-proliferation-2-klh": ["treatment-received", "For DIPG-DC002, the last numeric reading for KLH stimulation was 3.6% proliferating T cells.", "cells", "Blood T cell proliferation after stimulation"],
  "p96-dc-proliferation-3-lysate": ["treatment-received", "For DIPG-DC003, the last numeric reading for tumour lysate stimulation was 3.4% proliferating T cells.", "cells", "Blood T cell proliferation after stimulation"],
  "p96-dc-proliferation-3-klh": ["treatment-received", "For DIPG-DC003, the last numeric reading for KLH stimulation was 14.7% proliferating T cells.", "cells", "Blood T cell proliferation after stimulation"],
  "p96-dc-proliferation-4-lysate": ["treatment-received", "For DIPG-DC004, the last numeric reading for tumour lysate stimulation was 3.6% proliferating T cells.", "cells", "Blood T cell proliferation after stimulation"],
  "p96-dc-proliferation-4-klh": ["treatment-received", "For DIPG-DC004, the last numeric reading for KLH stimulation was 7.6% proliferating T cells.", "cells", "Blood T cell proliferation after stimulation"],
  "p96-dc-proliferation-5-lysate": ["treatment-received", "For DIPG-DC006, the last numeric reading for tumour lysate stimulation was 9.6% proliferating T cells.", "cells", "Blood T cell proliferation after stimulation"],
  "p96-dc-proliferation-5-klh": ["treatment-received", "For DIPG-DC006, the last numeric reading for KLH stimulation was 42% proliferating T cells.", "cells", "Blood T cell proliferation after stimulation"],
  "p96-dc-proliferation-6-lysate": ["treatment-received", "For DIPG-DC007, the last numeric reading for tumour lysate stimulation was 3.3% proliferating T cells.", "cells", "Blood T cell proliferation after stimulation"],
  "p96-dc-proliferation-6-klh": ["treatment-received", "For DIPG-DC007, the last numeric reading for KLH stimulation was 9.3% proliferating T cells.", "cells", "Blood T cell proliferation after stimulation"],
  "p96-dc-proliferation-7-klh": ["treatment-received", "For DIPG-DC008, the last numeric reading for KLH stimulation was 20% proliferating T cells.", "cells", "Blood T cell proliferation after stimulation"],
  "p96-dc-proliferation-8-lysate": ["treatment-received", "For DIPG-DC009, the last numeric reading for tumour lysate stimulation was 31.7% proliferating T cells.", "cells", "Blood T cell proliferation after stimulation"],
  "p96-dc-proliferation-8-klh": ["treatment-received", "For DIPG-DC009, the last numeric reading for KLH stimulation was 18.3% proliferating T cells.", "cells", "Blood T cell proliferation after stimulation"],
  "p96-dc-proliferation-9-lysate": ["treatment-received", "For DIPG-DC010, the last numeric reading for tumour lysate stimulation was 4.3% proliferating T cells.", "cells", "Blood T cell proliferation after stimulation"],
  "p96-dc-proliferation-9-klh": ["treatment-received", "For DIPG-DC010, the last numeric reading for KLH stimulation was 26.6% proliferating T cells.", "cells", "Blood T cell proliferation after stimulation"],

  "p96-laser-os": ["overall-survival", "Median overall survival after laser ablation for glioblastoma was 11.5 months.", "laser"],
  "p96-laser-pfs": ["progression-free-survival", "Median progression-free survival after laser ablation for glioblastoma was 6.6 months.", "laser"],
  "p96-laser-alive": ["overall-survival", "At the time of the report, 8 of 54 patients were alive. Follow-up varied.", "laser"],
  "p96-laser-line-os": ["overall-survival", "Median overall survival from ablation was 9.1 months for frontline treatment and 11.8 months for recurrence.", "line"],
  "p96-laser-line-pfs": ["progression-free-survival", "Median progression-free survival from ablation was 3.6 months for frontline treatment and 7.3 months for recurrence.", "line"],
  "p96-laser-diagnosis": ["overall-survival", "From diagnosis, median survival was 22.3 months for the recurrence group and 9.1 months for the frontline group.", "selection"],
  "p96-laser-site-os": ["overall-survival", "Median overall survival after ablation was 11.3 months for lobar glioblastoma and 11.5 months for deep lesions.", "site"],
  "p96-laser-site-pfs": ["progression-free-survival", "Median progression-free survival after ablation was 6.8 months for lobar glioblastoma and 6 months for deep lesions.", "site"],
  "p96-laser-complications": ["adverse-event", "The results section reports 9 complications requiring further care within 30 days of 58 laser treatments.", "harm"],
  "p96-laser-edema": ["adverse-event", "The investigators recorded 3 complications involving cerebral oedema within 30 days of laser ablation.", "harm"],
  "p96-laser-seizures": ["adverse-event", "The investigators recorded 3 complications involving seizures within 30 days of laser ablation.", "harm"],
  "p96-laser-hydro": ["adverse-event", "The investigators recorded 1 complication involving hydrocephalus within 30 days of laser ablation.", "harm"],
  "p96-laser-sodium": ["adverse-event", "The investigators recorded 1 complication involving hyponatraemia within 30 days of laser ablation.", "harm"],
  "p96-laser-infection": ["adverse-event", "The investigators recorded 1 complication involving infection within 30 days of laser ablation.", "harm"],
  "p96-laser-deaths": ["early-death", "The study recorded 2 perioperative deaths across 58 laser treatments.", "deaths"],
  "p96-laser-volume": ["adverse-event", "Mean tumour volume was 15.5 cubic centimetres in cases with complications and 11.7 in those without.", "volume"],
  "p96-laser-site-harm": ["adverse-event", "Complications occurred in 5 of 40 lobar cases and 4 of 18 deep cases.", "site"],
  "p96-laser-front-death": ["early-death", "Two of 17 patients died around the time of frontline ablation and received no further therapy.", "deaths"],
  "p96-laser-front-crt": ["treatment-received", "After frontline laser ablation, 15 of 17 patients received standard chemoradiation.", "line"],
  "p96-laser-yellow-mean": ["local-treatment-success", "At the yellow threshold, the mean treated fraction of tumour volume was 93.3%.", "coverage"],
  "p96-laser-yellow-high": ["local-treatment-success", "The authors reported 38 of 50 cases with at least 90% coverage at the yellow thermal threshold.", "coverage"],
  "p96-laser-yellow-total": ["local-treatment-success", "The authors reported 21 of 50 cases with total or supratotal ablation at the yellow thermal threshold.", "coverage"],
  "p96-laser-blue-mean": ["local-treatment-success", "At the blue threshold, the mean treated fraction of tumour volume was 88%.", "coverage"],
  "p96-laser-blue-high": ["local-treatment-success", "The authors reported 33 of 50 cases with at least 90% coverage at the blue thermal threshold.", "coverage"],
  "p96-laser-blue-total": ["local-treatment-success", "The report gives 17% for total or supratotal ablation at the blue threshold.", "blue"],
  "p96-laser-mgmt-os": ["overall-survival", "After laser treatment, overall survival was 11.6 months with MGMT promoter methylation and 11.1 months without it.", "marker", "MGMT promoter methylation"],
  "p96-laser-mgmt-pfs": ["progression-free-survival", "After laser treatment, progression-free survival was 6 months with MGMT promoter methylation and 6.3 months without it.", "marker", "MGMT promoter methylation"],
  "p96-laser-egfr-os": ["overall-survival", "After laser treatment, overall survival was 11.4 months with EGFR amplification and 8.6 months without it.", "marker", "EGFR amplification"],
  "p96-laser-egfr-pfs": ["progression-free-survival", "After laser treatment, progression-free survival was 6.7 months with EGFR amplification and 4.4 months without it.", "marker", "EGFR amplification"],
  "p96-laser-marker-idh": ["treatment-received", "The authors reported IDH-1 mutation in 2 of 45 cases with known status.", "marker", "IDH-1 mutation"],
  "p96-laser-marker-mgmt": ["treatment-received", "The authors reported MGMT methylation in 21 of 45 cases with known status.", "marker", "MGMT methylation"],
  "p96-laser-marker-codeletion": ["treatment-received", "The authors reported 1p19q deletion in 4 of 23 cases with known status.", "marker", "1p19q deletion"],
  "p96-laser-marker-egfr": ["treatment-received", "The authors reported EGFR amplification in 12 of 27 cases with known status.", "marker", "EGFR amplification"],

  "p96-vac-combo": ["treatment-received", "Five of eight adults also received a checkpoint inhibitor.", "vac"],
  "p96-vac-duration": ["treatment-received", "Median treatment duration was 158 days.", "vac"],
  "p96-vac-interrupt": ["treatment-discontinuation", "One adult interrupted vaccination after eight injections and resumed 20 months later.", "pause"],
  "p96-vac-restart": ["treatment-discontinuation", "The reported interruption lasted 20 months.", "pause"],
  "p96-vac-local": ["adverse-event", "Two patients had grade 1 injection site reactions. The investigators saw no regimen-limiting toxicity.", "vacSafe"],
  "p96-vac-other": ["adverse-event", "Investigators recorded eight other grade 1 events attributed to treatment but unrelated to the vaccine. They reported no higher-grade treatment-related events.", "vacSafe"],
  "p96-vac-immune": ["treatment-received", "Five of eight adults developed a mutation-specific immune response in blood.", "el", "Mutation-specific interferon gamma ELISpot in blood"],
  "p96-vac-improved": ["objective-response", "The enhancing area on MRI decreased temporarily in six of eight adults.", "area"],
  "p96-vac-os": ["overall-survival", "Median overall survival from the start of vaccination was 12.8 months.", "vac"],
  "p96-vac-pfs": ["progression-free-survival", "Median progression-free survival from the start of vaccination was 6.2 months.", "vac"],
  "p96-vac-complete": ["complete-response", "One of eight adults had sustained complete remission.", "remission"],
  "p96-vac-length": ["complete-response", "After apparent progression, one patient had a complete remission lasting more than 31 months.", "remission"],
  "p96-vac-pseudo": ["clinical-progression", "One patient receiving vaccine without a checkpoint inhibitor had apparent progression within 6 weeks of the first detectable immune response. Investigators classified it as pseudoprogression.", "pseudo"],
  "p96-vac-stable": ["clinical-progression", "In one adult also receiving a checkpoint inhibitor, imaging stabilised from week 22 after an early increase in tumour size.", "pseudo"],
  "p96-vac-test-age": ["treatment-received", "The study found no clear association between peripheral immune response and age (p = 0.6).", "small", "Mutation-specific interferon gamma ELISpot in blood"],
  "p96-vac-test-sex": ["treatment-received", "The study found no clear association between peripheral immune response and sex (p = 0.46).", "small", "Mutation-specific interferon gamma ELISpot in blood"],
  "p96-vac-test-kpi": ["treatment-received", "The study found no clear association between peripheral immune response and performance status (p = 0.75).", "small", "Mutation-specific interferon gamma ELISpot in blood"],
  "p96-vac-test-surgery": ["treatment-received", "The study found no clear association between peripheral immune response and extent of resection (p = 0.94).", "small", "Mutation-specific interferon gamma ELISpot in blood"],
  "p96-vac-test-size": ["treatment-received", "The study found no clear association between peripheral immune response and tumour size (p = 0.08).", "small", "Mutation-specific interferon gamma ELISpot in blood"],
  "p96-vac-test-time": ["treatment-received", "The study found no clear association between peripheral immune response and time from diagnosis to vaccination (p = 0.06).", "small", "Mutation-specific interferon gamma ELISpot in blood"],
  "p96-vac-test-combo": ["treatment-received", "The study found no clear association between peripheral immune response and concurrent checkpoint inhibition (p = 0.57).", "small", "Mutation-specific interferon gamma ELISpot in blood"],
  "p96-vac-test-steroids": ["treatment-received", "The study found no clear association between peripheral immune response and baseline dexamethasone use (p = 0.15).", "small", "Mutation-specific interferon gamma ELISpot in blood"],
  "p96-vac-onset": ["treatment-received", "Among immune responders, median time to detection was 4 weeks.", "onset", "Mutation-specific interferon gamma ELISpot in blood"],
  "p96-vac-injections": ["treatment-received", "The median number of injections before a detectable response was two.", "onset", "Mutation-specific interferon gamma ELISpot in blood"],
  "p96-vac-decline": ["treatment-received", "The strength of the blood response declined in four of five responders.", "onset", "Mutation-specific interferon gamma ELISpot in blood"],
  "p96-vac-sustained": ["treatment-received", "The authors describe sustained responses in 80% of immune responders.", "onset", "Mutation-specific interferon gamma ELISpot in blood"],
  "p96-vac-responders": ["objective-response", "All five immune responders showed temporary improvement on MRI.", "onset"],
  "p96-vac-pla": ["treatment-received", "The tissue assay showed colocalisation in all seven available samples.", "pla", "Proximity ligation assay"],
  "p96-vac-ihc": ["treatment-received", "In the two cases selected for favourable outcomes, the positive cell fractions were 82% and 85%.", "pla", "MHC class II positive cells"],
  "p96-vac-signal": ["treatment-received", "In the two cases selected for favourable outcomes, the assay recorded 2,100 and 1,937 spots per field.", "pla", "Proximity ligation signal"],
  "p96-vac-doses": ["treatment-received", "Adults received a median of eight vaccinations.", "vac"],
  "p96-vac-late": ["treatment-received", "An adult with early radiographic progression had a first detectable immune response at 18 weeks.", "pseudo", "Mutation-specific interferon gamma ELISpot in blood"],
  "p96-vac-loss": ["treatment-received", "In one adult, a previously detectable immune response disappeared just before tumour progression.", "onset", "Mutation-specific interferon gamma ELISpot in blood"],
  "p96-vac-clones": ["treatment-received", "Investigators also found three of the ten selected blood T cell clones in cerebrospinal fluid in the patient who had a complete remission.", "clones", "T cell receptor sequencing"],
};

const studies: Record<string, { cancer: string; intervention: ResultBindingInput["intervention"] }> = {
  "22661320": { cancer: "dipg-dmg", intervention: [] },
  "29755954": { cancer: "dipg-dmg", intervention: [{ kind: "strategy", id: "dendritic-cell-vaccination-after-radiation" }] },
  "30137606": { cancer: "glioblastoma", intervention: [{ kind: "procedure", id: "mri-guided-laser-ablation" }] },
  "37735561": { cancer: "dipg-dmg", intervention: [{ kind: "strategy", id: "h3k27m-vaccine-with-or-without-pd1-blockade" }] },
};

type Clinical = Extract<PaperResultInput, { endpoint: string }>;
export function appendPool96(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  if (name !== "glioblastoma-mgmt") return;
  const extra: SliceAddition = { cohorts, bindings: [], claims: [], defeaters: [] };
  for (const [pmid, rows] of Object.entries(results)) {
    const study = studies[pmid];
    for (const row of rows as Clinical[]) {
      const result = row.id!;
      const [endpoint, statement, limit, assay] = readings[result];
      const situation = { cancer: row.cohort === "p96-hist-both" ? "paediatric-high-grade-glioma" : study.cancer };
      const intervention = row.cohort === "p96-dc-screen"
        ? [{ kind: "radiotherapy" as const, id: "focal-radiotherapy" }] : study.intervention;
      const contrast = { intervention, comparator: [], assay };
      const id = result + "-claim";
      const prognosis = row.groupBasis !== "single-group"
        && (endpoint === "overall-survival" || endpoint === "progression-free-survival");
      const applicability: Record<string, string> = {};
      if (row.subgroup) applicability.subgroup = limits[limit];
      if (limit === "wide") applicability.imprecise = limits.wide;
      extra.bindings.push({ result, population: situation, ...contrast, comparatorKind: "none", endpoint });
      extra.claims.push({
        id, statement, situation, ...contrast, outcome: { endpoint, timeOrigin: row.timeOrigin },
        kind: row.endpointType === "safety" ? "safety" : prognosis ? "prognosis" : "rate",
        evidence: [{
          result, direction: "supports", applicability,
          inference: prognosis ? "prognostic-association" : row.groupBasis === "single-group" && pmid !== "22661320"
            ? "single-arm" : "rate-description",
        }],
      });
      extra.defeaters.push({
        id: result + "-no-control", target: { claim: id }, basis: { result },
        kind: "undercutting", status: "open",
        statement: "There was no concurrent treatment control. " + limits[limit],
      });
    }
  }
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
