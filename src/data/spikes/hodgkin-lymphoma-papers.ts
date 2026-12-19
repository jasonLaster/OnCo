import type { PaperInput } from "@/lib/schema";
import type { Spike } from "./index";

function update(trial: string, nct: string, data: Omit<PaperInput, "kind" | "asOf" | "paperType" | "links">): PaperInput {
  return {
    ...data, kind: "paper", asOf: "2026-12-11", paperType: "rct", studyRole: "updated-analysis",
    cancers: ["hodgkin-lymphoma"], trials: [trial],
    links: [
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + data.pmid + "/" },
      { label: "DOI", url: "https://doi.org/" + data.doi },
      { label: "ClinicalTrials.gov " + nct, url: "https://clinicaltrials.gov/study/" + nct },
    ],
  };
}

const survival = update("echelon-1", "NCT01712490", {
  id: "paper-echelon-1-six-year-survival", name: "ECHELON-1 six-year overall survival",
  journal: "New England Journal of Medicine", year: 2022, authors: "Ansell SM, Radford J, Connors JM, et al.",
  doi: "10.1056/NEJMoa2206125", pmid: "35830649",
  tldr: "More people were alive at six years when brentuximab vedotin replaced bleomycin in the first course of chemotherapy.",
  summary: "In untreated stage III or IV classical Hodgkin lymphoma, estimated six-year overall survival was 93.9% with brentuximab vedotin plus AVD and 89.4% with ABVD. Nerve problems were more frequent with brentuximab vedotin. Most improved or resolved in both groups.",
  whatItMeans: "The follow-up found a survival benefit after the first report had shown better disease control.",
  caveats: ["Overall survival was a secondary endpoint. This extraction uses the published abstract."],
});

const consolidation = update("aethera", "NCT01100502", {
  id: "paper-aethera-five-year-pfs", name: "AETHERA five-year follow-up after autologous transplant",
  journal: "Blood", year: 2018, authors: "Moskowitz CH, Walewski J, Nademanee A, et al.",
  doi: "10.1182/blood-2018-07-861641", pmid: "30266774",
  tldr: "More people at high risk of relapse were alive without lymphoma progression at five years after brentuximab vedotin consolidation.",
  summary: "Five years after the start of follow-up, progression-free survival was 59% with brentuximab vedotin and 41% with placebo. Peripheral neuropathy was the most common side effect of brentuximab vedotin.",
  whatItMeans: "The benefit in disease control persisted after treatment ended.",
  caveats: ["This abstract reports disease control. It does not establish longer overall survival.", "The trial excluded people who had already received brentuximab vedotin."],
});

export default {
  cancerId: "hodgkin-lymphoma", patch: {}, entities: [survival, consolidation],
  supplements: [
    { id: "echelon-1", keyPapers: ["paper-echelon-1-brentuximab-avd-nejm-2018", survival.id] },
    { id: "aethera", keyPapers: ["paper-aethera-brentuximab-consolidation-after-asct-hodgkin-lancet-2015", consolidation.id] },
    { id: "paper-echelon-1-brentuximab-avd-nejm-2018", pmid: "29224502" },
    { id: "paper-swog-s1826-nivolumab-avd-nejm-2024", pmid: "39413375" },
    { id: "swog-s1826", keyPapers: ["paper-swog-s1826-nivolumab-avd-nejm-2024"] },
    { id: "hd18", keyPapers: ["paper-hd18-hd21-deauville-pet-2026"] },
    { id: "hd21", keyPapers: ["paper-hd18-hd21-deauville-pet-2026", "paper-ghsg-hd21-brecadd-vs-ebeacopp-advanced-hodgkin-lancet-2024"] },
    { id: "rathl", keyPapers: ["paper-rathl-interim-pet-adapted-abvd-advanced-hodgkin-nejm-2016", "paper-luminari-rathl-long-term-followup-jco-2024"] },
    { id: "keynote-204", keyPapers: ["paper-keynote-204-pembrolizumab-vs-brentuximab-rr-hodgkin-lancet-oncol-2021"] },
  ],
} satisfies Spike;
