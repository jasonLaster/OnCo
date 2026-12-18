import type { Spike } from "./index";

/**
 * Verified `keyPapers` supplements for the 20 paper records added by the December 2026 clinical reasoning slices
 * (`src/data/spikes/breast-radiotherapy-papers.ts`, `src/data/spikes/tnbc-perioperative-papers.ts`) and the
 * article-ingestion pilot (`src/data/papers-ingestion-pilot-2026-12.ts`) that arrived without an incoming link.
 *
 * Each paper is attached to its primary corpus trial where one exists (`ascent`, `keynote-522`, `eortc-22881-boost`,
 * `fast-forward`, `nct03422003` / FABREC), or to the technology or cancer record whose subject the paper directly
 * measures (`hypofractionated-radiotherapy`, `breast-cancer`, `breast-hr-positive`, `tnbc-early`, `melanoma`).
 */
const spike: Spike = {
  cancerId: "breast-cancer",
  entities: [],
  patch: {},
  supplements: [
    { id: "ascent", keyPapers: ["paper-ascent-final-results-jco-2024"] },
    { id: "keynote-522", keyPapers: ["paper-keynote-522-asia-subgroup-jama-netw-open-2023", "paper-keynote-522-asia-updated-breast-2026"] },
    { id: "eortc-22881-boost", keyPapers: ["paper-eortc-boost-nejm-2001", "paper-eortc-boost-20y"] },
    { id: "fast-forward", keyPapers: ["paper-fast-forward-10y"] },
    { id: "nct03422003", keyPapers: ["paper-fabrec-jama-oncol"] },
    {
      id: "hypofractionated-radiotherapy",
      keyPapers: [
        "paper-import-high-lancet",
        "paper-rtog-1005-jco",
        "paper-hypog-01-lancet",
        "paper-rt-charm-jco",
        "paper-high-risk-pmrt-lancet-oncol",
      ],
    },
    { id: "breast-cancer", keyPapers: ["paper-breast-rt-coronary-events"] },
    { id: "breast-hr-positive", keyPapers: ["paper-europa-interim-lancet-oncol"] },
    {
      id: "tnbc-early",
      keyPapers: [
        "paper-pembrolizumab-breast-rt",
        "paper-loibl-durvalumab-anthracycline-taxane-neoadjuvant-geparnuevo-2019",
        "paper-loibl-durvalumab-neoadjuvant-geparnuevo-long-term-2026",
        "paper-jayan-real-world-immune-related-adverse-events-early-tnbc-pembrolizumab-2025",
        "paper-andrade-neo-real-immune-related-adverse-events-pembrolizumab-tnbc-2025",
        "paper-hofherr-real-world-adverse-events-keynote-522-regimen-2026",
      ],
    },
    {
      id: "melanoma",
      keyPapers: ["paper-patrinely-chronic-immune-related-adverse-events-adjuvant-anti-pd-1-melanoma-2021"],
    },
  ],
};

export default spike;
