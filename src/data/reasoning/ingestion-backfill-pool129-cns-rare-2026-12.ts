import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import batch from "../paper-results-fulltext-pool129-cns-rare-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { thyroid } from "./thyroid-treatment/situations";

// SHA-256 of the Europe PMC fullTextXML responses before parsing JATS.
// PMC2911503 0f2c3529ee85d36d49e29e99aed6b534800234c6095bdc8ed97bde492d74c51f
// PMC3039791 3810959d8aaf35aec913cf3cc3a58d689dec69f7296095e5c70a717a851e37fd
// PMC7661203 dfa7c7a17fe9d598f2930e1d76c265b9ddb9e424365f2b0de9bc8a014ac285d9
// PMC13530301 fdc127bc938952fe612d90878cccf7bdc972fb77a467f12c5c4450a5f4d4322e

function addition(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, bindings: [], claims: [], defeaters: [] };
}

const sarcoma = addition([
  { id: "p129-mrc-combined", n: 71, description: "Myxoid/round cell liposarcomas genotyped for PIK3CA across both series." },
  { id: "p129-mrc-initial", n: 21, containedIn: "p129-mrc-combined", description: "Initial myxoid/round cell liposarcoma series." },
  { id: "p129-mrc-independent", n: 50, containedIn: "p129-mrc-combined", description: "Independent series tested at common PIK3CA mutation sites." },
  { id: "p129-mrc-survival", overlapsWith: ["p129-mrc-combined"], description: "Myxoid/round cell liposarcoma survival analysis by tumour PIK3CA status. The text gives no separate survival denominator." },
  { id: "p129-sts-pleomorphic", description: "Pleomorphic liposarcomas in the soft-tissue sarcoma genomic study." },
  { id: "p129-sts-myxo", description: "Myxofibrosarcomas in the same genomic study." },
]);

const thyroidStudies = addition([
  { id: "p129-by-eligible", n: 36739, description: "People eligible for thyroid screening in Belarus after exposure to fallout as children or adolescents." },
  { id: "p129-by-invited", n: 16213, containedIn: "p129-by-eligible", description: "People traced and invited for screening." },
  { id: "p129-by-screened", n: 11970, containedIn: "p129-by-invited", description: "People who attended the first screening cycle." },
  { id: "p129-by-analysis", n: 11611, containedIn: "p129-by-screened", description: "First screening analysis after exclusions, including exclusion of prior thyroid cancer." },
  { id: "p129-by-fna", n: 595, containedIn: "p129-by-screened", description: "Initial referrals for fine needle aspiration before review of eligibility." },
  { id: "p129-by-referred", n: 167, containedIn: "p129-by-screened", description: "Referrals for surgery in the first cycle." },
  { id: "p129-by-cases", n: 87, containedIn: "p129-by-analysis", description: "Confirmed thyroid cancers in the first screening analysis." },
  { id: "p129-kr-nhid", description: "Annual South Korean health insurance populations aged 20 or older. People can contribute in several years." },
  ...[2010, 2012, 2014].map(year => ({
    id: "p129-kr-screen-" + year, description: "South Korean community health survey respondents aged 20 or older in " + year + ".",
  })),
]);

const pancreatic = addition([
  { id: "p129-net", n: 26, description: "Multicentre series of pancreatic neuroendocrine tumours in tuberous sclerosis complex, excluding cases from the literature review." },
  { id: "p129-net-operated", n: 12, containedIn: "p129-net", description: "Patients who underwent resection." },
  { id: "p129-net-nonsurgical", n: 14, containedIn: "p129-net", description: "Patients with nonsurgical management planned, as defined in the Results." },
]);

const additions: Record<string, SliceAddition> = {
  "soft-tissue-sarcoma": sarcoma,
  "thyroid-treatment": thyroidStudies,
  "neuroendocrine-treatment": pancreatic,
};

const limits = {
  profile: "The assays covered selected genes and sites. Mutation frequencies in tumour samples cannot predict a response to treatment.",
  pooled: "This count combines the initial and independent series. It cannot serve as a third independent estimate.",
  survival: "The groups differed by tumour genotype. The log-rank test gives neither the size of the survival difference nor evidence of benefit from a targeted drug.",
  attendance: "Many eligible people could not be traced. Participation among invitees can overstate coverage of the eligible population.",
  aspiration: "Some referrals were cancelled after review. The published completion percentage excludes cancellations and cannot be applied to all original referrals.",
  referral: "The authors describe additional operations outside the study separately. Referral and surgery depended on clinical findings.",
  detection: "The analysis required surgical removal within three years of screening. It measures cancers present at screening and cannot establish a mortality benefit from screening.",
  survey: "Participants recalled screening over the previous two years. These surveys cannot tell which diagnoses or complications followed screening in the same individuals.",
  surgery: "The authors give an approximate average across years. The proportion may differ by year and by the extent of disease.",
  harm: "The study counted care for hypoparathyroidism or vocal cord paralysis on days 31 to 365. It excluded symptoms recorded only in the first month. Counts depend on how many people had surgery.",
  ratio: "The authors divided age-standardised complication rates by incidence rates. The denominator includes people who did not have surgery.",
  choice: "Clinicians selected management according to symptoms and tumour characteristics. The series cannot compare the effectiveness of these approaches.",
  spread: "The denominator includes all cases, including disease already metastatic at presentation. Follow-up varied and several patients had only recently received a diagnosis.",
  stable: "The Results count patients with nonsurgical management planned. The Discussion gives a smaller group managed conservatively. The authors do not explain the difference.",
  recurrence: "Follow-up after surgery varied. Recurrence includes distant disease and the report does not estimate a fixed-time recurrence risk.",
  deaths: "This count includes deaths from other or uncertain causes. Follow-up varied, so it cannot estimate survival at a particular time.",
};

