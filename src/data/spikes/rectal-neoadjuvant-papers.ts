import type { PaperInput } from "@/lib/schema";
import { CRC, doi, pubmed } from "./colorectal-evidence-shared";

// Europe PMC indexed abstract, checked 2026-12-11. The primary report supplies the original trial size.
export const rectalNeoadjuvantPapers: PaperInput[] = [
  {
    id: "paper-conroy-prodige-23-long-term-ann-oncol-2024", kind: "paper", asOf: "2026-12-11",
    name: "Total neoadjuvant therapy with mFOLFIRINOX versus preoperative chemoradiotherapy in patients with locally advanced rectal cancer: long-term results of the UNICANCER-PRODIGE 23 trial",
    tldr: "In this trial of locally advanced rectal cancer, seven-year survival was higher in the group that had intensive chemotherapy before chemoradiotherapy.",
    summary: "The French trial compared two ways of treating rectal cancer below the peritoneal reflection, staged T3 or T4 on magnetic resonance imaging. One group had six cycles of modified FOLFIRINOX before chemoradiotherapy, surgery and six cycles of chemotherapy. The other started with chemoradiotherapy and had twelve cycles of chemotherapy after surgery. Median follow-up was 82.2 months.",
    authors: "Conroy T, Castan F, Etienne PL, et al.", journal: "Ann Oncol", year: 2024,
    doi: "10.1016/j.annonc.2024.06.019", pmid: "38986769", participants: 461, paperType: "rct", studyRole: "updated-analysis",
    findings: [
      "Seven-year disease-free survival was 67.6 percent with induction chemotherapy and 62.5 percent with chemoradiotherapy first.",
      "Seven-year overall survival was 81.9 and 76.1 percent respectively. The difference in restricted mean survival time was 4.37 months (95 percent confidence interval 0.35 to 8.38).",
    ],
    whatItMeans: "The advantage in disease-free survival persisted, and the longer follow-up also showed a difference in overall survival.",
    caveats: ["Overall survival was a secondary endpoint.", "Both groups had planned postoperative chemotherapy. The trial cannot tell us whether it can be omitted."],
    links: [doi("10.1016/j.annonc.2024.06.019", "Ann Oncol 2024"), pubmed("38986769"), { ...pubmed("33862000"), label: "Primary report" }],
    cancers: [CRC, "rectal-cancer"], trials: ["prodige-23"], drugs: ["folfirinox"], technologies: ["radiotherapy"],
    terms: ["total-neoadjuvant-therapy", "chemoradiation"], related: ["paper-conroy-prodige-23-neoadjuvant-folfirinox-rectal-lancet-oncol-2021"],
    tags: ["colorectal-evidence", "reasoning-pilot"],
  },
];
