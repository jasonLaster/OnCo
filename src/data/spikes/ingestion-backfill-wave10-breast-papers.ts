import type { PaperInput } from "@/lib/schema";
import type { Spike } from "./index";

const pattern: PaperInput = {
  id: "paper-yu-pattern-adjuvant-carboplatin-jama-oncol-2020",
  kind: "paper",
  name: "Adjuvant paclitaxel and carboplatin after surgery for triple-negative breast cancer",
  tldr: "After upfront surgery, paclitaxel plus carboplatin delayed recurrence or death compared with an anthracycline-containing chemotherapy regimen.",
  asOf: "2026-12-11",
  authors: "Yu KD, Ye FG, He M, et al.",
  journal: "JAMA Oncology",
  year: 2020,
  pmid: "32789480",
  doi: "10.1001/jamaoncol.2020.2965",
  paperType: "rct",
  studyRole: "primary-report",
  participants: 647,
  cancers: ["tnbc"],
  drugs: ["paclitaxel", "carboplatin", "cyclophosphamide", "epirubicin", "fluorouracil", "docetaxel"],
  analysisTiming: { medianFollowUpMonths: 62 },
  pubmedIndex: {
    pmid: "32789480",
    doi: "10.1001/jamaoncol.2020.2965",
    pmcid: "PMC7426881",
    publicationTypes: ["Journal Article", "Randomized Controlled Trial", "Clinical Trial, Phase III"],
    registrations: ["NCT01216111"],
  },
  summary: "PATTERN randomized women with operable triple-negative breast cancer after definitive surgery to paclitaxel plus carboplatin or cyclophosphamide, epirubicin and fluorouracil followed by docetaxel.",
  whatItMeans: "Disease-free survival favored the carboplatin regimen. The study did not establish an overall survival difference.",
  caveats: [
    "The study compared entire postoperative regimens and excluded people who received preoperative anticancer treatment.",
    "The analyses by inherited DNA repair variants were exploratory and did not establish a biomarker for choosing platinum.",
  ],
  links: [
    { label: "Journal article", url: "https://doi.org/10.1001/jamaoncol.2020.2965" },
    { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/32789480/" },
    { label: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT01216111" },
  ],
};

const spike: Spike = {
  cancerId: "tnbc",
  patch: { keyPapers: [pattern.id] },
  entities: [pattern],
  supplements: [{
    id: "c-trak-tn",
    keyPapers: ["paper-turner-c-trak-tn-ctdna-pembrolizumab-ann-oncol-2023"],
  }, {
    id: "paper-partridge-n-engl-j-med",
    studyRole: "primary-report",
    links: [{ label: "POSITIVE registration", url: "https://clinicaltrials.gov/study/NCT02308085" }],
  }],
};

export default spike;
