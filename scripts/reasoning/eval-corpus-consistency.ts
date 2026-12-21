/**
 * npx tsx scripts/reasoning/eval-corpus-consistency.ts [--verbose] [--json] [--check]
 *
 * Compare the reviewed result registry with the independently assembled reader graph.
 * A skipped comparison is never a pass. Use --jats-dir DIR to replay body reviews against local XML.
 */
import { recordEval } from "../evals/capture";
import { assertLocalCorpusScriptAllowed } from "../local-worker-guard";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { recordFromEntity, sentences, type EntityLike } from "@/lib/ask";
import { linkedGroupNames, resultConflicts, resultRegistries, type ResultRegistry } from "@/lib/ask-paper-results";
import type { PaperResult } from "@/lib/paper-result";
import { parseEndpoint } from "@/lib/paper-result-v2-migrate";
import type { Paper, Trial } from "@/lib/schema";
import { jatsGroupFields, reviewedAnalyses, reviewedSeries, type ReviewedAnalysis } from "./trial-card-analyses";

type Card = Pick<Trial, "id" | "outcomes" | "keyPapers" | "links">;
type Outcome = Card["outcomes"][number];
type Article = Pick<Paper, "id" | "name" | "kind" | "tldr" | "summary" | "caveats" | "pmid" | "pubmedIndex" | "doi" | "trials" | "analysisTiming">
  & Partial<Pick<Paper, "participants" | "findings">> & Pick<EntityLike, "limitations"> & { reportedResults?: PaperResult[] };
type Results = Record<string, PaperResult[]>;
type Field = "numerator" | "n" | "value" | "hr" | "ciLower" | "ciUpper" | "pValue";
type Difference = { trial: string; pmid: string; endpoint: string; arm?: string; row: string; field: Field; card: number; verified: number };

const rowId = (r: PaperResult) => ("id" in r && r.id) || r.source.location || r.kind;
const pmidOf = (p: Article) => p.pmid ?? p.pubmedIndex?.pmid;
const body = (r: PaperResult) => r.source.section === "full-text" && !!r.source.text.trim()
  && !/^abstract\b/i.test(r.source.location ?? "");

// Match the entire label after spelling and typography normalisation. A shared
// drug token alone cannot distinguish monotherapy from a combination.
function armKey(s: string) {
  return s.toLowerCase().replace(/\+$/, " positive").replace(/-$/, " negative").replace(/\babove\s+(?=\d)/g, ">").replace(/(\d+%?) or below\b/g, "<=$1")
    .replace(/≤/g, "<=").replace(/≥/g, ">=").replace(/\bandrogen deprivation(?: therapy)?\b/g, "adt")
    .replace(/\b(?:radiotherapy|radiation)\b/g, "rt").replace(/\b(?:plus|with|and|arm|alone)\b/g, " ")
    .replace(/[\s+/(),‐‑–-]+/g, " ").trim();
}

