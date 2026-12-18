import fullText from "../paper-results-fulltext-pool110-gi-2026-12.json";
import type { Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// Royal and Marron explicitly describe single-arm trials. The HER2 groups
// in Richman were measured within trials, never assigned by randomisation.
// Yurgelun reports treatment after recurrence in a surgical cohort.
const limits = {
  course: "This is an individual observation after ipilimumab. Subsequent treatment and selection for a case description preclude using this interval to estimate survival or progression in the trial.",
  early: "Both cohorts closed before planned accrual. Rapid progression often limited exposure, and a delayed regression did not count as a RECIST response.",
  local: "Investigators stopped this small cohort because of low activity in the metastatic cohort. Minor shrinkage did not meet the response threshold.",
  delayed: "This was an individual course after new lesions appeared. The participant still met RECIST progression criteria, so the regression cannot count towards the response rate.",
  exposure: "Disease progression often limited dosing. Failure to finish a course cannot be attributed solely to drug toxicity.",
  episodes: "The report counts episodes and lists individual diagnoses. The small sample and short exposure limit estimates of uncommon or delayed toxicity.",
  fatal: "The report describes fatal pneumonia after immunosuppressive treatment for colitis. A single case cannot establish the frequency or isolate the contribution of each treatment.",
  stop: "The table notes individual reasons for stopping. These events overlap the immune toxicity counts and do not describe every reason for stopping.",
  necrosis: "Only resected tumours could be assessed. Necrosis may already be present before treatment, and this early report does not establish a survival benefit.",
  threshold: "The investigators explored a less stringent cutoff than the primary endpoint. The categories describe the same surgical specimens and cannot confirm the primary finding independently.",
  infiltrate: "Only a small subset had tissue for mass cytometry. The higher tumour immune cell infiltration in the group with more necrosis was measured after treatment and cannot identify responders in advance.",
  imaging: "The Results use the resected group for response despite imaging in the full treated cohort. Size change and the extent of necrosis can disagree.",
  discordance: "The group was defined by findings after treatment. MRI and pathology estimates correlated, but neither correlation with RECIST shrinkage reached significance.",
  baseline: "The subgroup was selected by the postoperative finding. One tumour already had extensive necrosis at baseline.",
  operable: "The study selected patients thought suitable for curative surgery. Unexpected metastases prevented one resection, and the time to excision describes those who reached it.",
  emergent: "The observation window ran through surgery. Events appearing or worsening on treatment could have other causes. The report gives only selected severe diagnoses in the main text.",
  attribution: "Attribution reflects investigator judgement during the preoperative period. A small sample gives little information about rare or later events.",
  delay: "The delay and omission of postoperative therapy concern the same person. Neither establishes the risk of failing to complete the whole perioperative regimen.",
  quasar: "HER2 overexpression was uncommon. The text gives no effect estimate for this comparison, and limited power leaves modest associations possible.",
  chemo: "The comparison is between expression groups among people who received chemotherapy. It does not test whether HER2 modifies chemotherapy benefit.",
  her2: "Few tumours stained strongly. This compares a measured marker within a trial, and cannot determine whether a HER2-directed drug helps.",
  pooled: "The fixed effects analysis combines different treatment lines. The pooled estimate reuses the same trials and the interval includes no difference.",
  wild: "The KRAS wild-type restriction leaves few HER2-positive cases. A within-subgroup estimate cannot establish an interaction with KRAS status.",
  germline: "This academic surgical series excluded metastases at surgery and early postoperative deaths. Treatment varied, so the association cannot identify a preferred therapy.",
  border: "The published test lies at the conventional threshold and the interval approaches no difference. Carriers were few and received different treatments.",
  dfs: "The investigators censored deaths without confirmed recurrence at last contact. The interval allows both a lower and a higher recurrence hazard.",
  ox: "Only carriers who developed recurrent or metastatic disease entered this comparison. Treatment was chosen after recurrence, while the paper defines survival from surgery. Selection and time before treatment can bias the comparison.",
  lynch: "These observations concern very few people with Lynch syndrome after surgery. They cannot establish a treatment effect or a population survival probability.",
  sites: "These are first recorded sites in the full series, including people with unknown recurrence status. The table gives a single test across categories and no fixed follow-up time.",
} as const;

type Row = {
  id: string;
  cohort: string;
  endpoint: string;
  population: string;
  groupBasis: string;
  endpointType?: string;
  analysis?: string;
  subgroup?: { definition: string; prespecified?: boolean };
  group?: string;
  referenceGroup?: string;
  groups?: (string | { group: string })[];
};

type Reading = [endpoint: Endpoint, limit: keyof typeof limits, statement: string];

function contrastFor(row: Row) {
  const regimen = row.population + " (" + row.endpoint + ")";
  if (row.groupBasis === "single-group") {
    const exposure = row.id.startsWith("p110-royal-") ? "ipilimumab"
      : row.id.startsWith("p110-marron-") ? "cemiplimab"
      : { kind: "observation" as const, id: "lynch-syndrome" };
    return { intervention: [exposure], comparator: [], comparatorKind: "none" as const, regimen };
  }
  if (row.groupBasis === "received-treatment") {
    return {
      intervention: ["oxaliplatin"],
      comparator: [{ kind: "strategy" as const, id: "no-oxaliplatin-after-recurrence" }],
      comparatorKind: "active" as const, regimen,
    };
  }
  const [a, b] = row.groups?.map(g => typeof g === "string" ? g : g.group) ?? [row.group, row.referenceGroup];
  if (!a || !b) throw new Error("Missing contrast for " + row.id);
  const marker = (label: string) => ({
    kind: "observation" as const,
    id: label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, ""),
  });
  return { intervention: [marker(a)], comparator: [marker(b)], comparatorKind: "observation" as const, regimen };
}

