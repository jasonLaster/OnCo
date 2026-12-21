import type { PaperInput } from "@/lib/schema";

export const papersMediolaBiopsies: PaperInput[] = [{
  id: "paper-mediola-immune-pathways", kind: "paper", asOf: "2026-12-20",
  name: "PARP inhibition is a modulator of anti-tumor immune response in BRCA-deficient tumors",
  authors: "Staniszewska AD, Armenia J, King M, et al.", journal: "Oncoimmunology", year: 2022,
  doi: "10.1080/2162402X.2022.2083755", pmid: "35756843",
  paperType: "translational", studyRole: "biomarker-substudy", trials: ["nct02734004"],
  pubmedIndex: { pmid: "35756843", pmcid: "PMC9225208", doi: "10.1080/2162402X.2022.2083755",
    publicationTypes: ["Journal Article", "Research Support, Non-U.S. Gov't"], registrations: ["NCT02734004"] },
  reading: { version: "published", source: "PubMed Central", pmcid: "PMC9225208", accessed: "2026-12-20" },
  tldr: "In MEDIOLA, two immune pathways became more active in breast tumours from five of six people after treatment with olaparib.",
  summary: "Researchers compared tumour samples taken before and during treatment for BRCA-mutated breast cancer. Activity in the STING and type I interferon pathways rose in five people. One increase was small. The person without a rise in STING had early disease progression. Separately, the researchers found that STING and CD8 T-cell gene activity tended to track together across cancers in The Cancer Genome Atlas.",
  findings: [],
  whatItMeans: "The biopsies show how immune signals changed during treatment. They cannot establish whether those changes predict who benefits.",
  caveats: ["Five people had their second biopsy after four weeks of olaparib alone. The sixth had eight weeks of olaparib alone followed by four weeks of olaparib with durvalumab."],
  links: [
    { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9225208/" },
    { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/35756843/" },
    { label: "MEDIOLA registration", url: "https://clinicaltrials.gov/study/NCT02734004" },
  ],
  tags: ["mediola"],
}];
