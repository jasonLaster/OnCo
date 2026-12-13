import batch from "../paper-results-fulltext-pool230-biomarkers-2026-12.json";
import { definePool, type PoolDesign } from "./ingestion-pool";
import { metastatic } from "./metastatic-tnbc/situations";

// SHA-256 of the PMC JATS before parsing.
// PMC7269810  381c8066da63867fe5046beb9d04009264fcdd024960ab5d4914bd2ef5b837c5
// PMC6325153  b3b861ac0b433a53c772e0a4d63d8c1471dda8ec24128b89cc0a2f7b30132b1c

// The exposures are measured markers within treated patients. No trial
// assigned a marker, and the separate historical series are not control arms.
const breast = (regimen: string): PoolDesign => ({
  slice: "metastatic-tnbc", population: metastatic, intervention: [], comparator: [], comparatorKind: "none", regimen,
});

const designs = {
  all: breast("Checkpoint therapy alone or in combination"),
  free: breast("Checkpoint therapy among patients still free of progression at follow-up"),
  tmb: breast("High versus lower tumour mutation burden during checkpoint therapy"),
  pten: breast("PTEN alteration present versus absent during checkpoint therapy"),
  pd: breast("Positive versus negative PD-L1 staining at screening for pembrolizumab regimens"),
  tmbScreen: breast("High versus lower tumour mutation burden in pembrolizumab recipients with PD-L1 results"),
  ptenScreen: breast("PTEN alteration present versus absent in pembrolizumab recipients with PD-L1 results"),
  duct: {
    slice: "biliary-tract-treatment", population: { cancer: "cholangiocarcinoma", resectability: ["resectable"] },
    intervention: [], comparator: [], comparatorKind: "none", regimen: "High microsatellite instability versus stable microsatellites in resected tumours",
  },
} satisfies Record<string, PoolDesign>;

const limits = {
  pooled: "The trials used different drugs and included different lines of treatment. These results describe the women treated and cannot isolate the benefit of checkpoint therapy.",
  stopped: "This count covers only women who remained free of progression. It cannot estimate how often all treated women stopped because of side effects.",
  tmb: "The sequencing panels could overestimate mutation burden. This small study cannot show whether a high result identifies women who benefit more from immunotherapy.",
  pten: "The study counted loss of a single copy of PTEN without confirming reduced protein expression. It cannot show that a PTEN alteration makes immunotherapy ineffective.",
  joint: "The model accounts for both tumour markers and clinical factors in the same small group. The estimates are related and cannot establish which treatment works better.",
  screen: "Only women on pembrolizumab regimens had PD-L1 results. This smaller group included more women on their first metastatic treatment and cannot establish who benefits from the drug.",
  duct: "Only four resected tumours had high microsatellite instability. The authors give no survival time origin or effect estimate, and the study did not test immunotherapy.",
};