const additions: Record<string, SliceAddition> = {};
function register(name: string, situation: Situation, cohorts: SliceAddition["cohorts"],
  rows: readonly Row[], readings: Record<string, Reading>) {
  const data: SliceAddition = additions[name] ??= { claims: [], bindings: [], cohorts: [], defeaters: [] };
  data.cohorts.push(...cohorts);
  for (const row of rows) {
    const result = row.id;
    const [endpoint, key, statement] = readings[result];
    const limit = limits[key];
    const single = row.groupBasis === "single-group";
    const treated = row.groupBasis === "received-treatment";
    const { comparatorKind, ...arms } = contrastFor(row);
    const applicability: Record<string, string> = {};
    if (row.subgroup && !row.subgroup.prespecified) applicability.subgroup = limit;
    if (row.analysis === "exploratory") applicability.analysis = limit;
    const id = result + "-claim";
    data.bindings.push({ result, population: situation, endpoint, comparatorKind, ...arms });
    data.claims.push({
      id, situation, statement, outcome: { endpoint }, ...arms,
      kind: row.endpointType === "safety" ? "safety" : single ? "rate" : "prognosis",
      evidence: [{
        result, direction: "supports", applicability,
        inference: single ? "single-arm" : treated ? "observational-comparison" : "prognostic-association",
      }],
    });
    data.defeaters.push({
      id: result + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
      kind: "undercutting", status: single ? "open" : "residual",
      statement: (single ? "There was no concurrent control group. " : "") + limit,
    });
  }
}

export function appendPool110(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}

register("pancreatic-first", { cancer: "pancreatic" }, [
  { id: "p110-ipi", description: "Royal trial participants with locally advanced unresectable or metastatic pancreatic adenocarcinoma", n: 27 },
], fullText["20842054"].filter(r => r.cohort === "p110-ipi"), {
  "p110-royal-orr": ["objective-response", "early", "No participant met RECIST response criteria with ipilimumab."],
  "p110-royal-immune": ["adverse-event", "episodes", "The trial recorded three severe immune-mediated adverse events."],
  "p110-royal-fatal": ["adverse-event", "fatal", "One treatment-related death followed colitis and subsequent infection."],
  "p110-royal-colitis": ["adverse-event", "episodes", "One participant had severe immune-mediated colitis during the ipilimumab trial."],
  "p110-royal-stop-colitis": ["treatment-discontinuation", "stop", "One participant stopped ipilimumab because of colitis."],
  "p110-royal-hypophysitis": ["adverse-event", "episodes", "One participant had severe immune-mediated hypophysitis during the ipilimumab trial."],
  "p110-royal-stop-hypophysitis": ["treatment-discontinuation", "stop", "One participant stopped ipilimumab because of hypophysitis."],
  "p110-royal-encephalitis": ["adverse-event", "episodes", "One participant had severe immune-mediated encephalitis during the ipilimumab trial."],
  "p110-royal-stop-encephalitis": ["treatment-discontinuation", "stop", "One participant stopped ipilimumab because of encephalitis."],
});

