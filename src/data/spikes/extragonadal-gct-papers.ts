import type { PaperInput } from "@/lib/schema";
import type { Spike } from "./index";

const cancerId = "extragonadal-germ-cell-tumour";
const chest = "mediastinal-germ-cell-tumour";
const abdomen = "retroperitoneal-germ-cell-tumour";
const classification = "paper-igcccg-classification-jco-1997";

function paper(p: Omit<PaperInput, "kind" | "asOf" | "links"> & { pmid: string; doi: string }): PaperInput {
  return { ...p, kind: "paper", asOf: "2026-12-12", links: [
    { label: p.journal, url: "https://doi.org/" + p.doi },
    { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + p.pmid + "/" },
  ] };
}

const origin = paper({
  id: "paper-scholz-retroperitoneal-gct-ann-oncol-2002", name: "Extragonadal retroperitoneal germ cell tumor: evidence of origin in the testis",
  pmid: "11863093", doi: "10.1093/annonc/mdf003", journal: "Annals of Oncology", year: 2002, authors: "Scholz M, Zehender M, Thalmann GN, et al.",
  paperType: "observational", cancers: [cancerId, abdomen, "testicular"],
  tldr: "A tumour at the back of the abdomen can come from a small testicular cancer that has left a scar.",
  summary: "In this retrospective series, an initial examination had raised no suspicion of testicular cancer. Ultrasound showed abnormalities in everyone scanned. Tissue examination found active tumours in some patients and scars in others.",
  whatItMeans: "Ask about an ultrasound of both testicles even if they feel normal.",
  caveats: ["A scar alone cannot establish where a tumour began. This was a small referral series."],
});

const pooled = paper({
  id: "paper-bokemeyer-extragonadal-gct-jco-2002", name: "Extragonadal germ cell tumors of the mediastinum and retroperitoneum: results from an international analysis",
  pmid: "11919246", doi: "10.1200/JCO.2002.07.062", journal: "Journal of Clinical Oncology", year: 2002, authors: "Bokemeyer C, Nichols CR, Droz JP, et al.",
  paperType: "observational", studyRole: "pooled-analysis", cancers: [cancerId, chest, abdomen],
  tldr: "Where the tumour started mattered more for non-seminoma than for seminoma.",
  summary: "In an international series, non-seminoma starting in the chest had a worse outlook than non-seminoma starting behind the abdomen. For seminoma, initial radiotherapy alone was associated with lower progression-free survival than chemotherapy.",
  whatItMeans: "Ask how the site and the type of tumour affect treatment and the chance of it returning.",
  caveats: ["Treatment was not randomised. The series spans several decades and shares patients with the Hartmann report."],
});

const blood = paper({
  id: "paper-hartmann-mediastinal-blood-disorders-jnci-2000", name: "Hematologic disorders associated with primary mediastinal nonseminomatous germ cell tumors",
  pmid: "10620634", doi: "10.1093/jnci/92.1.54", journal: "Journal of the National Cancer Institute", year: 2000, authors: "Hartmann JT, Nichols CR, Droz JP, et al.",
  paperType: "observational", studyRole: "pooled-analysis", cancers: [cancerId, chest],
  tldr: "A small group of people with non-seminoma starting in the chest also developed a blood cancer.",
  summary: "The investigators reviewed records from European and US centres. All the blood disorders they identified occurred in people with primary mediastinal non-seminoma, sometimes close to the time of diagnosis.",
  whatItMeans: "Ask the team how they check for blood problems and what a change in blood counts might mean.",
  caveats: ["This historical series cannot give an individual risk or attribute the disorders to a particular drug."],
});

const comparison = paper({
  id: "paper-nichols-vip-bep-gct-jco-1998", name: "Randomized comparison of cisplatin and etoposide and either bleomycin or ifosfamide in treatment of advanced disseminated germ cell tumors",
  pmid: "9552027", doi: "10.1200/JCO.1998.16.4.1287", journal: "Journal of Clinical Oncology", year: 1998, authors: "Nichols CR, Catalano PJ, Crawford ED, et al.",
  paperType: "rct", cancers: [cancerId, chest, abdomen, "testicular"], drugs: ["cisplatin", "etoposide", "bleomycin", "ifosfamide"],
  tldr: "The trial found more severe side effects with VIP and no clear difference in survival between VIP and BEP.",
  summary: "Men with advanced germ cell tumours received either ifosfamide or bleomycin alongside cisplatin and etoposide. Severe blood and urinary tract problems were more common in the ifosfamide group.",
  whatItMeans: "Ask how lung health, the planned operation and the risk of low blood counts affect the choice.",
  caveats: ["The trial covered several primary sites. It did not establish a preferred regimen for people facing chest surgery."],
});

const surgery = paper({
  id: "paper-kesler-mediastinal-gct-surgery-jtcvs-2021", name: "Outcomes following surgery for primary mediastinal nonseminomatous germ cell tumors in the cisplatin era",
  pmid: "32446546", doi: "10.1016/j.jtcvs.2020.01.118", journal: "The Journal of Thoracic and Cardiovascular Surgery", year: 2021, authors: "Kesler KA, Stram AR, Timsina LR, et al.",
  paperType: "observational", cancers: [cancerId, chest], drugs: ["bleomycin", "cisplatin"],
  tldr: "Serious breathing problems after chest surgery were more common in patients who had received bleomycin.",
  summary: "Indiana surgeons reviewed operations for primary mediastinal non-seminoma. Tissue removed after chemotherapy could contain dead tissue, teratoma or active cancer. The team also compared severe lung complications by prior bleomycin exposure.",
  whatItMeans: "Bring the chest surgeon into the discussion before the first course of chemotherapy.",
  caveats: ["This review included only people who had surgery at one centre. Treatment and surgical care changed over time."],
});

const rescue = paper({
  id: "paper-richardson-mediastinal-salvage-cancer-2024", name: "High-dose chemotherapy and peripheral blood stem cell transplantation as salvage therapy in primary mediastinal nonseminomatous germ cell tumors: The Indiana University experience",
  pmid: "38768296", doi: "10.1002/cncr.35375", journal: "Cancer", year: 2024, authors: "Richardson NH, Taza F, Abonour R, et al.",
  paperType: "observational", cancers: [cancerId, chest], drugs: ["carboplatin", "etoposide"],
  tldr: "Some patients remained free of cancer after intensive treatment for a mediastinal non-seminoma that had come back. Some died from treatment.",
  summary: "The Indiana team reported outcomes after high-dose carboplatin and etoposide with stem cell support in people whose cancer progressed after cisplatin. The series included patients who had already tried another salvage treatment.",
  whatItMeans: "Ask a transplant centre about the chance of lasting benefit and the risks of intensive treatment.",
  caveats: ["The series had no conventional-dose comparison group. It cannot show which approach works better."],
});

const papers = [origin, pooled, blood, comparison, surgery, rescue];
const spike: Spike = {
  cancerId, entities: papers,
  patch: { keyPapers: [classification, ...papers.map(p => p.id)], trials: ["tiger-trial"] },
  supplements: [
    { id: chest, keyPapers: [classification, pooled.id, blood.id, comparison.id, surgery.id, rescue.id] },
    { id: abdomen, keyPapers: [classification, origin.id, pooled.id, comparison.id], trials: ["tiger-trial"] },
    { id: classification, cancers: [cancerId, chest, abdomen] },
  ],
};
export default spike;