// Short forms such as "Chemotherapy" depend on the report and cohort. These
// bindings translate whole labels only. No values, arm positions or row order
// participate in choosing a match. A missing cohort matches an untagged row only.
// set and reader identify the analysis behind an otherwise unqualified card.
type Terms = {
  trial: string; pmid: string; cohort?: string;
  arms?: Record<string, string>; endpoints?: Record<string, string>;
  set?: ReviewedAnalysis["analysisSet"];
  reader?: "local" | "central";
};
const terminology: Terms[] = [
  { trial: "aaml1031", pmid: "32029509", cohort: "p05-heme-aaml1031-analysis",
    endpoints: { "Event-free survival at 3 years, bortezomib randomisation": "Event-free survival", "Overall survival at 3 years, bortezomib randomisation": "Overall survival" },
    arms: { "Chemotherapy alone": "Standard chemotherapy" } },
  { trial: "acosog-z0011", pmid: "28898379", cohort: "p193-z-dfs",
    arms: { "Axillary lymph node dissection": "Axillary dissection" } },
  { trial: "actg-a5263", pmid: "32145827", cohort: "ks-a5263-bv",
    endpoints: { "Progression-free survival at week 48, paclitaxel against bleomycin plus vincristine (non-inferiority)": "Progression-free survival at week 48" },
    arms: { "Paclitaxel + antiretroviral therapy": "Paclitaxel plus ART", "Bleomycin + vincristine + antiretroviral therapy": "Bleomycin and vincristine plus ART" } },
  { trial: "actg-a5263", pmid: "32145827", cohort: "ks-a5263-etoposide",
    endpoints: { "Progression-free survival at week 48, paclitaxel against etoposide (non-inferiority)": "Progression-free survival at week 48" },
    arms: { "Paclitaxel + antiretroviral therapy": "Paclitaxel plus ART", "Oral etoposide + antiretroviral therapy": "Etoposide plus ART" } },
  { trial: "actuate-1801", pmid: "41981308", cohort: "p10-gi-act-mitt",
    arms: { "Elraglusib + gemcitabine/nab-paclitaxel": "Once-weekly elraglusib plus gemcitabine and nab-paclitaxel" } },
  { trial: "ahod1331", pmid: "36322844", cohort: "p08-heme-ahod1331-itt",
    arms: { "Brentuximab vedotin + doxorubicin, vincristine, etoposide, prednisone, cyclophosphamide": "Brentuximab vedotin plus chemotherapy", "ABVE-PC (standard care)": "Standard chemotherapy with bleomycin", "Brentuximab vedotin + AVEPC": "Brentuximab vedotin plus chemotherapy" } },
  { trial: "ampect", pmid: "34637337", cohort: "p280-ae", set: "evaluable",
    endpoints: { "Objective response rate (independent review)": "Confirmed objective response" } },
  { trial: "anbl0032", pmid: "20879881", cohort: "nbl-anbl0032",
    arms: { "Immunotherapy + isotretinoin": "Anti-GD2 antibody with GM-CSF, interleukin-2 and isotretinoin" } },
  { trial: "arches", pmid: "31329516",
    arms: { "ADT + enzalutamide": "Enzalutamide plus androgen deprivation therapy", "ADT + placebo": "Placebo plus androgen deprivation therapy" } },
  { trial: "arches", pmid: "31329516", cohort: "arches-itt",
    arms: { "ADT + enzalutamide": "Enzalutamide plus androgen deprivation therapy", "ADT + placebo": "Placebo plus androgen deprivation therapy" } },
  { trial: "athena-mono", pmid: "35658487", cohort: "athena-mono-itt", reader: "local" },
  { trial: "augment", pmid: "30897038", cohort: "iml-augment", reader: "central" },
  { trial: "aza-001", pmid: "19230772", cohort: "mds-aza-001",
    arms: { "Conventional care regimens": "Conventional care" } },
  { trial: "beacon-crc", pmid: "33503393", reader: "central",
    endpoints: { "Overall survival (updated analysis)": "Overall survival" },
    arms: { "Chemotherapy + cetuximab": "Irinotecan-based chemotherapy with cetuximab" } },
  { trial: "bmt-ctn-1102", pmid: "34106753", cohort: "mds-1102-registered",
    endpoints: { "Overall survival at 3 years (intention to treat, adjusted)": "Overall survival" },
    arms: { "Donor arm: reduced-intensity allogeneic transplant": "Matched donor identified", "No-donor arm: hypomethylating therapy or best supportive care": "No matched donor identified" } },
  { trial: "calgb-140503", pmid: "36780674",
    arms: { "Lobectomy": "Lobar resection" } },
  { trial: "calgb-80405", pmid: "28632865", cohort: "biologic-first-line-cohort",
    arms: { "Chemotherapy plus cetuximab": "Cetuximab plus chemotherapy", "Chemotherapy plus bevacizumab": "Bevacizumab plus chemotherapy" } },
  { trial: "capitello-291", pmid: "37256976", cohort: "mhrpos-capi", reader: "local",
    endpoints: { "Progression-free survival (overall)": "Progression-free survival by investigator assessment" } },
  { trial: "chaarted", pmid: "26244877", cohort: "chaarted-itt",
    endpoints: { "Overall survival (median, initial analysis)": "Overall survival" } },
  { trial: "checkmate-026", pmid: "28636851", cohort: "p132-cm-primary", reader: "central",
    endpoints: { "Progression-free survival (PD-L1 5 percent or more)": "Progression-free survival", "Overall survival (PD-L1 5 percent or more)": "Overall survival" },
    arms: { "Platinum-based chemotherapy": "Platinum doublet chemotherapy" } },
  { trial: "checkmate-067", pmid: "39282897", cohort: "checkmate-067-itt" },
  { trial: "checkmate-143", pmid: "32437507", cohort: "gbm-cm143-itt",
    endpoints: { "Overall survival, first recurrence of glioblastoma": "Overall survival" } },
  { trial: "checkmate-498", pmid: "35419607", cohort: "gbm-cm498",
    endpoints: { "Overall survival, MGMT-unmethylated glioblastoma": "Overall survival" },
    arms: { "Temozolomide + RT": "Radiotherapy plus temozolomide" } },
  { trial: "checkmate-9er", pmid: "33657295", cohort: "cm9er-itt", reader: "central" },
  { trial: "ck-301-101", pmid: "37848259", cohort: "p11-rare-ck", reader: "central",
    endpoints: { "Objective response rate, independent central review (metastatic cohort)": "Confirmed objective response" } },
  { trial: "codebreak-100", pmid: "36546651", cohort: "p214-cb", set: "as-treated",
    endpoints: { "Objective response (central review)": "Confirmed objective response" },
    arms: { "Sotorasib 960 mg daily": "Sotorasib" } },
  { trial: "curb-oligoprogression", pmid: "38104577", cohort: "p100-curb-all",
    endpoints: { "Progression-free survival from randomisation, overall 2024 report": "Progression-free survival" },
    arms: { "SBRT plus standard care": "SBRT plus systemic therapy", "Standard care": "Systemic therapy alone" } },
  { trial: "defi", pmid: "36884323", cohort: "p13-rare-defi",
    endpoints: { "Objective response rate": "Confirmed objective response" } },
  { trial: "destiny-breast03", pmid: "38825627", cohort: "mher2-db03",
    endpoints: { "Overall survival (long-term follow-up)": "Overall survival" } },
  { trial: "destiny-lung01", pmid: "34534430", cohort: "p242-h",
    endpoints: { "Objective response (independent central review), HER2-mutant cohort": "Confirmed objective response" },
    arms: { "Trastuzumab deruxtecan 6.4 mg/kg": "Trastuzumab deruxtecan" } },
  { trial: "destiny-lung01", pmid: "34534430", cohort: "p242-h-resp",
    endpoints: { "Duration of response": "Duration of response by independent review" },
    arms: { "Trastuzumab deruxtecan 6.4 mg/kg": "Trastuzumab deruxtecan" } },
  { trial: "destiny-lung02", pmid: "37694347", cohort: "p37-lung-itt", reader: "central" },
  { trial: "dreamseq", pmid: "36166727", cohort: "dreamseq-itt",
    arms: { "Immunotherapy first": "Nivolumab/ipilimumab first (arm A)", "Targeted therapy first": "Dabrafenib/trametinib first (arm B)" } },
  { trial: "embraca", pmid: "30110579", cohort: "mtnbc-embraca",
    arms: { "Chemotherapy": "Physician's choice of chemotherapy" } },
  { trial: "emerald", pmid: "35584336", cohort: "mhrpos-emerald",
    endpoints: { "Progression-free survival (all patients)": "Progression-free survival by blinded independent central review" },
    arms: { "Standard endocrine therapy": "Standard endocrine monotherapy" } },
  { trial: "emerald-1", pmid: "39798579", cohort: "hcc-emerald-bev",
    arms: { "TACE + durvalumab + bevacizumab": "Durvalumab plus bevacizumab with TACE", "TACE + placebo": "Placebo with TACE" } },
  { trial: "eortc-22033", pmid: "27686946", cohort: "idhg-e22033-itt",
    arms: { "Radiotherapy (50.4 Gy)": "Radiotherapy" } },
  { trial: "epcore-nhl-1", pmid: "36548927", cohort: "epcore-nhl-1-lbcl", reader: "central",
    endpoints: { "Objective response rate": "Independent review of an objective response", "Complete response rate": "Independent review of a complete response" } },
  { trial: "explorer", pmid: "34873347", cohort: "p280-be", set: "evaluable", reader: "central",
    endpoints: { "Overall response rate (response-evaluable advanced systemic mastocytosis)": "Overall response" },
    arms: { "Avapritinib 30 to 400 mg daily": "All response-evaluable patients" } },
  { trial: "fight-202", pmid: "38838500", cohort: "btc-fight",
    arms: { "Pemigatinib (FGFR2 fusion or rearrangement)": "Pemigatinib" } },
  { trial: "firefly-1", pmid: "37978284", cohort: "p28-firefly-rano", set: "evaluable", reader: "central",
    endpoints: { "Overall response rate (RANO-HGG, independent review)": "Objective response by RANO-HGG" },
    arms: { "Tovorafenib (arm 1)": "Tovorafenib" } },
  { trial: "firefly-1", pmid: "37978284", cohort: "p28-firefly-rapno", set: "evaluable",
    endpoints: { "Overall response rate (RAPNO-LGG, including minor responses)": "Objective response by RAPNO" },
    arms: { "Tovorafenib (arm 1)": "Tovorafenib" } },
  { trial: "gallium", pmid: "37404773", cohort: "iml-gallium",
    endpoints: { "Progression-free survival at 7 years, follicular lymphoma": "Progression-free survival" },
    arms: { "Obinutuzumab-based therapy": "Obinutuzumab with chemotherapy", "Rituximab-based therapy": "Rituximab with chemotherapy" } },
  { trial: "garnet", pmid: "33001143", cohort: "p26-garnet-efficacy", reader: "central",
    endpoints: { "Objective response rate (blinded independent central review), mismatch repair-deficient endometrial cancer": "Confirmed objective response" } },
  { trial: "halo-301", pmid: "32706635", cohort: "halo301-itt",
    arms: { "PEGPH20 + nab-paclitaxel + gemcitabine": "Pegvorhyaluronidase alfa plus nab-paclitaxel and gemcitabine" } },
  { trial: "ifm-2009", pmid: "28379796", cohort: "p08-heme-ifm2009-itt",
    arms: { "RVD + high-dose melphalan and transplantation": "RVD with upfront transplant", "RVD alone": "RVD without upfront transplant" } },
  { trial: "inavo120", pmid: "40454641", cohort: "p131-in",
    arms: { "Inavolisib arm": "Inavolisib plus palbociclib and fulvestrant", "Placebo arm": "Placebo plus palbociclib and fulvestrant" } },
  { trial: "indigo", pmid: "37272516", cohort: "idhg-indigo-itt", reader: "central" },
  { trial: "javelin-bladder-100", pmid: "37071838", cohort: "uro-javelin",
    endpoints: { "Overall survival (extended follow-up)": "Overall survival" },
    arms: { "Avelumab + BSC": "Avelumab and best supportive care", "BSC": "Best supportive care alone" } },
  { trial: "keynote-426", pmid: "40750932", cohort: "kn426-itt", reader: "central",
    endpoints: { "Overall survival (final, 5-year)": "Overall survival", "Progression-free survival (5-year follow-up)": "Progression-free survival" } },
  { trial: "keynote-716", pmid: "38452313", cohort: "keynote-716-itt",
    endpoints: { "Distant metastasis-free survival at 36 months (final DMFS analysis)": "Distant metastasis-free survival at 36 months" } },
  { trial: "keynote-775", pmid: "35045221", cohort: "gyn-k775",
    endpoints: { "Overall survival (all comers)": "Overall survival", "Progression-free survival (all comers)": "Progression-free survival" },
    arms: { "Chemotherapy": "Doxorubicin or paclitaxel" } },
  { trial: "keynote-859", pmid: "42748509", cohort: "gge-k859",
    endpoints: { "Overall survival, updated analysis in all patients": "Overall survival" } },
  { trial: "legend-2", pmid: "30572922", cohort: "p24-heme-legend-treated", set: "as-treated" },
  { trial: "lummicar-1", pmid: "41029877", cohort: "p32-heme-zevor-infused", set: "modified-intention-to-treat", reader: "central" },
  { trial: "lung-map-s1400i", pmid: "34264316", cohort: "ftp02-s1400i-itt", reader: "local", set: "modified-intention-to-treat" },
  { trial: "lung-map-s1800a", pmid: "35658002", cohort: "p12-tg-s18-eligible", set: "modified-intention-to-treat",
    arms: { "Standard of care": "Investigator’s choice of standard chemotherapy with or without ramucirumab" } },
  { trial: "ma-20", pmid: "26200977", cohort: "axrt-ma20",
    arms: { "Whole breast plus nodal irradiation": "Whole-breast plus regional irradiation" } },
  { trial: "mirasol", pmid: "38055253", cohort: "ovrec-mirasol",
    arms: { "Mirvetuximab": "Mirvetuximab soravtansine", "Chemotherapy": "Investigator's choice chemotherapy" } },
  { trial: "mlsg15-mogamulizumab-atll", pmid: "25733162", cohort: "atll-mlsg15-treated", reader: "central", set: "evaluable" },
  { trial: "mogamulizumab-atll-0761-009", pmid: "30573506", cohort: "atll-phillips",
    arms: { "Investigator's choice of chemotherapy": "Investigator choice of chemotherapy" } },
  { trial: "morpho", pmid: "38471061", cohort: "aml-morpho-itt",
    arms: { "Gilteritinib maintenance": "Gilteritinib" } },
  { trial: "mountaineer", pmid: "41526345", cohort: "mcrc-mount", reader: "central",
    endpoints: { "Confirmed objective response at final analysis": "Confirmed objective response" } },
  { trial: "msb-gvhd001", pmid: "32018062", cohort: "p401-gvhd-treated", set: "as-treated" },
  { trial: "nci-da-epoch-r-myc-burkitt", pmid: "30501868", cohort: "p292-myc",
    arms: { "DA-EPOCH-R, MYC-rearranged cohort": "All enrolled patients" } },
  { trial: "nci9673", pmid: "41499716", cohort: "anal-scc-nci-b",
    endpoints: { "Progression-free survival, part B": "Progression-free survival", "Overall survival, part B": "Overall survival" } },
  { trial: "nct02678572", pmid: "38704501", cohort: "um-focus",
    endpoints: { "Progression-free survival (treated population)": "Progression-free survival", "Overall survival (treated population)": "Overall survival" },
    arms: { "Melphalan / Hepatic Delivery System": "Melphalan/HDS" } },
  { trial: "nct02767804", pmid: "34473194", cohort: "ft26-exalt3-itt", reader: "central" },
  { trial: "nct02864992", pmid: "32469185", cohort: "p242-m",
    endpoints: { "Objective response rate by independent review, combined-biopsy group (at least 9 months of follow-up)": "Confirmed objective response by independent review", "Median duration of response by independent review, combined-biopsy group": "Duration of response by independent review" },
    arms: { "Tepotinib 500 mg daily": "Tepotinib" } },
  { trial: "notable-trial", pmid: "37647576", cohort: "p18-gi-not-fas", set: "modified-intention-to-treat" },
  { trial: "nxc-201-mm", pmid: "36200421", cohort: "p51-hbi-treated", set: "as-treated",
    arms: { "HBI0101 (NXC-201), all dose cohorts": "HBI0101" },
    endpoints: { "(Stringent) complete response rate": "Complete or stringent complete response" } },
  { trial: "olympia", pmid: "42636977", cohort: "olympia-itt" },
  { trial: "olympiad", pmid: "30689707", cohort: "mtnbc-olympiad",
    arms: { "Chemotherapy": "Chemotherapy of physician's choice" } },
  { trial: "orient-4", pmid: "34702811", cohort: "p24-heme-orient-treated", set: "evaluable" },
  { trial: "oriole", pmid: "32215577", cohort: "oriole-composite-prog-cohort",
    endpoints: { "Progression-free survival (median)": "Progression-free survival, composite", "Progression at 6 months": "Disease progression at 6 months, composite" } },
  { trial: "pace-b", pmid: "39413377",
    arms: { "Stereotactic body radiotherapy, 36.25 Gy in 5 fractions": "Five-fraction stereotactic body radiotherapy", "Control radiotherapy, 78 Gy in 39 or 62 Gy in 20 fractions": "Conventional or moderately hypofractionated radiotherapy" } },
  { trial: "polargo", pmid: "42407012", cohort: "polargo-itt",
    arms: { "Polatuzumab with R-GemOx": "Polatuzumab vedotin + R-GemOx" } },
  { trial: "prevail", pmid: "24881730", cohort: "p22-gu-prevail-scan", reader: "central",
    arms: { "Enzalutamide 160 mg daily": "Enzalutamide" } },
  { trial: "psmafore", pmid: "39293462", cohort: "psmafore-itt",
    endpoints: { "Radiographic progression-free survival (post hoc update)": "Radiographic progression-free survival, updated" },
    arms: { "ARPI switch": "Change of androgen receptor pathway inhibitor" } },
  { trial: "psmafore", pmid: "40680993", cohort: "psmafore-itt",
    endpoints: { "Overall survival (intention to treat, final analysis)": "Overall survival" },
    arms: { "ARPI switch": "ARPI change" } },
  { trial: "ratify", pmid: "28644114", cohort: "aml-ratify",
    arms: { "Midostaurin": "Midostaurin plus chemotherapy", "Placebo": "Placebo plus chemotherapy" } },
  { trial: "rationale-302", pmid: "35442766", cohort: "r302-itt",
    arms: { "Chemotherapy": "Investigator-chosen chemotherapy" } },
  { trial: "rationale-306", pmid: "42834033", cohort: "oes-rat",
    endpoints: { "Overall survival, all patients at extended follow-up": "Overall survival" } },
  { trial: "relativity-047", pmid: "34986285", cohort: "relativity-047-itt",
    endpoints: { "Progression-free survival (initial analysis)": "Progression-free survival by blinded independent review" },
    arms: { "Nivolumab + relatlimab": "Relatlimab plus nivolumab" } },
  { trial: "reliance", pmid: "33382529", cohort: "p05-heme-reliance-efficacy", set: "evaluable",
    endpoints: { "Best overall response rate": "Best overall response" },
    arms: { "Relma-cel (both dose levels)": "Relmacabtagene autoleucel" } },
  { trial: "resonate-2", pmid: "26639149", cohort: "p15-heme-resonate2-itt", reader: "central" },
  { trial: "rtog-0617", pmid: "25601342", cohort: "siii-dose", set: "modified-intention-to-treat" },
  { trial: "rtog-9601", pmid: "28146658", cohort: "p100-rt-eligible", set: "evaluable",
    arms: { "Salvage radiotherapy plus bicalutamide": "Bicalutamide with salvage radiotherapy", "Salvage radiotherapy plus placebo": "Placebo with salvage radiotherapy" } },
  { trial: "sabr-comet", pmid: "32484754", cohort: "p31-sabr-itt",
    arms: { "SABR + standard care": "Standard care plus SABR" } },
  { trial: "scot", pmid: "41512219", cohort: "scot-itt",
    arms: { "3 months": "3 months of adjuvant chemotherapy", "6 months": "6 months of adjuvant chemotherapy" } },
  { trial: "siopel-4", pmid: "23831416", cohort: "p87-s-all",
    arms: { "SIOPEL-4 regimen": "children with high-risk hepatoblastoma confirmed by pathology" } },
  { trial: "stellar-rectal", pmid: "35263150", cohort: "wave9h-stellar-itt",
    arms: { "Short-course radiotherapy then chemotherapy": "Short-course radiotherapy then CAPOX (TNT)" } },
  { trial: "swog-s1801", pmid: "36856617", cohort: "s1801-itt",
    arms: { "Adjuvant pembrolizumab": "Adjuvant-only pembrolizumab" } },
  { trial: "tailorx", pmid: "29860917", cohort: "p141-tx",
    endpoints: { "Invasive disease-free survival at 9 years (RS 11-25)": "Invasive disease-free survival" },
    arms: { "Chemo-endocrine therapy": "Chemotherapy plus endocrine therapy" } },
  { trial: "tower", pmid: "28249141", cohort: "all-tower",
    arms: { "Chemotherapy": "Standard-of-care chemotherapy" } },
  { trial: "triton3", pmid: "36795891", cohort: "p22-gu-triton-itt", reader: "central",
    arms: { "Rucaparib 600 mg twice daily": "Rucaparib", "Physician's choice": "Physician’s choice of docetaxel, abiraterone acetate or enzalutamide" } },
  { trial: "tropion-breast01", pmid: "39265124", cohort: "p01-tb01-itt", reader: "central",
    arms: { "Chemotherapy (ICC)": "Investigator's choice of chemotherapy" },
    endpoints: { "Objective response rate": "Confirmed objective response by blinded independent central review" } },
  { trial: "tuxedo-1", pmid: "35941372", cohort: "p33-tuxedo-itt", reader: "central",
    arms: { "Trastuzumab deruxtecan 5.4 mg/kg": "Trastuzumab deruxtecan" } },
  { trial: "vision", pmid: "34161051", cohort: "vision-itt" },
];