register("pancreatic-first", { cancer: "pancreatic", clinicalStage: ["IV"] }, [
  { id: "p110-ipi-met", description: "Royal trial participants with metastatic pancreatic adenocarcinoma", n: 20, containedIn: "p110-ipi" },
  { id: "p110-ipi-delayed", description: "Reported course with delayed regression in the metastatic pancreatic cancer cohort", n: 1, containedIn: "p110-ipi-met" },
  { id: "p110-ipi-hypophysitis", description: "Reported course with hypophysitis in the metastatic pancreatic cancer cohort", n: 1, containedIn: "p110-ipi-met" },
], fullText["20842054"].filter(r => r.cohort === "p110-ipi-met" || r.cohort === "p110-ipi-delayed" || r.cohort === "p110-ipi-hypophysitis"), {
  "p110-royal-orr-met": ["objective-response", "early", "None of the 20 participants with metastatic disease had a RECIST response."],
  "p110-royal-delayed": ["objective-response", "delayed", "One participant with metastatic disease had delayed tumour regression after progression."],
  "p110-royal-course": ["treatment-received", "exposure", "Only 8 of 20 participants with metastatic disease completed a course of ipilimumab."],
  "p110-royal-case-primary": ["clinical-progression", "course", "In the delayed regression report, the primary tumour progressed again nine months after starting ipilimumab."],
  "p110-royal-case-hepatic": ["clinical-progression", "course", "In the delayed regression report, liver metastases progressed 20 weeks after the last dose."],
  "p110-royal-case-death": ["overall-survival", "course", "The report of delayed regression describes death from disease 30 weeks after ipilimumab treatment."],
  "p110-royal-case-follow-up": ["overall-survival", "course", "In the report of hypophysitis, death occurred 22 months after ipilimumab treatment."],
});

register("pancreatic-first", { cancer: "pancreatic" }, [
  { id: "p110-ipi-local", description: "Royal trial participants with locally advanced unresectable pancreatic adenocarcinoma", n: 7, containedIn: "p110-ipi" },
], fullText["20842054"].filter(r => r.cohort === "p110-ipi-local"), {
  "p110-royal-orr-local": ["objective-response", "local", "No participant in the locally advanced cohort met RECIST response criteria."],
  "p110-royal-minor": ["objective-response", "local", "Two participants with locally advanced disease had minor responses that fell short of RECIST response criteria."],
});

register("colon-adjuvant", { cancer: "colorectal", clinicalStage: ["II", "III"] }, [
  { id: "p110-quasar", description: "QUASAR stage II–III colorectal cancer tissue study with clinical data", n: 1767, containedIn: "quasar-itt", trial: "quasar" },
  { id: "p110-quasar-chemo", description: "QUASAR tissue study participants in the adjuvant chemotherapy group", containedIn: "p110-quasar", trial: "quasar" },
], fullText["26690310"].filter(r => r.cohort === "p110-quasar" || r.cohort === "p110-quasar-chemo"), {
  "p110-richman-quasar-recurrence": ["time-to-recurrence", "quasar", "In QUASAR, the study found no statistically significant association between HER2 overexpression and recurrence."],
  "p110-richman-quasar-os": ["overall-survival", "quasar", "In QUASAR, HER2 overexpression showed no statistically significant association with overall survival."],
  "p110-richman-quasar-treated": ["time-to-recurrence", "chemo", "Among QUASAR participants receiving chemotherapy, recurrence did not differ significantly by HER2 overexpression."],
});

