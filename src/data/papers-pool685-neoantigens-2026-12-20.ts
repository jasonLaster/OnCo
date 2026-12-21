import type { PaperInput } from "@/lib/schema";

const asOf = "2026-12-20";

function article(pmid: string, pmcid: string, doi: string) {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  return {
    kind: "paper" as const, year: 2024, asOf, pmid, doi,
    studyRole: "primary-report" as const,
    reading: { version: "published" as const, source: "PubMed Central", pmcid, url, accessed: asOf },
    links: [
      { label: "Full text", url },
      { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` },
      { label: "Journal article", url: `https://doi.org/${doi}` },
    ],
  };
}

export const papersPool685: PaperInput[] = [
  {
    ...article("39392882", "PMC11468906", "10.1126/sciadv.adn9961"),
    id: "paper-fan-lipopolyplex-mrna-vaccine-2024",
    name: "Lipopolyplex-formulated mRNA cancer vaccine elicits strong neoantigen-specific T cell responses and antitumor activity",
    authors: "Fan T, Xu C, Wu J, et al.",
    journal: "Science Advances",
    paperType: "translational",
    participants: 2,
    registrations: [{ registry: "ChiCTR", id: "ChiCTR2100050688", relation: "primary-study" }],
    tldr: "Two people who received personalised mRNA vaccines alongside other treatments developed T cells that recognised targets from their tumours. These cases cannot establish whether vaccination helped control either cancer.",
    summary: "After experiments in mice, researchers described two people treated at Shanghai East Hospital. One had gastric cancer that had spread to the ovaries and progressed after several treatments. The other had surgery for early luminal B breast cancer and received the vaccine with letrozole and fulvestrant.",
    findings: [
      "The person with gastric cancer had a partial remission on combination treatment. The largest diameter of the target lesion went from 178 mm at baseline to 107 mm at six months. The authors reported 8.4 months without progression.",
      "After six vaccine cycles, T cells from the person with breast cancer responded to 11 of 20 neoantigens. Imaging a year after surgery showed no recurrence or spread.",
      "Both people had low-grade fever and injection-site reactions. The authors reported no serious adverse events in either case and no grade 3 to 4 events in the breast cancer case.",
    ],
    whatItMeans: "The immune responses show that T cells recognised vaccine targets. Both people also received other treatments, so the contribution of the vaccine remains unclear.",
    caveats: [
      "The two cases had different diseases and no comparison group. The Australian study mentioned in the article was separate from the Shanghai cases.",
      "The gastric cancer account names vedolizumab but describes a HER2-directed antibody linked to a drug. The identity of that partner drug is uncertain.",
    ],
    cancers: ["gastric", "breast-hr-positive"],
    drugs: ["pembrolizumab", "letrozole", "fulvestrant"],
    technologies: ["neoantigen-mrna-vaccine"],
  },
  {
    ...article("39394480", "PMC12339364", "10.1038/s41587-024-02420-y"),
    id: "paper-huber-neodisc-antigen-presentation-2024",
    name: "A comprehensive proteogenomic pipeline for neoantigen discovery to advance personalized cancer immunotherapy",
    authors: "Huber F, Arnaud M, Stevenson BJ, et al.",
    journal: "Nature Biotechnology",
    paperType: "methods",
    tldr: "Researchers used NeoDisc to examine which targets tumour cells could display to immune cells. Different samples from the same melanoma showed different degrees of damage to the machinery that displays these targets.",
    summary: "NeoDisc combines DNA and RNA sequencing with measurements of peptides displayed by tumour cells. The researchers compared estimates of the number of copies of HLA genes across tools and examined changes in individual melanoma samples.",
    findings: [
      "In the NCI cohort, NeoDisc and LOHHLA both identified 25 of 37 instances of HLA class I allele loss. Sequenza estimates also supported those calls.",
      "In five participants with HLA class I loss, five of eight neoantigens that triggered immune responses depended on affected alleles.",
      "Across three samples from one lymph node containing melanoma, the estimated fractions of cancer cells carrying a B2M frameshift were 0.88, 0.79 and 0.02. Staining showed that most tumour cells lacked surface HLA class I.",
    ],
    whatItMeans: "Even when a tumour carries a mutation, some cells may be unable to display the resulting target to T cells.",
    caveats: ["Agreement between software tools cannot establish whether a vaccine will benefit a patient. The three lymph node samples came from one person."],
    cancers: ["melanoma"],
    technologies: ["wes-wgs", "rna-seq"],
  },
];
