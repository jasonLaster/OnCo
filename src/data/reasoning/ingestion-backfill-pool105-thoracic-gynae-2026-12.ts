import batch from "../paper-results-fulltext-pool105-thoracic-gynae-2026-12.json";
import type { Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// Europe PMC fullTextXML, SHA-256 before parsing. Four abstract-only
// observations are labelled separately from body and table results.
// PMC5812436 0d29d163b7ee1d42df1bbc65ab323e81b56d8f05f2b86ca6b484e19340ea3141
// PMC9934889 9865408970fdbc1b170983bd14e4af07110d163d0901a042dbfd8d91fa14225a
// PMC13086319 d45112e8ee93bac03cba885c5222de9a00b2ad7390bceee78a054058231f76f9
// PMC13584334 059809b6760577a0ca9988883ca8c7131b8a0fda2a4f607cfab091d4a280e986

const limits = {
  registry: "These estimates describe a referral hospital. Follow-up relied partly on family reports and some deaths may have gone unrecorded.",
  median: "The reported median falls before the two-year landmark, where the abstract still reports survival above half. The paper does not explain the inconsistency.",
  clinical: "Disease extent, access to treatment and other clinical differences may account for part of this association. The study cannot show that changing this factor improves survival.",
  social: "This hospital series cannot distinguish differences in access to care from other social and clinical factors.",
  period: "The narrative and the Cox estimates for the latest period point in different directions. The table caption ends earlier than the periods listed in its rows. Changes in referral and follow-up also complicate comparisons.",
  plan: "The records describe planned care. Completion was uncertain and stage, fitness and treatment availability influenced the plan. These comparisons cannot rank treatments.",
  cause: "The registry excluded incomplete records and deaths attributed to other causes. The outcome concerns cervical cancer deaths only.",
  access: "The registry may miss care received elsewhere. Treatment depended on access and clinical fitness. Patients also had to survive until treatment started.",
  stage: "Many records lack stage. The stage medians are approximate and the separate risk multiples have no reported intervals.",
  missing: "Missing exposure and stage information limits interpretation. The unadjusted survival tests compare all listed categories, including unknown status where present.",
  imputation: "The missing HIV values are handled by assumption. Each model reuses the same registry and cannot independently confirm the findings.",
  interaction: "The stage-specific interval includes no difference. The paper gives no interaction p-value and missing HIV information limits comparisons.",
  referral: "Transfer to Lisbon selected women able to reach specialist care. Treatment choice and referral delays could both reflect disease severity.",
  follow: "Follow-up differed sharply between women who returned home and those who stayed. Later recurrences and deaths in Cape Verde may have been missed.",
  selection: "The groups were defined by events after treatment or by follow-up location. They cannot be used to predict survival at diagnosis.",
  short: "Few deaths were observed and many women had brief follow-up. The published medians, particularly the stage estimates, are difficult to interpret without numbers at risk.",
  sites: "Several sites could be affected in the same woman. The case counts overlap and cannot be added.",
  assay: "The assay targeted variants already found in each resected tumour. Its performance depends on the panel and how much tumour DNA reaches the blood.",
  hist: "Histology and tumour burden affect detection. A negative sample cannot exclude disease, particularly in small adenocarcinomas.",
  pet: "The estimates come from selected patients with imaging or detectable tumour DNA. They have no independent validation as screening thresholds.",
  clones: "Several subclones can come from one tumour. These counts cannot be read as independent patient outcomes.",
  serial: "Patients were selected by relapse status and follow-up. These detection rates cannot estimate the chance of recurrence after a positive test in routine practice.",
  lead: "Lead time depends on when blood and imaging were obtained. Earlier detection alone cannot establish longer survival.",
  cases: "These selected case histories cannot measure how often this occurs or establish the effect of acting on a blood test.",
  education: "This hospital series cannot distinguish differences in access to care from other social and clinical factors. The table rounds the adjusted education p-value to zero.",
};

const additions: Record<string, SliceAddition> = {};

function study(name: string, situation: Situation, pmid: keyof typeof batch, prefix: string, cohorts: SliceAddition["cohorts"]) {
  const slice: SliceAddition = additions[name] ??= { cohorts: [], bindings: [], claims: [], defeaters: [] };
  slice.cohorts.push(...cohorts);
  const rows = new Map<string, { groupBasis: string; population: string; subgroup?: { definition: string } }>();
  for (const row of batch[pmid]) rows.set(row.id, row);

  return (key: string, endpoint: Endpoint, limit: keyof typeof limits, statement: string) => {
    const result = prefix + key;
    const row = rows.get(result);
    if (!row) throw new Error("Missing Pool 105 result " + result);
    const id = result + "-claim";
    const single = row.groupBasis === "single-group";
    const uncontrolled = single || limit === "cases" || limit === "sites";
    const received = row.groupBasis === "received-treatment";
    const descriptive = single || endpoint === "ctdna-detection" || endpoint === "treatment-received";
    const caution = limits[limit];
    const applicability: Record<string, string> = {};
    if (row.subgroup) applicability.subgroup = row.subgroup.definition + ". " + caution;
    if (received) applicability.confounded = caution;

    // No study assigned treatment. Keep measured groups and treatment plans
    // separate from intervention arms, including for the CT lead-time cases.
    const contrast = { intervention: [], comparator: [], regimen: row.population };
    slice.bindings.push({
      result, endpoint, population: situation, ...contrast, comparatorKind: single ? "none" : "observation",
    });
    slice.claims.push({
      id, statement, kind: descriptive ? "rate" : "prognosis", situation, outcome: { endpoint }, ...contrast,
      evidence: [{
        result, direction: "supports", applicability,
        inference: single ? "single-arm" : received ? "observational-comparison" : descriptive ? "rate-description" : "prognostic-association",
      }],
    });
    slice.defeaters.push({
      id: id + (uncontrolled ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
      kind: "undercutting", status: uncontrolled ? "open" : "residual",
      statement: (uncontrolled ? "There is no concurrent control. " : "") + caution,
    });
  };
}

export function appendPool105(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}

const tracerx = study("nsclc-resected", { cancer: "nsclc", resectability: ["resectable"] }, "28445469", "p105-tracerx-", [
  { id: "p105-tracerx-all", description: "First participants in TRACERx with surgically resected NSCLC", n: 100, trial: "tracerx" },
  { id: "p105-tracerx-pre", description: "TRACERx early-stage NSCLC with evaluable preoperative plasma", n: 96, containedIn: "p105-tracerx-all", trial: "tracerx" },
  { id: "p105-tracerx-positive", description: "TRACERx with detectable circulating tumour DNA before surgery", n: 46, containedIn: "p105-tracerx-pre", trial: "tracerx" },
  { id: "p105-tracerx-serial", description: "TRACERx selected for blinded serial plasma profiling after NSCLC surgery", n: 24, containedIn: "p105-tracerx-all", trial: "tracerx" },
]);
tracerx("positive", "ctdna-detection", "assay",
  "TRACERx detected circulating tumour DNA before surgery in 46 of 96 evaluable patients.");
tracerx("one-variant", "ctdna-detection", "assay",
  "In TRACERx a further 12 of 96 patients had just one variant detected before surgery, below the positivity threshold.");
tracerx("histology", "ctdna-detection", "hist",
  "Preoperative detection in TRACERx was more frequent in squamous tumours than in adenocarcinomas.");
tracerx("stage-i", "ctdna-detection", "hist",
  "In stage I NSCLC, TRACERx detected circulating tumour DNA in 16 of 17 squamous cancers and 5 of 39 adenocarcinomas.");
tracerx("pet", "ctdna-detection", "pet",
  "In TRACERx, tumour uptake on PET predicted preoperative plasma detection with an area under the curve of 0.84.");
tracerx("drivers", "ctdna-detection", "hist",
  "TRACERx reported no association between the listed driver alterations and plasma detection in adenocarcinoma.");
tracerx("clonal", "ctdna-detection", "assay",
  "All 46 patients with positive preoperative plasma in TRACERx had detectable clonal variants.");
tracerx("subclonal", "ctdna-detection", "assay",
  "Among the 40 positive TRACERx patients tested for subclonal variants, 27 had detectable subclonal variants.");
tracerx("clonal-fraction", "ctdna-detection", "assay",
  "In positive TRACERx plasma the median share of targeted clonal variants detected was 94%.");
tracerx("subclonal-fraction", "ctdna-detection", "assay",
  "In positive TRACERx plasma the median share of targeted subclonal variants detected was 27%.");
tracerx("paired", "ctdna-detection", "assay",
  "Within patients in TRACERx, clonal variants had a higher mean plasma allele frequency than subclonal variants.");
tracerx("tumour-size", "ctdna-detection", "pet",
  "In TRACERx, tumour size correlated positively with mean clonal plasma allele frequency.");
tracerx("tumour-volume", "ctdna-detection", "pet",
  "In TRACERx, tumour volume correlated positively with mean clonal plasma allele frequency.");
tracerx("volume-model", "ctdna-detection", "pet",
  "The TRACERx model predicted a mean clonal plasma allele frequency of 0.1% for a tumour volume of 10 cubic centimetres.");
tracerx("subclones", "ctdna-detection", "clones",
  "TRACERx detected 61% of subclones shared across tumour regions and 33% of those confined to one region.");
tracerx("relapse", "ctdna-detection", "serial",
  "In the selected TRACERx series, plasma testing was positive by relapse in 13 of 14 patients who relapsed and during follow-up in 1 of 10 without clinical relapse.");
tracerx("lead", "ctdna-detection", "lead",
  "In selected TRACERx relapse cases, plasma detection preceded CT confirmation by a median of 70 days.");
tracerx("long-lead", "ctdna-detection", "lead",
  "In TRACERx, four of 13 relapse cases had more than six months of lead time.");
tracerx("equivocal", "ctdna-detection", "cases",
  "In two TRACERx cases, plasma detection preceded an inconclusive CT scan by 157 and 163 days.");
tracerx("on-chemo", "recurrence-free-survival", "cases",
  "The three TRACERx cases described with rising variant counts during adjuvant chemotherapy relapsed within a year.");
tracerx("clearance", "recurrence-free-survival", "cases",
  "One TRACERx participant with clearance after adjuvant treatment remained relapse-free at 688 days.");
tracerx("brain", "cns-recurrence", "cases",
  "In one TRACERx participant with persistent plasma detection, intracerebral metastasis was diagnosed 54 days after surgery.");
tracerx("expanded", "ctdna-detection", "cases",
  "In a retrospective TRACERx case analysis, the larger assay detected circulating tumour DNA 189 days earlier.");

const capeVerde = study("gynae-endometrial-cervical", { cancer: "cervical" }, "36819824", "p105-cape-verde-", [
  { id: "p105-cape-verde-all", description: "Women with cervical cancer diagnosed in Cape Verde and referred to Lisbon for care", n: 58 },
  { id: "p105-cape-verde-deceased", description: "Cape Verde referral cohort, women with recorded cancer deaths", n: 6, containedIn: "p105-cape-verde-all" },
]);
capeVerde("chemo", "treatment-received", "referral",
  "Among women referred from Cape Verde, 17% had chemotherapy in Cape Verde.");
capeVerde("surgery", "treatment-received", "referral",
  "Among women referred from Cape Verde, 3% had surgery in Cape Verde.");
capeVerde("untreated", "treatment-received", "referral",
  "Among women referred from Cape Verde, 79% had no prior treatment in Cape Verde.");
capeVerde("crt", "treatment-received", "referral",
  "Among women referred from Cape Verde, 77.6% had chemoradiotherapy in Lisbon.");
capeVerde("operation", "treatment-received", "referral",
  "Among women referred from Cape Verde, 15.5% had surgery in Lisbon.");
capeVerde("rt", "treatment-received", "referral",
  "Among women referred from Cape Verde, 5.2% had external radiation with brachytherapy in Lisbon.");
capeVerde("platinum", "treatment-received", "referral",
  "Among women referred from Cape Verde, 1.7% had platinum chemotherapy alone in Lisbon.");
capeVerde("wait", "time-to-treatment", "referral",
  "For women without prior treatment in Cape Verde the median wait from diagnosis to treatment in Lisbon was 6 months.");
capeVerde("disease-free", "disease-free-survival", "follow",
  "Of the women referred from Cape Verde, 40 were disease-free at their last assessment.");
capeVerde("unfavourable", "disease-free-survival", "follow",
  "In the Cape Verde series, 18 women had complications or died of cancer. Of these, 8 had stage III disease and 4 had stage IV disease at diagnosis.");
capeVerde("persistent", "clinical-progression", "follow",
  "Among women referred from Cape Verde, the authors recorded 10 cases of persistent disease.");
capeVerde("recurrence", "time-to-recurrence", "follow",
  "Among women referred from Cape Verde, the authors recorded 2 cases of recurrence.");
capeVerde("metastases", "distant-metastasis", "follow",
  "Among women referred from Cape Verde, the authors recorded 7 cases of distant metastases.");
capeVerde("deaths", "disease-specific-survival", "follow",
  "In the Cape Verde referral series, 6 women died of cervical cancer.");
capeVerde("sites", "distant-metastasis", "sites",
  "Among women with metastatic disease in the Cape Verde referral cohort, the lungs were the most frequent site.");
capeVerde("os", "overall-survival", "follow",
  "The Cape Verde referral series reported 89.7% overall survival without a fixed time point.");
capeVerde("median", "overall-survival", "short",
  "The Cape Verde series reported median overall survival of 73.2 months with only 14.5 months of median follow-up.");
capeVerde("stage", "overall-survival", "short",
  "In the Cape Verde series, the reported median survival was 27 months at stage I, 11.5 at stage II, 25 at stage III and 11.1 at stage IV.");
capeVerde("stage-deaths", "disease-specific-survival", "short",
  "The Cape Verde series recorded one cancer death at stage II, two at stage III and three at stage IV.");
capeVerde("subgroups", "overall-survival", "selection",
  "In the Cape Verde series, median survival was reported as 62 months in the disease-free group followed in Lisbon and 25 months in the group with complications.");
capeVerde("location", "overall-survival", "referral",
  "The authors found no statistically significant survival difference by where chemotherapy started in the Cape Verde referral series.");
capeVerde("follow-home", "disease-free-survival", "selection",
  "Among 31 women who returned to Cape Verde disease-free after a median of 6 months of follow-up, 11 had stage III disease at diagnosis.");
capeVerde("follow-lisbon", "disease-free-survival", "selection",
  "Among 9 women from Cape Verde who remained disease-free in Lisbon after a median of 54 months of follow-up, 5 had stage III disease at diagnosis.");
capeVerde("deceased-median", "overall-survival", "selection",
  "Among women who died in the Cape Verde series the median observed survival was 13 months.");
capeVerde("boost", "treatment-received", "referral",
  "Among women from Cape Verde who received chemoradiotherapy in Lisbon, twenty-nine of 45 also had brachytherapy.");
capeVerde("surgery-alone", "treatment-received", "referral",
  "In the Cape Verde series, 2 of 9 women who underwent surgery in Lisbon had surgery alone.");
capeVerde("adjuvant", "treatment-received", "referral",
  "In the Cape Verde series, 7 of 9 women who underwent surgery in Lisbon also received adjuvant treatment.");

const eswatini = study("gynae-endometrial-cervical", { cancer: "cervical" }, "41990049", "p105-eswatini-", [
  { id: "p105-eswatini-all", description: "Eswatini National Cancer Registry, cervical cancer with complete survival data", n: 2349 },
]);
eswatini("deaths", "disease-specific-survival", "cause",
  "The Eswatini analysis included 603 deaths among 2349 patients.");
eswatini("treated", "treatment-received", "access",
  "In Eswatini, 40.95% had documented cancer treatment.");
eswatini("logrank-age", "disease-specific-survival", "missing",
  "In Eswatini, the unadjusted survival comparison by age group gave a log-rank p = 0.061.");
eswatini("logrank-smoking", "disease-specific-survival", "missing",
  "In Eswatini, the unadjusted survival comparison by smoking status gave a log-rank p < 0.001.");
eswatini("logrank-alcohol", "disease-specific-survival", "missing",
  "In Eswatini, the unadjusted survival comparison by alcohol use gave a log-rank p < 0.001.");
eswatini("logrank-hiv", "disease-specific-survival", "missing",
  "In Eswatini, the unadjusted survival comparison by HIV status gave a log-rank p = 0.12.");
eswatini("logrank-family", "disease-specific-survival", "missing",
  "In Eswatini, the unadjusted survival comparison by family history gave a log-rank p < 0.001.");
eswatini("logrank-stage", "disease-specific-survival", "stage",
  "In Eswatini, the unadjusted survival comparison by cancer stage gave a log-rank p < 0.001.");
eswatini("logrank-treatment", "disease-specific-survival", "access",
  "In Eswatini, the unadjusted survival comparison by treatment received gave a log-rank p < 0.001.");
eswatini("stage-median", "disease-specific-survival", "stage",
  "In Eswatini, median cervical cancer-specific survival was about 40 months at stage I and 10 months at stage IV.");
eswatini("stage-gradient", "disease-specific-survival", "stage",
  "The Eswatini authors report mortality risks of 2.57 and 4.12 times the reference risk at stages III and IV relative to stage I.");
eswatini("main-middle", "disease-specific-survival", "missing",
  "In Eswatini (main model), the adjusted hazard ratio for cervical cancer death was 0.96 for 40–49 years versus 39 years or younger.");
eswatini("main-older", "disease-specific-survival", "missing",
  "In Eswatini (main model), the adjusted hazard ratio for cervical cancer death was 1.13 for 50 years or older versus 39 years or younger.");
eswatini("main-positive", "disease-specific-survival", "missing",
  "In Eswatini (main model), the adjusted hazard ratio for cervical cancer death was 1.20 for HIV-positive versus HIV-negative patients.");
eswatini("main-unknown", "disease-specific-survival", "missing",
  "In Eswatini (main model), the adjusted hazard ratio for cervical cancer death was 1.27 for unknown versus negative HIV status.");
eswatini("main-treated", "disease-specific-survival", "access",
  "In Eswatini (main model), the adjusted hazard ratio for cervical cancer death was 0.70 for treated versus untreated patients.");
eswatini("imputed-middle", "disease-specific-survival", "imputation",
  "In Eswatini (prevalence imputation), the adjusted hazard ratio for cervical cancer death was 0.95 for 40–49 years versus 39 years or younger.");
eswatini("imputed-older", "disease-specific-survival", "imputation",
  "In Eswatini (prevalence imputation), the adjusted hazard ratio for cervical cancer death was 1.11 for 50 years or older versus 39 years or younger.");
eswatini("imputed-positive", "disease-specific-survival", "imputation",
  "In Eswatini (prevalence imputation), the adjusted hazard ratio for cervical cancer death was 1.06 for HIV-positive versus HIV-negative patients.");
eswatini("imputed-treated", "disease-specific-survival", "access",
  "In Eswatini (prevalence imputation), the adjusted hazard ratio for cervical cancer death was 0.69 for treated versus untreated patients.");
eswatini("negative-middle", "disease-specific-survival", "imputation",
  "In Eswatini (unknown HIV status counted as negative), the adjusted hazard ratio for cervical cancer death was 0.95 for 40–49 years versus 39 years or younger.");
eswatini("negative-older", "disease-specific-survival", "imputation",
  "In Eswatini (unknown HIV status counted as negative), the adjusted hazard ratio for cervical cancer death was 1.10 for 50 years or older versus 39 years or younger.");
eswatini("negative-positive", "disease-specific-survival", "imputation",
  "In Eswatini (unknown HIV status counted as negative), the adjusted hazard ratio for cervical cancer death was 1.02 for HIV-positive versus HIV-negative patients.");
eswatini("negative-treated", "disease-specific-survival", "access",
  "In Eswatini (unknown HIV status counted as negative), the adjusted hazard ratio for cervical cancer death was 0.69 for treated versus untreated patients.");
eswatini("positive-middle", "disease-specific-survival", "imputation",
  "In Eswatini (unknown HIV status counted as positive), the adjusted hazard ratio for cervical cancer death was 0.96 for 40–49 years versus 39 years or younger.");
eswatini("positive-older", "disease-specific-survival", "imputation",
  "In Eswatini (unknown HIV status counted as positive), the adjusted hazard ratio for cervical cancer death was 1.14 for 50 years or older versus 39 years or younger.");
eswatini("positive-positive", "disease-specific-survival", "imputation",
  "In Eswatini (unknown HIV status counted as positive), the adjusted hazard ratio for cervical cancer death was 1.23 for HIV-positive versus HIV-negative patients.");
eswatini("positive-treated", "disease-specific-survival", "access",
  "In Eswatini (unknown HIV status counted as positive), the adjusted hazard ratio for cervical cancer death was 0.70 for treated versus untreated patients.");
eswatini("omit-middle", "disease-specific-survival", "imputation",
  "In Eswatini (HIV status omitted), the adjusted hazard ratio for cervical cancer death was 0.98 for 40–49 years versus 39 years or younger.");
eswatini("omit-older", "disease-specific-survival", "imputation",
  "In Eswatini (HIV status omitted), the adjusted hazard ratio for cervical cancer death was 1.10 for 50 years or older versus 39 years or younger.");
eswatini("omit-treated", "disease-specific-survival", "access",
  "In Eswatini (HIV status omitted), the adjusted hazard ratio for cervical cancer death was 0.69 for treated versus untreated patients.");
eswatini("hiv-stage-i", "disease-specific-survival", "interaction",
  "Among patients diagnosed at stage I in Eswatini, the reported hazard ratio for HIV positivity was 0.38 and the interval included no difference.");
eswatini("interaction-treatment", "disease-specific-survival", "interaction",
  "The Eswatini authors found no statistically significant interaction between HIV status and treatment in their survival analysis.");
eswatini("interaction-stage", "disease-specific-survival", "interaction",
  "The Eswatini authors found no statistically significant interaction between HIV status and stage in their survival analysis.");

const bamako = study("gynae-endometrial-cervical", { cancer: "cervical" }, "42757161", "p105-bamako-", [
  { id: "p105-bamako-all", description: "Gabriel Touré Teaching Hospital, Bamako, invasive cervical cancer diagnoses", n: 3112 },
  { id: "p105-bamako-survival", description: "Bamako invasive cervical cancer cohort with valid survival times", n: 3083, containedIn: "p105-bamako-all" },
]);
bamako("plan-surgery", "treatment-received", "plan",
  "In Bamako, 6.9% of women had a recorded plan for surgery only.");
bamako("plan-radiation", "treatment-received", "plan",
  "In Bamako, 9% of women had a recorded plan for radiotherapy only.");
bamako("plan-chemo", "treatment-received", "plan",
  "In Bamako, 5.7% of women had a recorded plan for chemotherapy only.");
bamako("plan-combined", "treatment-received", "plan",
  "In Bamako, 28% of women had a recorded plan for radiotherapy and chemotherapy.");
bamako("plan-multimodal", "treatment-received", "plan",
  "In Bamako, 3.3% of women had a recorded plan for multimodal treatment.");
bamako("plan-palliative", "treatment-received", "plan",
  "In Bamako, 47.1% of women had a recorded plan for palliative care.");
bamako("deaths", "overall-survival", "registry",
  "In Bamako, 1814 of 3083 women with valid dates were confirmed dead during follow-up.");
bamako("median", "overall-survival", "median",
  "The Bamako investigators report median overall survival of 15.5 months from diagnosis.");
bamako("os-6m", "overall-survival", "median",
  "The Bamako abstract reports 82.4% survival at 6 months.");
bamako("os-12m", "overall-survival", "median",
  "The Bamako abstract reports 65.8% survival at 12 months.");
bamako("os-24m", "overall-survival", "median",
  "The Bamako abstract reports 52.1% survival at 24 months.");
bamako("sensitivity", "overall-survival", "registry",
  "Counting every loss to follow-up as a death at last contact gave a median survival of 14.1 months in Bamako.");
bamako("age-logrank", "overall-survival", "clinical",
  "Younger women in Bamako had higher observed survival than older women.");
bamako("period-logrank", "overall-survival", "period",
  "The authors report better unadjusted survival in the latest period in Bamako.");
bamako("stage-logrank", "overall-survival", "clinical",
  "At twelve months the authors report survival above 70% for stage I and below 20% for stage IV in Bamako.");
bamako("period-test-unadjusted", "overall-survival", "period",
  "In Bamako, the unadjusted Cox test for period of diagnosis gave p = 0.572.");
bamako("period-1-unadjusted", "overall-survival", "period",
  "In Bamako, the unadjusted hazard ratio for death was 0.98 for 2010–2015 compared with 2003–2009.");
bamako("period-2-unadjusted", "overall-survival", "period",
  "In Bamako, the unadjusted hazard ratio for death was 1.04 for 2016–2024 compared with 2003–2009.");
bamako("period-test-adjusted", "overall-survival", "period",
  "In Bamako, the adjusted Cox test for period of diagnosis gave p = 0.005.");
bamako("period-1-adjusted", "overall-survival", "period",
  "In Bamako, the adjusted hazard ratio for death was 0.87 for 2010–2015 compared with 2003–2009.");
bamako("period-2-adjusted", "overall-survival", "period",
  "In Bamako, the adjusted hazard ratio for death was 1.17 for 2016–2024 compared with 2003–2009.");
bamako("age-test-unadjusted", "overall-survival", "clinical",
  "In Bamako, the unadjusted Cox test for age at diagnosis gave p < 0.0001.");
bamako("age-1-unadjusted", "overall-survival", "clinical",
  "In Bamako, the unadjusted hazard ratio for death was 1.44 for women aged 30–39 compared with women under 30.");
bamako("age-2-unadjusted", "overall-survival", "clinical",
  "In Bamako, the unadjusted hazard ratio for death was 1.58 for women aged 40–49 compared with women under 30.");
bamako("age-3-unadjusted", "overall-survival", "clinical",
  "In Bamako, the unadjusted hazard ratio for death was 1.59 for women aged 50–59 compared with women under 30.");
bamako("age-4-unadjusted", "overall-survival", "clinical",
  "In Bamako, the unadjusted hazard ratio for death was 1.91 for women aged at least 60 compared with women under 30.");
bamako("age-test-adjusted", "overall-survival", "clinical",
  "In Bamako, the adjusted Cox test for age at diagnosis gave p = 0.176.");
bamako("age-1-adjusted", "overall-survival", "clinical",
  "In Bamako, the adjusted hazard ratio for death was 1.39 for women aged 30–39 compared with women under 30.");
bamako("age-2-adjusted", "overall-survival", "clinical",
  "In Bamako, the adjusted hazard ratio for death was 1.45 for women aged 40–49 compared with women under 30.");
bamako("age-3-adjusted", "overall-survival", "clinical",
  "In Bamako, the adjusted hazard ratio for death was 1.31 for women aged 50–59 compared with women under 30.");
bamako("age-4-adjusted", "overall-survival", "clinical",
  "In Bamako, the adjusted hazard ratio for death was 1.37 for women aged at least 60 compared with women under 30.");
bamako("marital-1-unadjusted", "overall-survival", "social",
  "In Bamako, the unadjusted hazard ratio for death was 0.84 for married compared with unmarried women.");
bamako("marital-1-adjusted", "overall-survival", "social",
  "In Bamako, the adjusted hazard ratio for death was 0.99 for married compared with unmarried women.");
bamako("education-test-unadjusted", "overall-survival", "education",
  "In Bamako, the unadjusted Cox test for education gave p < 0.0001.");
bamako("education-1-unadjusted", "overall-survival", "education",
  "In Bamako, the unadjusted hazard ratio for death was 1.99 for no formal education compared with secondary or higher education.");
bamako("education-2-unadjusted", "overall-survival", "education",
  "In Bamako, the unadjusted hazard ratio for death was 1.92 for primary education compared with secondary or higher education.");
bamako("education-1-adjusted", "overall-survival", "education",
  "In Bamako, the adjusted hazard ratio for death was 1.47 for no formal education compared with secondary or higher education.");
bamako("education-2-adjusted", "overall-survival", "education",
  "In Bamako, the adjusted hazard ratio for death was 1.57 for primary education compared with secondary or higher education.");
bamako("menopause-1-unadjusted", "overall-survival", "clinical",
  "In Bamako, the unadjusted hazard ratio for death was 1.26 for menopausal compared with premenopausal women.");
bamako("menopause-1-adjusted", "overall-survival", "clinical",
  "In Bamako, the adjusted hazard ratio for death was 1.17 for menopausal compared with premenopausal women.");
bamako("anaemia-1-unadjusted", "overall-survival", "clinical",
  "In Bamako, the unadjusted hazard ratio for death was 1.75 for haemoglobin below 11 g/dL compared with haemoglobin at least 11 g/dL.");
bamako("anaemia-1-adjusted", "overall-survival", "clinical",
  "In Bamako, the adjusted hazard ratio for death was 1.60 for haemoglobin below 11 g/dL compared with haemoglobin at least 11 g/dL.");
bamako("stage-test-unadjusted", "overall-survival", "clinical",
  "In Bamako, the unadjusted Cox test for FIGO stage gave p < 0.0001.");
bamako("stage-1-unadjusted", "overall-survival", "clinical",
  "In Bamako, the unadjusted hazard ratio for death was 2.12 for stage II compared with stage I.");
bamako("stage-2-unadjusted", "overall-survival", "clinical",
  "In Bamako, the unadjusted hazard ratio for death was 3.17 for stage III compared with stage I.");
bamako("stage-3-unadjusted", "overall-survival", "clinical",
  "In Bamako, the unadjusted hazard ratio for death was 7.11 for stage IV compared with stage I.");
bamako("stage-test-adjusted", "overall-survival", "clinical",
  "In Bamako, the adjusted Cox test for FIGO stage gave p < 0.0001.");
bamako("stage-1-adjusted", "overall-survival", "clinical",
  "In Bamako, the adjusted hazard ratio for death was 1.76 for stage II compared with stage I.");
bamako("stage-2-adjusted", "overall-survival", "clinical",
  "In Bamako, the adjusted hazard ratio for death was 2.48 for stage III compared with stage I.");
bamako("stage-3-adjusted", "overall-survival", "clinical",
  "In Bamako, the adjusted hazard ratio for death was 4.95 for stage IV compared with stage I.");
bamako("management-test-unadjusted", "overall-survival", "plan",
  "In Bamako, the unadjusted Cox test for treatment plan gave p < 0.0001.");
bamako("management-1-unadjusted", "overall-survival", "plan",
  "In Bamako, the unadjusted hazard ratio for death was 0.49 for women with a plan for surgery only compared with those offered palliative care.");
bamako("management-2-unadjusted", "overall-survival", "plan",
  "In Bamako, the unadjusted hazard ratio for death was 0.64 for women with a plan for radiotherapy only compared with those offered palliative care.");
bamako("management-3-unadjusted", "overall-survival", "plan",
  "In Bamako, the unadjusted hazard ratio for death was 0.42 for women with a plan for chemotherapy only compared with those offered palliative care.");
bamako("management-4-unadjusted", "overall-survival", "plan",
  "In Bamako, the unadjusted hazard ratio for death was 0.55 for women with a plan for radiotherapy and chemotherapy compared with those offered palliative care.");
bamako("management-5-unadjusted", "overall-survival", "plan",
  "In Bamako, the unadjusted hazard ratio for death was 0.25 for women with a plan for multimodal treatment compared with those offered palliative care.");
bamako("management-test-adjusted", "overall-survival", "plan",
  "In Bamako, the adjusted Cox test for treatment plan gave p < 0.0001.");
bamako("management-1-adjusted", "overall-survival", "plan",
  "In Bamako, the adjusted hazard ratio for death was 0.87 for women with a plan for surgery only compared with those offered palliative care.");
bamako("management-2-adjusted", "overall-survival", "plan",
  "In Bamako, the adjusted hazard ratio for death was 0.75 for women with a plan for radiotherapy only compared with those offered palliative care.");
bamako("management-3-adjusted", "overall-survival", "plan",
  "In Bamako, the adjusted hazard ratio for death was 0.31 for women with a plan for chemotherapy only compared with those offered palliative care.");
bamako("management-4-adjusted", "overall-survival", "plan",
  "In Bamako, the adjusted hazard ratio for death was 0.55 for women with a plan for radiotherapy and chemotherapy compared with those offered palliative care.");
bamako("management-5-adjusted", "overall-survival", "plan",
  "In Bamako, the adjusted hazard ratio for death was 0.54 for women with a plan for multimodal treatment compared with those offered palliative care.");
