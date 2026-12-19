import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-19";
const registry = (id: string) => ({ registry: "ClinicalTrials.gov", id, url: `https://clinicaltrials.gov/study/${id}` });
const trialLink = (id: string) => ({ label: `ClinicalTrials.gov ${id}`, url: registry(id).url });
const paperLink = (pmid: string) => ({ label: `PubMed ${pmid}`, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` });

function fullTextArticle(
  pmid: string,
  pmcid: string,
  doi: string,
  journal: string,
  year: number,
  paperType: PaperInput["paperType"],
  registrations: string[] = [],
): Pick<PaperInput, "kind" | "paperType" | "year" | "asOf" | "pmid" | "doi" | "journal" | "reading" | "links" | "registrations"> {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  return {
    kind: "paper",
    paperType,
    year,
    asOf,
    pmid,
    doi,
    journal,
    reading: { version: "published", source: "PubMed Central", pmcid, url, accessed: asOf },
    links: [
      { label: journal, url: `https://doi.org/${doi}` },
      paperLink(pmid),
      { label: "Full text", url },
      ...registrations.map(trialLink),
    ],
    ...(registrations.length ? { registrations: registrations.map(registry) } : {}),
  };
}

export const trialsPembroVaccine202612: TrialInput[] = [
  {
    kind: "trial",
    id: "imcode001",
    name: "IMCODE001",
    aka: ["IMcode001", "GO40558", "RO7198457 melanoma phase 2"],
    nct: "NCT03815058",
    asOf,
    phase: "2",
    status: "negative",
    yearReported: 2026,
    enrolled: 131,
    enrolledBasis: "registry",
    sponsor: "Genentech, Inc.",
    allocation: { method: "randomized", ratio: "2:1", masking: "open-label" },
    setting: "Previously untreated advanced melanoma: autogene cevumeran (RO7198457 / BNT122) plus pembrolizumab versus pembrolizumab alone",
    tldr: "In previously untreated advanced melanoma, adding the personalised mRNA neoantigen vaccine autogene cevumeran to pembrolizumab did not significantly prolong progression-free survival compared with pembrolizumab alone (median 8.3 vs 7.9 months, HR 0.79).",
    summary: "IMCODE001 (NCT03815058) was a multicentre, open-label, randomised phase 2 study evaluating intravenous autogene cevumeran (RO7198457 / BNT122) plus pembrolizumab versus pembrolizumab alone in 131 patients with previously untreated advanced melanoma (6 in the safety run-in, 84 randomised to the combination, 41 randomised to pembrolizumab alone). Results were posted on ClinicalTrials.gov on 30 January 2026.\n\nThe trial did not meet its primary endpoint of investigator-assessed progression-free survival per RECIST v1.1: median progression-free survival was 8.3 months (95% confidence interval 6.9 to 26.9) with autogene cevumeran plus pembrolizumab versus 7.9 months (95% confidence interval 2.8 to 22.7) with pembrolizumab alone (hazard ratio 0.79, 95% confidence interval 0.49 to 1.27, log-rank P = 0.3284). Objective response rate was 41.7% (95% confidence interval 30.53 to 52.80) versus 48.8% (95% confidence interval 32.26 to 65.30), and median overall survival was 62.2 months (95% confidence interval 41.8 to not estimable) versus not estimable (95% confidence interval 19.6 to not estimable). No full peer-reviewed primary trial manuscript was indexed on PubMed as of December 2026.",
    result: "Primary PFS missed statistical significance: median 8.3 vs 7.9 months (HR 0.79, 95% CI 0.49 to 1.27, P = 0.3284); ORR 41.7% vs 48.8% (ClinicalTrials.gov results posted 30 January 2026).",
    arms: [
      { name: "Autogene cevumeran plus pembrolizumab (randomised)", role: "experimental", n: 84 },
      { name: "Pembrolizumab alone (randomised)", role: "active-comparator", n: 41 },
    ],
    outcomes: [
      {
        endpoint: "Progression-free survival (RECIST v1.1)",
        primary: true,
        unit: "months",
        arms: [
          { name: "Pembrolizumab plus autogene cevumeran", n: 84, value: 8.3, note: "95% CI 6.9 to 26.9; Figures from ClinicalTrials.gov results section (first posted 2026-01-30), not from a peer-reviewed primary manuscript" },
          { name: "Pembrolizumab alone", n: 41, value: 7.9, note: "95% CI 2.8 to 22.7" },
        ],
        hr: 0.79,
        ci: [0.49, 1.27],
        p: "0.3284",
        source: "https://clinicaltrials.gov/study/NCT03815058?tab=results",
      },
      {
        endpoint: "Objective response rate (RECIST v1.1)",
        unit: "%",
        arms: [
          { name: "Pembrolizumab plus autogene cevumeran", n: 84, value: 41.7, note: "95% CI 30.53 to 52.80" },
          { name: "Pembrolizumab alone", n: 41, value: 48.8, note: "95% CI 32.26 to 65.30" },
        ],
        source: "https://clinicaltrials.gov/study/NCT03815058?tab=results",
      },
    ],
    cancers: ["melanoma"],
    drugs: ["autogene-cevumeran", "pembrolizumab"],
    technologies: ["neoantigen-mrna-vaccine", "checkpoint-inhibitor"],
    companies: ["biontech", "roche-genentech"],
    keyPapers: ["paper-wen-mrna-therapeutics-immune-evasion-2026"],
    links: [
      { label: "ClinicalTrials.gov NCT03815058 (results)", url: "https://clinicaltrials.gov/study/NCT03815058?tab=results" },
      paperLink("43212557"),
    ],
  },
];