// Tumour prevalence, pathology and immune cell counts have no matching graph
// endpoint. Keep them as paper results, separate from clinical response.
export const pool230 = definePool({
  pool: 230, results: batch, prefix: "p230-", designs, limits,
  additions: {
    "metastatic-tnbc": {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: "p230-ici", n: 62, description: "Women with metastatic triple-negative breast cancer treated on checkpoint inhibitor trials at Dana-Farber" },
        { id: "p230-screen", n: 37, containedIn: "p230-ici", description: "Pembrolizumab recipients with PD-L1 testing at screening" },
        { id: "p230-free", n: 8, containedIn: "p230-ici", description: "Women without disease progression at follow-up" },
      ],
    },
    "biliary-tract-treatment": {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: "p230-cca", n: 308, description: "Patients who had cholangiocarcinoma removed in Heidelberg without prior chemotherapy or radiotherapy" },
        { id: "p230-icca", n: 159, containedIn: "p230-cca", description: "Intrahepatic cholangiocarcinomas" },
        { id: "p230-pcca", n: 106, containedIn: "p230-cca", description: "Perihilar cholangiocarcinomas" },
        { id: "p230-dcca", n: 43, containedIn: "p230-cca", description: "Distal cholangiocarcinomas" },
        { id: "p230-msi", n: 4, containedIn: "p230-cca", overlapsWith: ["p230-icca", "p230-pcca"], description: "Resected tumours with high microsatellite instability on marker testing" },
      ],
    },
  },
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : r.groupBasis === "single-group" ? "rate" : "prognosis",
    inference: r => r.groupBasis === "single-group" ? "observational-rate" : "prognostic-association",
    applicability: (r, { limit }) => r.subgroup ? { subgroup: limit } : {} as Record<string, string>,
    uncontrolled: {
      when: r => r.groupBasis === "single-group",
      note: "There was no concurrent control group. ",
    },
  },
  readings: [
    ["orr", "all", "objective-response", "pooled", "Across the checkpoint therapy trials, 35% of women had an objective response."],
    ["pfs", "all", "progression-free-survival", "pooled", "Median time alive without progression was 4.2 months from the start of immunotherapy."],
    ["os", "all", "overall-survival", "pooled", "Median survival was 16 months from the start of immunotherapy."],
    ["stop", "free", "treatment-discontinuation", "stopped", "Among the 8 women still free of progression at follow-up, 2 stopped treatment because of side effects."],
    ["tmb-orr", "tmb", "objective-response", "tmb", "Response rates were 58% with high tumour mutation burden and 30% with lower burden, but the difference was uncertain."],
    ["pten-orr", "pten", "objective-response", "pten", "During checkpoint therapy, 6% of women with a PTEN alteration responded compared with 48% without one."],
    ["pd-orr", "pd", "objective-response", "screen", "Among women on pembrolizumab regimens, response rates were 57% with positive PD-L1 staining and 35% with negative staining, with an uncertain difference."],
    ["tmb-pfs", "tmb", "progression-free-survival", "tmb", "From the start of immunotherapy, median time alive without progression was 12.5 months with high tumour mutation burden and 3.7 months with lower burden."],
    ["tmb-os", "tmb", "overall-survival", "tmb", "Median survival from starting immunotherapy was 29.2 months with high tumour mutation burden and 14.2 months with lower burden, but the difference was uncertain."],
    ["pten-pfs", "pten", "progression-free-survival", "pten", "From the start of immunotherapy, median time alive without progression was 2.3 months with a PTEN alteration and 6.1 months without one."],
    ["pten-os", "pten", "overall-survival", "pten", "Median survival from starting immunotherapy was 9.7 months with a PTEN alteration and 20.5 months without one."],
    ["tmb-odds-crude", "tmb", "objective-response", "tmb", "Before adjustment, the estimated odds of response were higher with high tumour mutation burden, but the interval included no difference."],
    ["pten-odds-crude", "pten", "objective-response", "pten", "Before adjustment, women with a PTEN alteration had lower odds of responding during checkpoint therapy."],
    ["tmb-odds-clinical", "tmb", "objective-response", "tmb", "After adjustment for clinical factors, high tumour mutation burden was associated with higher odds of response, with a wide range of plausible values."],
    ["pten-odds-clinical", "pten", "objective-response", "pten", "After adjustment for clinical factors, a PTEN alteration was associated with lower odds of response to checkpoint therapy."],
    ["tmb-odds-full", "tmbScreen", "objective-response", "screen", "After accounting for PD-L1 and clinical factors, the link between high tumour mutation burden and response remained uncertain."],
    ["pten-odds-full", "ptenScreen", "objective-response", "screen", "Among women tested for PD-L1, those with a PTEN alteration had lower odds of response after accounting for staining and clinical factors."],
    ["tmb-pfs-crude", "tmb", "progression-free-survival", "tmb", "Before adjustment, high tumour mutation burden was associated with a lower rate of progression or death during checkpoint therapy."],
    ["tmb-os-crude", "tmb", "overall-survival", "tmb", "Before adjustment, the estimated death rate was lower with high tumour mutation burden, but the interval included no difference."],
    ["pten-pfs-crude", "pten", "progression-free-survival", "pten", "Before adjustment, a PTEN alteration was associated with a higher rate of progression or death during checkpoint therapy."],
    ["pten-os-crude", "pten", "overall-survival", "pten", "Before adjustment, women with a PTEN alteration had a higher death rate after starting checkpoint therapy."],
    ["tmb-pfs-clinical", "tmb", "progression-free-survival", "tmb", "After adjustment for clinical factors, high tumour mutation burden was associated with a lower rate of progression or death."],
    ["tmb-os-clinical", "tmb", "overall-survival", "tmb", "After adjustment for clinical factors, the link between tumour mutation burden and overall survival remained uncertain."],
    ["pten-pfs-clinical", "pten", "progression-free-survival", "pten", "After adjustment for clinical factors, a PTEN alteration was associated with a higher rate of progression or death."],
    ["pten-os-clinical", "pten", "overall-survival", "pten", "After adjustment for clinical factors, a PTEN alteration was associated with a higher death rate."],
    ["tmb-pfs-joint", "tmb", "progression-free-survival", "joint", "After accounting for PTEN and clinical factors, high tumour mutation burden was associated with a lower rate of progression or death."],
    ["tmb-os-joint", "tmb", "overall-survival", "joint", "After accounting for PTEN and clinical factors, the link between tumour mutation burden and survival remained uncertain."],
    ["pten-pfs-joint", "pten", "progression-free-survival", "joint", "After accounting for tumour mutation burden and clinical factors, a PTEN alteration was associated with a higher rate of progression or death."],
    ["pten-os-joint", "pten", "overall-survival", "joint", "After accounting for tumour mutation burden and clinical factors, a PTEN alteration was associated with a higher death rate."],
    ["tmb-pfs-full", "tmbScreen", "progression-free-survival", "screen", "In the model including PD-L1, PTEN and clinical factors, high tumour mutation burden was associated with a lower rate of progression or death."],
    ["tmb-os-full", "tmbScreen", "overall-survival", "screen", "In the model including PD-L1, PTEN and clinical factors, the link between tumour mutation burden and survival was uncertain."],
    ["pten-pfs-full", "ptenScreen", "progression-free-survival", "screen", "In the model including PD-L1, mutation burden and clinical factors, a PTEN alteration was associated with a higher rate of progression or death."],
    ["pten-os-full", "ptenScreen", "overall-survival", "screen", "In the model including PD-L1, mutation burden and clinical factors, a PTEN alteration was associated with a higher death rate."],
    ["pd-pfs-full", "pd", "progression-free-survival", "screen", "After accounting for mutation burden, PTEN and clinical factors, the link between PD-L1 staining and progression or death was uncertain."],
    ["pd-os-full", "pd", "overall-survival", "screen", "After accounting for mutation burden, PTEN and clinical factors, the link between PD-L1 staining and overall survival was uncertain."],
    ["cca-os", "duct", "overall-survival", "duct", "In this surgical series, the apparent survival advantage for patients with high microsatellite instability did not reach statistical significance."],
  ],
});
