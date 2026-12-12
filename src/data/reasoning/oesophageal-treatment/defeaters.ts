import type { Defeater } from "@/lib/reasoning/argument";

function limit(id: string, claim: string, result: string, statement: string): Defeater {
  return { id: "oes-" + id, kind: "undercutting", status: "residual", target: { claim: "oes-" + claim }, basis: { result: "oes-" + result }, statement };
}

export const defeaters: Defeater[] = [
  limit("cross-control", "cross-os", "eso-os", "CROSS compared chemoradiation with surgery alone. ESOPEC used an active alternative in adenocarcinoma."),
  limit("cross-sq-size", "cross-sq", "cross-ad", "The smaller squamous subgroup has a wide interval. Separate subgroup estimates cannot establish that the treatment effect differs by histology."),
  {
    id: "oes-cross-sq-stage", kind: "undercutting", status: "residual", target: { claim: "oes-cross-sq" },
    statement: "CROSS enrolled people with clinically resectable, locally advanced disease within a stated range of stage. The squamous estimate rests on a small subgroup of that population and does not extend to earlier or more advanced stages.",
    basis: { quote: { label: "CROSS long-term results, Lancet Oncology abstract", checkedOn: "2026-12-11", url: "https://pubmed.ncbi.nlm.nih.gov/26254683/",
      text: "Patients with clinically resectable, locally advanced cancer of the oesophagus or oesophagogastric junction (clinical stage T1N1M0 or T2-3N0-1M0, according to the TNM cancer staging system, sixth edition)" } },
  },
  limit("cross-ad-scope", "cross-ad", "cross-consistency", "The original trial found no significant interaction across its predefined subgroups. It did not report a separate interaction probability here."),
  limit("cross-response", "cross-pcr-type", "cross-consistency", "The response rates compare tumour types among people who reached surgery. They cannot establish a larger survival benefit in squamous cancer."),
  limit("eso-response", "eso-pcr", "eso-os", "The pathology percentages exclude patients who never had a tumour resection. Survival was analysed in everyone assigned to treatment."),
  limit("eso-secondary", "eso-pfs", "eso-pfs", "Progression-free survival was secondary. The confidence interval was not adjusted for testing multiple endpoints."),
  limit("eso-sequence", "eso-os", "adj-dfs", "Nivolumab was tested separately after surgery, only in people with residual disease after chemoradiation. ESOPEC cannot compare the complete sequence with FLOT."),
  limit("eso-treated", "eso-ae", "eso-ae", "The adverse event percentages count only those who started their assigned treatment."),
  limit("neo-margin", "neo-os", "neo-os", "Recruitment ended early. The upper confidence limit exceeded the non-inferiority margin."),
  limit("neo-regimen", "neo-os", "eso-os", "Most participants received modified MAGIC in the chemotherapy arm. This comparison cannot isolate FLOT as ESOPEC did."),
  limit("adj-selection", "adj-dfs", "adj-dfs", "Everyone had residual cancer after chemoradiation and a resection with clear margins. The trial cannot establish benefit after chemotherapy alone or a complete pathological response."),
  {
    id: "oes-adj-survival", kind: "undercutting", status: "residual", target: { claim: "oes-adj-dfs" },
    statement: "The final overall survival analysis reported at the meeting did not establish that people lived longer. Disease-free survival was the primary endpoint.",
    basis: { quote: { label: "CheckMate 577, final overall survival, ASCO meeting abstract", checkedOn: "2026-12-11",
      url: "https://doi.org/10.1200/JCO.2025.43.16_suppl.4000",
      text: "Median OS was numerically longer with nivolumab vs placebo (51.7 vs 35.3 mo), although the difference was not statistically significant (HR 0.85 [95.87% CI 0.70–1.04]; P = 0.1064; Table)." } },
  },
  limit("key-mixed", "key-os", "key-sq-os", "The whole trial included adenocarcinoma and squamous cancer. Its five-year rate is for the combined population."),
  limit("key-high-mixed", "key-high-os", "key-sq-high-os", "The score of ten or more result pools squamous cancer and adenocarcinoma. The squamous group has its own estimate, and the abstracts read report none for adenocarcinoma alone."),
  limit("key-nested", "key-positive-os", "key-sq-high-os", "The higher score subgroup lies inside this group. Agreement cannot establish the benefit for lower positive scores alone."),
  limit("key-small", "key-low-os", "key-low-os", "Few participants had a score below one. The interval leaves considerable uncertainty."),
  {
    id: "oes-key-formal", kind: "undercutting", status: "residual", target: { claim: "oes-key-sq-high-os" },
    statement: "The later estimate follows the same participants after the formal statistical testing ended.",
    basis: { quote: { label: "KEYNOTE-590 statistical analysis", checkedOn: "2026-12-11", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12670541/",
      text: "No formal hypothesis testing was conducted for this follow-up analysis." } },
  },
  ...["nc-pos", "ni-pos"].map((id): Defeater => ({
    id: "oes-" + id + "-control", kind: "undercutting", status: "residual", target: { claim: "oes-" + id },
    statement: "The combinations shared a chemotherapy control. Similar estimates against that control cannot establish equal effects.",
    basis: { quote: { label: "CheckMate 648 discussion", checkedOn: "2026-12-11", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11077338/",
      text: "CheckMate 648 was not designed to compare outcomes between the nivolumab‐based regimens or to determine which treatment should be used for specific subgroups." } },
  })),
  limit("nc-low", "nc-all", "nc-pos", "The whole-trial estimate includes patients with positive tumour-cell staining. It cannot settle benefit below the threshold."),
  limit("ni-low", "ni-all", "ni-pos", "The whole-trial estimate does not isolate the group with negative tumour-cell staining."),
  limit("ni-progression", "ni-pos", "ni-pfs", "Longer overall survival came without a clear delay in progression or death."),
  limit("rat-tap-post-hoc", "rat-tap-os", "rat-os", "The tumour area subgroup analysis was post hoc. This score is distinct from the combined positive score and the percentage of stained tumour cells."),
  limit("rat-update", "rat-os", "rat-os", "The exploratory follow-up gives different upper confidence limits in the results and abstract. The primary trial test preceded this update."),
  limit("rat-backbone", "rat-pfs", "rat-initial", "The trial allowed different platinum doublets. Its pooled results cannot rank the individual chemotherapy partners."),
];