export const papersPembroVaccine202612: PaperInput[] = [
  {
    ...fullTextArticle("42680950", "PMC13668648", "10.1038/s41591-026-04565-6", "Nature Medicine", 2026, "rct", ["NCT03281954"]),
    id: "paper-loibl-gepardouze-nsabp-b59-nat-med-2026",
    name: "Atezolizumab in early triple-negative breast cancer: the randomized phase 3 NSABP B-59/GeparDouze trial",
    authors: "Loibl S, Tang G, Nekljudova V, Rastogi P, et al.",
    participants: 1550,
    studyRole: "primary-report",
    tldr: "In NSABP B-59/GeparDouze (1,550 patients with stage II to III triple-negative breast cancer), adding perioperative atezolizumab to neoadjuvant taxane-carboplatin-anthracycline chemotherapy and continuing it after surgery raised pathological complete response (63.3% vs 57.0%) but did not significantly improve event-free survival (HR 0.800, P = 0.083) or overall survival (HR 0.86).",
    summary: "NSABP B-59/GeparDouze (NCT03281954) was a double-blind, placebo-controlled phase 3 trial across 353 sites in the USA, Germany, Canada and Spain that randomly assigned 1,550 patients with centrally confirmed stage II to III triple-negative breast cancer to neoadjuvant and adjuvant atezolizumab (773) or placebo (777) for one year alongside weekly paclitaxel plus carboplatin followed by AC or EC. Adjuvant study therapy was initiated in 74.0% of the atezolizumab arm and 79.7% of the placebo arm.\n\nAt a median follow-up of 46.9 months (243 events), the primary endpoint of event-free survival was not met: 4-year event-free survival was 85.2% with atezolizumab versus 81.9% with placebo (stratified hazard ratio 0.800, 95% confidence interval 0.621 to 1.030, stratified log-rank P = 0.083 against a nominal alpha of 0.0444). Pathological complete response was higher with atezolizumab (63.3% vs 57.0%, P = 0.009), whereas 4-year event-free survival among non-pCR patients was 71.3% versus 71.1% and 4-year overall survival was 90.2% versus 89.5% (hazard ratio 0.86, 95% confidence interval 0.62 to 1.19). Prespecified exploratory subgroup analysis showed a treatment interaction by clinical nodal status (node-positive HR 0.623 vs node-negative HR 1.066, interaction P = 0.039). Immune-related adverse events occurred in 27.6% versus 11.4%, and 21.2% versus 10.6% discontinued therapy for treatment-emergent adverse events.",
    findings: [
      "Primary event-free survival did not reach significance: 4-year EFS 85.2% vs 81.9% (stratified HR 0.800, 95% CI 0.621 to 1.030, P = 0.083; 243 events at 46.9 months median follow-up).",
      "Pathological complete response was higher with atezolizumab (63.3% vs 57.0%, P = 0.009), but 4-year EFS was 71.3% vs 71.1% in non-pCR patients and 93.0% vs 91.4% in pCR patients.",
      "Overall survival hazard ratio was 0.86 (95% CI 0.62 to 1.19; 70 vs 79 deaths; 4-year OS 90.2% vs 89.5%).",
      "Prespecified subgroup analysis suggested EFS heterogeneity by clinical nodal status (node-positive HR 0.623, 95% CI 0.441 to 0.879 vs node-negative HR 1.066, 95% CI 0.732 to 1.552; interaction P = 0.039).",
      "Grade 3 or higher treatment-emergent adverse events occurred in 75.3% vs 73.4%, immune-related adverse events in 27.6% vs 11.4%, and adverse-event discontinuations in 21.2% vs 10.6%.",
    ],
    whatItMeans: "GeparDouze randomized perioperative atezolizumab across both neoadjuvant and adjuvant phases and missed its primary EFS endpoint, with virtually identical 4-year EFS between arms in patients with residual disease (71.3% vs 71.1%). Like KEYNOTE-522, it did not randomize the adjuvant phase separately.",
    caveats: [
      "The trial missed its primary event-free survival endpoint (P = 0.083 vs nominal alpha 0.0444); subgroup findings by nodal status, TILs and molecular subtype are exploratory without multiplicity adjustment.",
      "The published abstract misprints the EFS 95% confidence interval lower bound as 0.062 instead of 0.621 printed in the Results text.",
      "Adjuvant capecitabine for non-pCR was permitted only after a May 2020 protocol amendment (received by 46.8% vs 49.7% of non-pCR patients overall), and the trial tested atezolizumab (anti-PD-L1), not pembrolizumab (anti-PD-1).",
    ],
    cancers: ["tnbc", "tnbc-early"],
    drugs: ["atezolizumab", "carboplatin", "paclitaxel", "doxorubicin", "epirubicin", "cyclophosphamide"],
    trials: ["gepardouze"],
    technologies: ["checkpoint-inhibitor"],
  },
  {
    ...fullTextArticle("42989797", "PMC13740672", "10.1002/cam4.72450", "Cancer Medicine", 2026, "meta-analysis"),
    id: "paper-chen-ici-rechallenge-irae-meta-analysis-2026",
    name: "Immune Checkpoint Inhibitor Rechallenge After Immune-Related Adverse Events: A Systematic Review and Meta-Analysis",
    authors: "Chen X, Gao S, Zhang X, Cui R, et al.",
    participants: 1551,
    studyRole: "pooled-analysis",
    tldr: "Across 35 observational clinical cohorts (1,551 patients) restarting immune checkpoint inhibitors after an immune-related adverse event, the original side effect recurred in 25.4%, any post-rechallenge immune toxicity occurred in 44.2%, and grade 3 or higher toxicity occurred in 19.8%, with very low certainty of evidence.",
    summary: "Chen and colleagues searched six databases through 24 April 2026 for observational clinical cohort studies of immune checkpoint inhibitor rechallenge specifically after immune-related adverse event interruption, excluding case reports and post-progression retreatment. Thirty-five cohorts comprising 1,551 rechallenged patients across mixed solid tumours and organ-specific toxicities (including pneumonitis, enterocolitis and hepatitis) were included.\n\nRandom-effects pooled proportions were 25.4% (95% confidence interval 21.4 to 29.7; 30 studies, n = 1,210) for index immune-related adverse event recurrence, 44.2% (95% confidence interval 37.8 to 50.8; 23 studies, n = 901) for any post-rechallenge immune-related adverse event, 19.8% (95% confidence interval 15.3 to 25.1; 22 studies, n = 848) for grade 3 or higher post-rechallenge toxicity, and 25.3% (95% confidence interval 17.4 to 35.3) for toxicity-related discontinuation. Five treatment-related deaths occurred among 964 patients across 23 cohorts. In an exploratory cohort-level comparison, index-event recurrence was 33.2% with the same regimen versus 15.6% with a different regimen (interaction P = 0.003). All 14 comparative cohorts were judged at serious risk of bias (ROBINS-I) because rechallenge was clinician-selected.",
    findings: [
      "Pooled index immune-related adverse event recurrence after rechallenge was 25.4% (95% CI 21.4 to 29.7; 30 cohorts, 1,210 patients; prediction interval 12.2% to 45.3%).",
      "Any post-rechallenge immune-related adverse event occurred in 44.2% (95% CI 37.8 to 50.8; n = 901) and grade 3 or higher toxicity in 19.8% (95% CI 15.3 to 25.1; n = 848).",
      "Toxicity-related discontinuation after rechallenge was 25.3% (95% CI 17.4 to 35.3), with 5 treatment-related deaths among 964 patients in 23 cohorts.",
      "In exploratory strategy-stratified analysis, index-event recurrence was 33.2% (n = 199) with the same checkpoint regimen versus 15.6% (n = 218) with a different regimen (interaction P = 0.003).",
    ],
    whatItMeans: "Rechallenge after an immune-related adverse event carries substantial risk of recurrent and severe immune toxicity, and no randomized evidence establishes when restarting improves survival. Clinician selection bias and heterogeneity across tumour types, initial grades and steroid tapers keep certainty very low.",
    caveats: [
      "All 35 included cohorts are observational and mostly retrospective; all 14 comparative cohorts had serious risk of bias on ROBINS-I and overall certainty of evidence was very low.",
      "Mixed solid-tumour populations (predominantly metastatic) and heterogeneous organ toxicities; does not provide a randomised estimate for adjuvant triple-negative breast cancer.",
      "Egger's test showed funnel-plot asymmetry for index-irAE recurrence (P = 0.003; trim-and-fill adjusted estimate 29.1%) and grade 3 or higher toxicity (P = 0.002).",
    ],
    cancers: ["metastatic-cancer", "tnbc"],
    drugs: ["pembrolizumab", "nivolumab", "atezolizumab"],
    technologies: ["checkpoint-inhibitor"],
  },
  {
    ...fullTextArticle("43212557", "PMC13883827", "10.1186/s13046-026-03898-x", "Journal of Experimental & Clinical Cancer Research", 2026, "review"),
    id: "paper-wen-mrna-therapeutics-immune-evasion-2026",
    name: "Engineering mRNA therapeutics to overcome multilayered tumor immune evasion",
    authors: "Wen J, Tao W, Zhou X",
    tldr: "A 2026 narrative review mapping how mRNA cancer vaccines and encoded immune modulators address five layers of tumour immune evasion, contrasting positive adjuvant melanoma trials (KEYNOTE-942, INTerpath-001) with negative trials of autogene cevumeran (IMCODE001 in advanced melanoma and BNT122-01 monotherapy in colorectal cancer) and BNT111.",
    summary: "Wen and colleagues review mRNA-based cancer immunotherapy across five barriers to antitumour immunity: antigenic escape, defective antigen presentation, T-cell dysfunction and checkpoint signalling, immunosuppressive tumour microenvironments, and spatial immune exclusion. The review synthesizes clinical development of personalised neoantigen mRNA vaccines and shared-antigen mRNA vaccines alongside checkpoint inhibitors.\n\nIt contrasts the positive adjuvant melanoma outcomes of intismeran autogene (V940 / mRNA-4157) plus pembrolizumab in KEYNOTE-942 and topline INTerpath-001 with two negative randomised phase 2 trials of BioNTech's autogene cevumeran (BNT122): IMCODE001 (NCT03815058) in untreated advanced melanoma, where adding BNT122 to pembrolizumab did not significantly prolong progression-free survival despite ex vivo neoantigen-specific T-cell responses in 47 of 56 (83.9%) evaluated patients, and BNT122-01 (NCT04486378) in ctDNA-positive resected colorectal cancer, where adjuvant vaccine monotherapy crossed futility criteria and was terminated. It also summarises the deprioritisation of BNT111 plus cemiplimab in anti-PD-1-refractory melanoma after no meaningful survival separation from monotherapy calibrator arms. As a review article, it reports no original clinical trial results.",
    findings: [
      "Summarises the divergence between positive adjuvant melanoma trials of personalised mRNA vaccine plus pembrolizumab (KEYNOTE-942, INTerpath-001) and negative trials in established metastatic disease (IMCODE001) or adjuvant vaccine monotherapy without checkpoint blockade (BNT122-01).",
      "Notes that in IMCODE001, ex vivo neoantigen-specific T-cell responses occurred in 47 of 56 (83.9%) evaluated patients without translating into a statistically significant progression-free survival gain.",
      "Highlights that mRNA vaccination and checkpoint blockade address complementary steps (T-cell priming versus relieving inhibitory signalling), and that downstream barriers such as impaired MHC presentation and spatial immune exclusion can limit vaccine-primed T cells.",
    ],
    whatItMeans: "Useful orientation review documenting that immunogenicity alone does not guarantee clinical benefit and highlighting negative personalised mRNA vaccine trials alongside the positive melanoma results; all clinical figures must be verified against primary trial reports and registries.",
    caveats: [
      "Narrative review reporting no original trial data; clinical trial estimates are secondary citations (for example, it cites an earlier IMCODE001 abstract figure of HR 0.78, P = 0.31, whereas ClinicalTrials.gov posted results report HR 0.79, 95% CI 0.49 to 1.27, P = 0.3284).",
      "Does not systematically evaluate breast cancer or isolate the effect of checkpoint blockade during vaccine dosing in a randomised comparison.",
    ],
    cancers: ["melanoma", "colorectal", "pancreatic", "tnbc"],
    drugs: ["autogene-cevumeran", "intismeran-autogene", "pembrolizumab"],
    trials: ["imcode001", "nct04486378", "interpath-001", "nct03897881"],
    technologies: ["neoantigen-mrna-vaccine", "checkpoint-inhibitor"],
  },
];
