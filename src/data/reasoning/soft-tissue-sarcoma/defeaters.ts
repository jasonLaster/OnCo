import type { Defeater } from "@/lib/reasoning/argument";
import { id } from "./cohorts";

function limit(key: string, target: string, statement: string, basis: Defeater["basis"], status: "open" | "residual" = "residual"): Defeater {
  return { id: id(key), target: { claim: id(target) }, status, kind: "undercutting", statement, basis };
}
const quote = (url: string, label: string, text: string) => ({ quote: { url, label, text, checkedOn: "2026-12-12" } });
const abstract = (pmid: string, label: string, text: string) => quote("https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/", label, text);

export const defeaters: Defeater[] = [
  limit("isg-risk", "isg-os", "The trial enrolled adults with deep, high-grade limb or trunk wall sarcomas in five specific histologies.",
    abstract("28499583", "ISG eligibility", "Eligible patients were aged 18 years or older with localised, high-risk (high malignancy grade, 5 cm or longer in diameter, and deeply located according to the investing fascia), soft-tissue sarcoma of the extremities or trunk wall and belonging to one of five histological subtypes: high-grade myxoid liposarcoma, leiomyosarcoma, synovial sarcoma, malignant peripheral nerve sheath tumour, and undifferentiated pleomorphic sarcoma.")),
  limit("isg-primary", "isg-os", "Survival was secondary. The final disease-free survival comparison was inconclusive.",
    abstract("32421444", "ISG final analysis", "Primary and secondary end points were disease-free survival (DFS) and overall survival (OS), estimated using the Kaplan-Meier method and compared using Cox models adjusted for treatment and stratification factors.")),
  limit("isg-scope", "isg-dfs", "Both groups received chemotherapy. The study cannot tell us whether to give chemotherapy before surgery at all.",
    abstract("32421444", "ISG randomisation", "Patients were randomly assigned in a 1:1 ratio to receive three cycles of A+I or HT.")),
  limit("strass-subgroup", "strass-rfs", "A pooled analysis suggests a possible benefit in selected liposarcomas. It includes off-trial patients and cannot overturn the overall randomised result.",
    { claim: id("strexit-rfs") }),
  limit("strexit-selection", "strexit-rfs", "This exploratory signal was concentrated in well-differentiated and lower-grade dedifferentiated liposarcoma. It cannot establish routine benefit.",
    abstract("35833413", "STRASS and STREXIT pooled analysis", "In particular, patients with well-differentiated liposarcoma and G1-2 dedifferentiated liposarcoma (G1-2 DDLPS, n=266) treated with RT+S had better ARFS (HR, 0.63; 95% CI, 0.40-0.97) while patients with G3 DDLPS and leiomyosarcoma had not."), "open"),
  limit("eortc-survival", "eortc-response", "More shrinkage did not translate into proven longer survival.", { claim: id("eortc-os") }),
  limit("eortc-fitness", "eortc-pfs", "The intensified regimen was studied in younger adults with good performance status and high-grade disease.",
    abstract("24618336", "EORTC eligibility", "We included patients with locally advanced, unresectable, or metastatic high-grade soft-tissue sarcoma, age 18-60 years with a WHO performance status of 0 or 1.")),
  limit("lms-fitness", "lms-fever", "People with poor performance status or prior chemotherapy were outside this comparison.",
    abstract("35835135", "LMS trial eligibility", "Eligible patients were aged 18 years or older, had an Eastern Cooperative Oncology Group performance status of 0-1, and had metastatic or relapsed unresectable leiomyosarcomas that had not previously been treated with chemotherapy.")),
  limit("lms-maintenance", "lms-os", "Only leiomyosarcoma was studied. The comparison cannot isolate the effect of maintenance.",
    abstract("39231341", "LMS trial design", "Patients were randomly assigned to receive either single-agent doxorubicin (six cycles) or doxorubicin plus trabectedin (six cycles), with continued trabectedin as maintenance therapy in patients in the doxorubicin-trabectedin group who did not have disease progression.")),
  limit("geddis-subgroup", "geddis-landmark", "Exploratory analyses found no clear difference in treatment effect by histology. They cannot establish equivalence in leiomyosarcoma.",
    quote("https://pmc.ncbi.nlm.nih.gov/articles/PMC5622179/", "GeDDiS subgroup analyses", "Further subgroup analyses were done comparing leiomyosarcoma versus other sarcomas (p=0·14), and uterine leiomyosarcoma versus other sarcomas (p=0·38), but again no differential effect was evident")),
  limit("announce-confirmation", "announce-os", "The earlier survival signal did not replicate in the confirmatory study.",
    abstract("32259228", "ANNOUNCE conclusion", "The findings did not confirm the overall survival benefit observed in the phase 2 trial.")),
  limit("palette-scope", "palette-pfs", "The trial excluded liposarcoma and did not show that pazopanib prolonged life.",
    abstract("22595799", "PALETTE population", "We investigated the effect of pazopanib on progression-free survival in patients with metastatic non-adipocytic soft-tissue sarcoma after failure of standard chemotherapy.")),
  limit("trab-subsequent", "trab-os", "Most people received further treatment, complicating interpretation of overall survival.",
    abstract("31173362", "Final survival analysis", "Sensitivity analyses of OS suggest confounding by post-study anticancer therapies, which were utilized in most patients in both treatment arms (71% vs 69%, respectively).")),
  limit("trab-histology", "trab-pfs", "The liposarcoma evidence covers dedifferentiated, myxoid round cell and pleomorphic subtypes.",
    quote("https://clinicaltrials.gov/study/NCT01343277", "Trabectedin trial eligibility", "Histologically proven, unresectable, locally advanced or metastatic liposarcoma (dedifferentiated, myxoid round cell, or pleomorphic) or leiomyosarcoma.")),
  limit("eri-histology", "eri-os", "The overall survival advantage was seen in liposarcoma. It was not established in leiomyosarcoma.", { claim: id("eri-lms-os") }),
  limit("eri-subgroup", "eri-lipo-os", "The subgroup shares participants with the full trial. The two reports cannot establish a treatment interaction by themselves.",
    abstract("28854066", "Eribulin subgroup analysis", "We now report the histology-specific subgroup analysis of the efficacy and safety of eribulin compared with dacarbazine in patients with LPS, an independently randomized stratified subgroup of this phase III trial.")),
  limit("spear-no-control", "spear-response", "SPEARHEAD had no control group. Tumour responses cannot establish a survival advantage over chemotherapy.",
    abstract("38554725", "SPEARHEAD design", "SPEARHEAD-1 was an open-label, non-randomised, phase 2 trial done across 23 sites in Canada, the USA, and Europe."), "open"),
  limit("spear-eligibility", "spear-response", "A general HLA match is insufficient. Confirm an eligible allele and tumour antigen expression before applying these data.",
    quote("https://pmc.ncbi.nlm.nih.gov/articles/PMC11419333/", "SPEARHEAD eligibility", "expression of human leukocyte antigen (HLA)-A*02:01, *02:02, *02:03, *02:06, or other *02 alleles with the same protein sequence as those in the peptide-binding domain (excluding HLA-A*02:05)")),
  limit("spear-survival", "spear-os", "Survival from infusion in this mixed single-arm cohort cannot show how much treatment prolonged life.", { result: id("spear-os") }, "open"),
];