type Design = {
  extra: SliceAddition;
  situation: Situation;
  intervention: ResultBindingInput["intervention"];
  assay?: string;
};
const liposarcoma: Situation = { cancer: "liposarcoma" };
const net: Situation = { cancer: "neuroendocrine", netPrimary: ["pancreas"] };
const screening = { extra: thyroidStudies, situation: thyroid };
const series = { extra: pancreatic, situation: net };
// As in Pool 96, keep tissue profiles with cohort descriptors. The assay
// identifies each measurement and only the log-rank test speaks to prognosis.
const designs = {
  pik: { extra: sarcoma, situation: liposarcoma, intervention: [], assay: "PIK3CA tumour genotyping" },
  tp: { extra: sarcoma, situation: liposarcoma, intervention: [], assay: "TP53 tumour genotyping" },
  nf: { extra: sarcoma, situation: liposarcoma, intervention: [], assay: "NF1 tumour genotyping" },
  myxo: { extra: sarcoma, situation: { cancer: "myxofibrosarcoma" }, intervention: [], assay: "NF1 tumour genotyping" },
  screen: { ...screening, intervention: [{ kind: "strategy", id: "thyroid-screening" }] },
  fna: { ...screening, intervention: [{ kind: "procedure", id: "thyroid-fine-needle-aspiration" }] },
  surgery: { ...screening, intervention: [{ kind: "procedure", id: "thyroid-surgery" }] },
  cohort: { ...series, intervention: [] },
  resection: { ...series, intervention: [{ kind: "procedure", id: "pancreatic-net-resection" }] },
  medical: { ...series, intervention: [{ kind: "strategy", id: "mtor-inhibitor-or-somatostatin-analogue" }] },
  bridge: { ...series, intervention: [{ kind: "strategy", id: "somatostatin-analogue-before-planned-resection" }] },
  watch: { ...series, intervention: [{ kind: "observation", id: "active-surveillance" }] },
  nonsurgical: { ...series, intervention: [{ kind: "strategy", id: "planned-nonsurgical-management" }] },
} satisfies Record<string, Design>;

