import type { ClaimInput } from "@/lib/reasoning/argument";
import { DMMR, LOCAL } from "./situations";

const on = "2026-12-11";
const registry = "https://clinicaltrials.gov/api/v2/studies?query.cond=rectal+cancer&query.intr=";
const randomized = "(randomized[tiab] OR randomised[tiab] OR randomized controlled trial[pt])";
const rectal = "(rectal[tiab] OR rectum[tiab])";
const immunotherapy = `dostarlimab[tiab] AND ${rectal} AND ${randomized}`;
const sequencing = `${rectal} AND FOLFIRINOX[tiab] AND ("short course"[tiab] OR RAPIDO[tiab]) AND ${randomized}`;
const pubmed = (query: string) => `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(query)}`;

// ongoingTrials identifies related work to track. The readings specify which comparisons remain missing.
export const absenceClaims: ClaimInput[] = [
  {
    id: "rectal-no-dostarlimab-vs-crt", kind: "absence", situation: DMMR, intervention: ["dostarlimab"],
    statement: "These searches found no randomized phase III result comparing dostarlimab alone with standard chemoradiotherapy for locally advanced mismatch repair-deficient rectal cancer.",
    searches: [
      { registry: "clinicaltrials.gov", on, query: "Condition rectal cancer, intervention dostarlimab, all designs",
        url: registry + "dostarlimab&pageSize=100&countTotal=true", found: 11, ongoingTrials: ["NCT06762405", "NCT05723562"],
        reading: "Two records randomized treatment. Recruiting PRODIGE 90 (NCT06762405) tests short-course radiation before dostarlimab versus dostarlimab alone. NCT07381777 adds dostarlimab to consolidation XELOX after chemoradiation in proficient disease. Neither has posted results. AZUR-1 (NCT05723562) is a single-group study, active and no longer recruiting, with interim results published and none posted on the registry. AZUR-1 and the Cercek series lack a randomized comparator." },
      { registry: "pubmed", on, query: immunotherapy, url: pubmed(immunotherapy), found: 4,
        reading: "Two reviews, a trial methodology paper and the AZUR-2 design in resectable colon cancer. None reports this rectal comparison." },
    ],
  },
  {
    id: "rectal-no-rapido-vs-prodige", kind: "absence", situation: LOCAL,
    statement: "These searches found no randomized result directly comparing the RAPIDO short-course sequence with the PRODIGE-23 induction sequence in locally advanced rectal cancer.",
    searches: [
      { registry: "clinicaltrials.gov", on, query: "Condition rectal cancer, intervention FOLFIRINOX, randomized allocation",
        url: registry + "FOLFIRINOX&pageSize=100&countTotal=true&filter.advanced=AREA%5BDesignAllocation%5DRANDOMIZED", found: 14,
        ongoingTrials: ["NCT05610163"],
        reading: "PRODIGE 23 uses a chemoradiotherapy-first control. NCT05610163 (active, no longer recruiting, no posted results) compares consolidation FOLFIRINOX with FOLFOX or CAPOX after long-course chemoradiotherapy in both groups. No study listed both target sequences as randomized arms." },
      { registry: "pubmed", on, query: sequencing, url: pubmed(sequencing), found: 1,
        reading: "The APRAM protocol assigns treatment by repair status and randomizes within strata. It does not report a comparison of the two sequences." },
    ],
  },
];
