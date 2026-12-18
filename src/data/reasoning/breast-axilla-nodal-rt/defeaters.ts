import type { Defeater } from "@/lib/reasoning/argument";

function limit(id: string, claim: string, result: string, statement: string, kind: Defeater["kind"] = "undercutting"): Defeater {
  return {
    id: "axrt-limit-" + id, target: { claim: "axrt-" + claim }, basis: { result: "axrt-" + result },
    kind, status: "residual", statement,
  };
}

export const defeaters: Defeater[] = [
  limit("accuracy", "z1071", "z1071", "A false-negative rate counts missed disease among people with remaining cancer. It cannot estimate recurrence, survival or the probability that a particular negative biopsy is wrong."),
  limit("mapping", "sentina", "sentina", "Mapping can fail altogether. A missing sentinel node cannot be counted as a negative biopsy."),
  limit("small", "tad", "tad", "Only one miss among 50 cases with residual disease leaves wide confidence limits. Completion dissection was the reference, so this study cannot demonstrate the safety of leaving it out."),
  limit("paired", "clip", "tad", "Adding clipped-node assessment to sentinel results and performing targeted surgery prospectively used different denominators in one study. Their estimates cannot be counted as independent replications."),
  {
    id: "axrt-limit-bundle", target: { claim: "axrt-omit-alnd" }, kind: "undercutting", status: "residual",
    statement: "Combining at least three nodes, dual tracers and clipped-node retrieval is a post hoc synthesis. The mapping and node-count analyses were separate, and clipped-node retrieval was studied separately. No randomised outcome comparison here validates the entire rule.",
    basis: { quote: { label: "Z1071, results, factors associated with false negatives", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4075763/", checkedOn: "2026-12-11",
      text: "Bivariable analyses found that the likelihood of a false-negative SLN finding was significantly decreased when the mapping was performed with the combination of blue dye and radiolabeled colloid (P = .052; FNR: 10.8% vs. 20.3%) and by examination of at least 3 SLNs (P = .007: 9.1% vs. 21.1%) (Table 3)." } },
  },
  limit("selection", "barrio", "barrio", "This single centre selected patients with several negative nodes. Most had radiation, and 70% had nodal irradiation.", "undermining"),
  limit("barrio-radiation", "barrio", "barrio", "Most participants received nodal radiation. The observed recurrence rate may not apply if both dissection and nodal radiation are omitted."),
  limit("oma", "oma", "oma", "Selection and differences in nodal radiation between groups can influence recurrence. The retrospective cohort lacks a dissection control.", "undermining"),
  limit("joint-omission", "oma", "oma", "Omitting dissection in a cohort where most received nodal irradiation cannot establish that omitting both is safe."),
  limit("itc", "icaro", "icaro", "The pooled rate includes both operations. Selection for dissection and differences in radiation limit causal interpretation.", "undermining"),
  limit("burden", "icaro", "icaro", "Isolated cells are a distinct finding. ICARO cannot answer the same question for micrometastases or macrometastases."),
  limit("registry", "rapchem", "rapchem", "The risk groups had different recommended treatments. Neither the overall rate nor a comparison across groups estimates the effect of withholding radiation.", "undermining"),
  limit("rapchem-risk", "rapchem", "rapchem", "The overall recurrence rate pools patients with and without residual nodal metastases. It cannot estimate risk for the group with a complete nodal response alone."),
  limit("senomac", "senomac", "senomac", "SENOMAC addressed clinically negative nodes at presentation and limited sentinel macrometastases, with frequent nodal radiation. Its results cannot establish omission for residual ypN+ disease."),
  limit("sound", "sound", "sound", "SOUND required small tumours and negative axillary ultrasound before surgery. Its question differs from staging initially involved nodes after chemotherapy."),
  limit("insema", "insema", "insema", "INSEMA concerned clinically node-negative disease and planned conservation. A clinical response after chemotherapy cannot substitute for that starting population."),
  {
    id: "axrt-limit-z0011", target: { claim: "axrt-alnd" }, kind: "undercutting", status: "residual",
    statement: "Z0011 concerned initial breast conservation with no palpable adenopathy and limited sentinel disease. It cannot justify omission for persistent metastases after chemotherapy.",
    basis: { claim: "bsurg-z0011" },
  },
  {
    id: "axrt-limit-stage", target: { claim: "axrt-b51-application" }, kind: "undercutting", status: "residual",
    statement: "B-51 required operable cT1–3 cN1 M0 disease with biopsy confirmation and ypN0 after chemotherapy. It excludes cN2–3, T4 including inflammatory cancer, and residual nodal micro- or macrometastases.",
    basis: { quote: { label: "B-51, eligibility", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12269788/", checkedOn: "2026-12-11",
      text: "Eligible patients had breast cancer that was clinical stage T1 to T3 (tumor size, T1, ≤2 cm; T2, >2 cm but ≤5 cm; T3, >5 cm), N1, and M0 (indicating spread to movable, ipsilateral level I and II axillary lymph nodes but no distant metastasis) and operable at diagnosis, with pathological confirmation of the involvement of axillary nodes by either fine-needle aspiration or core-needle biopsy." } },
  },
  {
    id: "axrt-limit-cells", target: { claim: "axrt-b51-application", assumption: "average-effect-holds-across-operation-and-subtype" }, kind: "undercutting", status: "residual",
    statement: "People with isolated tumour cells could enter B-51. Their outcomes cannot be separated from the pooled estimate.",
    basis: { quote: { label: "B-51, limitations", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12269788/", checkedOn: "2026-12-11",
      text: "Patients with negative axillary nodes after surgery were eligible for the trial even if they had isolated tumor cells remaining (ypN0i+ status). However, we did not collect this information upon trial enrollment, so we do not know the proportion of patients with ypN0i+ status or the specific outcomes in these patients." } },
  },
  {
    ...limit("subtype-transfer", "b51-application", "b51-tnbc", "The pooled result cannot establish a triple-negative-specific effect. The smaller exploratory subgroup has wide confidence limits."),
    target: { claim: "axrt-b51-application", assumption: "average-effect-holds-across-operation-and-subtype" },
  },
  limit("subtype", "b51-tnbc", "b51", "The smaller triple-negative stratum is part of B-51. Its exploratory result may reflect chance and cannot direct treatment by subtype alone."),
  limit("fields", "supremo", "supremo-local", "The randomised question was chest-wall irradiation at intermediate risk. Fewer chest-wall events can matter even without a demonstrated survival difference. SUPREMO does not isolate regional nodal benefit."),
  limit("laterality", "dbcg", "dbcg", "Treatment depended on tumour side. Adjusted associations remain vulnerable to confounding.", "undermining"),
  limit("era", "pmrt", "pmrt", "EBCTCG stratified older mastectomy trials by upfront pathological nodes. Neither the baseline risks nor the relative effect can be assumed to apply after a nodal response."),
  limit("pooled", "nodes", "nodes", "The pooled regional studies include allocation by laterality. They are historical context for B-51 and cannot be added to individual studies as independent confirmation.", "undermining"),
];
