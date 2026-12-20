import type { PaperInput } from "@/lib/schema";
import type { Spike } from "./index";

// Europe PMC identities and abstracts checked 11 December 2026. Trial supplements also link the
// existing primary reports and separate the two trials represented by the combined bevacizumab record.
function paper(p: Omit<PaperInput, "kind" | "asOf" | "paperType" | "links"> & { doi: string; pmid: string }): PaperInput {
  return {
    ...p, kind: "paper", asOf: "2026-12-11", paperType: "rct", cancers: ["ovarian"],
    links: [{ label: p.journal, url: `https://doi.org/${p.doi}` }, { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/` }],
  };
}

const spike: Spike = {
  cancerId: "ovarian",
  patch: {},
  entities: [
    paper({
      id: "paper-solo1-five-year-lancet-oncol-2021",
      name: "Maintenance olaparib for patients with newly diagnosed advanced ovarian cancer and a BRCA mutation (SOLO1/GOG 3004): 5-year follow-up of a randomised, double-blind, placebo-controlled, phase 3 trial",
      authors: "Banerjee S, Moore KN, Colombo N, et al.", journal: "Lancet Oncol", year: 2021,
      doi: "10.1016/S1470-2045(21)00531-3", pmid: "34715071", participants: 391, studyRole: "updated-analysis",
      tldr: "After a response to platinum chemotherapy, the delay in cancer progression with olaparib lasted beyond the usual two years of treatment.",
      summary: "SOLO1 enrolled people with advanced high-grade serous or endometrioid cancer and a BRCA mutation. At five years of follow-up, median time without progression was 56.0 months with olaparib and 13.8 months with placebo. The investigators assessed progression in the same patients as in the original report.",
      findings: ["The hazard ratio for progression or death was 0.33 (95% confidence interval 0.25 to 0.43).", "Grade 3 or 4 anaemia affected 22% on olaparib and 2% on placebo."],
      whatItMeans: "The extra time without progression continued after most patients had stopped taking the tablets.",
      caveats: ["The five-year analysis was post hoc. Overall survival was still immature."],
      trials: ["solo-1"], drugs: ["olaparib"],
    }),
    paper({
      id: "paper-paola1-final-os-ann-oncol-2023",
      name: "Olaparib plus bevacizumab first-line maintenance in ovarian cancer: final overall survival results from the PAOLA-1/ENGOT-ov25 trial",
      authors: "Ray-Coquard I, Leary A, Pignata S, et al.", journal: "Ann Oncol", year: 2023,
      doi: "10.1016/j.annonc.2023.05.005", pmid: "37211045", participants: 806, studyRole: "updated-analysis",
      tldr: "Adding olaparib to bevacizumab showed no clear survival advantage overall. Survival favoured the combination in an exploratory analysis of cancers with a DNA repair defect.",
      summary: "All patients had responded to chemotherapy with bevacizumab or had no evidence of disease. Both groups continued bevacizumab. Median overall survival was 56.5 months with olaparib and 51.6 with placebo. Among patients with homologous recombination deficiency, 65.5% and 48.4% respectively were alive at five years.",
      findings: ["The overall hazard ratio for death was 0.92 (95% confidence interval 0.76 to 1.12).", "In the repair-deficient subgroup the hazard ratio was 0.62 (0.45 to 0.85). Without a tumour BRCA mutation in that subgroup it was 0.71 (0.45 to 1.13)."],
      whatItMeans: "The comparison measures what adding olaparib did for patients already on bevacizumab.",
      caveats: ["The prespecified biomarker analyses were exploratory. There was no olaparib-only arm."],
      trials: ["paola-1"], drugs: ["olaparib", "bevacizumab"],
    }),
    paper({
      id: "paper-prima-final-os-ann-oncol-2024",
      name: "Niraparib first-line maintenance therapy in patients with newly diagnosed advanced ovarian cancer: final overall survival results from the PRIMA/ENGOT-OV26/GOG-3012 trial",
      authors: "Monk BJ, Barretina-Ginesta MP, Pothuri B, et al.", journal: "Ann Oncol", year: 2024,
      doi: "10.1016/j.annonc.2024.08.2241", pmid: "39284381", participants: 733, studyRole: "updated-analysis",
      tldr: "Niraparib delayed progression in people at high risk of recurrence after chemotherapy. The final analysis found no clear difference in how long people lived.",
      summary: "After a median follow-up of 73.9 months, median survival was 46.6 months with niraparib and 48.8 months with placebo. Investigators estimated that 22% and 12% respectively were alive without progression at five years.",
      findings: ["The hazard ratio for death was 1.01 (95% confidence interval 0.84 to 1.23).", "Grade 3 or higher adverse events during treatment occurred in 73.8% versus 23.8%."],
      whatItMeans: "The extra time without progression did not establish longer overall survival.",
      caveats: ["Formal survival testing stopped after the whole-trial comparison. Subsequent PARP inhibitor treatment was more frequent in the placebo group."],
      trials: ["prima"], drugs: ["niraparib"],
    }),
    paper({
      id: "paper-gog0218-bevacizumab-nejm-2011",
      name: "Incorporation of bevacizumab in the primary treatment of ovarian cancer",
      authors: "Burger RA, Brady MF, Bookman MA, et al.", journal: "N Engl J Med", year: 2011,
      doi: "10.1056/NEJMoa1104390", pmid: "22204724", participants: 1873,
      tldr: "Starting bevacizumab with chemotherapy and continuing it afterwards delayed progression in advanced ovarian cancer.",
      summary: "GOG-0218 assigned patients after surgery to chemotherapy with placebo, bevacizumab during chemotherapy only, or bevacizumab during chemotherapy and as maintenance. Median time without progression was 10.3, 11.2 and 14.1 months respectively.",
      findings: ["Compared with placebo, the hazard ratio for progression or death was 0.717 for bevacizumab throughout and 0.908 for bevacizumab during chemotherapy only.", "High blood pressure needing treatment was more common with bevacizumab."],
      whatItMeans: "The benefit was seen when bevacizumab continued after chemotherapy.",
      caveats: ["The trial assigned treatment before chemotherapy response was known."],
      trials: ["gog-0218-icon7"], drugs: ["bevacizumab", "carboplatin", "paclitaxel"],
    }),
    paper({
      id: "paper-gog0218-final-os-jco-2019",
      name: "Final Overall Survival of a Randomized Trial of Bevacizumab for Primary Treatment of Ovarian Cancer",
      authors: "Tewari KS, Burger RA, Enserro D, et al.", journal: "J Clin Oncol", year: 2019,
      doi: "10.1200/JCO.19.01009", pmid: "31216226", participants: 1873, studyRole: "updated-analysis",
      tldr: "Longer follow-up found no clear overall survival advantage from adding bevacizumab to first-line chemotherapy and continuing it as maintenance.",
      summary: "GOG-0218 followed patients with incompletely removed stage III or stage IV cancer for a median of 102.9 months. Neither bevacizumab schedule showed a clear survival benefit across the trial.",
      findings: ["For concurrent and maintenance bevacizumab versus control, the hazard ratio for death was 0.96 (95% confidence interval 0.85 to 1.09).", "BRCA and other homologous recombination repair mutations did not predict benefit from bevacizumab."],
      whatItMeans: "The trial found a delay in progression with continued bevacizumab. Its final survival analysis answered a separate question.",
      caveats: ["A favourable estimate in stage IV disease came from a subgroup."],
      trials: ["gog-0218-icon7"], drugs: ["bevacizumab", "carboplatin", "paclitaxel"],
    }),
  ],
  supplements: [
    { id: "paper-paola-1-nejm-2019", pmid: "31851799" },
    { id: "solo-1", keyPapers: ["paper-solo-1-nejm-2018", "paper-solo1-five-year-lancet-oncol-2021", "paper-disilvestro-solo1-seven-year-survival-jco-2023"] },
    { id: "paola-1", keyPapers: ["paper-paola-1-nejm-2019", "paper-paola1-final-os-ann-oncol-2023", "paper-paola-1-quality-of-life", "paper-paola-1-older-patients", "paper-paola-1-hrr-gene-panels-2023", "paper-paola-1-shallowhrdv2-2023"] },
    { id: "prima", keyPapers: ["paper-prima-niraparib-nejm-2019", "paper-prima-final-os-ann-oncol-2024", "paper-valabrega-prima-age-gynecol-oncol-2024", "paper-graybill-prima-long-term-pfs-ijgc-2024"] },
    { id: "gog-0218-icon7", keyPapers: ["paper-gog0218-bevacizumab-nejm-2011", "paper-gog0218-final-os-jco-2019", "paper-oza-icon7-final-overall-survival-lancet-oncol-2015", "paper-you-gog0218-kelim-bevacizumab-validation-jco-2022"] },
  ],
};
export default spike;
