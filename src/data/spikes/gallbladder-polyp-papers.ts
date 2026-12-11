import type { PaperInput } from "@/lib/schema";
import { GB, doi, pubmed } from "./gallbladder-evidence-shared";
import type { Spike } from "./index";

// Europe PMC abstracts checked 2026-12-11. The guideline and the Kaiser, PALGA and Elmasry papers already exist.
const paper = (p: Omit<PaperInput, "kind" | "asOf" | "links"> & { pmid: string; doi: string }): PaperInput => ({
  kind: "paper", asOf: "2026-12-11", cancers: [GB], terms: ["gallbladder-polyp"], technologies: ["ultrasound"],
  ...p, links: [doi(p.doi, p.journal), pubmed(p.pmid)],
});

const spike: Spike = {
  cancerId: GB, patch: {},
  entities: [
    paper({
      id: "paper-babu-gallbladder-polyps-2015", name: "Management and diagnosis of gallbladder polyps: a systematic review",
      journal: "Langenbeck's Archives of Surgery", year: 2015, authors: "Babu BI, Dennison AR, Garcea G.",
      doi: "10.1007/s00423-015-1302-2", pmid: "25910600", paperType: "review", participants: 11685,
      tldr: "This review proposed longer follow-up for Asian patients with small, stable gallbladder polyps.",
      summary: "The authors reviewed 43 reports involving 11,685 patients. They suggested tailoring follow-up to age, growth and ethnicity. The later joint European guideline cites this review when explaining why it broadened its ethnicity criterion.",
      findings: ["The authors reported no malignant polyps smaller than 5 mm in the studies they reviewed."],
      whatItMeans: "The review helps explain the origin of one risk factor in the European guidance.",
      caveats: ["The search ended in June 2013. The reported shares of all polyps cannot give an individual’s cancer risk within each size band."],
      related: ["paper-gallbladder-polyp-joint-guideline-eur-radiol-2022"],
    }),
    paper({
      id: "paper-bhatt-gallbladder-polyps-2016", name: "Evidence based management of polyps of the gall bladder: A systematic review of the risk factors of malignancy",
      journal: "The Surgeon", year: 2016, authors: "Bhatt NR, Gillis A, Smoothey CO, Awan FN, Ridgway PF.",
      doi: "10.1016/j.surge.2015.12.001", pmid: "26825588", paperType: "review",
      tldr: "Polyp size, a broad base and older age helped identify polyps more likely to be cancerous.",
      summary: "The review included 53 articles and pooled data from 21 studies. The authors identified 10 mm as the best size cut-off for removal in those data and proposed assessing other risk factors for smaller polyps.",
      findings: ["Age over 50, a sessile shape and a single polyp were independent risk factors in the analysis."],
      whatItMeans: "The study supports looking at shape as well as size. Its age threshold differs from the one in the joint European guideline.",
      caveats: ["The authors called for longer follow-up to understand how smaller polyps change over time."],
    }),
    paper({
      id: "paper-gurusamy-gallbladder-polyp-2009", name: "Cholecystectomy for gallbladder polyp",
      journal: "Cochrane Database of Systematic Reviews", year: 2009, authors: "Gurusamy KS, Abu-Amara M, Farouk M, Davidson BR.",
      doi: "10.1002/14651858.CD007052.pub2", pmid: "19160315", paperType: "review",
      tldr: "The reviewers found no randomised trial comparing gallbladder removal with leaving it in place for polyps.",
      summary: "The authors looked for randomised comparisons of surgery with no surgery. They wanted to assess symptom relief, gallbladder cancer and harms of surgery.",
      findings: ["The search through July 2008 found no eligible trial."],
      whatItMeans: "This review could give no estimate of how much surgery helps people with small polyps.",
      caveats: ["The search predates the current European recommendations."],
    }),
    paper({
      id: "paper-fung-canadian-gallbladder-polyps-2026", name: "Canadian recommendations for incidentally detected gallbladder polyps",
      journal: "Canadian Association of Radiologists Journal", year: 2026, authors: "Fung CI, Kamaya A, Brahm GL, Bird JR, Kirkpatrick IDC.",
      doi: "10.1177/08465371251346728", pmid: "40483673", paperType: "guideline",
      tldr: "The Canadian update gives more weight to polyp shape and recommends fewer scans and procedures for small polyps.",
      summary: "The Canadian Association of Radiologists compared the joint European recommendations with those of the Society of Radiologists in Ultrasound. It endorsed the latter approach for polyps found incidentally.",
      findings: ["The working group revised its 2020 guidance after reviewing both sets of 2022 recommendations."],
      whatItMeans: "The same scan can lead to different follow-up plans depending on which guidance a team uses.",
      caveats: ["This update applies to Canadian guidance. The European societies issue their own recommendations."],
      related: ["paper-gallbladder-polyp-joint-guideline-eur-radiol-2022"],
    }),
  ],
};
export default spike;