register("metastatic-colorectal", { cancer: "colorectal", clinicalStage: ["IV"] }, [
  { id: "p110-crc", description: "FOCUS and PICCOLO participants with stage IV colorectal cancer and tissue tested for HER2", n: 1342 },
  { id: "p110-focus", description: "FOCUS first-line metastatic colorectal cancer tissue study", n: 888, containedIn: "p110-crc" },
  { id: "p110-piccolo", description: "PICCOLO second-line metastatic colorectal cancer tissue study", n: 454, containedIn: "p110-crc" },
  { id: "p110-crc-wt", description: "FOCUS and PICCOLO participants with KRAS wild-type metastatic colorectal cancer in the survival analysis", containedIn: "p110-crc" },
], fullText["26690310"].filter(r => r.cohort === "p110-crc" || r.cohort === "p110-focus" || r.cohort === "p110-piccolo" || r.cohort === "p110-crc-wt"), {
  "p110-richman-focus-os": ["overall-survival", "her2", "In FOCUS, the hazard ratio for overall survival with strong HER2 staining versus no visible staining was 0.81."],
  "p110-richman-focus-pfs": ["progression-free-survival", "her2", "In FOCUS, the hazard ratio for progression-free survival with strong HER2 staining versus no visible staining was 0.68."],
  "p110-richman-piccolo-os": ["overall-survival", "her2", "In PICCOLO, the hazard ratio for overall survival with strong HER2 staining versus no visible staining was 0.98."],
  "p110-richman-piccolo-pfs": ["progression-free-survival", "her2", "In PICCOLO, the hazard ratio for progression-free survival with strong HER2 staining versus no visible staining was 0.8."],
  "p110-richman-crc-os": ["overall-survival", "pooled", "In the pooled stage IV trials, the hazard ratio for overall survival with strong HER2 staining versus no visible staining was 0.87."],
  "p110-richman-crc-pfs": ["progression-free-survival", "pooled", "In the pooled stage IV trials, the hazard ratio for progression-free survival with strong HER2 staining versus no visible staining was 0.73."],
  "p110-richman-crc-wt-os": ["overall-survival", "wild", "In the pooled KRAS wild-type subgroup, the hazard ratio for overall survival with strong HER2 staining versus no visible staining was 0.99."],
  "p110-richman-crc-wt-pfs": ["progression-free-survival", "wild", "In the pooled KRAS wild-type subgroup, the hazard ratio for progression-free survival with strong HER2 staining versus no visible staining was 0.83."],
});

register("pancreatic-first", { cancer: "pancreatic" }, [
  { id: "p110-pdac", description: "Yurgelun multicentre series of patients with resected pancreatic ductal adenocarcinoma", n: 289 },
  { id: "p110-pdac-survival", description: "Resected pancreatic cancer survival cohort excluding metastases at surgery and early postoperative deaths", containedIn: "p110-pdac" },
  { id: "p110-pdac-ox", description: "Carriers of pathogenic or likely pathogenic double-strand DNA repair variants with recurrent or metastatic pancreatic cancer", n: 13, containedIn: "p110-pdac" },
  { id: "p110-pdac-lynch", description: "People with Lynch syndrome and resected pancreatic cancer in the Yurgelun series", n: 3, containedIn: "p110-pdac" },
], fullText["29961768"], {
  "p110-yurgelun-any-os": ["overall-survival", "germline", "In the surgical cohort, carriers of pathogenic or likely pathogenic germline variants had a lower adjusted hazard of death than non-carriers."],
  "p110-yurgelun-repair-os": ["overall-survival", "border", "Among people who underwent resection, the adjusted hazard ratio for death was 0.54 for germline double-strand DNA repair variant carriers versus non-carriers."],
  "p110-yurgelun-repair-dfs": ["disease-free-survival", "dfs", "Disease-free survival did not differ significantly between germline double-strand DNA repair variant carriers and non-carriers."],
  "p110-yurgelun-median": ["overall-survival", "germline", "Median survival after resection was 34.4 months in double-strand DNA repair variant carriers and 19.1 months in non-carriers."],
  "p110-yurgelun-landmark": ["overall-survival", "germline", "Two-year survival after resection was 65% for double-strand DNA repair variant carriers and 39.5% for non-carriers."],
  "p110-yurgelun-ox-hr": ["overall-survival", "ox", "Among carriers with recurrent or metastatic disease, the survival comparison by oxaliplatin exposure was inconclusive."],
  "p110-yurgelun-ox-median": ["overall-survival", "ox", "In the recurrent or metastatic carrier subgroup, median overall survival was 20.9 months with subsequent oxaliplatin and 14.4 months without it."],
  "p110-yurgelun-lynch": ["overall-survival", "lynch", "Two of the three people with Lynch syndrome were alive more than 90 months after surgery."],
  "p110-yurgelun-lynch-control": ["clinical-progression", "lynch", "One person with Lynch syndrome had disease control for more than seven years after distant metastases developed."],
  "p110-yurgelun-site-local": ["local-recurrence", "sites", "Local recurrence only was recorded for 3 carriers and 41 non-carriers."],
  "p110-yurgelun-site-distant": ["distant-metastasis", "sites", "Distant recurrence only was recorded for 10 carriers and 98 non-carriers."],
  "p110-yurgelun-site-both": ["distant-metastasis", "sites", "Synchronous local and distant recurrence was recorded for 5 carriers and 37 non-carriers."],
  "p110-yurgelun-site-none": ["recurrence-free-survival", "sites", "No known recurrence was recorded for 7 carriers and 61 non-carriers."],
  "p110-yurgelun-site-test": ["time-to-recurrence", "sites", "The distribution of first recurrence sites did not differ significantly by germline variant status."],
});

