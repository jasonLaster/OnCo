import type { PaperInput } from "@/lib/schema";
import type { Spike } from "./index";

// Europe PMC identities and abstracts checked 11 December 2026.
function paper(p: Omit<PaperInput, "kind" | "asOf" | "links"> & { doi: string; pmid: string }): PaperInput {
  return {
    ...p, kind: "paper", asOf: "2026-12-11", cancers: ["glioblastoma"],
    links: [{ label: p.journal, url: `https://doi.org/${p.doi}` }, { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/` }],
  };
}

const spike: Spike = {
  cancerId: "glioblastoma", patch: {},
  entities: [
    paper({
      id: "paper-stupp-glioblastoma-five-year-2009",
      name: "Effects of radiotherapy with concomitant and adjuvant temozolomide versus radiotherapy alone on survival in glioblastoma in a randomised phase III study: 5-year analysis of the EORTC-NCIC trial",
      authors: "Stupp R, Hegi ME, Mason WP, et al.", journal: "Lancet Oncology", year: 2009,
      doi: "10.1016/S1470-2045(09)70025-7", pmid: "19269895", participants: 573, paperType: "rct", studyRole: "updated-analysis",
      trials: ["eortc-26981"], drugs: ["temozolomide"], related: ["paper-stupp-temozolomide-nejm-2005"],
      tldr: "More people were alive five years after treatment with radiation and temozolomide than after radiation alone.",
      summary: "The investigators followed the original randomised groups for a median of more than five years. One group received temozolomide during and after radiation. The other received radiation alone.",
      findings: ["Five-year overall survival was 9.8% with combined treatment and 1.9% with radiation alone."],
      whatItMeans: "The survival advantage persisted through five years of follow-up.",
      caveats: ["This update follows the same people as the initial report. The researchers could test MGMT in only 206 tumours."],
    }),
    paper({
      id: "paper-hegi-mgmt-glioblastoma-2005", name: "MGMT gene silencing and benefit from temozolomide in glioblastoma",
      authors: "Hegi ME, Diserens AC, Gorlia T, et al.", journal: "New England Journal of Medicine", year: 2005,
      doi: "10.1056/NEJMoa043331", pmid: "15758010", participants: 206, paperType: "translational", studyRole: "biomarker-substudy",
      trials: ["eortc-26981"], drugs: ["temozolomide"], terms: ["mgmt"], related: ["paper-stupp-temozolomide-nejm-2005"],
      tldr: "People whose tumours had a methylated MGMT promoter tended to live longer. The benefit of adding temozolomide appeared larger in this group.",
      summary: "The researchers tested stored tumour samples from the randomised trial. In the methylated group, median survival was 21.7 months with temozolomide plus radiation and 15.3 months with radiation alone.",
      findings: ["The test for a difference in treatment effect between the MGMT groups was inconclusive (P=0.29, Table 2)."],
      whatItMeans: "The study leaves open how much temozolomide helps people with an unmethylated tumour.",
      caveats: ["The study had limited power to test whether the treatment effect differed by MGMT status."],
    }),
    paper({
      id: "paper-ceteg-noa-09-2019", name: "Lomustine-temozolomide combination therapy versus standard temozolomide therapy in patients with newly diagnosed glioblastoma with methylated MGMT promoter (CeTeG/NOA-09): a randomised, open-label, phase 3 trial",
      authors: "Herrlinger U, Tzaridis T, Mack F, et al.", journal: "The Lancet", year: 2019,
      doi: "10.1016/S0140-6736(18)31791-4", pmid: "30782343", participants: 141, paperType: "rct", studyRole: "primary-report",
      drugs: ["lomustine", "temozolomide"], terms: ["mgmt"],
      tldr: "In a small trial for people with MGMT-methylated tumours, median survival was longer with a two-drug schedule alongside radiation.",
      summary: "CeTeG compared lomustine and temozolomide with standard temozolomide during and after radiation. The primary analysis included 129 people who started their assigned chemotherapy.",
      findings: ["Median survival was 48.1 versus 31.4 months. The planned log-rank test gave P=0.0492, while the hazard ratio was 0.60 with a 95% confidence interval of 0.35 to 1.03."],
      whatItMeans: "The size of any survival benefit remains uncertain.",
      caveats: ["Patients and clinicians knew which schedule they received. The trial required a Karnofsky score of at least 70 and age 18 to 70."],
    }),
    paper({
      id: "paper-rtog-0825-2014", name: "A randomized trial of bevacizumab for newly diagnosed glioblastoma",
      authors: "Gilbert MR, Dignam JJ, Armstrong TS, et al.", journal: "New England Journal of Medicine", year: 2014,
      doi: "10.1056/NEJMoa1308573", pmid: "24552317", participants: 637, paperType: "rct", studyRole: "primary-report",
      drugs: ["bevacizumab-glioma", "temozolomide"], related: ["paper-olivier-chinot-n-engl-j-med-2014"],
      tldr: "Adding bevacizumab to the first treatment for glioblastoma did not help people live longer.",
      summary: "RTOG 0825 compared bevacizumab with placebo alongside radiation and temozolomide. The trial randomised 637 people and included 621 in the final analysis.",
      findings: ["Median survival was 15.7 versus 16.1 months. Median time without progression was 10.7 versus 7.3 months, short of the trial’s statistical target."],
      whatItMeans: "A delay in progression can occur without a gain in overall survival.",
      caveats: ["People in the placebo group could start bevacizumab after progression."],
    }),
  ],
  supplements: [
    { id: "paper-stupp-temozolomide-nejm-2005", pmid: "15758009" },
    { id: "eortc-26981", keyPapers: ["paper-stupp-temozolomide-nejm-2005", "paper-stupp-glioblastoma-five-year-2009", "paper-hegi-mgmt-glioblastoma-2005"] },
    { id: "mgmt", keyPapers: ["paper-hegi-mgmt-glioblastoma-2005", "paper-ceteg-noa-09-2019"] },
    { id: "lomustine", keyPapers: ["paper-ceteg-noa-09-2019"] },
    { id: "bevacizumab-glioma", keyPapers: ["paper-rtog-0825-2014", "paper-olivier-chinot-n-engl-j-med-2014"] },
    { id: "avaglio", keyPapers: ["paper-olivier-chinot-n-engl-j-med-2014"] },
    { id: "cctg-ce6", keyPapers: ["paper-perry-n-engl-j-med"] },
    { id: "ef-14", keyPapers: ["paper-stupp-jama"] },
    { id: "checkmate-498", keyPapers: ["paper-omuro-neuro-oncol"] },
    { id: "checkmate-548", keyPapers: ["paper-lim-neuro-oncol"] },
  ],
};
export default spike;
