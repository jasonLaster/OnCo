import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-19";
const registry = (id: string) => ({ label: "ClinicalTrials.gov " + id, url: "https://clinicaltrials.gov/study/" + id });
const integral = "NCT04095689";
const parents = ["NCT02574455", "NCT03901339", "NCT01631552", "NCT04454437", "NCT04639986", "NCT05101096"];
function article(pmid: string, pmcid: string, doi: string, journal: string, studies: string[] = []): Pick<PaperInput, "reading" | "pmid" | "doi" | "kind" | "year" | "journal" | "asOf" | "links"> {
  const url = "https://pmc.ncbi.nlm.nih.gov/articles/" + pmcid + "/";
  return {
    kind: "paper", pmid, doi, journal, year: 2026, asOf,
    reading: { version: "published", source: "PubMed Central", pmcid, url, accessed: asOf },
    links: [{ label: "Full text", url }, { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/" }, ...studies.map(registry)],
  };
}
const niravath = article("41661218", "PMC13012616", "10.1158/1078-0432.CCR-25-2649", "Clinical Cancer Research", [integral]);
const summary = "People with triple-negative breast cancer that persisted after anthracycline chemotherapy received docetaxel, pembrolizumab and injections of interleukin-12 gene therapy into the tumour before surgery. The team lowered the injection dose after the first four participants and stopped the study early because of toxicity.";
const tldr = "INTEGRAL stopped early after severe side effects, including two treatment-related deaths.";
export const integralTrial: TrialInput = {
  kind: "trial", id: "integral-tnbc", name: "INTEGRAL", nct: integral, phase: "2", asOf,
  setting: "Nonmetastatic triple-negative breast cancer persisting after anthracyclines, before surgery",
  tldr, summary, result: "One of eight participants had a pathological complete response.",
  drugs: ["docetaxel", "pembrolizumab"], cancers: ["tnbc"], keyPapers: ["paper-niravath-integral"],
  links: [registry(integral), { label: "Primary report", url: "https://pubmed.ncbi.nlm.nih.gov/41661218/" }],
};
export const papersPool586: PaperInput[] = [
  {
    ...niravath, id: "paper-niravath-integral",
    name: "A Phase II Study of Docetaxel and Pembrolizumab plus Interleukin 12 Gene Therapy in Nonmetastatic, Anthracycline-Refractory Triple-Negative Breast Cancer (INTEGRAL)",
    authors: "Niravath P, Anselme AC, Uzair I, et al.", participants: 8, paperType: "nonrandomized-trial", studyRole: "primary-report",
    cancers: ["tnbc"], drugs: ["docetaxel", "pembrolizumab"], trials: ["integral-tnbc"],
    registrations: [{ id: integral, relation: "primary-study", statedIn: "methods" }],
    tldr, summary, whatItMeans: "Only one participant had a pathological complete response. This small study cannot separate the effects of the injections from those of the other treatments.",
    caveats: ["The Results section prints 25% for one of eight participants. The abstract gives 12.5%, consistent with the count.", "The journal corrected the author list to include Ann C. Anselme."],
    links: [...(niravath.links ?? []), { label: "Authorship correction", url: "https://doi.org/10.1158/1078-0432.CCR-26-2886" }],
  },
  {
    ...article("41861751", "PMC13010465", "10.1016/j.esmoop.2026.106905", "ESMO Open", parents),
    id: "paper-rugo-sacituzumab-pooled-safety", name: "Sacituzumab govitecan in patients with metastatic breast cancer: pooled safety analysis of data from patients in North America, Europe, and Asia",
    authors: "Rugo HS, Tolaney SM, Cortés J, et al.", participants: 969, paperType: "observational", studyRole: "pooled-analysis",
    cancers: ["breast-cancer"], drugs: ["sacituzumab-govitecan"], trials: ["ascent", "tropics-02", "nct04454437", "nct04639986", "nct05101096"],
    registrations: parents.map(id => ({ id, relation: "parent-trial" as const, statedIn: "methods" as const })),
    tldr: "Severe adverse events were common during sacituzumab govitecan treatment. Few patients stopped treatment because of them.",
    summary: "Researchers pooled safety reports from people receiving sacituzumab govitecan for metastatic breast cancer. Low neutrophil counts were common in both regional groups. Most fatal events were judged unrelated to treatment.",
    whatItMeans: "The studies counted events that began during the safety monitoring period, even when the drug may have played no part.",
    caveats: ["The regions included different studies. In Asia, starting another cancer treatment ended monitoring early. One study did not collect dose reductions due to adverse events."],
  },
  {
    ...article("41822363", "PMC12978003", "10.2147/BCTT.S577469", "Breast Cancer: Targets and Therapy"),
    id: "paper-zhai-neoadjuvant-sbrt", name: "Efficacy and Safety of Neoadjuvant Stereotactic Body Radiotherapy (SBRT) Combined with Chemoimmunotherapy in Locally Advanced Breast Cancer: A Single-Center, Retrospective Pilot Study",
    authors: "Zhai M, Bi J, Ke Z, et al.", participants: 20, paperType: "observational", studyRole: "primary-report", cancers: ["breast-cancer"],
    tldr: "After combined treatment, surgery found no invasive cancer in the breast or underarm nodes in nine of twenty patients.",
    summary: "One centre reviewed records of people with locally advanced breast cancer who received focused radiotherapy, chemotherapy and immunotherapy before surgery. The treatments varied by patient. Five patients had severe treatment-related side effects.",
    whatItMeans: "Everyone received radiotherapy, so the study cannot show how much it contributed to the response.",
    caveats: ["The study included several breast cancer subtypes and very small groups. Follow-up after surgery was short."],
  },
];
