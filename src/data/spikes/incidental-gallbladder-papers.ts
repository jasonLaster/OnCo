import type { PaperInput } from "@/lib/schema";
import type { Spike } from "./index";
import { GB, doi, pubmed } from "./gallbladder-evidence-shared";

// Europe PMC abstracts checked 2026-12-11. The original BILCAP paper is in papers-subtypes-wave.
const paper = (p: Omit<PaperInput, "kind" | "asOf" | "links" | "doi" | "pmid"> & { doi: string; pmid: string }): PaperInput => ({
  kind: "paper", asOf: "2026-12-11", cancers: [GB], tags: ["gallbladder-evidence"], ...p,
  links: [doi(p.doi, p.journal), pubmed(p.pmid)],
});

const spike: Spike = {
  cancerId: GB, patch: {},
  entities: [
    paper({
      id: "paper-aloia-gallbladder-consensus-hpb-2015", name: "Gallbladder cancer: expert consensus statement",
      authors: "Aloia TA, Járufe N, Javle M, et al.", journal: "HPB", year: 2015,
      doi: "10.1111/hpb.12444", pmid: "26172135", paperType: "guideline", terms: ["radical-cholecystectomy", "cystic-duct-margin"],
      tldr: "Experts recommend considering a second operation when an unexpected cancer reaches the muscle of the gallbladder or grows deeper. They explain when the bile duct needs to come out.",
      summary: "The AHPBA panel recommended re-resection for incidental T1b, T2 and T3 cancers unless advanced disease or poor performance status precludes it. It called for portal lymph node dissection and removal of the bile duct only when needed to achieve clear margins.",
      findings: ["The panel set a goal of recovering at least six lymph nodes."],
      whatItMeans: "The depth of invasion, scans and fitness for surgery all matter when discussing another operation.",
      caveats: ["This expert statement does not measure the survival benefit of a second operation."],
    }),
    paper({
      id: "paper-cho-t1b-gallbladder-meta-2026", name: "Extended versus simple cholecystectomy for pathologic T1b gallbladder cancer: A systematic review and meta-analysis",
      authors: "Cho IS, Ahn KS, Gwon SH, et al.", journal: "Annals of Hepato-Biliary-Pancreatic Surgery", year: 2026,
      doi: "10.14701/ahbps.26-091", pmid: "42676070", paperType: "meta-analysis", terms: ["radical-cholecystectomy"],
      tldr: "People who had more extensive surgery lived longer overall. The review found no clear difference in deaths from gallbladder cancer itself.",
      summary: "The review compared simple and extended surgery in 26 non-randomised cohorts with pathologically confirmed T1b disease. The authors judged none of the studies to be at low risk of bias.",
      findings: ["At five years the hazard ratio for overall survival was 0.48 (95% CI 0.33 to 0.70) and for disease-specific survival it was 0.73 (0.41 to 1.28)."],
      whatItMeans: "The results leave open how much a second operation helps when the first operation unexpectedly finds T1b cancer.",
      caveats: ["Differences in who underwent more extensive surgery could affect survival."],
      related: ["paper-kim-t1b-gallbladder-cancer-international-jhbps-2018"],
    }),
    paper({
      id: "paper-bridgewater-bilcap-long-term-2022", name: "Long-Term Outcomes and Exploratory Analyses of the Randomized Phase III BILCAP Study",
      authors: "Bridgewater J, Fletcher P, Palmer DH, et al.", journal: "Journal of Clinical Oncology", year: 2022,
      doi: "10.1200/JCO.21.02568", pmid: "35316080", paperType: "rct", studyRole: "updated-analysis", participants: 447,
      trials: ["bilcap"], drugs: ["capecitabine"], cancers: [GB, "biliary-tract-cancer"], related: ["paper-bilcap-lancet-oncol-2019"],
      tldr: "Longer follow-up still left uncertainty about how much capecitabine helps people live longer after surgery for bile duct or gallbladder cancer.",
      summary: "BILCAP compared capecitabine with observation after surgery for bile duct or muscle-invasive gallbladder cancer. At a median follow-up of 106 months, median survival was 49.6 months with capecitabine and 36.1 months with observation.",
      findings: ["The overall survival hazard ratio was 0.84 (95% CI 0.67 to 1.06) by intention to treat and 0.74 (0.59 to 0.94) in the planned sensitivity analysis."],
      whatItMeans: "The authors supported capecitabine after surgery. The main estimate remained compatible with no benefit.",
      caveats: ["The trial combined several sites of cancer. The two analyses use the same trial."],
    }),
    paper({
      id: "paper-stein-acticca-1-2026", name: "ACTICCA-1, cisplatin and gemcitabine versus capecitabine after biliary cancer surgery",
      authors: "Stein A, Bridgewater J, Klümpen HJ, et al.", journal: "Annals of Oncology", year: 2026,
      doi: "10.1016/j.annonc.2026.10.1278", pmid: "42926109", paperType: "rct", studyRole: "primary-report", participants: 591,
      trials: ["acticca-1"], drugs: ["capecitabine", "gemcitabine", "cisplatin"], cancers: [GB, "biliary-tract-cancer"],
      tldr: "The main test found no clear advantage for two chemotherapy drugs over capecitabine after surgery. A separate analysis found more time free of disease in the first three years.",
      summary: "In the comparison with capecitabine, 16.2% of participants had gallbladder cancer. Median disease-free survival was 25.7 months with cisplatin and gemcitabine and 17.9 months with capecitabine (log-rank P = 0.097).",
      findings: ["The planned restricted mean analysis found 2.6 more disease-free months over three years (95% CI 0.6 to 4.68). Overall survival did not differ significantly."],
      whatItMeans: "The authors did not recommend replacing capecitabine with the combination.",
      caveats: ["The treatment comparison covers the whole study. It does not isolate incidental gallbladder cancer."],
    }),
  ],
};

export default spike;