register("hcc-treatment", { cancer: "hcc", phase: ["neoadjuvant"] }, [
  { id: "p110-cemi", description: "Marron cohort B participants given neoadjuvant cemiplimab for resectable hepatocellular carcinoma", n: 21, trial: "nct03916627" },
  { id: "p110-cemi-surgery", description: "Marron cohort B participants with hepatocellular carcinoma who underwent tumour resection", n: 20, containedIn: "p110-cemi", trial: "nct03916627" },
  { id: "p110-cemi-necrosis", description: "Resected hepatocellular carcinomas with at least half of the tumour necrotic after cemiplimab", n: 7, containedIn: "p110-cemi-surgery", trial: "nct03916627" },
  { id: "p110-cemi-mri", description: "Marron participants with extensive necrosis on both MRI and pathology", n: 3, containedIn: "p110-cemi-necrosis", trial: "nct03916627" },
], fullText["35065058"], {
  "p110-marron-significant": ["major-pathologic-response", "necrosis", "At resection, 20% of evaluable tumours had more than 70% necrosis."],
  "p110-marron-complete": ["pathologic-complete-response", "necrosis", "At resection, 15% of evaluable tumours showed complete necrosis."],
  "p110-marron-half": ["major-pathologic-response", "threshold", "Using the exploratory threshold, 35% of resected tumours had at least 50% necrosis."],
  "p110-marron-lower": ["major-pathologic-response", "infiltrate", "At resection, 65% of evaluable tumours had less than 50% necrosis."],
  "p110-marron-orr": ["objective-response", "imaging", "The radiographic response rate was 15%, all partial responses, with stable disease in the remaining evaluable patients."],
  "p110-marron-mri": ["objective-response", "discordance", "Only one participant with extensive necrosis on both MRI and pathology had a partial response by RECIST."],
  "p110-marron-increase": ["major-pathologic-response", "baseline", "Six of seven participants in the higher necrosis group had more necrosis after treatment than at baseline."],
  "p110-marron-resection": ["treatment-received", "operable", "After cemiplimab, 20 of the 21 participants underwent resection."],
  "p110-marron-aborted": ["treatment-received", "operable", "One planned resection was abandoned when lymph node involvement was confirmed at surgery."],
  "p110-marron-time": ["time-to-treatment", "operable", "The median time from starting cemiplimab to surgical excision was 29 days."],
  "p110-marron-any": ["adverse-event", "emergent", "During neoadjuvant therapy, 95% experienced an adverse event."],
  "p110-marron-severe": ["adverse-event", "emergent", "During neoadjuvant treatment, 33% had grade 3 adverse events and no grade 4 or 5 events were observed."],
  "p110-marron-cpk": ["adverse-event", "emergent", "Two participants had severe blood creatine phosphokinase elevations that resolved without treatment."],
  "p110-marron-albumin": ["adverse-event", "emergent", "One participant had severe hypoalbuminaemia that resolved."],
  "p110-marron-related": ["adverse-event", "attribution", "Investigators attributed adverse events to cemiplimab in 29% of participants."],
  "p110-marron-related-any": ["adverse-event", "attribution", "Investigators attributed severe adverse events to cemiplimab in 10% of participants."],
  "p110-marron-related-fatigue": ["adverse-event", "attribution", "The study recorded no severe treatment-related fatigue."],
  "p110-marron-related-infusion-related-reaction": ["adverse-event", "attribution", "The study recorded no severe treatment-related infusion-related reaction."],
  "p110-marron-related-rash": ["adverse-event", "attribution", "The study recorded no severe treatment-related rash."],
  "p110-marron-related-cough": ["adverse-event", "attribution", "The study recorded no severe treatment-related cough."],
  "p110-marron-related-pneumonitis": ["adverse-event", "attribution", "One participant had severe treatment-related pneumonitis."],
  "p110-marron-related-pruritus": ["adverse-event", "attribution", "The study recorded no severe treatment-related pruritus."],
  "p110-marron-related-maculopapular-rash": ["adverse-event", "attribution", "One participant had severe treatment-related maculopapular rash."],
  "p110-marron-delay": ["adverse-event", "delay", "Severe pneumonitis delayed surgery by 2 weeks for one participant."],
  "p110-marron-adjuvant": ["treatment-received", "delay", "The participant who developed pneumonitis underwent surgery after recovery and received no adjuvant cemiplimab."],
});