const readerPattern = /\b(?:by |on )?(?:(?:blinded )?independent (?:central |radiology )?review(?: committee)?|central (?:assessment|review)|bicr|birc|(?:local )?investigator (?:assessment|assessed))\b/gi;
function readerOf(label: string): "local" | "central" | undefined {
  const match = label.replace(/[‐‑–-]/g, " ").match(readerPattern)?.[0];
  return match && /investigator/i.test(match) ? "local" : match ? "central" : undefined;
}

const populationPattern = /\b(?:modified (?:intent|intention) to treat|mitt|itt|(?:intent|intention) to treat|all patients|response evaluable|as treated)\b/i;
function populationOf(label: string) {
  const match = populationPattern.exec(label.toLowerCase().replace(/[‐‑–-]/g, " "))?.[0];
  if (!match) return;
  if (match.startsWith("m")) return "modified-intention-to-treat";
  if (match === "response evaluable") return "evaluable";
  if (match === "as treated") return "as-treated";
  return "intention-to-treat";
}

function normalizeTimes(s: string) {
  const numbers = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
  return s.toLowerCase()
    .replace(/\b[a-z]+(?=[ ‐‑–-](?:years?|months?|weeks?|days?)\b)/g, word => numbers.includes(word) ? String(numbers.indexOf(word) + 1) : word)
    .replace(/\b(\d+)[ ‐‑–-](yrs?|mos?|wks?)\b/g, (_, n, unit) => n + " " + (unit[0] === "y" ? "years" : unit[0] === "m" ? "months" : "weeks"));
}