const care = "treatment-received";
type Reading = [keyof typeof designs, Endpoint, keyof typeof limits, string];
const readings: Record<string, Reading> = {
  "p129-mrc-initial": ["pik", care, "profile", "Investigators found PIK3CA mutations in 4 of 21 myxoid/round cell liposarcomas in the initial series."],
  "p129-mrc-independent": ["pik", care, "profile", "Testing for common PIK3CA mutations identified 9 of 50 tumours in the independent myxoid/round cell liposarcoma series."],
  "p129-mrc-combined": ["pik", care, "pooled", "Across both series, 13 of 71 myxoid/round cell liposarcomas had a PIK3CA mutation."],
  "p129-mrc-dss": ["pik", "disease-specific-survival", "survival", "Disease-specific survival was shorter with a PIK3CA mutation than with wild-type PIK3CA in myxoid/round cell liposarcoma (log-rank p = 0.036)."],
  "p129-sts-tp": ["tp", care, "profile", "The investigators found TP53 mutations in 17% of pleomorphic liposarcomas."],
  "p129-sts-nf-pleomorphic": ["nf", care, "profile", "The investigators found NF1 mutations in 8% of pleomorphic liposarcomas."],
  "p129-sts-nf-myxo": ["myxo", care, "profile", "The investigators found NF1 mutations in 10.5% of myxofibrosarcomas."],

  "p129-by-eligible": ["screen", care, "attendance", "In Belarus, 11,970 of 36,739 eligible people attended thyroid screening after Chornobyl."],
  "p129-by-invited": ["screen", care, "attendance", "Among those traced and invited in Belarus, 11,970 of 16,213 attended thyroid screening."],
  "p129-by-cancel": ["fna", care, "aspiration", "The Belarus study cancelled 18 of 595 referrals for fine needle aspiration because they did not meet the criteria."],
  "p129-by-fna": ["fna", care, "aspiration", "After eligibility review, 553 people underwent fine needle aspiration in Belarus, a reported completion rate of 95.8%."],
  "p129-by-surgery": ["surgery", care, "referral", "In the first Belarus screening cycle, 152 of 167 people referred for surgery underwent the operation."],
  "p129-by-incidental": ["surgery", care, "detection", "Surgery for benign thyroid conditions revealed 5 of the 87 cancers in the Belarus screening analysis."],
  "p129-by-confirmed": ["surgery", care, "detection", "In the first Belarus screening analysis, 87 of 11,611 participants had a thyroid cancer confirmed after surgical removal. The study found higher thyroid radiation doses among cases than among people without cancer."],
  "p129-kr-surgery": ["surgery", care, "surgery", "In South Korea, about 93% of people newly diagnosed with thyroid cancer underwent surgery on average."],
  "p129-kr-range": ["surgery", "adverse-event", "ratio", "In South Korea, the annual postoperative complication rate ranged from 14.1% to 20.5% of the thyroid cancer incidence rate."],
  "p129-kr-ratio": ["surgery", "adverse-event", "ratio", "In 2012, South Korea’s postoperative complication rate was 15.6% of its thyroid cancer incidence rate."],

  "p129-net-surgery": ["resection", care, "choice", "In the tuberous sclerosis series, 12 of 26 patients underwent resection of a pancreatic neuroendocrine tumour."],
  "p129-net-medical": ["medical", care, "choice", "In the tuberous sclerosis series, 6 of 26 patients received medical management with an mTOR inhibitor or somatostatin analogue."],
  "p129-net-watch": ["watch", care, "choice", "In the tuberous sclerosis series, the team managed 7 of 26 patients with active surveillance."],
  "p129-net-bridge": ["bridge", care, "choice", "In the tuberous sclerosis series, one additional patient started a somatostatin analogue with surgery planned."],
  "p129-net-later": ["cohort", "distant-metastasis", "spread", "In the tuberous sclerosis series, 5 of 26 patients developed metastatic disease after presentation."],
  "p129-net-stable": ["nonsurgical", "clinical-progression", "stable", "The authors reported stable tumours in 10 of 14 patients with tuberous sclerosis for whom nonsurgical management was planned."],
  "p129-net-recur": ["resection", "clinical-progression", "recurrence", "Among patients with tuberous sclerosis who underwent resection, 4 of 12 had a recurrence."],
  "p129-net-deaths": ["cohort", "overall-survival", "deaths", "In the multicentre series of pancreatic neuroendocrine tumours in tuberous sclerosis, 3 of 26 patients died during follow-up."],
};

// Keep each survey denominator and each annual complication count with its own table row.
for (const row of batch["33176753"]) {
  const group = row.groups[0];
  if (row.id.startsWith("p129-kr-screen-") && "denominator" in group && "numerator" in group) {
    readings[row.id] = ["screen", care, "survey", "In the " + row.id.slice(-4) + " South Korean survey, " + group.numerator.toLocaleString("en-US") + " of " + group.denominator.toLocaleString("en-US") + " respondents reported thyroid screening in the previous two years."];
  } else if ("events" in group) {
    readings[row.id] = ["surgery", "adverse-event", "harm", "In " + row.id.slice(-4) + ", South Korean insurance records identified " + group.events.toLocaleString("en-US") + " people with complications after thyroid cancer surgery."];
  }
}

for (const [pmid, rows] of Object.entries(batch)) {
  for (const { id: result } of rows) {
    const r = paperResults[pmid].find(row => "id" in row && row.id === result);
    if (!r || !("endpointType" in r) || !readings[result]) throw new Error("Missing Pool 129 reading for " + result);
    const [route, endpoint, limitation, statement] = readings[result];
    const { extra, situation, intervention, assay }: Design = designs[route];
    const contrast = { intervention, comparator: [], assay };
    const id = result + "-claim";
    const prognosis = r.kind === "comparison-test";
    const safety = r.endpointType === "safety";
    extra.bindings.push({ result, population: situation, endpoint, comparatorKind: "none", ...contrast });
    extra.claims.push({
      id, statement, situation, ...contrast, outcome: { endpoint, timeOrigin: "timeOrigin" in r ? r.timeOrigin : undefined },
      kind: prognosis ? "prognosis" : safety ? "safety" : "rate",
      evidence: [{
        result, direction: "supports",
        inference: prognosis ? "prognostic-association" : route === "resection" || route === "nonsurgical" ? "single-arm" : "rate-description",
      }],
    });
    extra.defeaters.push({
      id: result + "-no-control", target: { claim: id }, basis: { result }, kind: "undercutting", status: "open",
      statement: "This analysis had no treatment control group. " + limits[limitation],
    });
  }
}

export function appendPool129(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
