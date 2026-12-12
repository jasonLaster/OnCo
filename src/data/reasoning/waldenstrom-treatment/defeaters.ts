import type { Defeater } from "@/lib/reasoning/argument";

function limit(claim: string, suffix: string, statement: string, basis: Defeater["basis"] = { result: claim }): Defeater {
  return { id: `${claim}-${suffix}`, target: { claim }, kind: "undercutting", status: "open", basis, statement };
}

const aspenExclusions = { quote: { label: "ASPEN exclusion criteria", checkedOn: "2026-12-12", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7596850/",
      text: "Patients with prior BTK inhibitor exposure, disease transformation, active central nervous system lymphoma, clinically significant cardiovascular disease, or who required warfarin or another vitamin K antagonist were excluded." } };

export const defeaters: Defeater[] = [
  {
    id: "wm-aspen-af-selection", kind: "undercutting", status: "residual", target: { claim: "wm-aspen-af" },
    statement: "Fewer people developed atrial fibrillation or flutter with zanubrutinib. ASPEN excluded clinically significant cardiovascular disease.",
    basis: aspenExclusions,
  },
  limit("wm-aspen-primary", "surrogate",
    "The primary response comparison did not establish superiority. Later response rates do not establish an overall survival advantage."),
  {
    id: "wm-aspen-selection", kind: "undercutting", status: "residual", target: { claim: "wm-aspen-primary" },
    statement: "Untreated participants were unsuitable for standard chemoimmunotherapy. Their results may not carry over to everyone considering a first treatment.",
    basis: { quote: { label: "ASPEN eligibility", checkedOn: "2026-12-12", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7596850/",
      text: "Eligible patients had R/R WM after ≥1 prior line of therapy or TN WM unsuitable for standard immunochemotherapy based on the presence of documented comorbidities or risk factors (supplemental Table 2)." } },
  },
  limit("wm-aspen-bleeding", "anticoagulation",
    "ASPEN excluded people who needed a vitamin K antagonist. Its bleeding comparison cannot establish safety with warfarin.",
    aspenExclusions),
  limit("wm-innovate-pfs", "surrogate",
    "Delaying progression does not establish an overall survival benefit. Neither group had reached median overall survival.",
    { quote: { label: "iNNOVATE final analysis", checkedOn: "2026-12-12", url: "https://pubmed.ncbi.nlm.nih.gov/34606378/",
      text: "Median overall survival was not reached in either arm." } }),
  limit("wm-br-practice", "igm-flare",
    "IgM flare occurred with rituximab in iNNOVATE. That trial did not measure the risk with bendamustine and rituximab.",
    { result: "wm-innovate-flare" }),
  limit("wm-drc-response", "igm-flare",
    "IgM flare occurred with rituximab in iNNOVATE. That trial did not measure the risk with DRC.",
    { result: "wm-innovate-flare" }),
  limit("wm-stil-pfs", "surrogate",
    "The pooled progression result cannot establish the size of benefit in Waldenström disease or an overall survival advantage."),
  limit("wm-aspen-wild-deep", "no-control",
    "Everyone in this cohort received zanubrutinib. Responses cannot establish comparative efficacy or an overall survival advantage over ibrutinib."),
  limit("wm-aspen-wild-bleeding", "no-control",
    "Without a control group the bleeding events cannot establish relative risk in wild-type disease.", { result: "wm-aspen-wild-major" }),
  limit("wm-drc-response", "no-control",
    "The single-arm study included minor responses. It cannot compare DRC with bendamustine and rituximab or establish an overall survival benefit."),
  limit("wm-drc-neutropenia", "no-control",
    "Without a control group the observed neutropenia rate cannot establish whether DRC is safer than another regimen."),
  limit("wm-bruin-response", "no-control",
    "The previously exposed group had no concurrent comparator. Response cannot rank pirtobrutinib against venetoclax or establish an overall survival benefit."),
  limit("wm-bruin-toxicity", "no-control",
    "These events occurred during treatment across the whole Waldenström group. There was no control group to estimate excess risk."),
  limit("wm-venetoclax-response", "no-control",
    "The single-arm study pooled prior BTK inhibitor exposures. It cannot establish a post-inhibitor response rate, comparative benefit or an overall survival advantage."),
  limit("wm-venetoclax-neutropenia", "no-control",
    "Without a control group the study cannot compare neutropenia risk with other treatments."),
];
