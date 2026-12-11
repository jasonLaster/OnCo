import type { ModelInputInput } from "@/lib/reasoning/argument";

/**
 * Every number shown on the cards of src/data/decision-tools/colorectal-adjuvant-chemotherapy.ts, traced to the claim
 * that should carry it, declared as a judgment, or marked unsourced. Where a card quotes a figure from a different
 * population or analysis than the claim's (such as SCOT's whole-trial 76.7% vs 77.1% on the high-risk stage II card),
 * the scorecard marks it unsourced-value rather than letting the wrong population pass quietly.
 */
const card = (c: string) => `colorectal-adjuvant-chemotherapy#${c}`;

export const inputs: ModelInputInput[] = [
  /* colon-stage3-capox */
  { id: "crc-card-stage3-ng151-durations", use: card("colon-stage3-capox"),
    label: "NICE NG151 stage 3 colon adjuvant durations (3 months CAPOX, 3 to 6 months FOLFOX, 6 months single-agent fluoropyrimidine)",
    values: [3, 6], basis: "claim", claim: "colon-practice-ng151-stage3-offer" },
  { id: "crc-card-stage3-mosaic-dfs-3y", use: card("colon-stage3-capox"),
    label: "MOSAIC 3-year disease-free survival and hazard ratio (78.2% vs 72.9%, HR 0.77; quoted on stage III card from 2004 stage II+III report)",
    values: [78.2, 72.9, 0.77], basis: "claim", claim: "colon-oxaliplatin-dfs-stage2-3" },
  { id: "crc-card-stage3-mosaic-os-6y-landmark", use: card("colon-stage3-capox"),
    label: "MOSAIC 6-year overall survival time point ('six-year overall survival gain confined to stage III')",
    values: [6], basis: "claim", claim: "colon-oxaliplatin-os-stage3" },
  { id: "crc-card-stage3-idea-low-risk-dfs-3y", use: card("colon-stage3-capox"),
    label: "IDEA T1-3 N1 3-year disease-free survival (83.1% vs 83.3%, FOLFOX and CAPOX combined, 2018 report)",
    values: [83.1, 83.3], basis: "claim", claim: "colon-duration-low-risk" },

  /* no-oxaliplatin */
  { id: "crc-card-no-oxaliplatin-durations", use: card("no-oxaliplatin"),
    label: "NICE NG151 alternative durations when oxaliplatin is unsuitable (6 months single fluoropyrimidine against 3 months CAPOX / 3 to 6 months FOLFOX)",
    values: [3, 6], basis: "claim", claim: "colon-practice-ng151-stage3-offer" },

  /* off-label-note */
  { id: "crc-card-off-label-date-duration", use: card("off-label-note"),
    label: "NICE NG151 off-label note date (August 2025) and 3 months' capecitabine duration",
    values: [2025, 3], basis: "claim", claim: "colon-practice-ng151-off-label" },

  /* stage2-no-recommendation */
  { id: "crc-card-stage2-scot-dfs-3y", use: card("stage2-no-recommendation"),
    label: "SCOT 3-year disease-free survival (76.7% vs 77.1%) quoted on the high-risk stage II card",
    values: [76.7, 77.1], basis: "claim", claim: "colon-duration-high-risk-stage2" },
  { id: "crc-card-stage2-duration-range", use: card("stage2-no-recommendation"),
    label: "High-risk stage II chemotherapy duration range (3 to 6 months)",
    values: [3, 6], basis: "claim", claim: "colon-duration-high-risk-stage2" },
  { id: "crc-card-stage2-scot-neuropathy-halved", use: card("stage2-no-recommendation"),
    label: "SCOT grade 2 or worse neuropathy 'halved' with 3 vs 6 months (actual safety subset 25% vs 58%, i.e. reduced by 57%, in stage II+III colon+rectal)",
    values: [50], basis: "unsourced",
    note: "The card says grade 2 or worse neuropathy was 'halved' on the high-risk stage II card; SCOT's 2018 whole-trial safety subset actually found 103/420 (25%) vs 237/409 (58%) (more than halved, ratio 0.43), and IDEA high-risk stage II found 13% vs 36%." },
  { id: "crc-card-stage2-lymph-node-threshold", use: card("stage2-no-recommendation"),
    label: "Fewer than 12 lymph nodes examined as a high-risk stage II pathology feature",
    values: [12], basis: "unsourced",
    note: "Standard surgical-pathology staging quality threshold (NCCN/ESMO/AJCC); no primary lymph-node yield study is extracted in this slice." },

  /* stage1-colon */
  { id: "crc-card-stage1-quasar-counts-rr-gain", use: card("stage1-colon"),
    label: "QUASAR counts (3,239 patients, 2,963 stage II), relative risks (0.82 death, 0.78 recurrence) and modelled 3.6% absolute survival gain",
    values: [3239, 2963, 0.82, 0.78, 3.6], basis: "claim", claim: "colon-stage2-quasar-fluorouracil" },
  { id: "crc-card-stage1-dynamic-chemo-use", use: card("stage1-colon"),
    label: "DYNAMIC adjuvant chemotherapy use cut from 27.9% to 15.3%",
    values: [27.9, 15.3], basis: "claim", claim: "colon-stage2-dynamic-chemo-reduction",
    derivation: "Derived from DYNAMIC Table 2 counts 41/147 (27.89%) and 45/294 (15.31%); the NEJM 2022 and Nature Medicine 2025 papers print rounded 28% and 15%." },
  { id: "crc-card-stage1-dynamic-ctdna-window", use: card("stage1-colon"),
    label: "DYNAMIC postoperative ctDNA blood test timing (4 to 7 weeks after surgery)",
    values: [4, 7], basis: "unsourced",
    note: "Protocol sampling window in DYNAMIC (PMID 35657320 abstract: 'at 4 or 7 weeks after surgery'), not stored inside an extracted PaperResult." },
  { id: "crc-card-stage1-lymph-node-minimum", use: card("stage1-colon"),
    label: "At least 12 lymph nodes examined at colon resection",
    values: [12], basis: "unsourced",
    note: "Standard staging quality threshold; no lymph-node yield study is extracted in this slice." },

  /* follow-up */
  { id: "crc-card-followup-years", use: card("follow-up"),
    label: "NICE NG151 postoperative CEA and CT surveillance duration (first 3 years)",
    values: [3], basis: "claim", claim: "colon-practice-ng151-followup" },

  /* rectal cards in the same tool (outside this colon-only slice) */
  { id: "crc-card-rectal-stage3-ng151-durations", use: card("rectal-stage3-capox"),
    label: "NICE NG151 stage 3 rectal adjuvant durations after short-course RT or no preop treatment (3 months CAPOX, 3 to 6 months FOLFOX, 6 months fluoropyrimidine)",
    values: [3, 6], basis: "unsourced",
    note: "Rectal cancer recommendation (NG151 1.3.15); this pilot slice covers colon cancer (primarySite=colon) only." },
  { id: "crc-card-rectal-after-crt-ng151-durations", use: card("rectal-after-chemoradiotherapy"),
    label: "NICE NG151 stage 3 rectal wording (3 months CAPOX, 3 to 6 months FOLFOX, 6 months fluoropyrimidine) quoted to note long-course chemoradiotherapy is outside it",
    values: [3, 6], basis: "unsourced",
    note: "Rectal cancer recommendation (NG151 1.3.15); outside this colon-only pilot slice." },
  { id: "crc-card-stage1-rectal-operations", use: card("stage1-rectal"),
    label: "Three early rectal cancer surgical options in NICE NG151 Table 1",
    values: [3], basis: "unsourced",
    note: "Stage 1 rectal cancer surgical options (NG151 1.3.3); outside the adjuvant colon chemotherapy slice." },
];