// Leave all unbound qualifiers in the key. In particular PFS2, confirmed
// response, distant recurrence and stringent CR are distinct endpoints.
function endpointKey(s: string) {
  return normalizeTimes(s)
    .replace(/10(?:\^[-−]|⁻)([0-9⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (_, exponent: string) => "10^minus" + exponent.normalize("NFKC"))
    .replace(/\((?:interim|final)(?: analysis)?\)/g, " ").replace(/[‐‑–-]/g, " ")
    .replace(readerPattern, " ").replace(populationPattern, " ")
    .replace(/\b(?:radiographic|imaging based) progression free survival\b/g, "rpfs")
    .replace(/\bprogression free survival\b/g, "pfs").replace(/\boverall survival\b/g, "os")
    .replace(/\b(?:overall|objective) response(?: rate)?\b/g, "orr")
    .replace(/\bpathologic(?:al)? complete response\b/g, "pcr").replace(/\bcomplete response\b/g, "cr")
    .replace(/\b(?:major pathologic(?:al)? response|pathologic(?:al)? major response)\b/g, "mpr")
    .replace(/\bclinical benefit(?: rate)?\b/g, "cbr")
    .replace(/\b(?:minimal|measurable) residual disease\b/g, "mrd")
    .replace(/\bmrd (?:negative|negativity)\b/g, "mrd negative")
    .replace(/\bgrades? 3 (?:or |to |and )?4\b/g, "grade 3 to 4")
    .replace(/\bgrade (?:≥\s*3|>=\s*3|3 (?:or higher|or worse))\b/g, "grade 3 or higher")
    .replace(/\badverse events?\b/g, "adverse event")
    .replace(/\bduration of response\b/g, "dor")
    .replace(/\bdisease control(?: rate)?\b/g, "dcr")
    .replace(/\bdcr \((?:stable disease 6 months or longer, or response|sd >=6 months, pr, or cr)\)/g, "dcr")
    .replace(/\binvasive disease free survival\b/g, "idfs")
    .replace(/\b(?:event|disease|recurrence|metastasis) free survival\b/g, v => v[0] + "fs")
    .replace(/\b(?:median|rate)\b/g, "")
    .replace(/\bby matching score(?: \(%\))?/g, "")
    .replace(/\((?:univariable|multivariable) hazard ratio\): matching score .+$/, "")
    .replace(/\b(?:at |through )?(?:\d+ (?:months?|years?|weeks?|days?)|(?:month|year|week|day) \d+)\b/g, "")
    .replace(/[(),]/g, " ").replace(/\s+/g, " ").trim();
}

function stale(s: string) {
  return /^(?:abstract[ -]only|only (?:the )?abstract)[.!]?$/i.test(s.trim())
    || /\babstract does not\b/i.test(s)
    || /\breported in the abstract\b/i.test(s)
    || /\bfrom (?:the )?(?:indexed )?abstract\b/i.test(s)
    || /\bread (?:the )?abstract,? (?:but )?not (?:the )?full[ -]text\b/i.test(s)
    || /(?<!not )\bonly (?:the |an )?(?:indexed )?abstract (?:was |is )?(?:read|available|accessed|reviewed)\b/i.test(s)
    || /\babstract[ -]only (?:reading|review|extraction|summary)\b/i.test(s)
    || /\b(?:based|relied) (?:only )?on (?:the )?abstract (?:alone|only)\b/i.test(s)
    || /\bfull[ -]text (?:was |is )?(?:unavailable|not (?:available|accessible|read|reviewed)|could not be (?:accessed|retrieved))\b/i.test(s)
    || /\bno access to (?:the )?full[ -]text\b/i.test(s);
}

// Calendar years convert exactly to months. Do not approximate days or weeks.
function timeKey(value: number, unit: string) {
  return unit === "years" ? value * 12 + " months" : value + " " + unit;
}

function landmark(s: string) {
  const times = [...normalizeTimes(s).matchAll(/\b(?:(\d+(?:\.\d+)?)[ ‐‑–-](year|month|week|day)s?|(year|month|week|day)[ ‐‑–-](\d+))\b/gi)];
  if (!times.length) return;
  if (times.length > 1) return "ambiguous";
  const [, n, unit, prefix, count] = times[0];
  return timeKey(Number(n ?? count), (unit ?? prefix).toLowerCase() + "s");
}

// Allow the card's printed precision, never a general relative tolerance.
function agrees(card: number, verified: number, field: Field, printed?: string) {
  if (field === "numerator" || field === "n" || card === verified) return card === verified;
  const decimals = (printed ?? String(card)).split(".")[1]?.length ?? 0;
  return Math.abs(card - verified) <= 0.5 * 10 ** -decimals + 1e-10 && (decimals > 0 || field === "value" || (printed !== undefined && (field === "ciLower" || field === "ciUpper")));
}

type Result = Extract<PaperResult, { kind: "incidence-rate" | "event-count" | "continuous-summary" | "relative-effect" | "median-time-to-event" | "landmark-rate" | "reported-percentage" | "observed-proportion" }>;
type Candidate = { row: Result; indices: number[] };
const skipReasons = ["endpoint", "trialOrAnalysis", "measureOrTime", "arms", "ambiguous", "noComparableField"] as const;
type Skip = typeof skipReasons[number];

// ---------------------------------------------------------------------------------------------------------------
// The version 3 registries, read only after the label vocabulary above found no row or no arm alignment. They can
// turn a skip into a comparison, never change one that the labels already settle.

/** The registry view of each stored row of one paper (`resultRegistries` in src/lib/ask-paper-results.ts). */
type Registry = (row: PaperResult) => ResultRegistry | undefined;
/** What a canonical match established beyond the endpoint: a card's slice that names the row's own subgroup, and
 * who read the outcome on each side. */
type Linked = { scoped?: boolean; rowModifiers?: readonly string[] };

// Words that decide which outcome a label means beyond its id. A reviewed id carries no modifiers, so these are
// read off both labels and must agree: a treatment-related card never matches an any-cause row.
const qualifierPatterns: [string, RegExp][] = [
  ["treatment-related", /\b(?:(?:treatment|drug|trial)[- ]related|related to (?:study )?(?:treatment|drug)|traes?)\b/i],
  ["unrelated", /\bunrelated\b/i],
  ["any-cause", /\b(?:any[- ]cause|all[- ]cause|regardless of (?:attribution|cause))\b/i],
  ["serious", /\bserious\b/i],
  ["immune", /\bimmune[- ](?:related|mediated)\b/i],
  ["emergent", /\btreatment[- ]emergent\b/i],
  ["confirmed", /\bconfirmed\b/i],
  ["any-grade", /\b(?:any|all)[- ]grades?\b/i],
  ["fatal", /\b(?:fatal|grade 5)\b/i],
  ["leading-to", /\b(?:leading to|resulting in|requiring|discontinu\w+|interrupt\w+|reduc\w+)\b/i],
  ["restricted-mean", /\brestricted mean\b/i],
];
const qualifiers = (label: string) => qualifierPatterns.filter(([, re]) => re.test(label)).map(([k]) => k).join(",");
const assessors = new Set(["investigator-assessed", "centrally-assessed"]);

// What a label's remaining words say once its outcome is read. Reader, analysis role, whole population and
// landmark are checked from the card's own words elsewhere; anything left is a slice of the outcome.
function residualScope(scope?: string) {
  return normalizeTimes(scope ?? "").replace(/[‐‑–-]/g, " ").replace(readerPattern, " ").replace(populationPattern, " ")
    .replace(/\b(?:blinded|independent(?:ly)?|central(?:ly)?|investigators?|assess(?:ed|ment)|review|recist(?: v?1\.1)?)\b/g, " ")
    .replace(/\b(?:co ?primary|primary(?: analysis| end ?point)?|overall|all (?:randomi[sz]ed )?(?:patients|participants)|all comers)\b/g, " ")
    .replace(/\b(?:at |through )?(?:\d+(?:\.\d+)? (?:months?|years?|weeks?|days?)|(?:month|year|week|day) \d+)\b/g, " ")
    .replace(/\b(?:median|rate|by|per|on|according to)\b/g, " ").replace(/[(),;:]/g, " ").replace(/\s+/g, " ").trim();
}
// "Non-squamous", "non squamous" and "nonsquamous" are one word here, on both sides. Words that only say a level is
// a group of patients carry no stratum: "Non-squamous histology" and "non-squamous" name the same level.
const scopeWords = (s: string) => new Set(s.toLowerCase().replace(/[‐‑–-]/g, " ").replace(/\bnon\s+(?=[a-z])/g, "non")
  .split(/[^a-z0-9≥≤<>+%.]+/).filter(w => w && !/^(?:and|or|the|of|a|an|in|patients|participants|histology|histologic(?:al)?|tumou?rs?|cohort|subgroup|subset|population|disease|cancers?|group|only)$/.test(w)));
const sameWords = (a: Set<string>, b: Set<string>) => a.size > 0 && a.size === b.size && [...a].every(w => b.has(w));

// Who read an outcome, from any label, field or modifier, by one rule on both sides. A label naming both readers, or
// two sources that disagree, is contradictory evidence.
const centralWords = /\b(?:bicr|birc|ircs?|(?:blinded )?independent(?:ly)?(?: central| radiology| radiological)?(?: review(?: committee)?| assess\w*| read\w*| recist| committee)|central(?:ly)? (?:review|assess\w*|read\w*|recist|radiology|imaging))\b/i;
const localWords = /\b(?:investigators?(?: assess\w*| review\w*| read\w*| determined| reported)?|local(?:ly)? (?:review|assess\w*|read\w*))\b/i;
function readersIn(text?: string): ("local" | "central")[] {
  const t = (text ?? "").replace(/[‐‑–-]/g, " ");
  return [...(centralWords.test(t) ? ["central" as const] : []), ...(localWords.test(t) ? ["local" as const] : [])];
}
function readersOfModifiers(modifiers?: readonly string[]): ("local" | "central")[] {
  return [...(modifiers?.includes("centrally-assessed") ? ["central" as const] : []), ...(modifiers?.includes("investigator-assessed") ? ["local" as const] : [])];
}

/**
 * The card names the row's endpoint by its canonical id. The row's id must be decided (reviewed, or version 2's
 * reading of its label), never a version 3 rule or a suggestion. Grade and qualifiers must agree. A row whose label
 * carries its own slice is not this outcome. A card's slice must name the row's own subgroup, word for word.
 */
function canonicalMatch(card: string, r: Result, registry: ResultRegistry | undefined): Linked | undefined {
  const e = registry?.endpoint;
  if (!e?.code || e.label !== r.endpoint) return;
  const parsed = parseEndpoint(card);
  if (parsed.mixed || parsed.canonical !== e.code || qualifiers(card) !== qualifiers(r.endpoint)) return;
  const outcome = (m?: readonly string[]) => (m ?? []).filter(x => !assessors.has(x)).sort().join(",");
  if (e.codeFrom === "label" && outcome(parsed.modifiers) !== outcome(e.modifiers)) return;
  const rowGrade = e.grade ?? ("adverseEventGrade" in r ? r.adverseEventGrade : undefined);
  if (!!parsed.grade !== !!rowGrade || (parsed.grade && rowGrade && (parsed.grade.minimum !== rowGrade.minimum
    || (parsed.grade.maximum ?? 5) !== (rowGrade.maximum ?? 5)))) return;
  // A reviewed id says which outcome a label is, not what slice of it the label prints.
  if (e.codeFrom === "review" ? /\b(?:by|in|among|after|before|according to|stratified|versus|vs)\b/i.test(r.endpoint) : residualScope(e.scope)) return;
  const linked = { rowModifiers: e.modifiers };
  const slice = residualScope(parsed.scope);
  if (!slice) return linked;
  // The slice must be one of the row's own levels, the same stratum: never a narrower one that also contains its
  // words ("non-squamous" is not "nonsquamous tumours with actionable genomic alterations").
  const words = scopeWords(slice);
  const levels = [r.subgroup?.definition ?? "", ...registry?.strata ?? []].map(scopeWords);
  return r.subgroup && levels.some(level => sameWords(words, level)) ? { ...linked, scoped: true } : undefined;
}

const digest = (text: string) => createHash("sha256").update(text).digest("base64");

// Region pN means the Nth descendant paragraph of <body>, starting at 1.
// #ID means a table-wrap by XML ID. Exclude the abstract even if it repeats
// exactly the same numbers. Hash the whitespace-normalized XML string value.
async function verifyReviews(directory: string) {
  const { JSDOM } = await import("jsdom");
  for (const { pmid, jats } of reviewedAnalyses) {
    if (!jats) continue;
    const [version, region] = jats.region.split(":");
    const dom = new JSDOM(readFileSync(resolve(directory, version + ".xml"), "utf8"), { contentType: "text/xml" });
    try {
      const doc = dom.window.document;
      const body = doc.querySelector("article > body");
      if (doc.querySelector('article-id[pub-id-type="pmid"]')?.textContent !== pmid
        || doc.querySelector('article-id[pub-id-type="pmcid-ver"]')?.textContent !== version)
        throw new Error("Wrong JATS article: " + version + " PMID " + pmid);
      for (const source of [{ region, passage: jats.passage }, jats.population]) {
        if (!source) continue;
        const element = source.region.startsWith("#")
          ? doc.querySelector("article > floats-group > table-wrap" + source.region) ?? body?.querySelector("table-wrap" + source.region)
          : body?.querySelectorAll("p")[Number(source.region.slice(1)) - 1];
        if (!element || digest(element.textContent.trim().replace(/\s+/g, " ")) !== source.passage)
          throw new Error("JATS review changed: " + version + ":" + source.region + " PMID " + pmid);
      }
    } finally {
      dom.window.close();
    }
  }
}

// A named result can resolve an otherwise ambiguous subgroup, assessment or cut.
// A change in its analysis metadata invalidates the binding, even with the same ID.
function sameAnalysis(r: Result, a: ReviewedAnalysis) {
  return a.rows.includes(rowId(r)) && r.cohort === a.cohort
    && r.analysisSet === a.analysisSet && r.analysisMethod === a.analysisMethod
    && r.subgroup?.definition === a.subgroup && r.reader === a.reader
    && (r.analysis === "interim") === !!a.interim
    && (r.maturity?.final === undefined || r.maturity.final === a.final)
    && (!a.assessment || ("assessment" in r && r.assessment === a.assessment))
    && (!a.definition || r.endpointDefinition === a.definition);
}

function compatibleAnalysis(o: Outcome, r: Result, terms?: Terms, timing?: Article["analysisTiming"], review?: ReviewedAnalysis, linked?: Linked) {
  if (r.analysisUnit && r.analysisUnit !== "patients") return false;
  if ("adverseEventGrade" in r && r.adverseEventGrade) {
    const grade = /\bgrades?\s*([1-5])(?:\s*(?:or|to|and|[-–])\s*([1-5])| (or higher|or worse))?\b/i.exec(endpointKey(o.endpoint.replace(/([1-5])[-–]([1-5])\b/g, "$1 to $2")));
    if (!grade || Number(grade[1]) !== r.adverseEventGrade.minimum
      || Number(grade[2] ?? (grade[3] ? 5 : grade[1])) !== (r.adverseEventGrade.maximum ?? 5)) return false;
  }
  const safety = r.analysisSet === "safety" && r.endpointType === "safety"
    && /\b(?:grade[s]?\s*[≥>]?\s*\d|adverse events?|toxicity)\b/i.test(o.endpoint);
  if (/\b(?:per.protocol|safety (?:population|set))\b/i.test(r.population)
    && r.analysisSet !== "per-protocol" && r.analysisSet !== "safety") return false;
  if (!review && ((r.subgroup && !linked?.scoped) || (r.analysisMethod && r.analysisMethod !== "itt"))) return false;
  if (/\b(?:extension cohort|expanded population)\b/i.test(r.population)
    || (!review && /\b(?:per.protocol)\b/i.test(r.population))
    || (!review && !linked?.scoped && /\b(?:subgroup|subset)\b/i.test(r.population))
    || (!review && !safety && /\bsafety (?:population|set)\b/i.test(r.population))
    // ALPINE mentions sensitivity analyses after its overall contrast.
    // The hashed Results paragraph isolates the overall follow-up and HR.
    || (review?.jats?.region !== "PMC11738031.1:p13" && /\bsensitivity analys(?:is|es)\b/i.test(r.source.text))) return false;
  if (/\b(?:subgroup|per.protocol|safety population|different (?:cut|analysis))\b/i.test(o.arms.map(a => a.note).join(" "))) return false;
  const label = o.analysis?.label.replace(/[‐‑–-]/g, " ");
  if (label && label.match(populationPattern)?.[0] !== label) return false;
  if (label && populationOf(o.endpoint) && populationOf(label) !== populationOf(o.endpoint)) return false;
  const explicit = populationOf(label ?? o.endpoint);
  const set = explicit ?? terms?.set ?? (safety ? "safety" : undefined);
  // The updated DESTINY-Breast04 medians say "overall cohort". The
  // separately hashed allocation paragraph establishes the full set and cut.
  const rowSet = r.analysisSet ?? populationOf(r.endpoint) ?? populationOf(r.population)
    ?? (review?.jats?.region === "PMC12705423.1:p12" && review.jats.population ? "intention-to-treat" : undefined);
  if (set) {
    if (set !== rowSet) return false;
  } else if (rowSet && rowSet !== "intention-to-treat"
    && !(rowSet === "evaluable" && /by matching score/i.test(o.endpoint))) return false;
  if (explicit === "intention-to-treat" && /\b(?:evaluable|modified.intention|mITT|as.treated)\b/i.test(r.population)) return false;
  if (o.analysis && r.nAnalysed !== undefined && o.analysis.n !== r.nAnalysed) return false;
  if (linked) {
    // A registry match reads both sides by one rule: the card's words and vocabulary, the row's label, structured
    // reader, assessment and modifiers. Each side names at most one reader, and the same one (or none on both).
    const card = new Set([...readersIn(o.endpoint), ...readersIn(terms?.endpoints?.[o.endpoint]), ...(terms?.reader ? [terms.reader] : [])]);
    const row = new Set<string>([...(r.reader ? [r.reader] : []), ...readersIn(r.endpoint), ...readersIn("assessment" in r ? r.assessment : undefined),
      ...readersOfModifiers(linked.rowModifiers)]);
    if (card.size > 1 || row.size > 1 || [...card].join() !== [...row].join()) return false;
  } else {
    const reader = readerOf(o.endpoint) ?? readerOf(terms?.endpoints?.[o.endpoint] ?? "") ?? terms?.reader;
    if (r.reader && readerOf(r.endpoint) && r.reader !== readerOf(r.endpoint)) return false;
    const observed = r.reader ?? readerOf(r.endpoint) ?? ("assessment" in r ? readerOf(r.assessment ?? "") : undefined);
    if (reader && observed && reader !== observed) return false;
    if (!review && readerOf(o.endpoint) && !observed && reader !== terms?.reader) return false;
    if (!reader && observed && !terms?.endpoints?.[o.endpoint]) return false;
  }
  const description = [o.endpoint, ...o.arms.map(a => a.note)].join(" ");
  if (/\b(?:interim|final)\b/i.test(description) && /\b(?:interim|final)\b/i.test(r.endpoint)
    && /\bfinal\b/i.test(description) !== /\bfinal\b/i.test(r.endpoint)) return false;
  const interim = r.analysis === "interim" || r.maturity?.final === false || /\binterim\b/i.test(r.endpoint);
  if (/\b(?:interim|final)\b/i.test(r.endpoint) && !/\b(?:interim|final)\b/i.test(description)) return false;
  if (/\bfinal\b/i.test(description) && (interim || (!r.maturity?.final && !terms?.endpoints?.[o.endpoint]))) return false;
  if (/\binterim\b/i.test(description) && (!interim || r.maturity?.final)) return false;
  if (/\b(?:earlier (?:cut|analysis)|updated analysis|extended follow.up)\b/i.test(description)
    && !terms?.endpoints?.[o.endpoint]) return false;
  if (o.dataCutoff && (!timing || !("dataCutoff" in timing) || timing.dataCutoff !== o.dataCutoff || timing.additionalFollowUp)) return false;
  const followUp = r.followUp;
  if (o.medianFollowUpMonths !== undefined && (!followUp || followUp.statistic !== "median"
    || timeKey(o.medianFollowUpMonths, "months") !== timeKey(followUp.value, followUp.unit))) return false;
  const noteTime = /median follow.up (\d+(?:\.\d+)?) months/i.exec(description);
  if (noteTime && followUp?.statistic === "median" && timeKey(Number(noteTime[1]), "months") !== timeKey(followUp.value, followUp.unit)) return false;
  return true;
}

function compatibleMeasure(o: Outcome, r: Result, endpoint: string, review?: ReviewedAnalysis) {
  const time = landmark(endpoint);
  const percent = o.unit === "%" || o.unit === "percent";
  if (time === "ambiguous") return false;
  if (r.kind === "event-count") return !time && review?.eventUnit === "deaths" && o.unit === "deaths";
  if (r.kind === "incidence-rate") return !time && review?.eventUnit === "cases"
    && o.unit === "cases per " + r.perPersonYears.toLocaleString("en-US") + " person-years";
  if (r.kind === "relative-effect") {
    // On a reviewed landmark card the HR is the overall contrast reported
    // alongside the rates. A time-specific HR still needs its own comparison.
    return (!time || !!review) && (!landmark(r.endpoint) || (!!review && landmark(r.endpoint) === time)) && o.hr !== undefined && r.measure === "hazard-ratio" && !r.effectTime && !r.perUnit && !!r.group && !!r.referenceGroup;
  }
  if (r.kind === "median-time-to-event") return !time && !landmark(r.endpoint) && o.unit === r.unit;
  if (r.kind === "continuous-summary") {
    const statistic = review?.statistic ?? (/^median follow[ -]up$/i.test(o.endpoint) ? "median" : undefined);
    return !!statistic && !!r.groups && r.measureUnit === o.unit && !!o.unit && (r.difference?.value === undefined
      || (!!review?.comparison && r.difference.comparison === review.comparison))
      && (!r.timepoint || !!review)
      && r.groups.every(g => g.summary.statistic === statistic && !g.summary.relation && !g.summary.direction);
  }
  if (!percent) return false;
  if (r.kind === "landmark-rate") {
    return typeof r.landmark !== "string" && !r.timeScale && (r.estimand === "cumulative-incidence") === !!review?.cumulative
      && time === timeKey(r.landmark.value, r.landmark.unit) && (!landmark(r.endpoint) || landmark(r.endpoint) === time);
  }
  // A duration in the definition of disease control is not a survival landmark.
  // For proportions require the same time on both sides, including week-first labels.
  const assessment = landmark(normalizeTimes(r.assessment ?? "").replace(
    /\b\d+[ ‐‑–-](?:days?|weeks?|months?|years?) (?=confirmation\b|of follow.up\b|after the last patient started treatment\b)/g, ""));
  const rowTime = landmark(r.endpoint);
  if (review?.assessment) {
    // Exact assessment text is part of the binding. A confirmation interval
    // or the scanning schedule is not a landmark for best overall response.
    if (!time) return !rowTime;
    return (!rowTime || rowTime === time) && (!assessment || assessment === time) && (rowTime === time || assessment === time);
  }
  return time === rowTime && (!assessment || assessment === time);
}

function armIndices(o: Outcome, r: Result, terms?: Terms, omitted: string[] = [], registry?: ResultRegistry, armRecord?: (record: string) => boolean) {
  const keys = o.arms.map(a => armKey(terms?.arms?.[a.name] ?? a.name));
  if (!keys.length || keys.some(k => !k) || new Set(keys).size !== keys.length) return;
  // The card arm a group is: by its label, or by the designed arm or same-as label a reviewer or the arm's exact
  // name linked it to. A group that could be two card arms is no alignment.
  const armOf = (group: string) => {
    const names = new Set([armKey(group), ...linkedGroupNames(group, registry, armRecord).map(armKey)]);
    const found = keys.flatMap((k, i) => names.has(k) ? [i] : []);
    return found.length === 1 ? found[0] : found.length ? -2 : -1;
  };
  if (r.kind === "relative-effect") {
    if (keys.length === 2 && armOf(r.group!) === 0 && armOf(r.referenceGroup!) === 1) return [0, 1];
    return;
  }
  const historical = r.kind === "reported-percentage" && r.comparisonContext?.comparatorKind === "historical"
    && keys.length === 1 && omitted.length === 1;
  if (omitted.length && ((!historical && (r.kind !== "landmark-rate" || keys.length < 2))
    || omitted.some(name => r.groups.filter(g => g.group === name).length !== 1 || keys.includes(armKey(name))))) return;
  if (!r.groups || keys.length + omitted.length !== r.groups.length || (keys.length + omitted.length === 1) !== (r.groupBasis === "single-group")) return;
  const indices = r.groups.map(g => omitted.includes(g.group) ? -1 : armOf(g.group));
  if (indices.some(i => i === -2)) return;
  if (indices.filter(i => i < 0).length === omitted.length && keys.every((_, i) => indices.includes(i))) return indices;
}

// A range is an aggregate over all three named rounds. Recompute its extrema
// from the individual estimates, excluding the study's pooled row.
const roundRanges = new Map([
  ["Specificity, range across rounds", ["specificity", "Specificity"]],
  ["Episode sensitivity, all cancers, range across rounds", ["sensitivity", "Episode sensitivity"]],
  ["Episode sensitivity, 12 prespecified cancer types, range across rounds", ["twelve", "Episode sensitivity for the twelve prespecified cancer types"]],
  ["Cancer signal origin accuracy, range across rounds", ["origin", "Accuracy of either predicted cancer origin"]],
]);

// Single-contrast cards store the estimate in the arm itself. Bind the
// reference group explicitly, even though the card has no second arm.
const contrasts = [
  { trial: "erspc", pmid: "30824296", card: "Death from prostate cancer, core age group, 16 years",
    row: "30824296-mortality-rate-ratio-16", cohort: "erspc-core-2014", endpoint: "Prostate cancer mortality at 16 years",
    arm: "Offered PSA screening", group: "Invited to PSA screening", reference: "Control", measure: "rate-ratio" },
  { trial: "erspc", pmid: "41160819", card: "Death from prostate cancer, core age group, median 23 years",
    row: "erspc-long-pcm", cohort: "erspc-long-pcm-cohort", endpoint: "Prostate cancer mortality at 23 years",
    arm: "Offered PSA screening", group: "Offered repeat PSA screening", reference: "Not invited for screening", measure: "rate-ratio" },
  { trial: "targit-a", pmid: "32816842", card: "Overall survival, long-term follow-up (median 8.6 years)",
    row: "b25-targit-os", cohort: "b25-targit", endpoint: "Overall survival", arm: "Targeted intraoperative radiotherapy against external beam",
    group: "Risk-adapted immediate intraoperative radiotherapy", reference: "Whole-breast external beam radiotherapy", measure: "hazard-ratio" },
];

function compare(trial: string, o: Outcome, pmid: string, rows: PaperResult[], differences: Difference[], multipleTrials: boolean, timing?: Article["analysisTiming"],
  member?: ReviewedAnalysis, registry?: Registry): number | Skip {
  let checked = 0;
  function check(r: PaperResult, field: Field, card: number | undefined, verified: unknown, index?: number, printed?: string) {
    if (card === undefined || typeof verified !== "number") return;
    const arm = index === undefined ? undefined : o.arms[index];
    const notes = arm ? [arm.note] : o.arms.map(a => a.note);
    for (const note of notes) {
      if (!note) continue;
      if (/\bdifferent (?:cut|analysis)\b/i.test(note)) return;
      if ((field === "n" || field === "numerator") && /\b(?:denominator|includes? all randomi[sz]ed)\b/i.test(note)) return;
      if (field === "pValue") {
        if (/\bdifferent test\b/i.test(note)) return;
        // Disclosing a conflicting abstract should not hide the full-text P from comparison.
        const abstractConflict = "sourceConflict" in r && /^(?:published )?abstract\b/i.test(r.sourceConflict?.location ?? "");
        if (!abstractConflict && /\babstract\b/i.test(note) && !/medians? not reported in the abstract/i.test(note)) return;
      }
    }
    checked++;
    if (!agrees(card, verified, field, printed)) differences.push({ trial, pmid, endpoint: o.endpoint, row: rowId(r), arm: arm?.name, field, card, verified });
  }

  // The following card shapes do not have one estimate per treatment arm.
  if (!member && !o.analysis && !o.dataCutoff && o.medianFollowUpMonths === undefined) {
    const range = trial === "nhs-galleri" && pmid === "42773209" && roundRanges.get(o.endpoint);
    if (range && o.unit === "%") {
      const [key, endpoint] = range;
      const rounds = ["first", "second", "third"].map((round, i) => {
        const matches = rows.filter(r => body(r) && rowId(r) === "p67-p-" + key + "-" + round);
        const r = matches[0];
        if (matches.length !== 1 || r.kind !== "reported-percentage" || r.endpoint !== endpoint
          || r.cohort !== "p67-g-r" + (i + 1) || r.analysisSet !== "evaluable" || r.groupBasis !== "single-group"
          || r.assessment !== "Annual screening, " + round + " round"
          || r.groups[0].group !== (key === "twelve" ? "Twelve prespecified types" : "Galleri, " + round + " round")) return;
        const percent = r.groups[0].percent;
        if (percent !== undefined) return { r, percent };
      }).filter(r => r !== undefined);
      if (rounds.length !== 3) return "trialOrAnalysis";
      const low = o.arms.findIndex(a => a.name === "Lowest round"), high = o.arms.findIndex(a => a.name === "Highest round");
      if (o.arms.length !== 2 || low < 0 || high < 0) return "arms";
      rounds.sort((a, b) => a.percent - b.percent);
      check(rounds[0].r, "value", o.arms[low].value, rounds[0].percent, low);
      check(rounds[2].r, "value", o.arms[high].value, rounds[2].percent, high);
      return checked || "noComparableField";
    }
    const arm = o.arms[0];
    if (o.arms.length === 1 && trial === "preempt-crc" && pmid === "40455622" && o.unit === "%"
      && arm.name === "Freenome blood test (SimpleScreen CRC)") {
      // The card N is the study population. Only the note supplies the
      // disease-specific sensitivity denominator, never the arm N.
      const condition = o.endpoint === "Sensitivity for colorectal cancer" ? "Colorectal cancer"
        : o.endpoint === "Sensitivity for advanced precancerous lesions (secondary)" ? "Advanced precancerous lesions" : undefined;
      if (!condition) return "endpoint";
      const matches = rows.filter(r => body(r) && r.kind === "diagnostic-accuracy" && r.source.location === "Table 2"
        && r.test === "Investigational circulating tumour DNA methylation blood test" && r.validation === "external"
        && r.referenceStandard === "Screening colonoscopy with histopathology" && r.endpointDefinition === condition
        && r.analysisUnit === "patients" && !r.subgroup);
      const r = matches[0];
      if (matches.length !== 1 || r.kind !== "diagnostic-accuracy" || r.measures.length !== 1
        || r.measures[0].measure !== "sensitivity") return "trialOrAnalysis";
      const m = r.measures[0];
      check(r, "value", arm.value, m.percent, 0);
      const counts = /^([\d,]+) of ([\d,]+)(?: cancers)?; 95% CI ([\d.]+) to ([\d.]+)(?:;|$)/.exec(arm.note ?? "");
      if (counts) {
        check(r, "numerator", Number(counts[1].replaceAll(",", "")), m.numerator, 0);
        check(r, "n", Number(counts[2].replaceAll(",", "")), m.denominator, 0);
        if (m.confidenceInterval?.levelPercent === 95) {
          check(r, "ciLower", Number(counts[3]), m.confidenceInterval.lower, 0, counts[3]);
          check(r, "ciUpper", Number(counts[4]), m.confidenceInterval.upper, 0, counts[4]);
        }
      }
      return checked || "noComparableField";
    }
    const contrast = contrasts.find(a => a.trial === trial && a.pmid === pmid && a.card === o.endpoint);
    if (contrast && o.arms.length === 1 && arm.name === contrast.arm && o.unit === contrast.measure.replace("-", " ")) {
      const matches = rows.filter(r => body(r) && rowId(r) === contrast.row);
      const r = matches[0];
      if (matches.length !== 1 || r.kind !== "relative-effect" || r.measure !== contrast.measure
        || r.endpoint !== contrast.endpoint || r.group !== contrast.group || r.referenceGroup !== contrast.reference
        || r.cohort !== contrast.cohort || r.analysisSet !== "intention-to-treat" || r.subgroup || r.perUnit || r.effectTime
        || (r.measure === "hazard-ratio" && (r.followUp?.statistic !== "median" || r.followUp.value !== 8.6 || r.followUp.unit !== "years")))
        return "trialOrAnalysis";
      check(r, "value", arm.value, r.estimate, 0);
      if (r.measure === "hazard-ratio") check(r, "hr", o.hr, r.estimate);
      if (r.confidenceInterval?.levelPercent === 95) {
        check(r, "ciLower", o.ci?.[0], r.confidenceInterval.lower);
        check(r, "ciUpper", o.ci?.[1], r.confidenceInterval.upper);
      }
      return checked || "noComparableField";
    }
  }
  const series = !member && reviewedSeries.find(a => a.trial === trial && a.pmid === pmid && a.card === o.endpoint);
  if (series) {
    const names = new Set(o.arms.map(a => a.name));
    if (names.size !== o.arms.length || names.size !== series.members.length) return "arms";
    const found: Difference[] = [];
    let total = 0;
    for (const { arm, group, row, ...analysis } of series.members) {
      if (!names.delete(arm)) return "arms";
      const selected = o.arms.find(a => a.name === arm)!;
      const result = compare(trial, { ...o, arms: [selected], hr: undefined, ci: undefined, p: undefined },
        pmid, rows, found, multipleTrials, timing, { ...analysis, trial, pmid, card: o.endpoint, rows: [row], arms: { [arm]: group } }, registry);
      if (typeof result === "string") return result;
      total += result;
    }
    differences.push(...found);
    return total;
  }
  const vocabulary = terminology.filter(t => t.trial === trial && t.pmid === pmid);
  // A designed-arm link names the record that owns the arm: this trial, or the paper or article when the paper
  // reports this trial alone. An arm of another trial in a multi-trial paper is never this card's arm.
  const armRecord = (record: string) => record === trial || (!multipleTrials && (record === "paper" || record === "article"));
  const review = member ?? reviewedAnalyses.find(a => a.trial === trial && a.pmid === pmid && a.card === o.endpoint);
  const matched: Candidate[] = [];
  const evidence = review?.jats;
  if (review && evidence) {
    // Reuse the registry's structured fields only for the exact rows that
    // were corroborated in the body. Never fall back to a different analysis.
    rows = rows.filter(r => review.rows.includes(rowId(r)));
    if (rows.length !== review.rows.length || new Set(rows.map(rowId)).size !== rows.length
      || rows.some(r => (r.source.section !== "abstract" && !/^abstract\b/i.test(r.source.location ?? "")) || evidence.rows[review.rows.indexOf(rowId(r))] !== digest(JSON.stringify(r))))
      return "trialOrAnalysis";
  }
  let stage = 0;
  let competingSet = false;
  for (const r of rows) {
    if ((!evidence && !body(r)) || (r.kind !== "event-count" && r.kind !== "incidence-rate" && r.kind !== "continuous-summary" && r.kind !== "relative-effect" && r.kind !== "landmark-rate" && r.kind !== "median-time-to-event"
      && r.kind !== "observed-proportion" && r.kind !== "reported-percentage")) continue;
    if (review && !sameAnalysis(r, review)) continue;
    const terms: Terms | undefined = review ? {
      trial, pmid, cohort: review.cohort, arms: review.arms, set: review.analysisSet,
      endpoints: { [o.endpoint]: review.endpoint ?? o.endpoint },
    } : vocabulary.find(t => t.cohort === r.cohort);
    const alias = terms?.endpoints?.[o.endpoint];
    const key = endpointKey(alias ?? o.endpoint);
    // With registries, a card that names no row by its words may name one by its canonical id.
    const reg = registry?.(r);
    const linked = key && key === endpointKey(r.endpoint) ? undefined : registry && !review ? canonicalMatch(alias ?? o.endpoint, r, reg) : undefined;
    if (!key || (key !== endpointKey(r.endpoint) && !linked)) continue;
    stage = Math.max(stage, 1);
    if (multipleTrials && !terms?.cohort) continue;
    if (!review && !o.analysis && !populationOf(o.endpoint) && !terms?.set && !r.subgroup && r.analysisSet
      && ["modified-intention-to-treat", "as-treated", "evaluable", "per-protocol"].includes(r.analysisSet)
      && !(o.primary && r.analysisSet === "per-protocol" && r.analysis !== "primary" && r.analysis !== "co-primary")
      && !/by matching score/i.test(o.endpoint) && compatibleMeasure(o, r, o.endpoint) && armIndices(o, r, terms, [], reg, armRecord)) {
      competingSet = true;
    }
    if (!compatibleAnalysis(o, r, terms, timing, review, linked)) continue;
    stage = Math.max(stage, 2);
    // The card retains its landmark even when a scoped alias removes population text.
    const endpoint = alias && (/follow.up|update|final, /i.test(o.endpoint) || review?.definition) && r.kind !== "landmark-rate" ? alias : o.endpoint;
    if (!compatibleMeasure(o, r, endpoint, review)) continue;
    stage = Math.max(stage, 3);
    const indices = armIndices(o, r, terms, review?.omitGroups, reg, armRecord);
    if (indices) matched.push({ row: r, indices });
  }
  if (!matched.length) return skipReasons[stage];
  if ((member && matched.length !== 1) || (evidence && matched.length !== evidence.rows.length)) return "ambiguous";
  // Avoid splicing a median from one population/cut to an HR from another.
  const cohorts = new Set(matched.map(c => c.row.cohort).filter(Boolean));
  const cuts = new Set(matched.map(c => c.row.maturity?.final).filter(v => v !== undefined));
  const followUps = new Set(matched.flatMap(({ row }) => row.followUp?.statistic === "median"
    ? [timeKey(row.followUp.value, row.followUp.unit)] : []));
  if (competingSet || cohorts.size > 1 || cuts.size > 1 || followUps.size > 1) return "ambiguous";
  // A unique primary comparison can disambiguate secondary reads in the
  // same population. Never select a row by proximity to a card value.
  function unique(candidates: Candidate[]) {
    if (candidates.length === 1) return candidates[0];
    if (!o.primary || candidates.some(({ row }) => row.analysis === "interim" || row.maturity?.final === false)) return;
    const populations = new Set(candidates.map(({ row }) => JSON.stringify([row.cohort, row.population, row.analysisSet, row.followUp])));
    const primary = candidates.filter(({ row }) => row.analysis === "primary" || row.analysis === "co-primary");
    if (populations.size === 1 && primary.length === 1) return primary[0];
  }
  const estimates = matched.filter(c => c.row.kind !== "relative-effect");
  const estimate = unique(estimates);
  if (estimate && estimate.row.kind !== "relative-effect") {
    const row = estimate.row;
    for (const [j, g] of (row.groups ?? []).entries()) {
      const i = estimate.indices[j];
      if (i < 0) continue;
      const arm = o.arms[i];
      const supplement = evidence && jatsGroupFields[evidence.region]?.[g.group];
      const n = "denominator" in g ? g.denominator : "n" in g ? g.n : supplement?.n;
      check(row, "n", arm.n, n, i);
      let value = "rate" in g ? g.rate : "events" in g ? g.events : "summary" in g ? g.summary.value : "median" in g ? g.median : "percent" in g ? g.percent
        : "proportion" in g && g.proportion !== undefined ? g.proportion * 100
        : "denominator" in g && g.numerator !== undefined && g.denominator ? 100 * g.numerator / g.denominator : undefined;
      // A card can give more places than the printed percentage. Only
      // explicit counts can establish that finer precision (e.g. 9/17).
      if ("numerator" in g && "percent" in g && typeof g.percent === "number" && Number.isInteger(g.percent)
        && g.numerator !== undefined && g.denominator && arm.value !== undefined && !Number.isInteger(arm.value)) {
        const exact = 100 * g.numerator / g.denominator;
        if (agrees(g.percent, exact, "value")) value = exact;
      }
      if (row.kind === "incidence-rate" && "events" in g) {
        const cases = /^(\d+) cases; 95% CI (\d+) to (\d+)(?:;|$)/i.exec(arm.note ?? "");
        if (cases) {
          check(row, "numerator", Number(cases[1]), g.events, i);
          if ("confidenceInterval" in g && g.confidenceInterval?.levelPercent === 95) {
            check(row, "ciLower", Number(cases[2]), g.confidenceInterval.lower, i);
            check(row, "ciUpper", Number(cases[3]), g.confidenceInterval.upper, i);
          }
        }
      }
      if (supplement?.ci90) {
        const interval = /\b90(?:%| per ?cent) (?:CI|confidence interval) (\d+) to (\d+)\b/i.exec(arm.note ?? "");
        if (interval) {
          check(row, "ciLower", Number(interval[1]), supplement.ci90[0], i);
          check(row, "ciUpper", Number(interval[2]), supplement.ci90[1], i);
        }
      }
      check(row, "value", arm.value, supplement?.percent ?? value, i);
      // Only explicit counts, never back-calculate a numerator from a rounded rate.
      if ("numerator" in g) {
        const counts = /^\s*(\d+)\s*(?:of|\/)\s*(\d+)\b/i.exec(arm.note ?? "");
        if (counts) {
          check(row, "numerator", Number(counts[1]), g.numerator, i);
          if (arm.n === undefined) check(row, "n", Number(counts[2]), n, i);
        }
      }
      if ("confidenceInterval" in g && g.confidenceInterval?.levelPercent === 95 && !("proportion" in g)) {
        const printed = /^(?:\d+\s*(?:of|\/)\s*\d+(?: evaluable)?(?: patients)?; )?95(?:%| per ?cent) (?:CI|confidence interval) (\d+(?:\.\d+)?) to (\d+(?:\.\d+)?)(?:;|$)/i.exec(arm.note ?? "");
        const interval = printed ? [Number(printed[1]), Number(printed[2])] : o.arms.length === 1 && o.hr === undefined ? o.ci : undefined;
        check(row, "ciLower", interval?.[0], supplement?.ci95?.[0] ?? g.confidenceInterval.lower, i, printed?.[1]);
        check(row, "ciUpper", interval?.[1], supplement?.ci95?.[1] ?? g.confidenceInterval.upper, i, printed?.[2]);
      }
    }
  }
  const adjusted = o.arms.some(a => /\b(?:adjusted|multivariable) hazard ratio\b/i.test(a.note ?? ""));
  const effects = matched.filter(({ row }) => row.kind === "relative-effect" && (!adjusted || row.adjustment === "adjusted"));
  const effect = unique(effects)?.row;
  if (effect?.kind === "relative-effect" && o.hr !== undefined) {
    // armIndices already required the exact effect direction. Only count
    // these Ns when there is no estimate row for the same comparison.
    if (!estimate && evidence?.population && effect.group && effect.referenceGroup) {
      const groups = jatsGroupFields[evidence.region];
      check(effect, "n", o.arms[0].n, groups?.[effect.group]?.n, 0);
      check(effect, "n", o.arms[1].n, groups?.[effect.referenceGroup]?.n, 1);
    }
    check(effect, "hr", o.hr, effect.estimate);
    if (effect.confidenceInterval?.levelPercent === 95) {
      check(effect, "ciLower", o.ci?.[0], effect.confidenceInterval.lower);
      check(effect, "ciUpper", o.ci?.[1], effect.confidenceInterval.upper);
    }
  }
  // A log-rank P and the adjusted Cox P need not agree. Require one
  // unambiguous test and equality on both sides, never compare printed bounds.
  const tests = matched.map(c => c.row).filter(r => r.hypothesisTest?.pValue !== undefined);
  // The same published abstract conflict can be attached to both rows
  // quoting one test. Count the test once, without conflating distinct tests.
  const repeatedConflict = tests.length === 2 && effect && estimate && tests.includes(effect)
    && tests.includes(estimate.row) && tests.every(r => r.source.text === effect.source.text
      && r.sourceConflict?.location === "Published abstract"
      && JSON.stringify(r.hypothesisTest) === JSON.stringify(effect.hypothesisTest));
  const test = repeatedConflict ? effect : tests.length === 1 && (tests[0] === effect || tests[0] === estimate?.row) ? tests[0] : undefined;
  const p = /^\s*(?:p\s*)?=?\s*(0?\.\d+|1(?:\.0+)?)\s*$/i.exec(o.p ?? "");
  const otherTest = o.arms.some(a => /\b(?:restricted mean|RMST|non.inferiority)\b/i.test(a.note ?? ""));
  const multipleTests = test && /\bp\s*=[^;]+;\s*(?:un)?stratified p\s*=/i.test(test.source.text);
  if (test && p && !otherTest && !multipleTests && (!test.hypothesisTest?.relation || test.hypothesisTest.relation === "equal")) {
    check(test, "pValue", Number(p[1]), evidence?.pValue ?? test.hypothesisTest?.pValue, undefined, p[1]);
  }
  return checked || (estimates.length > 1 || effects.length > 1 ? "ambiguous" : "noComparableField");
}

// D. A conflict is a pair of readings, not a license to look for any number
// in the abstract. Keep the statistic, endpoint and article together. The
// graph also contains verbatim abstracts: report missing context there so an
// editor can add a caveat without changing the quotation.
type ProseField = "tldr" | "summary" | "findings" | "caveats" | "participants";
type PaperDifference = {
  paper: string; pmid: string; row: string; field: ProseField; text: string;
  statistic: string; reported: string; verified: string;
};

function normalizeProse(text: string) {
  return text.toLowerCase().replace(/[‐‑–−]/g, "-").replace(/(\d)·(?=\d)/g, "$1.")
    .replace(/\bper ?cent\b/g, "%").replace(/\s+%/g, "%")
    .replace(/(?<=[= ,;(])\.\s*(?=\d)/g, "0.").replace(/\s+/g, " ");
}

function statistics(text: string) {
  const readings = new Map<string, Set<string>>();
  function add(key: string, value: string) {
    if (!readings.has(key)) readings.set(key, new Set());
    readings.get(key)!.add(value);
  }
  for (const m of text.matchAll(/\bp(?:[ -]value)?\s*(?:=|of|was|:)\s*(0\.\d+)\b/g)) add("P", m[1]);
  for (const m of text.matchAll(/\b(hr|hazard ratio|odds ratio|or)\b(?: \[(?:hr|or)\])?\s*(?:was|of|[,=:])?\s*(\d+\.\d+)\b(?!%)/g))
    add(m[1].startsWith("h") ? "HR" : "OR", m[2]);
  for (const m of text.matchAll(/\b95% (?:ci|confidence interval)(?: for difference)?[,: ]*([\d.]+)%? *(?:to|-) *(\d+(?:\.\d+)?)/g))
    add("95% CI", Number(m[1]) + "–" + Number(m[2]));
  for (const m of text.matchAll(/(?<![\d.<>≤≥-])(\d+(?:\.\d+)?)%(?! (?:ci|confidence))/g)) add("%", m[1]);
  for (const m of text.matchAll(/\b(\d+) (?:of|out of) (\d+)\b/g)) add("count", m[1] + "/" + m[2]);
  return readings;
}

function checkPaper(paper: Article, pmid: string, results: PaperResult[], issues: PaperDifference[]) {
  const fields = (["tldr", "summary", "findings", "caveats"] as const).flatMap(field => {
    const values = paper[field] ?? [];
    return (typeof values === "string" ? [values] : values).map(text => ({ field, text, normalized: normalizeProse(text) }));
  });
  const rows = results.filter(body);
  const prose = fields.map(f => f.normalized).join(" ");
  const claims = fields.flatMap(f => f.normalized.split(/(?<=[.!?]) +(?=[a-z])/).map(sentence =>
    ({ ...f, sentence, numbers: statistics(sentence) })));
  const all = statistics(prose);
  function report(row: PaperResult, field: ProseField, text: string, statistic: string, reported: string, verified: string) {
    issues.push({ paper: paper.id, pmid, row: rowId(row), field, text, statistic, reported, verified });
  }

  // Two reviewed conflicts are encoded in endpointDefinition, not sourceConflict.
  for (const r of results) {
    if (!("endpointDefinition" in r) || !r.endpointDefinition) continue;
    if (rowId(r) === "29021405-nonavalent-hrhpv-attribution" && /printing 35 instead of 33/.test(r.endpointDefinition)
      && !/\b33\b/.test(prose)) {
      for (const f of fields) if (/\bvaccine genotypes? 16, 18, 31, 35, 45, 52 and 58\b/.test(f.normalized))
        report(r, f.field, f.text, "vaccine genotype", "35", "33");
    }
    if (rowId(r) === "29983462-apc-asm-cervix-women" && /no significant global decrease/.test(r.endpointDefinition)
      && !/\b(?:no|not|without) (?:a )?(?:statistically )?significant|\bstable\b/.test(prose)) {
      for (const f of claims) if (/\bcervical (?:cancer )?(?:mortality|death rate) (?:fell|decreased|declined)\b/.test(f.sentence))
        report(r, f.field, f.text, "mortality trend", "decrease", "no significant decrease");
    }
  }
  let comparable = 0;
  let notices = 0, bodyNotices = 0;
  for (const r of results) {
    if (!("sourceConflict" in r) || !r.sourceConflict) continue;
    notices++;
    // A paper may have both body and abstract rows. Only the former can
    // establish which reading was retained from the full text.
    if (!body(r)) continue;
    bodyNotices++;
    const conflict = normalizeProse(r.sourceConflict.text);
    const note = normalizeProse(r.sourceConflict.note);
    // Some spans also quote adjacent outcomes. Isolate the reviewed
    // endpoint before looking for a single alternate reading.
    const excerpt = rowId(r) === "p70-b-icans" ? conflict.split("(≥")[0]
      : rowId(r) === "p79-onc-combined-orr" ? conflict.split("; the dcr")[0]
      : rowId(r) === "p46-dna-e-clear-or" ? conflict.split("and improved orr").at(-1)!
      : conflict;
    const other = statistics(excerpt);
    const source = normalizeProse(r.source.text);
    const endpoint = "endpoint" in r ? endpointKey(r.endpoint) : "";
    const unique = endpoint && rows.every(s => s === r || !("endpoint" in s) || endpointKey(s.endpoint) !== endpoint
      || s.source.text === r.source.text);
    const pairs: Pick<PaperDifference, "statistic" | "reported" | "verified">[] = [];
    function pair(statistic: string, verified: string) {
      const values = other.get(statistic);
      if (values?.size !== 1) return;
      const [reported] = values;
      if (statistic === "%" && !note.includes(verified)
        && !source.includes(verified + "%")) return;
      if (reported === verified || (statistic !== "95% CI" && statistic !== "count"
        && agrees(Number(reported), Number(verified), "value", reported))) return;
      pairs.push({ statistic, reported, verified });
    }
    function interval(ci?: { levelPercent?: number; lower: number; upper: number }) {
      if (ci?.levelPercent === 95) pair("95% CI", ci.lower + "–" + ci.upper);
    }
    if ("hypothesisTest" in r && r.hypothesisTest?.pValue !== undefined
      && (!r.hypothesisTest.relation || r.hypothesisTest.relation === "equal"))
      pair("P", String(r.hypothesisTest.pValue));
    if (r.kind === "relative-effect") {
      if (r.measure === "hazard-ratio" || r.measure === "odds-ratio")
        pair(r.measure === "hazard-ratio" ? "HR" : "OR", String(r.estimate));
      interval(r.confidenceInterval);
    }
    if (r.kind === "model-discrimination") interval(r.confidenceInterval);
    if (r.kind === "continuous-summary" && r.measureUnit === "percent" && r.difference?.value !== undefined)
      pair("%", String(r.difference.value));
    if (r.kind === "reported-percentage" || r.kind === "observed-proportion" || r.kind === "landmark-rate") {
      if ("difference" in r) interval(r.difference?.confidenceInterval);
      if (r.groups.length === 1) {
        const g = r.groups[0];
        if ("percent" in g && g.percent !== undefined && (note.includes(String(g.percent)) ||
          (r.kind !== "landmark-rate" && /\b(?:abstract|count|percent|proportion)\b/.test(note)))) pair("%", String(g.percent));
        if ("denominator" in g && g.denominator && g.numerator !== undefined) {
          pair("count", g.numerator + "/" + g.denominator);
          // A long safety sentence can list several toxicities. Select only
          // the percentage printed with this same count and denominator.
          const counts = /\b(\d+|[a-z]+) \[(\d+)%\] of (\d+)\b/g;
          for (const [, n, value, d] of conflict.matchAll(counts)) {
            const numerator = /^\d+$/.test(n) ? Number(n) : "zero one two three four five six seven eight nine ten".split(" ").indexOf(n);
            const correct = 100 * g.numerator / g.denominator;
            if (numerator === g.numerator && Number(d) === g.denominator
              && !agrees(Number(value), correct, "value") && source.includes(n + " [" + correct + "%] of " + d))
              pairs.push({ statistic: "%", reported: value, verified: String(correct) });
          }
        }
        if ("confidenceInterval" in g) interval(g.confidenceInterval);
      }
      if (rowId(r) === "31408474-t2-biopsy-cin2plus" && r.kind === "reported-percentage") {
        const g = r.groups.find(g => g.group === "GeneXpert (Groups II/III)");
        const match = /(\d+\.\d+)% for groups ii\/iii/.exec(conflict);
        if (match && g?.percent !== undefined && Number(match[1]) !== g.percent)
          pairs.push({ statistic: "%", reported: match[1], verified: String(g.percent) });
      }
    }
    if (!pairs.length) continue;
    comparable++;
    for (const { statistic, reported, verified } of pairs) {
      if (!all.get(statistic)?.has(reported)) continue;
      const corrected = all.get(statistic)?.has(verified);
      const seen = new Set<ProseField>();
      for (const f of claims) {
        if (seen.has(f.field) || !f.numbers.get(statistic)?.has(reported)) continue;
        // A copied passage anchors a subgroup or a named comparison even
        // when the registry endpoint has editorial qualifiers. Never use a
        // bare matching number, or a shared drug name, as that anchor.
        const copied = conflict.length >= 25 && f.sentence.includes(conflict);
        const label = " " + endpointKey(f.sentence).replace(/[^a-z0-9]+/g, " ") + " ";
        const named = unique && label.includes(" " + endpoint + " ") && !("subgroup" in r && r.subgroup)
          && f.numbers.get(statistic)?.size === 1
          && !["os", "pfs", "dfs", "efs", "orr", "cr"].some(k => k !== endpoint && label.includes(" " + k + " "))
          && !/\b(?:subgroup|subset|adjusted|unadjusted|interim|sensitivity analysis)\b/.test(f.sentence);
        const scoped = (rowId(r) === "p70-b-icans"
          && /\b(?:icans|neurotoxicity) (?:in |was )?([\d.]+)%/.exec(f.sentence)?.[1] === reported)
          || (rowId(r) === "p86-onc-nr-plasma-pfs" && /(?:decrease|fall) in plasma showed a similar trend/.test(f.sentence))
          || (rowId(r) === "31408474-t2-biopsy-cin2plus" && /\bcin2\+|intraepithelial neoplasia grade 2/.test(f.sentence)
            && /groups ii(?: and |\/)iii/.test(f.sentence))
          || (r.kind === "model-discrimination" && r.validation === "held-out" && /\bvalidation\b/.test(conflict)
            && /\bvalidation\b/.test(f.sentence) && f.sentence.includes(String(r.auroc) + " (95% ci"))
          || (rowId(r) === "p79-onc-combined-orr" && /combined rano-hgg\/lgg criteria/.test(f.sentence));
        if (!copied && !named && !scoped) continue;
        if (corrected && (statistic !== "P" || claims.some(v => v.numbers.get("P")?.has(verified)
          && (/\b(?:table|full[ -]text|manuscript|results (?:give|report|show))\b/.test(v.sentence)
            || (endpoint && endpointKey(v.sentence).includes(endpoint)) || v === f)))) continue;
        // An editor can state the second reading without repeating "P ="
        // or "HR". A general provenance caveat is not a disclosure.
        if (claims.some(v => /\b(?:abstract|table|text|results|manuscript)\b/.test(v.sentence)
          && (v.field === "caveats" || v.sentence.includes(reported))
          && !verified.includes("–") && v.sentence.split(/[^\d./]+/).some(token => token.replace(/\.$/, "") === verified))) continue;
        if (claims.some(v => /\b(?:abstract|table|text|results)\b/.test(v.sentence)
          && /\b(?:disagree|conflict|discrepancy|different (?:figures|values|estimates|confidence limits|hazard ratios))\b/.test(v.sentence)
          && (v.sentence.includes(reported) || (endpoint && endpointKey(v.sentence).includes(endpoint))))) continue;
        report(r, f.field, f.text, statistic, reported, verified);
        seen.add(f.field);
      }
    }
  }

  // participants is approximate. Only a single, explicitly whole patient
  // population can contradict it. Never sum arms, or infer N from events.
  const totals = new Map<number, PaperResult>();
  if (paper.participants && paper.trials.length <= 1 && new Set(rows.map(r => "cohort" in r ? r.cohort : undefined)).size === 1) {
    for (const r of rows) {
      if (!("nAnalysed" in r || "groupBasis" in r) || !("population" in r) || !r.population
        || ("analysisUnit" in r && r.analysisUnit && r.analysisUnit !== "patients") || ("subgroup" in r && r.subgroup)
        || ("analysisSet" in r && r.analysisSet && r.analysisSet !== "intention-to-treat")
        || /\b(?:evaluable|subset|subgroup|safety|among|who|arm|cohort [a-z0-9]|responders|specimens|samples|lesions)\b/i.test(r.population)) continue;
      const itt = "analysisSet" in r && r.analysisSet === "intention-to-treat" && "nAnalysed" in r && r.nAnalysed;
      const overall = /^(?:all (?:\d[\d,]* )?(?:(?:randomi[sz]ed|enrolled) )?(?:patients|participants)|(?:overall|entire|full) (?:study )?cohort|intention.to.treat population)\b/i.test(r.population);
      // For an otherwise unqualified total, require independent corroboration
      // in the paper description (never use the participants value to match).
      const denominator = (r.kind === "observed-proportion" || r.kind === "reported-percentage")
        && r.groupBasis === "single-group" && /^(?:all (?:patients|participants)|overall|total|whole cohort)$/i.test(r.groups[0].group)
        ? r.groups[0].denominator : undefined;
      const n = ("nAnalysed" in r && r.nAnalysed) || denominator;
      const corroborated = n && /\b(?:patients|participants|women|men|adults|children)\b/i.test(r.population)
        && new RegExp("\\b" + n + " (?:patients|participants|women|men|adults|children)\\b").test(prose.replaceAll(",", ""));
      if (!itt && !overall && !corroborated) continue;
      if ("nAnalysed" in r && r.nAnalysed) totals.set(r.nAnalysed, r);
      if ((r.kind === "observed-proportion" || r.kind === "reported-percentage") && r.groupBasis === "single-group"
        && r.groups[0].denominator) totals.set(r.groups[0].denominator, r);
    }
    const [n] = totals.keys();
    if (totals.size === 1 && Math.max(n, paper.participants) >= 5 * Math.min(n, paper.participants))
      report(totals.get(n)!, "participants", String(paper.participants), "N", String(paper.participants), String(n));
  }
  return { notices, bodyNotices, comparable, cohort: Number(totals.size === 1) };
}

const floors = {
  linkedTrials: 597, outcomes: 1321, withFullText: 565, compared: 451, fields: 1483,
  fullTextPapers: 1518, conflictPmids: 515, conflictRows: 2251, paperPmids: 515, askPmids: 268,
  prosePapers: 1518, proseConflictPmids: 514, proseConflictRows: 2250, bodyConflictRows: 2220, comparableConflicts: 115, participantChecks: 5,
};
const limits = { differences: 0, stale: 0, unreferenced: 0, paperDifferences: 0 };

/**
 * `registries` gives each paper's version 3 registry view, one entry per stored row in order (`resultRegistries`).
 * An outcome the labels skip at its endpoint or arms is retried with it: a decided canonical id, a reviewed or
 * exact-name arm link, a same-as decision or the row's own subgroup definition can then align the card.
 */
export function evaluateConsistency(trials: Card[], papers: Article[], results: Results,
  registries?: (pmid: string) => readonly (ResultRegistry | undefined)[] | undefined) {
  const differences: Difference[] = [];
  const paperDifferences: PaperDifference[] = [];
  let prosePapers = 0, bodyConflictRows = 0, proseConflictRows = 0, proseConflictPmids = 0, comparableConflicts = 0, participantChecks = 0;
  const skipped = Object.fromEntries(skipReasons.map(k => [k, 0])) as Record<Skip, number>;
  const skippedOutcomes: { trial: string; pmid: string; endpoint: string; reason: Skip }[] = [];
  const linkedOutcomes: { trial: string; pmid: string; endpoint: string; skipped: Skip; fields: number }[] = [];
  const views = new Map<string, Registry | undefined>();
  function registryOf(pmid: string): Registry | undefined {
    if (!registries) return;
    if (!views.has(pmid)) {
      const list = registries(pmid);
      const rows = results[pmid];
      // The registry must be of these very rows, in their order. Anything else is not used.
      const byRow = list && list.length === rows.length
        && list.every((v, i) => !v?.endpoint || ("endpoint" in rows[i] && v.endpoint.label === (rows[i] as Result).endpoint))
        ? new Map(rows.map((r, i) => [r, list[i]] as const)) : undefined;
      views.set(pmid, byRow && (r => byRow.get(r)));
    }
    return views.get(pmid);
  }
  const stalePapers: { pmid: string; field: string; text: string }[] = [];
  const withoutAsk: string[] = [];
  const unreferenced: { pmid: string; row: string }[] = [];
  const owners = new Map<string, Article>();
  const citations = new Map<string, string>();
  const byTrial = new Map<string, string[]>();
  let jatsCorroborated = 0;
  let fullTextPapers = 0, linkedTrials = 0, outcomes = 0, withFullText = 0, compared = 0, fields = 0;
  let conflictPmids = 0, conflictRows = 0, askPmids = 0, paperPmids = 0;
  for (const paper of papers) {
    const pmid = pmidOf(paper);
    if (!pmid || !results[pmid]?.length) continue;
    owners.set(pmid, paper);
    citations.set(paper.id, pmid);
    if (paper.doi) citations.set(paper.doi.toLowerCase(), pmid);
    for (const id of paper.trials) byTrial.set(id, [...(byTrial.get(id) ?? []), pmid]);
    if (!results[pmid].some(body)) continue;
    fullTextPapers++;
    const review = checkPaper(paper, pmid, results[pmid], paperDifferences);
    prosePapers++;
    proseConflictRows += review.notices;
    bodyConflictRows += review.bodyNotices;
    if (review.notices) proseConflictPmids++;
    comparableConflicts += review.comparable;
    participantChecks += review.cohort;
    for (const field of ["caveats", "summary", "limitations"] as const) {
      const values = paper[field] ?? [];
      const text = (typeof values === "string" ? [values] : values).find(stale);
      if (text) { stalePapers.push({ pmid, field, text }); break; }
    }
  }
  function citation(url: string) {
    const normalized = url.toLowerCase().split(/[?#]/)[0].replace(/\/$/, "");
    const pmid = /pubmed\.ncbi\.nlm\.nih\.gov\/(\d+)$/.exec(normalized)?.[1];
    if (pmid) return results[pmid] ? pmid : undefined;
    const doi = /10\.\d{4,9}\/.+$/.exec(normalized)?.[0];
    return doi && citations.get(doi);
  }
  for (const trial of trials) {
    if (!trial.outcomes.length) continue;
    const links = new Set([...(byTrial.get(trial.id) ?? []), ...trial.keyPapers.map(id => citations.get(id)),
      ...trial.links.map(l => citation(l.url)), ...trial.outcomes.map(o => o.source && citation(o.source))].filter((s): s is string => !!s));
    if (!links.size) continue;
    linkedTrials++;
    for (const o of trial.outcomes) {
      outcomes++;
      // An explicit citation overrides the trial's other reports and data cuts.
      const pmid = o.source ? citation(o.source) : links.size === 1 ? [...links][0] : undefined;
      if (!pmid || !results[pmid].some(body)) continue;
      withFullText++;
      const paper = owners.get(pmid);
      if (paper?.trials.length && !paper.trials.includes(trial.id)) {
        skipped.trialOrAnalysis++;
        skippedOutcomes.push({ trial: trial.id, pmid, endpoint: o.endpoint, reason: "trialOrAnalysis" });
        continue;
      }
      let count = compare(trial.id, o, pmid, results[pmid], differences, (paper?.trials.length ?? 0) > 1, paper?.analysisTiming);
      if (count === "endpoint" || count === "arms") {
        const registry = registryOf(pmid);
        const retry = registry && compare(trial.id, o, pmid, results[pmid], differences, (paper?.trials.length ?? 0) > 1, paper?.analysisTiming, undefined, registry);
        if (typeof retry === "number") {
          linkedOutcomes.push({ trial: trial.id, pmid, endpoint: o.endpoint, skipped: count, fields: retry });
          count = retry;
        }
      }
      if (typeof count === "string") {
        skipped[count]++;
        skippedOutcomes.push({ trial: trial.id, pmid, endpoint: o.endpoint, reason: count });
        continue;
      }
      compared++;
      if (reviewedAnalyses.some(a => a.jats && a.trial === trial.id && a.pmid === pmid && a.card === o.endpoint)) jatsCorroborated++;
      fields += count;
    }
  }
  for (const [pmid, rows] of Object.entries(results)) {
    const conflicts = rows.filter(r => "sourceConflict" in r && r.sourceConflict !== undefined);
    if (!conflicts.length) continue;
    conflictPmids++;
    conflictRows += conflicts.length;
    const paper = owners.get(pmid);
    const record = paper && recordFromEntity(paper, "");
    // Ask v4 moved structured paper-result disclosures from legacy sentence-level `record.conflicts`
    // into `resultConflicts(record.rows, spoken, ...)`; count both channels here so Check C measures
    // what Ask actually surfaces when composing from the paper's prose and structured rows.
    const spoken = record ? record.passages.map(p => p.text).join(" ") : "";
    const structuredConflicts = record?.rows?.length ? resultConflicts(record.rows, spoken, true, false, "") : [];
    const ask = record ? [...(record.conflicts ?? []).map(c => c.text), ...structuredConflicts] : [];
    if (ask.length) askPmids++;
    else withoutAsk.push(pmid);
    let attached = 0;
    for (const row of conflicts) {
      if (!("sourceConflict" in row) || !row.sourceConflict) continue;
      const notice = row.sourceConflict;
      const onRecord = paper?.reportedResults?.some(r => rowId(r) === rowId(row) && r.source.text === row.source.text
        && "sourceConflict" in r && r.sourceConflict?.note === notice.note
        && r.sourceConflict.text === notice.text && !!notice.note.trim());
      if (onRecord) attached++;
      const first = sentences(notice.note)[0];
      const inAsk = ask.some(c => c === first || c === notice.note);
      if (!onRecord && !inAsk) unreferenced.push({ pmid, row: rowId(row) });
    }
    if (attached === conflicts.length) paperPmids++;
  }
  // Keep the report keys for existing consumers. Every trial or paper difference fails the check.
  const newDifferences = differences;
  const newPaperDifferences = paperDifferences;
  const counts = { linkedTrials, outcomes, withFullText, compared, fields, jatsCorroborated, registryCompared: linkedOutcomes.length,
    registryFields: linkedOutcomes.reduce((n, l) => n + l.fields, 0), fullTextPapers, conflictPmids, conflictRows, paperPmids, askPmids,
    prosePapers, proseConflictPmids, proseConflictRows, bodyConflictRows, comparableConflicts, participantChecks, paperDifferences: paperDifferences.length,
    newPaperDifferences: newPaperDifferences.length, differences: differences.length, newDifferences: newDifferences.length, stale: stalePapers.length, unreferenced: unreferenced.length };
  const belowFloor = Object.entries(floors).filter(([k, n]) => counts[k as keyof typeof floors] < n).map(([k, n]) => k + " below " + n);
  if (counts.differences > limits.differences) belowFloor.push("New trial differences");
  if (counts.stale > limits.stale) belowFloor.push("New stale caveats");
  if (counts.unreferenced > limits.unreferenced) belowFloor.push("Unreferenced conflicts");
  if (counts.paperDifferences > limits.paperDifferences) belowFloor.push("New paper differences");
  return { counts, paperDifferences, newPaperDifferences, skipped, skippedOutcomes, linkedOutcomes, floors: { ...floors, ...limits }, differences, newDifferences, stalePapers, unreferenced, withoutAsk, belowFloor };
}
export type ConsistencyReport = ReturnType<typeof evaluateConsistency>;

async function main() {
  const { values } = parseArgs({ options: { "jats-dir": { type: "string" }, verbose: { type: "boolean" }, json: { type: "boolean" }, check: { type: "boolean" } } });
  assertLocalCorpusScriptAllowed("tsx scripts/reasoning/eval-corpus-consistency.ts");
  if (values["jats-dir"]) await verifyReviews(values["jats-dir"]);
  // paper-results includes ingestionPools, as does the graph's reportedResults.
  const { paperResults } = await import("@/data/paper-results");
  const { graph } = await import("@/lib/graph");
  const { paperResultsV3Reader } = await import("@/lib/paper-results-v3");
  const g = graph();
  // Registry views need no reasoning cohort ids: a parent label becomes a population of its paper.
  const v3 = paperResultsV3Reader(new Set<string>());
  const registries = (pmid: string) => {
    const doc = v3.get(pmid);
    return doc && resultRegistries(doc);
  };
  const report = evaluateConsistency(g.kind("trial"), g.kind("paper"), paperResults, registries);
  recordEval(report);
  if (values.json) console.log(JSON.stringify(report, null, 2));
  else {
    console.log("Corpus cross-surface consistency", report.counts);
    if (values.verbose) {
      console.log("Skipped full-text outcomes", report.skipped);
      for (const item of report.linkedOutcomes) console.log("Aligned by the v3 registry", JSON.stringify(item));
      for (const item of [...report.differences, ...report.paperDifferences, ...report.stalePapers, ...report.unreferenced]) console.log(JSON.stringify(item));
    }
    if (report.belowFloor.length) console.log(report.belowFloor.join(", "));
  }
  if (values.check && report.belowFloor.length) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error); process.exitCode = 1; });
}
