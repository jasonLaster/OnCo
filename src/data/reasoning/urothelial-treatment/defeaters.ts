import type { Defeater } from "@/lib/reasoning/argument";

export const defeaters: Defeater[] = [
  {
    id: "uro-ev-maintenance", target: { claim: "uro-ev-os" }, kind: "undercutting", status: "residual",
    statement: "Only some patients in the EV-302 chemotherapy arm received maintenance avelumab. The survival comparison cannot tell us what would happen if every eligible patient received maintenance.",
    basis: { quote: { label: "Sternschuss and Rosenberg, EV-302 subsequent therapy", checkedOn: "2026-12-11", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12051594/",
      text: "Maintenance CPI was used in 32.2% of patients (30.4% received avelumab), more frequently in the cisplatin-eligible cohort (37.2% versus 26.7%)." } },
  },
  {
    id: "uro-niagara-components", kind: "undercutting", status: "residual", target: { claim: "uro-niagara-os" },
    statement: "Randomisation occurred before chemotherapy. The trial cannot isolate the survival contribution of durvalumab given after surgery.",
    basis: { quote: { label: "NIAGARA, Methods", url: "https://pubmed.ncbi.nlm.nih.gov/39282910/", checkedOn: "2026-12-11",
      text: "In this phase 3, open-label, randomized trial, we assigned, in a 1:1 ratio, cisplatin-eligible patients with muscle-invasive bladder cancer to receive neoadjuvant durvalumab plus gemcitabine-cisplatin every 3 weeks for four cycles, followed by radical cystectomy and adjuvant durvalumab every 4 weeks for eight cycles (durvalumab group), or to receive neoadjuvant gemcitabine-cisplatin followed by radical cystectomy alone (comparison group)." } },
  },
  {
    id: "uro-niagara-pathology", kind: "undermining", status: "residual", target: { claim: "uro-niagara-pcr" },
    statement: "The higher response rates in the corrected analysis include assessments missed at the original cutoff. They cannot replace the planned statistical test.",
    basis: { result: "uro-niagara-pcr-reanalysis" },
  },
  {
    id: "uro-cm274-survival", kind: "undercutting", status: "residual", target: { claim: "uro-cm274-dfs" },
    statement: "The delay in recurrence does not establish a survival gain. The later overall survival interval includes no difference.",
    basis: { result: "uro-cm274-os" },
  },
  {
    id: "uro-ctdna-selection", kind: "undercutting", status: "residual", target: { claim: "uro-im010-os-positive" },
    statement: "The full trial found no clear survival advantage. An exploratory baseline subgroup cannot establish the value of serial testing.",
    basis: { result: "uro-im010-os" },
  },
  {
    id: "uro-ctdna-negative", kind: "undercutting", status: "residual", target: { claim: "uro-im011-dfs" },
    statement: "Only eligible patients with detected tumour DNA were randomised. These data cannot establish the safety of omitting treatment after a negative test.",
    basis: { quote: { label: "IMvigor011, Methods", checkedOn: "2026-12-11", url: "https://pubmed.ncbi.nlm.nih.gov/41124204/",
      text: "Patients who persistently tested ctDNA-negative did not receive atezolizumab or placebo." } },
  },
  {
    id: "uro-ev-prior-therapy", kind: "undercutting", status: "residual", target: { claim: "uro-ev-os" },
    statement: "EV-302 excluded people previously treated with a PD-1 or PD-L1 inhibitor and those with ongoing moderate or worse neuropathy. Applying this estimate after perioperative immunotherapy is uncertain.",
    basis: { quote: { label: "EV-302 subgroup report, Methods", checkedOn: "2026-12-11", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12361773/",
      text: "Key exclusion criteria included previous exposure to programmed cell death protein 1 or PD-L1 inhibitors or other systemic therapy (except for neoadjuvant or adjuvant chemotherapy after surgery with recurrence >12 months after the completion of therapy), uncontrolled diabetes defined as hemoglobin A1C ≥8% or 7% to <8% with associated diabetes symptoms (polyuria or polydipsia) that are not otherwise explained, ongoing sensory or motor neuropathy of grade ≥2, and previous autoimmune disease for which the patient had received systemic treatment in the previous 2 years; full eligibility criteria can be found in the previously published protocol." } },
  },
  {
    id: "uro-ev-exposure", kind: "undercutting", status: "residual", target: { claim: "uro-ev-toxicity" },
    statement: "The exposure periods differed. The percentages describe what happened during treatment and do not compare risk per month.",
    basis: { quote: { label: "FDA EV-302 review, Safety", checkedOn: "2026-12-11", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11530298/",
      text: "Patients who received EV + Pembro had a longer overall exposure to study treatment than patients who received Plat + Gem (median 9.4 months vs 4.1 months, Table 4)." } },
  },
  {
    id: "uro-ev-ranking", kind: "undercutting", status: "open", target: { claim: "uro-indirect-choice" },
    statement: "The trials lack a randomised comparison between the two combinations in people eligible for cisplatin.",
    basis: { claim: "uro-no-head-to-head" },
  },
  {
    id: "uro-javelin-clock", kind: "undercutting", status: "residual", target: { claim: "uro-javelin-os" },
    statement: "Starting the clock at maintenance excludes patients who progressed during chemotherapy. These medians cannot be compared directly with survival from starting first-line treatment.",
    basis: { quote: { label: "JAVELIN Bladder 100, Methods", checkedOn: "2026-12-11", url: "https://pubmed.ncbi.nlm.nih.gov/32945632/",
      text: "In a phase 3 trial, we randomly assigned patients with unresectable locally advanced or metastatic urothelial cancer who did not have disease progression with first-line chemotherapy (four to six cycles of gemcitabine plus cisplatin or carboplatin) to receive best supportive care with or without maintenance avelumab." } },
  },
];
