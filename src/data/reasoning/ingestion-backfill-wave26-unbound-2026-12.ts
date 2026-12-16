import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { ingestionBackfill, type SliceAddition } from "./ingestion-backfill-2026-12";
import { guMelHnsccBackfill } from "./ingestion-backfill-gu-mel-hnscc-2026-12";
import { ingestionBackfillWave9HemeGynae } from "./ingestion-backfill-wave9-heme-gynae-2026-12";
import { perioperativeBindings } from "./tnbc-residual/bindings-perioperative";
import { bindings as all } from "./all-treatment/bindings";
import { bindings as radiation } from "./breast-radiotherapy/bindings";
import { bindings as survivorship } from "./breast-survivorship/bindings";
import { bindings as cll } from "./cll-treatment/bindings";
import { bindings as colon } from "./colon-adjuvant/bindings";
import { bindings as skin } from "./cutaneous-scc-merkel/bindings";
import { bindings as dlbcl } from "./dlbcl-treatment/bindings";
import { bindings as gist } from "./gist-treatment/bindings";
import { bindings as hodgkin } from "./hodgkin-lymphoma/bindings";
import { bindings as cdk } from "./hr-positive-cdk46/bindings";
import { bindings as glioma } from "./idh-mutant-glioma/bindings";
import { bindings as lymphoma } from "./indolent-mantle-lymphoma/bindings";
import { bindings as melanoma } from "./melanoma-io/bindings";
import { bindings as her2 } from "./metastatic-her2/bindings";
import { bindings as lung } from "./metastatic-nsclc/bindings";
import { bindings as prostate } from "./metastatic-prostate/bindings";
import { bindings as mpn } from "./mpn-treatment/bindings";
import { bindings as myeloma } from "./myeloma-treatment/bindings";
import { bindings as npc } from "./nasopharyngeal-carcinoma/bindings";
import { bindings as net } from "./neuroendocrine-treatment/bindings";
import { bindings as resected } from "./nsclc-resected/bindings";
import { bindings as recurrent } from "./ovarian-recurrent/bindings";
import { bindings as pancreas } from "./pancreatic-first/bindings";
import { bindings as meso } from "./pleural-mesothelioma/bindings";
import { bindings as rcc } from "./rcc-treatment/bindings";
import { bindings as rectal } from "./rectal-neoadjuvant/bindings";
import { bindings as sarcoma } from "./soft-tissue-sarcoma/bindings";
import { bindings as testicular } from "./testicular-gct/bindings";
import { bindings as tnbc } from "./tnbc-residual/bindings";

/**
 * Follow-up questions about already extracted results. The first line anchors the
 * claim population and endpoint. Earlier cuts supply history only. A rate reports
 * absolute outcomes at the stated cut, while an effect compares assigned arms.
 * Leave the decision options and their efficacy arguments unchanged.
 */
type Binding = Omit<ResultBindingInput, "result">;
type Evidence = NonNullable<ClaimInput["evidence"]>[number];
type Notes = NonNullable<Evidence["applicability"]>;
const prior = { superseded: "An earlier analysis of this trial, cited only to show what changed with follow-up." };
const interim = { immature: "Follow-up was incomplete at this analysis." };
const exploratory = { analysis: "This analysis was exploratory or performed after the fact." };
const subgroup = { subgroup: "Prespecification of this subgroup is not established by the cited result." };
const imprecise = { imprecise: "The confidence interval includes both benefit and harm." };
const confounded = { confounded: "Treatment was observed in clinical practice and may reflect baseline risk." };
const line = (result: string, ...notes: Notes[]) => ({ result, applicability: Object.assign({}, ...notes) as Notes });

export const wave26UnboundBackfill: Record<string, SliceAddition> = {};

function reports(name: string, ...sources: (readonly ResultBindingInput[])[]) {
  const slice: SliceAddition = { claims: [], bindings: [], cohorts: [], defeaters: [] };
  wave26UnboundBackfill[name] = slice;
  const bindings = new Map(sources.flat().map(b => [b.result, b]));
  function lookup(id: string) {
    const b = bindings.get(id);
    if (!b) throw new Error(`Missing ${name} binding for ${id}`);
    return b;
  }
  function bind(result: string, details: Binding) {
    const binding = { ...details, result };
    slice.bindings.push(binding);
    bindings.set(result, binding);
  }
  function like(result: string, endpoint: Endpoint): Binding {
    return { ...lookup(result), endpoint };
  }
  function report(kind: ClaimInput["kind"], inference: Evidence["inference"],
    sources: [string | ReturnType<typeof line>, ...(string | ReturnType<typeof line>)[]],
    statement: string, limit: string, noControl = inference === "single-arm") {
    const evidence = sources.map((source, index): Evidence => {
      const { result, applicability } = typeof source === "string" ? line(source) : source;
      return {
        result, applicability, direction: "supports", inference,
        ...(index ? { overlapNote: applicability.superseded
          ? "Earlier follow-up of the same trial. Count the participants only once."
          : "A companion estimate from the same study, without independent replication." } : {}),
      };
    });
    const result = evidence[0].result!;
    const { population, endpoint, intervention, comparator, regimen, assay } = lookup(result);
    if (Array.isArray(population)) throw new Error(`Specify the population branch for ${result}`);
    const id = "followup-" + result;
    slice.claims.push({
      id, kind, statement, situation: population, outcome: { endpoint },
      intervention, comparator, regimen, assay, evidence,
    });
    slice.defeaters.push({
      id: id + (noControl ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
      kind: "undercutting", status: noControl ? "open" : "residual", statement: limit,
    });
  }
  return { report, bind, like };
}

const ae = "adverse-event";
const stop = "treatment-discontinuation";
const distant = "distant-disease-free-survival";
const post: Situation = { cancer: "breast-cancer", phase: ["post-neoadjuvant"] };
const neo: Situation = { cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["neoadjuvant"] };
const residual: Situation = {
  ...post, receptorStatus: ["triple-negative"], pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"],
};
const rt = { kind: "radiotherapy", id: "postoperative-breast-radiotherapy" } as const;
const marker = (population: Situation, endpoint: Endpoint, regimen: string): Binding => ({ population, endpoint, regimen });
const capecitabineArm: Binding = {
  population: { cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["post-neoadjuvant", "adjuvant-after-primary-surgery"] },
  intervention: ["capecitabine"], comparatorKind: "none", regimen: "Metronomic capecitabine", endpoint: ae,
};
const radioParp = (endpoint: Endpoint): Binding => ({
  population: { ...post, receptorStatus: ["triple-negative"] }, intervention: ["olaparib", { kind: "radiotherapy", id: "breast-or-chest-wall-radiotherapy" }],
  comparatorKind: "none", endpoint, regimen: "Olaparib with radiotherapy for residual or unresectable disease",
});
const concurrent = (endpoint: Endpoint): Binding => ({
  population: residual, intervention: ["capecitabine", rt], comparatorKind: "none", endpoint, regimen: "Concurrent capecitabine and radiotherapy",
});
const intismeran: Binding = {
  population: { cancer: "melanoma", melanomaPrimary: ["cutaneous"], clinicalStage: ["II", "III", "IV"], phase: ["adjuvant-after-primary-surgery"] },
  endpoint: ae, regimen: "Completely resected stage IIB to IV melanoma", intervention: ["intismeran-autogene", "pembrolizumab"],
  comparator: ["pembrolizumab"], comparatorKind: "placebo",
};

{
  const { report } = reports("breast-survivorship", survivorship);
  report("rate", "rate-description",
    ["bsurv-palli-10y", line("bsurv-del-turco-5y", prior)],
    "After breast surgery, mortality with intensive versus standard surveillance was 18.6% versus 19.5% at five years, with a ten-year risk ratio of 1.05.",
    "The ten-year interval includes both lower and higher mortality. The intensive schedule used chest radiographs and bone scans.");
  report("rate", "rate-description",
    ["bsurv-poems-pregnancy", line("bsurv-poems-pregnancy-first", prior)],
    "In POEMS, pregnancy was initially reported in 21% with goserelin plus chemotherapy and 11% with chemotherapy alone, with five-year cumulative estimates of 23.1% and 12.2%.",
    "A cumulative estimate accounts for time observed. The original percentages were among evaluable participants.");
  report("effect", "randomized-comparison",
    [line("bsurv-poems-dfs", imprecise), line("bsurv-poems-dfs-first", prior)],
    "In POEMS, the disease-free survival hazard ratio with goserelin added to chemotherapy was initially 0.49 and later 0.55.",
    "The later confidence interval crossed one. This trial addressed ovarian protection in hormone receptor-negative disease.");
  report("rate", "rate-description",
    ["bsurv-poems-os", line("bsurv-poems-os-first", prior), "bsurv-poems-os-5y"],
    "In POEMS, overall survival with goserelin plus chemotherapy versus chemotherapy alone was 92% versus 82% at four years and 91.7% versus 83.1% at five years.",
    "The later hazard ratio of 0.45 had a confidence interval extending to 1.04. A survival advantage remains uncertain.");
  report("rate", "rate-description",
    [line("bsurv-promise-pregnancy", exploratory), line("bsurv-promise-pregnancy-first", prior, exploratory)],
    "In PROMISE-GIM6, the ovarian suppression and control groups reported eight and three pregnancies initially and nine and four with longer follow-up.",
    "The small numbers leave considerable uncertainty about the difference in pregnancy rates.");
  report("effect", "randomized-comparison",
    [line("bsurv-promise-dfs", exploratory, imprecise), line("bsurv-promise-dfs-first", prior, exploratory, imprecise)],
    "In PROMISE-GIM6, the disease-free survival hazard ratio with ovarian suppression during chemotherapy was 1.17 initially and 1.16 at longer follow-up.",
    "Both confidence intervals span one. This leaves uncertainty about benefit and harm.");
  report("rate", "rate-description",
    ["bsurv-soft-dfs", line("bsurv-soft-dfs-first", prior)],
    "In SOFT, disease-free survival with tamoxifen plus ovarian suppression versus tamoxifen alone was 83.2% versus 78.9% at eight years and 76.1% versus 71.9% at twelve years.",
    "These are estimates at different times in the same premenopausal population.");
  report("effect", "randomized-comparison",
    ["bsurv-combined-dfs", line("bsurv-combined-dfs-first", prior)],
    "With ovarian suppression in both groups, the disease-free survival hazard ratio for exemestane versus tamoxifen was 0.77 at the eight-year analysis and 0.79 at the twelve-year analysis.",
    "Disease-free survival counts more than deaths. The overall survival analysis addresses a different question.");
  report("rate", "rate-description",
    ["bsurv-combined-os", line("bsurv-combined-os-first", prior)],
    "With ovarian suppression, overall survival on exemestane versus tamoxifen was 93.4% versus 93.3% at eight years and 90.1% versus 89.1% at twelve years.",
    "Both intervals for the hazard ratio for death include one. These data cannot establish equivalent survival.");
  report("rate", "observational-comparison",
    ["bsurv-positive-5y", line("bsurv-positive-3y", prior)],
    "Breast cancer events after pausing endocrine therapy to attempt pregnancy were estimated at 8.9% versus 9.2% in external controls at three years and 12.3% versus 13.2% at five years.",
    "There was no randomised control arm. The external cohort may differ in factors related to pregnancy and recurrence.", true);
}

{
  const { report, bind } = reports("breast-radiotherapy", radiation);
  report("rate", "rate-description",
    ["brt-fast-10y", line("brt-fast-5y", prior)],
    "In FAST-Forward, same-breast recurrence after 40 Gy was estimated at 2.1% at five years and 3.6% at ten years, compared with 2.1% at ten years after 26 Gy.",
    "The two identical percentages refer to different schedules and follow-up times. Only estimates at the same time can compare schedules.");
  bind("xie-bcsm-hr-ttr-under-8wk", { population: post, intervention: [rt], comparator: [rt], comparatorKind: "active", endpoint: "breast-cancer-mortality", regimen: "Time to radiotherapy under eight weeks versus eight to sixteen weeks" });
  report("prognosis", "prognostic-association",
    ["xie-bcsm-hr-ttr-under-8wk"],
    "In a postoperative radiotherapy cohort, time to radiotherapy under eight weeks versus eight to 16 weeks was associated with greater breast cancer mortality (adjusted hazard ratio 2.59).",
    "Treatment timing was observational. The abstract leaves the starting point of the interval unclear, so this cannot define a safe waiting time.");
  bind("chen-dm-hr-sri-over-210d-vs-under-180d", { population: { cancer: "breast-cancer", clinicalStage: ["II", "III"], phase: ["adjuvant-after-primary-surgery"] }, intervention: [rt], comparator: [rt], comparatorKind: "active", endpoint: "distant-metastasis", regimen: "Surgery to radiotherapy over 210 days versus under 180 days" });
  report("prognosis", "prognostic-association",
    [line("chen-dm-hr-sri-over-210d-vs-under-180d", exploratory)],
    "After mastectomy and adjuvant chemotherapy, an interval to radiotherapy over 210 days versus under 180 days was associated with more distant metastases (hazard ratio 2.65).",
    "The interval was analysed after the fact and was not randomly assigned. Treatment timing may reflect underlying risk.");
  bind("ebctcg-2005-bcm-15y-lr-diff-over-10pct", { population: { cancer: "breast-cancer" }, intervention: [{ kind: "strategy", id: "more-extensive-local-treatment" }], comparator: [{ kind: "strategy", id: "less-extensive-local-treatment" }], comparatorKind: "active", endpoint: "breast-cancer-mortality" });
  report("rate", "systematic-review",
    [line("ebctcg-2005-bcm-15y-lr-diff-over-10pct", subgroup)],
    "In older local treatment trials with a difference in five-year local recurrence exceeding 10%, fifteen-year breast cancer mortality was 44.6% with more extensive local treatment versus 49.5% in controls.",
    "Comparisons were selected by the observed local recurrence difference and included surgery and radiation. This is not an estimate for any individual procedure.");
}

{
  const { report } = reports("rectal-neoadjuvant", rectal);
  report("rate", "rate-description",
    ["opra-tme-free-5y", line("opra-tme-free-3y", prior)],
    "In OPRA, survival without total mesorectal excision after induction versus consolidation chemotherapy was 41% versus 53% at three years and 39% versus 54% at five years.",
    "Avoiding surgery is an organ preservation outcome. It does not establish a difference in overall survival.");
  report("rate", "single-arm",
    ["cercek-ccr-2025", line("cercek-ccr-2022", prior)],
    "In the rectal cancer cohort receiving dostarlimab, all 12 initial treatment completers and all 49 completers in the expanded report had a clinical complete response.",
    "There was no control arm. The denominator is people completing treatment, and clinical response alone cannot establish durable cure.");
}

{
  const { report } = reports("testicular-gct", testicular);
  report("rate", "rate-description",
    ["tgct-getug13-pfs-5y-hr", line("tgct-getug13-pfs-hr", prior), line("tgct-getug13-pfs-3y", prior), "tgct-getug13-pfs-5y"],
    "With an unfavourable tumour marker decline, progression-free survival on dose-dense treatment versus BEP was 59% versus 48% at three years and 58.9% versus 46.7% at five years.",
    "Only the unfavourable marker group entered this comparison. The earlier hazard ratio interval reached one.");
}

{
  const { report } = reports("ovarian-recurrent", recurrent);
  report("rate", "rate-description",
    ["ovrec-rosella-os-final-hr", line("ovrec-rosella-os-interim-hr", prior, interim), line("ovrec-rosella-os-interim-median", prior, interim), "ovrec-rosella-os-final-median"],
    "In ROSELLA, median overall survival with relacorilant plus nab-paclitaxel versus nab-paclitaxel alone was 15.97 versus 11.50 months at interim analysis and 16.0 versus 11.9 months at final analysis.",
    "The interim and final hazard ratios of 0.69 and 0.65 come from overlapping follow-up of the same randomised population.");
}

{
  const { report } = reports("mpn-treatment", mpn);
  report("rate", "rate-description",
    ["mpn-comfort1-os-5y", line("mpn-comfort1-os-primary", prior)],
    "In COMFORT-I, initial deaths numbered thirteen on ruxolitinib and twenty-four on placebo, and at longer follow-up median survival remained unreached with ruxolitinib versus 200 weeks with placebo.",
    "Placebo recipients could cross over to ruxolitinib. The later survival estimates describe groups as assigned.");
  report("rate", "rate-description",
    ["mpn-comfort1-svr-durability-48w"],
    "Among ruxolitinib recipients with a spleen response in COMFORT-I, 67% maintained it for at least 48 weeks.",
    "There is no control group for this responder-only estimate. It excludes patients who did not respond.", true);
}

{
  const { report } = reports("hr-positive-cdk46", cdk);
  report("effect", "randomized-comparison",
    [line("pallas-idfs-hr-itt-2026", imprecise), line("pallas-idfs-hr-itt-2021", prior, interim, imprecise), line("pallas-idfs-hr-itt-2022", prior, imprecise)],
    "In PALLAS, the invasive disease-free survival hazard ratio for adding palbociclib to endocrine therapy was 0.93 at interim analysis, 0.96 at the protocol analysis and 0.88 at extended follow-up.",
    "Each interval includes one. The successive analyses reuse the same randomised groups.");
  report("rate", "rate-description",
    ["monarche-os-hr-itt-2026", line("tbg-monarche-deaths", prior, interim), line("monarche-os-hr-itt-2023", prior, interim), line("monarche-os-hr-itt-2024", prior, interim), "monarche-os-7y-itt-2026"],
    "In monarchE, deaths initially occurred in 1.4% with added abemaciclib and 1.3% with endocrine therapy alone, while seven-year overall survival was estimated at 86.8% and 85.0%.",
    "The early death proportions were immature. The successive hazard ratios of 0.929, 0.903 and 0.842 reflect accumulating follow-up.");
  report("effect", "randomized-comparison",
    ["natalee-idfs-hr-itt-6y", line("natalee-idfs-hr-itt-2023-interim", prior, interim), line("natalee-idfs-hr-itt-final", prior)],
    "In NATALEE, the invasive disease-free survival hazard ratio with added ribociclib was 0.75 at interim analysis, 0.749 at the protocol analysis and 0.741 in the six-year report.",
    "The extended analysis reports a nominal test. These successive estimates cannot be pooled as independent trials.");
  report("effect", "randomized-subgroup",
    [line("penelope-b-idfs-hr-premenopausal", subgroup, imprecise)],
    "Among premenopausal participants in PENELOPE-B, palbociclib versus placebo gave an invasive disease-free survival hazard ratio of 0.95 (95% CI 0.69 to 1.30).",
    "The subgroup interval includes benefit and harm. It cannot establish that menopausal status changes treatment effect.");
  report("safety", "rate-description",
    ["monarche-abemaciclib-ae-discontinuation-2020"],
    "In the initial monarchE report, 16.6% stopped abemaciclib because of adverse events, including 306 who stayed on endocrine therapy.",
    "Stopping abemaciclib and stopping all treatment are different outcomes.", true);
  report("safety", "rate-description",
    ["monarche-neutropenia-grade3-4-2023"],
    "In monarchE, grade 3 or 4 neutropenia occurred in 19.6% with abemaciclib plus endocrine therapy and 0.9% with endocrine therapy alone.",
    "These safety rates describe participants who received treatment and concern neutropenia specifically.");
}

{
  const { report, bind, like } = reports("tnbc-residual", tnbc, perioperativeBindings, ingestionBackfill["tnbc-residual"].bindings);
  report("safety", "rate-description",
    ["brightness-grade34-neutropenia"],
    "Across the BrighTNess safety population, 352 of 628 patients had grade 3 or 4 neutropenia.",
    "The report pools study arms, so the rate cannot be attributed to carboplatin or veliparib separately.");
  report("safety", "rate-description",
    ["geparnuevo-thyroid-irae-any-grade-2019"],
    "GeparNuevo reported thyroid dysfunction of any grade in 47%, without specifying the treatment arm in the abstract.",
    "The abstract does not break this figure down by severity or provide a separate control rate.", true);
  report("effect", "randomized-subgroup",
    ["geparnuevo-pcr-window-interaction-2019"],
    "GeparNuevo reported an interaction between the pre-chemotherapy window and durvalumab for pathological complete response (P = 0.048).",
    "The window comparison cannot establish that adding a lead-in improves survival.");
  report("effect", "randomized-subgroup",
    [line("geparnuevo-idfs-nodal-interaction-2026", exploratory)],
    "GeparNuevo reported an exploratory interaction between baseline nodal involvement and durvalumab for invasive disease-free survival (P = 0.045).",
    "The signal is exploratory and does not validate nodal status as a treatment selection rule.");
  report("safety", "rate-description",
    ["kn522-asia-trae-discontinuation"],
    "In the Asian subgroup of KEYNOTE-522, treatment-related events led to stopping at least one study treatment in 14.0% with pembrolizumab and 8.9% with placebo.",
    "Both groups received chemotherapy. The counts do not specify which component was stopped.");
  report("safety", "rate-description",
    ["geicam-ciboma-grade3plus-ae"],
    "In GEICAM/CIBOMA, grade 3 or higher adverse events occurred in 40.6% on capecitabine and 15.5% under observation.",
    "These rates come from the safety population, which included patients treated before or after surgery.");
  report("safety", "rate-description",
    ["geicam-ciboma-hand-foot-grade3"],
    "In GEICAM/CIBOMA, 82 of 436 patients taking capecitabine had grade 3 hand-foot syndrome.",
    "This count concerns just the treated group and cannot give the excess risk over observation.", true);
  report("rate", "rate-description",
    ["oxel-idfs-2y-itt"],
    "In OXEL, estimated two-year invasive disease-free survival was 91% on nivolumab plus capecitabine, 47% on nivolumab and 53% on capecitabine.",
    "Only 15 patients were assigned to each arm. The reported difference did not reach statistical significance.");
  report("safety", "single-arm",
    ["neopact-grade3-immune-adverse-events"],
    "In NeoPACT, four patients (3.5%) had immune-related adverse events of grade 3 or higher.",
    "Without a control group this series cannot compare the risk with another chemotherapy backbone.");
  report("effect", "observational-comparison",
    [line("oner-ankara-dfs-hr-capecitabine", confounded)],
    "In the Ankara cohort with node-positive residual triple-negative disease, capecitabine receipt was associated with a disease-free survival hazard ratio of 0.42 (95% CI 0.19 to 0.95).",
    "Treatment was selected in clinical care. Differences in prognosis could influence who received capecitabine.");
  bind("breastimmune-03-grade3-trae-safety", like("breastimmune-03-grade3-irae-safety", "adverse-event"));
  report("safety", "rate-description",
    ["breastimmune-03-grade3-trae-safety"],
    "In BREASTIMMUNE-03, 49% receiving nivolumab plus ipilimumab and 44% receiving capecitabine had treatment-related adverse events of grade 3 or higher.",
    "This includes all treatment-related events. Immune-related events form a separate category.");
  bind("breastimmune-03-ae-discontinuation-safety", like("breastimmune-03-grade3-irae-safety", "treatment-discontinuation"));
  report("safety", "rate-description",
    ["breastimmune-03-ae-discontinuation-safety"],
    "In BREASTIMMUNE (residual triple-negative breast cancer without prior immunotherapy), adverse events led to permanent treatment discontinuation in 17 of 45 patients (38%) on nivolumab plus ipilimumab versus 7 of 50 (14%) on capecitabine.",
    "The trial studied residual disease after chemotherapy without prior immunotherapy.");
  bind("breastimmune-03-related-sae-safety", like("breastimmune-03-grade3-irae-safety", "adverse-event"));
  report("safety", "rate-description",
    ["breastimmune-03-related-sae-safety"],
    "In BREASTIMMUNE-03, treatment-related serious adverse events occurred in 29% on nivolumab plus ipilimumab and 6% on capecitabine.",
    "Seriousness and toxicity grade are different classifications. These counts can overlap with the high-grade events.");
  bind("breastimmune-03-myocarditis-safety", like("breastimmune-03-grade3-irae-safety", "adverse-event"));
  report("safety", "rate-description",
    ["breastimmune-03-myocarditis-safety"],
    "The BREASTIMMUNE-03 monitoring committee recommended stopping the study early after myocarditis in 5 patients on nivolumab plus ipilimumab and 1 on capecitabine.",
    "With few cases in either arm the magnitude of the difference remains uncertain.");
  bind("breastimmune-03-deaths-itt", like("breastimmune-03-os-hr-itt", "overall-survival"));
  report("rate", "rate-description",
    ["breastimmune-03-deaths-itt", "breastimmune-03-os-hr-itt"],
    "BREASTIMMUNE-03 reported 11 deaths on nivolumab plus ipilimumab and 13 on capecitabine, with a hazard ratio for death of 0.98 (95% CI 0.44 to 2.20).",
    "The wide interval includes substantial benefit and harm. The deaths were attributed to cancer progression.");
  bind("keynote-522-trae-grade3-all-phases-2020", like("keynote-522-efs-hr-itt-2022", "adverse-event"));
  report("safety", "rate-description",
    ["keynote-522-trae-grade3-all-phases-2020"],
    "Across treatment phases of KEYNOTE-522, grade 3 or higher treatment-related adverse events occurred in 78% with pembrolizumab and 73% with placebo, both with chemotherapy.",
    "These rates combine phases and cannot isolate the contribution of treatment after surgery.");
  bind("olympia-ae-discontinuation-safety-2022", like("olympia-ae-discontinuation-safety-2021", "treatment-discontinuation"));
  report("safety", "rate-description",
    ["olympia-ae-discontinuation-safety-2022", "olympia-ae-discontinuation-safety-2021"],
    "In OlympiA, adverse events led to permanent discontinuation in 9.9% on olaparib versus 4.2% on placebo initially and 10.8% versus 4.6% in the update.",
    "The update covers the same safety cohort. Adding the counts would double-count earlier discontinuations.");
  bind("olympia-mds-aml-safety-2026", like("olympia-ae-discontinuation-safety-2021", "adverse-event"));
  report("safety", "rate-description",
    ["olympia-mds-aml-safety-2026"],
    "In the OlympiA safety population, myelodysplastic syndrome or acute myeloid leukaemia occurred in 4 of 911 on olaparib and 6 of 904 on placebo.",
    "These events were rare. The small numbers leave substantial uncertainty about differences in risk.");
  bind("olympia-grade3-anemia-safety-2021", like("olympia-ae-discontinuation-safety-2021", "adverse-event"));
  report("safety", "rate-description",
    ["olympia-grade3-anemia-safety-2021"],
    "In OlympiA, 8.7% of olaparib recipients had anaemia of grade 3 or higher.",
    "The report gives a threshold for events on placebo. It does not establish a zero rate of severe anaemia on placebo.", true);
  bind("sysucc-001-hand-foot-grade3", capecitabineArm);
  report("safety", "rate-description",
    ["sysucc-001-hand-foot-grade3"],
    "In SYSUCC-001, 17 of 221 patients assigned to capecitabine had grade 3 hand-foot syndrome.",
    "The treated-arm frequency does not quantify excess risk compared with observation.", true);
  bind("sysucc-001-discontinuation-toxicity", { ...capecitabineArm, endpoint: "treatment-discontinuation" });
  report("safety", "rate-description",
    ["sysucc-001-discontinuation-toxicity"],
    "In SYSUCC-001, 9 of 221 patients assigned to capecitabine stopped early because of hand-foot syndrome.",
    "Other early stops included withdrawal and recurrence. Counting all interruptions as toxicity would overstate this risk.", true);
  bind("ea1131-grade3-4-toxicity", { population: residual, intervention: ["carboplatin", "cisplatin"], comparator: ["capecitabine"], comparatorKind: "active", endpoint: ae, regimen: "Carboplatin or cisplatin versus capecitabine" });
  report("safety", "rate-description",
    ["ea1131-grade3-4-toxicity"],
    "In EA1131, grade 3 or 4 toxicity occurred in 26% with platinum and 15% with capecitabine, with no grade 5 toxicity observed.",
    "The denominator includes patients who started therapy and supplied adverse event data. The platinum group allowed either platinum drug.");
  bind("oxel-trae-discontinuation-combination", { population: residual, intervention: ["nivolumab", "capecitabine"], comparatorKind: "none", endpoint: stop });
  report("safety", "rate-description",
    ["oxel-trae-discontinuation-combination"],
    "In OXEL, one of 15 patients receiving nivolumab plus capecitabine stopped treatment because of a drug-related adverse event.",
    "This is a count in the combination arm. It cannot estimate the difference from either single agent.", true);
  bind("radioparp-efs-3y", radioParp("event-free-survival"));
  report("rate", "single-arm",
    ["radioparp-efs-3y"],
    "In RADIOPARP, estimated three-year event-free survival with olaparib and radiotherapy was 65% (95% CI 48% to 88%).",
    "This small dose-escalation study had no control arm and included both resected and unresectable disease.");
  bind("radioparp-acute-grade-3-4-lymphopenia", radioParp(ae));
  report("safety", "single-arm",
    ["radioparp-acute-grade-3-4-lymphopenia"],
    "In RADIOPARP, 11 patients (45.8%) developed acute grade 3 or 4 lymphopenia during combined treatment.",
    "There was no radiotherapy-only control arm. This count cannot establish the excess risk from olaparib.");
  bind("s1706-grade-3-acute-chest-wall-ae", like("s1706-grade-3-radiation-dermatitis", "adverse-event"));
  report("safety", "rate-description",
    ["s1706-grade-3-acute-chest-wall-ae"],
    "In inflammatory breast cancer, acute grade 3 chest-region events occurred in 24.7% with olaparib plus radiotherapy and 6.8% with radiotherapy alone.",
    "The chest-region category includes more than radiation dermatitis. The trial included multiple receptor subtypes.");
  bind("s1706-grade-2-plus-gi-ae", like("s1706-grade-3-radiation-dermatitis", "adverse-event"));
  report("safety", "rate-description",
    ["s1706-grade-2-plus-gi-ae"],
    "During radiotherapy for inflammatory breast cancer, grade 2 or higher gastrointestinal events occurred in 17.8% with olaparib and 0% without it.",
    "The trial counted events during treatment. It cannot rule out later gastrointestinal toxicity.");
  bind("s1706-new-grade-3-ae-6m-after-rt-olaparib", like("s1706-grade-3-radiation-dermatitis", "adverse-event"));
  report("safety", "rate-description",
    ["s1706-new-grade-3-ae-6m-after-rt-olaparib"],
    "Extending surveillance through six months after radiotherapy identified three new grade 3 events in the olaparib group.",
    "This sensitivity analysis used a longer window than the acute toxicity comparison.", true);
  bind("trod-0624-capecitabine-discontinuation", concurrent(stop));
  report("safety", "observational-rate",
    ["trod-0624-capecitabine-discontinuation"],
    "In the Turkish TROD cohort of 95 patients receiving concurrent capecitabine with radiotherapy for residual triple-negative breast cancer, two stopped capecitabine: one for hand-foot syndrome and one for grade 3 neutropenia.",
    "This observational series lacked a sequential treatment control group. Dose reductions and radiation interruptions were recorded separately.", true);
  bind("trod-0624-hematologic-toxicity-any-grade", concurrent(ae));
  report("safety", "observational-rate",
    ["trod-0624-hematologic-toxicity-any-grade"],
    "In the Turkish TROD cohort of concurrent capecitabine and radiotherapy for residual triple-negative breast cancer, 25 of 95 patients had haematological toxicity of any grade.",
    "There was no control group. This count includes mild abnormalities and cannot be read as a severe toxicity rate.", true);
  bind("care-capecitabine-discontinuation-toxicity", { population: residual, intervention: ["capecitabine"], comparatorKind: "none", endpoint: stop });
  report("safety", "observational-rate",
    ["care-capecitabine-discontinuation-toxicity"],
    "In CaRe (real-world residual triple-negative breast cancer after neoadjuvant chemotherapy), 28 of 270 patients (10.4%) stopped adjuvant capecitabine because of toxicity.",
    "This cohort includes only capecitabine recipients and has no untreated control group.", true);
  bind("neo-real-pcr-surgery", { population: neo, intervention: ["pembrolizumab"], comparatorKind: "none", endpoint: "pathologic-complete-response", regimen: "Pembrolizumab with chemotherapy" });
  report("rate", "observational-rate",
    ["neo-real-pcr-surgery"],
    "In Neo-Real, 62.9% of the 692 patients who underwent surgery after pembrolizumab and chemotherapy had a pathological complete response.",
    "This surgical series has no control group and excludes patients who did not reach surgery.", true);
  bind("hamy-dfs-hr-post-nac-lvi-all-subtypes", marker(post, "disease-free-survival", "Lymphovascular invasion present versus absent at surgery"));
  report("prognosis", "prognostic-association",
    ["hamy-dfs-hr-post-nac-lvi-all-subtypes"],
    "In a breast cancer cohort spanning subtypes, lymphovascular invasion after neoadjuvant chemotherapy was associated with poorer disease-free survival (hazard ratio 2.54).",
    "This association spans receptor subtypes and includes patients with a complete response. It cannot identify a treatment benefit.");
  bind("gabani-lrr-hr-lvsi-tnbc-residual", marker(residual, "locoregional-recurrence", "Lymphovascular invasion present versus absent after chemotherapy"));
  report("prognosis", "prognostic-association",
    ["gabani-lrr-hr-lvsi-tnbc-residual"],
    "In the Gabani et al. single-centre cohort of residual triple-negative breast cancer treated with surgery and radiotherapy, lymphovascular invasion was associated with locoregional recurrence (adjusted hazard ratio 3.92).",
    "This single-centre association cannot establish how much radiotherapy changes recurrence risk.");
  bind("wong-dfs-5y-by-residual-nodal-burden-dfbwcc", marker(post, "disease-free-survival", "Isolated tumour cells or micrometastases versus clear nodes"));
  report("prognosis", "prognostic-association",
    ["wong-dfs-5y-by-residual-nodal-burden-dfbwcc"],
    "After neoadjuvant chemotherapy, five-year disease-free survival was 73.5% with isolated tumour cells, 74.7% with nodal micrometastases and 88.4% with no residual nodal disease.",
    "These estimates come from one centre across breast cancer subtypes. Nodal findings were observed at surgery.");
  bind("laws-rfs-hr-scattered-residual-all-subtypes", marker(post, "recurrence-free-survival", "Scattered residual tumour versus concentric response"));
  report("prognosis", "prognostic-association",
    ["laws-rfs-hr-scattered-residual-all-subtypes"],
    "On central review after neoadjuvant chemotherapy, scattered residual tumour versus a concentric response was associated with worse recurrence-free survival (hazard ratio 2.0).",
    "The report includes all breast cancer subtypes and gives no separate triple-negative estimate.");
  bind("care-dfs-hr-residual-node-positive-adjusted", { ...marker(residual, "disease-free-survival", "Positive versus negative nodes after chemotherapy"), intervention: ["capecitabine"] });
  report("prognosis", "prognostic-association",
    ["care-dfs-hr-residual-node-positive-adjusted"],
    "Among capecitabine recipients in CaRe, residual positive versus negative nodes were associated with poorer disease-free survival (adjusted hazard ratio 3.38).",
    "All participants received capecitabine. There was no untreated control group to assess benefit by nodal status.", true);
  const preSurgery = marker(residual, "recurrence-free-survival", "Circulating tumour DNA undetectable versus detectable before surgery");
  bind("tricia-rfs-hr-t1-ctdna-negative", preSurgery);
  bind("tricia-rfs-median-by-t1-ctdna", preSurgery);
  report("prognosis", "prognostic-association",
    ["tricia-rfs-hr-t1-ctdna-negative", "tricia-rfs-median-by-t1-ctdna"],
    "In the TRICIA analysis, median relapse-free survival from surgery was 55.7 months with undetectable circulating tumour DNA before surgery and 19.5 months with detectable DNA (hazard ratio 0.052).",
    "Only patients with a sample after chemotherapy were compared. A negative test cannot exclude later relapse.");
  bind("b-59-drfi-hr-postsurgery-ctdna-univariable", marker({ ...post, receptorStatus: ["triple-negative"], clinicalStage: ["II", "III"] }, "distant-disease-free-survival", "Circulating tumour DNA detectable versus undetectable after surgery"));
  report("prognosis", "prognostic-association",
    ["b-59-drfi-hr-postsurgery-ctdna-univariable"],
    "In the GeparDouze postoperative blood substudy (early triple-negative breast cancer), detectable circulating tumour DNA after surgery was associated with distant recurrence (unadjusted hazard ratio 30.3, 95% CI 10.4 to 88.7).",
    "Only nine patients tested positive. The endpoint also counts breast cancer deaths and the analysis allows for delayed entry at blood collection.");
  bind("mirinae-early-recurrence-6m-translational", { population: { ...residual, neoadjuvantImmunotherapy: ["not-given"] }, intervention: ["capecitabine"], endpoint: "recurrence-free-survival", regimen: "Capecitabine with or without atezolizumab, pooled" });
  report("rate", "rate-description",
    [line("mirinae-early-recurrence-6m-translational", exploratory)],
    "In the MIRINAE translational cohort, 19 of 305 patients had a recurrence within six months of surgery.",
    "Pooling the arms leaves no control group for this estimate. It cannot isolate the effect of atezolizumab.", true);
  bind("kim-smc-ddfs-3y-capecitabine-vs-none", { population: residual, intervention: ["capecitabine"], comparatorKind: "observation", endpoint: distant });
  report("effect", "observational-comparison",
    [line("kim-smc-ddfs-3y-capecitabine-vs-none", confounded)],
    "In a Korean cohort with residual triple-negative disease, three-year distant disease-free survival was 86.3% after capecitabine and 74.4% without adjuvant treatment.",
    "Treatment selection and different baseline risks can explain part of this single-centre association.");
  bind("geicam-ciboma-dfs-interaction-basal-status", like("geicam-ciboma-dfs-hr-itt", "disease-free-survival"));
  report("effect", "randomized-subgroup",
    ["geicam-ciboma-dfs-interaction-basal-status"],
    "In GEICAM/CIBOMA, the adjusted interaction test for capecitabine and basal status did not establish a difference in disease-free survival effects (P = 0.0694).",
    "The nonbasal subgroup estimate alone cannot establish that treatment effects differ between subgroups.");
  const til: Binding = {
    population: { cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["post-neoadjuvant", "adjuvant-after-primary-surgery"] },
    endpoint: distant, intervention: ["avelumab"], comparatorKind: "observation", assay: "Baseline stromal tumour-infiltrating lymphocytes (high at 30% or more)",
  };
  bind("a-brave-ddfs-hr-high-baseline-til-both-strata", til);
  bind("a-brave-ddfs-hr-low-baseline-til-both-strata", til);
  report("effect", "randomized-subgroup",
    [line("a-brave-ddfs-hr-high-baseline-til-both-strata", exploratory), line("a-brave-ddfs-hr-low-baseline-til-both-strata", exploratory, imprecise)],
    "Across both A-BRAVE strata, distant disease-free survival hazard ratios with avelumab were 0.31 with high and 0.89 with low baseline stromal lymphocytes (adjusted interaction P = 0.065).",
    "The subgroup hazard ratios were unadjusted. This exploratory analysis does not establish that baseline lymphocytes predict benefit.");
  bind("olympia-os-4y-itt-2022", like("olympia-os-hr-itt-2022", "overall-survival"));
  bind("olympia-os-6y-itt-2026", like("olympia-os-hr-itt-2022", "overall-survival"));
  report("rate", "rate-description",
    [line("olympia-os-hr-itt-2026", interim), line("olympia-os-hr-itt-2021", prior, interim), line("olympia-os-hr-itt-2022", prior, interim), line("olympia-os-4y-itt-2022", interim), line("olympia-os-6y-itt-2026", interim)],
    "In OlympiA, estimated survival with olaparib versus placebo was 89.8% versus 86.4% at four years and 87.5% versus 83.2% at six years.",
    "The first interim test missed its boundary. The second met its threshold despite the same hazard ratio of 0.68.");
}

{
  const { report, bind } = reports("metastatic-tnbc");
  bind("sequential-adc-rwpfs2-median", { population: { cancer: "breast-cancer", phase: ["metastatic-later-line"] }, intervention: ["trastuzumab-deruxtecan"], comparator: ["sacituzumab-govitecan"], comparatorKind: "active", endpoint: "progression-free-survival", regimen: "Second antibody-drug conjugate after exposure to the other" });
  report("rate", "observational-comparison",
    ["sequential-adc-rwpfs2-median"],
    "Among patients who received both antibody-drug conjugates, median real-world progression-free survival on the second was 3.50 months for trastuzumab deruxtecan after sacituzumab govitecan and 2.83 months in reverse order.",
    "This single-centre cohort mixed receptor subtypes and selected patients able to receive both drugs. It cannot determine the better sequence.");
}

{
  const { report, bind, like } = reports("melanoma-io", melanoma, ingestionBackfillWave9HemeGynae["melanoma-io"].bindings);
  bind("interpath-001-ae-grade-3-plus", intismeran);
  report("safety", "rate-description",
    ["interpath-001-ae-grade-3-plus"],
    "After melanoma resection, grade 3 or higher adverse events occurred in 23.6% assigned intismeran plus pembrolizumab and 20.3% assigned placebo plus pembrolizumab.",
    "The trial counted adverse events irrespective of whether intismeran had yet been administered.");
  bind("interpath-001-fatal-ae-intismeran", { ...intismeran, comparator: [], comparatorKind: "none" });
  report("safety", "rate-description",
    ["interpath-001-fatal-ae-intismeran"],
    "Eight patients assigned intismeran plus pembrolizumab died from adverse events, five before receiving intismeran.",
    "The count in this arm cannot be attributed to intismeran. It includes events before exposure.", true);
  bind("kn716-subgroup-consistency", like("kn716-rfs-hr-final", "recurrence-free-survival"));
  report("effect", "randomized-subgroup",
    [line("kn716-subgroup-consistency", exploratory)],
    "The KEYNOTE-716 authors described recurrence-free survival results as consistent across most prespecified subgroups, including both melanoma stages studied.",
    "This is a post hoc report of consistency. The cited statement gives no formal interaction test.");
  report("effect", "randomized-comparison",
    ["relativity-047-pfs-hr-5y", line("relativity-047-pfs-hr-2022", prior), line("relativity-047-pfs-hr-2023", prior), line("relativity-047-pfs-hr-3y", prior)],
    "In RELATIVITY-047, the progression-free survival hazard ratio for relatlimab plus nivolumab versus nivolumab was 0.75 at first report and 0.77 at the five-year analysis.",
    "The intermediate estimates of 0.78 and 0.79 come from the same trial. They do not add independent evidence.");
  report("effect", "randomized-comparison",
    ["kn716-rfs-hr-final", line("kn716-rfs-hr-ia1", prior, interim), line("kn716-rfs-hr-ia2", prior, interim), line("kn716-rfs-hr-ia3", prior, interim)],
    "In KEYNOTE-716, recurrence-free survival hazard ratios with pembrolizumab versus placebo were 0.65, 0.61, 0.64 and 0.62 across successive analyses.",
    "The early looks were interim. Repeated estimates do not establish separate benefits in each stage.");
}

{
  const { report, bind, like } = reports("cll-treatment", cll);
  bind("cll-cll14-mortality-2019", like("cll-cll14-os-6y-2024", "overall-survival"));
  report("rate", "rate-description",
    ["cll-cll14-mortality-2019", "cll-cll14-os-6y-2024"],
    "In CLL14, early mortality with venetoclax versus chlorambucil, each with obinutuzumab, was 9.3% versus 7.9%, and six-year survival was 78.7% versus 69.2%.",
    "Crude death percentages and survival at a fixed time have different denominators at risk. The later hazard ratio interval includes one.");
  bind("cll-elevate-tn-deaths-2020", like("cll-elevate-tn-os-72m-ao-2025", "overall-survival"));
  report("rate", "rate-description",
    ["cll-elevate-tn-deaths-2020", "cll-elevate-tn-os-72m-ao-2025"],
    "In ELEVATE-TN, deaths occurred in 4% with acalabrutinib plus obinutuzumab and 9% with chlorambucil plus obinutuzumab, with later 72-month survival estimates of 83.9% and 74.7%.",
    "The early death proportions are crude counts. The comparison here excludes the acalabrutinib monotherapy group.");
  bind("cll-glow-teae-free-pfs-2026", { ...like("cll-glow-pfs-hr-2023", "progression-free-survival"), regimen: "GLOW composite including grade 3 or 4 treatment-emergent events" });
  report("rate", "rate-description",
    [line("cll-glow-teae-free-pfs-2026", exploratory)],
    "In GLOW, median progression-free survival without grade 3 or 4 treatment-emergent events was 51.6 months on ibrutinib plus venetoclax and 30.2 months on chlorambucil plus obinutuzumab.",
    "This exploratory composite counts severe adverse events as well as progression. It cannot isolate either outcome.");
  report("rate", "rate-description",
    ["cll-glow-os-66m-2026", "cll-glow-deaths-2022", "cll-glow-deaths-2023"],
    "In GLOW, deaths on ibrutinib plus venetoclax versus chlorambucil plus obinutuzumab numbered 11 versus 12 initially and 15 versus 30 at update, with 66-month survival of 79% versus 60.8%.",
    "These are successive all-cause death counts. They cannot be added or attributed to treatment.");
}

{
  const { report, bind, like } = reports("dlbcl-treatment", dlbcl);
  bind("zuma7-ae-grade3plus-2022", like("zuma7-os-2y-interim-2022", "adverse-event"));
  report("safety", "rate-description",
    ["zuma7-ae-grade3plus-2022"],
    "In ZUMA-7, grade 3 or higher adverse events occurred in 91% of axi-cel recipients and 83% of those receiving standard care.",
    "The safety comparison describes treatment received. It does not count everyone randomised.");
  report("rate", "rate-description",
    ["zuma7-os-4y-itt-2023", line("zuma7-os-2y-interim-2022", prior, interim)],
    "In ZUMA-7, estimated survival with axi-cel versus standard care was 61% versus 52% at two years and 54.6% versus 46.0% at four years.",
    "The two-year figures were interim. Both landmarks describe the same randomised comparison.");
  report("effect", "randomized-comparison",
    ["transform-efs-hr-3y-2025", line("transform-efs-hr-interim-2022", prior, interim), line("transform-efs-hr-primary-2023", prior)],
    "In TRANSFORM, the event-free survival hazard ratio with liso-cel versus standard care was 0.35 at interim analysis, 0.356 at primary analysis and 0.375 at longer follow-up.",
    "These successive reports track the same randomised strategies. Event-free survival includes events other than death.");
}

{
  const { report } = reports("all-treatment", all);
  report("safety", "rate-description",
    ["all-inovate-vod", line("all-inovate-vod-early", prior)],
    "In INO-VATE, veno-occlusive disease with inotuzumab versus standard therapy was reported in 11% versus 1% initially and 14.0% versus 2.1% at update.",
    "Both reports count the same safety population at different cuts. The count includes events of any grade.");
  report("safety", "rate-description",
    ["all-tower-grade3"],
    "In TOWER, grade 3 or higher adverse events were reported in 87% with blinatumomab and 92% with chemotherapy.",
    "This aggregate cannot distinguish adverse events from the disease itself from those caused by a specific treatment.");
  report("safety", "single-arm",
    ["all-eliana-grade34"],
    "In ELIANA, 73% of tisagenlecleucel recipients had grade 3 or 4 adverse events suspected to be related to treatment.",
    "There was no control group. The denominator includes patients who reached infusion.");
  report("rate", "single-arm",
    ["all-eliana-os-3y"],
    "In ELIANA, estimated three-year overall survival after tisagenlecleucel was 63% (95% CI 51% to 73%).",
    "There was no control arm. This estimate applies to infused patients at the three-year landmark.");
  report("rate", "single-arm",
    ["all-dalba-os", line("all-dalba-os-early", prior)],
    "In D-ALBA, overall survival was reported as 95% at a median follow-up of 18 months and 80.7% at a median follow-up of 53 months.",
    "The study had no control group. Median follow-up is different from a fixed survival landmark.");
  report("rate", "rate-description",
    ["all-a2820-os"],
    "In newly diagnosed Philadelphia chromosome-positive acute lymphoblastic leukaemia, reported overall survival was 90% with ponatinib plus blinatumomab and 85% with imatinib plus chemotherapy.",
    "The quoted result gives no time horizon or uncertainty interval. It cannot establish a survival advantage.");
  report("rate", "rate-description",
    ["all-inovate-os", line("all-inovate-os-early", prior)],
    "In INO-VATE, median survival with inotuzumab versus standard chemotherapy was 7.7 versus 6.7 months initially and 7.7 versus 6.2 months at update.",
    "The initial 97.5% interval for the hazard ratio included one. Later follow-up of the same participants narrowed that uncertainty.");
}

{
  const { report } = reports("indolent-mantle-lymphoma", lymphoma);
  report("rate", "single-arm",
    ["iml-zuma2-orr-primary"],
    "In the primary ZUMA-2 efficacy cohort, 93% of 60 patients had an objective response to brexucabtagene autoleucel.",
    "There was no control group. The primary efficacy cohort excludes patients outside that analysis set.");
  report("rate", "single-arm",
    ["iml-zuma2-os", line("iml-zuma2-os-initial", prior)],
    "In ZUMA-2, median overall survival after brexucabtagene autoleucel was estimated at 46.6 months and later at 46.5 months.",
    "With no control arm, serial estimates in treated patients cannot establish survival benefit.");
  report("rate", "single-arm",
    ["iml-bruin-orr-primary"],
    "In the BRUIN efficacy cohort previously treated with a covalent BTK inhibitor, 57.8% had an objective response to pirtobrutinib.",
    "There was no control group. The prior treatment restriction differs from the broader safety analysis.");
  report("safety", "single-arm",
    ["iml-bruin-discontinuation"],
    "In the mantle cell lymphoma safety cohort of BRUIN, 3% stopped pirtobrutinib because of treatment-related adverse events.",
    "There was no control arm. This safety cohort included patients with and without prior covalent BTK inhibition.");
  report("rate", "single-arm",
    ["iml-elara-cr", line("iml-elara-cr-interim", prior, interim)],
    "In ELARA, complete response after tisagenlecleucel was reported in 69.1% of the efficacy cohort at interim analysis and 68.1% at update.",
    "This study had no control group. A response rate alone cannot establish longer survival.");
  report("effect", "randomized-comparison",
    ["iml-gallium-pfs", line("iml-gallium-pfs-interim", prior, interim)],
    "In GALLIUM, the progression-free survival hazard ratio for obinutuzumab versus rituximab with chemotherapy was 0.66 at interim analysis and 0.77 at longer follow-up.",
    "This comparison includes the treatment strategies as assigned. The interim report is part of the longer follow-up.");
  report("effect", "randomized-comparison",
    ["iml-triangle-ai-a", line("iml-triangle-ai-a-initial", prior)],
    "In TRIANGLE, adding ibrutinib to the transplant strategy gave failure-free survival hazard ratios of 0.52 initially and 0.63 at update.",
    "Both analyses used one-sided intervals. This comparison does not test whether transplant can be omitted.");
  report("effect", "randomized-comparison",
    ["iml-sympatico-pfs", line("iml-sympatico-pfs-primary", prior)],
    "In SYMPATICO, the progression-free survival hazard ratio for venetoclax versus placebo with ibrutinib was 0.65 initially and 0.63 at update.",
    "This comparison measures disease control with ibrutinib in both arms. It cannot isolate the effect of ibrutinib.");
}

{
  const { report } = reports("colon-adjuvant", colon);
  report("safety", "rate-description",
    ["idea-neurotoxicity-grade2-folfox-2020", line("idea-neurotoxicity-grade2-folfox-2018", prior)],
    "In IDEA, grade 2 or higher neurotoxicity with three versus six months of FOLFOX was reported in 16.6% versus 47.7% initially and 16.8% versus 44.3% at update.",
    "These estimates are specific to FOLFOX. Treatment duration was randomised within the regimen.");
}

{
  const { report } = reports("gist-treatment", gist);
  report("safety", "rate-description",
    ["gist-intrigue-ae", line("gist-intrigue-ae-early", prior)],
    "In INTRIGUE, grade 3 or 4 treatment-emergent adverse events with ripretinib versus sunitinib occurred in 41.3% versus 65.6% initially and 43% versus 67% at update.",
    "Treatment-emergent events include events without established drug attribution.");
  report("rate", "rate-description",
    ["gist-intrigue-os", line("gist-intrigue-os-early", prior, interim)],
    "In INTRIGUE, median survival was unreached in both groups initially and later estimated at 35.5 months with ripretinib and 31.5 months with sunitinib.",
    "The updated hazard ratio interval spans one. These medians do not establish a survival advantage.");
  report("effect", "randomized-comparison",
    ["gist-sunitinib-ttp", line("gist-sunitinib-early", prior, interim)],
    "After imatinib, the hazard ratio for tumour progression on sunitinib versus placebo was 0.33 at interim analysis and 0.339 in the updated analysis.",
    "Time to progression excludes death without documented progression. The later analysis includes more patients.");
  report("effect", "randomized-comparison",
    ["gist-ssg-rfs", line("gist-ssg-rfs-early", prior)],
    "After resection of high-risk gastrointestinal stromal tumour, the recurrence-free survival hazard ratio for 36 versus 12 months of imatinib was 0.46 initially and 0.66 at longer follow-up.",
    "The comparison is between two durations of imatinib. Both estimates cover the same trial.");
  report("rate", "rate-description",
    ["gist-ssg-os-rates", "gist-ssg-os", line("gist-ssg-os-early", prior)],
    "With 36 versus 12 months of imatinib, initial five-year survival estimates were 92.0% versus 81.7%, and ten-year estimates were 79.0% versus 65.3%.",
    "These landmarks come from the same trial at different times. The earlier report cannot supply the ten-year rates.");
  report("rate", "single-arm",
    ["gist-navigator-response", line("gist-navigator-early", prior)],
    "In the NAVIGATOR subgroup with a PDGFRA D842V mutation, 49 of 56 patients initially responded to avapritinib and 51 of 56 had responded at update.",
    "There was no control group. The two analyses follow the same patients.");
}

{
  const { report } = reports("metastatic-prostate", prostate, guMelHnsccBackfill["metastatic-prostate"].bindings);
  report("safety", "rate-description",
    ["magnitude-grade3-second", line("magnitude-grade3-first", prior)],
    "In the DNA repair gene-altered cohort of MAGNITUDE, grade 3 or higher adverse events with added niraparib versus placebo occurred in 67.0% versus 46.4% initially and 72.2% versus 49.3% at update.",
    "Both arms received abiraterone and prednisone. Events during treatment can have several causes.");
  report("effect", "randomized-comparison",
    ["magnitude-rpfs-second", line("magnitude-rpfs-first", prior)],
    "In the homologous recombination repair-altered cohort of MAGNITUDE, the radiographic progression-free survival hazard ratio with added niraparib was 0.73 initially and 0.76 at update.",
    "The later test was nominal. This pooled result cannot establish benefit for each gene separately.");
  report("rate", "rate-description",
    [line("arches-os-5y", exploratory), line("arches-os-interim", prior, interim), line("arches-os-2022", prior)],
    "In ARCHES, 39 deaths occurred on enzalutamide and 45 on placebo at the interim analysis, with estimated five-year survival of 66% and 53% at longer follow-up.",
    "Both groups received androgen deprivation. The median remained unreached in both at the intervening analysis and the five-year analysis was post hoc.");
  report("rate", "rate-description",
    ["enzamet-os-2026", line("enzamet-os-2023", prior)],
    "In ENZAMET, median overall survival was initially unreached and later estimated at 7.9 years with enzalutamide and 5.8 years with a standard nonsteroidal antiandrogen.",
    "Both groups received testosterone suppression. These figures compare strategies that used different antiandrogens.");
}

{
  const { report } = reports("neuroendocrine-treatment", net);
  report("rate", "rate-description",
    ["net-promid-os", line("net-promid-os-initial", prior, interim), "net-promid-os-median"],
    "In PROMID, the early overall survival hazard ratio was 0.81 and the later report estimated median survival at 84.7 months with octreotide and 83.7 months with placebo.",
    "The wide intervals in both reports include one. Similar observed medians do not establish equivalence.");
  report("rate", "rate-description",
    ["net-sun-os", line("net-sun-os-initial", prior, interim), "net-sun-os-median"],
    "In pancreatic neuroendocrine tumours, early deaths numbered 9 with sunitinib versus 21 with placebo, and later median survival was 38.6 versus 29.1 months.",
    "The updated hazard ratio interval spans one. Most patients initially assigned placebo crossed over to sunitinib.");
  report("rate", "rate-description",
    ["net-netter1-os", line("net-netter1-os-initial", prior, interim)],
    "In NETTER-1, deaths initially numbered 14 with lutetium dotatate and 26 in controls, and later median survival was 48.0 versus 36.3 months.",
    "The final overall survival comparison did not meet its secondary endpoint. The early death count alone overstates certainty.");
}

{
  const { report } = reports("soft-tissue-sarcoma", sarcoma);
  report("rate", "rate-description",
    ["sts-trab-os", line("sts-trab-interim-os", prior, interim)],
    "With trabectedin versus dacarbazine, median survival was 12.4 versus 12.9 months at interim analysis and 13.7 versus 13.1 months at the final analysis.",
    "Most participants were censored at the interim look. The final analysis did not establish a survival advantage.");
  report("rate", "rate-description",
    ["sts-isg-dfs", line("sts-isg-early-dfs", prior, interim)],
    "In high-risk soft tissue sarcoma, projected disease-free survival with standard versus histology-tailored chemotherapy was 62% versus 38% at 46 months and the final 60-month probabilities were 0.55 versus 0.47.",
    "The earlier projection was made with short follow-up. The final disease-free survival comparison was inconclusive.");
  report("effect", "randomized-comparison",
    ["sts-lms-pfs", line("sts-lms-early-pfs", prior)],
    "In leiomyosarcoma, the progression-free survival hazard ratio with trabectedin added to doxorubicin was 0.41 initially and 0.37 at update.",
    "The experimental strategy included maintenance trabectedin, so these results cannot isolate the combination phase.");
}

{
  const { report } = reports("idh-mutant-glioma", glioma);
  report("effect", "randomized-comparison",
    [line("idhg-catnon-adj-os-hr", interim), line("idhg-catnon-interim-adj-hr", prior, interim)],
    "In CATNON, the overall survival hazard ratio with adjuvant temozolomide versus none was 0.65 at the first analysis and 0.64 at the next.",
    "Both analyses were interim. This question concerns adjuvant treatment and cannot establish benefit from concurrent dosing.");
  report("rate", "rate-description",
    [line("idhg-e26951-codel-os-median", subgroup), line("idhg-e26951-codel-os-2013", exploratory, subgroup, prior), line("idhg-e26951-codel-os-final", subgroup)],
    "In the codeleted subgroup of EORTC 26951, median survival with radiation and PCV was initially unreached and later estimated at 14.2 years versus 9.3 years with radiation alone.",
    "The early analysis was exploratory. Both hazard ratio intervals included one in this small subgroup.");
  report("rate", "rate-description",
    [line("idhg-r9402-codel-os-median", subgroup), line("idhg-r9402-codel-os-2013", exploratory, subgroup, prior), line("idhg-r9402-codel-os-final", subgroup)],
    "In the codeleted subgroup of RTOG 9402, median survival with PCV and radiation versus radiation alone was 14.7 versus 7.3 years initially and 13.2 versus 7.3 years at update.",
    "The earlier subgroup analysis was post hoc. The comparisons reuse patients selected by tumour testing.");
}

{
  const { report } = reports("metastatic-her2", her2);
  report("rate", "rate-description",
    ["mher2-cleo-os-2020", line("cleopatra-os-hr-interim-2012", prior, interim), line("mher2-cleo-os-2013", prior), "mher2-cleo-os-8y"],
    "In CLEOPATRA, early death proportions were 17.2% with added pertuzumab and 23.6% with placebo, and eight-year survival was estimated at 37% and 23%.",
    "Median survival was still unreached with pertuzumab in the intervening analysis. The early event fractions have no fixed eight-year horizon.");
  report("rate", "rate-description",
    ["mher2-climb-os-final", line("mher2-climb-os-2020", prior)],
    "In HER2CLIMB, median overall survival with tucatinib versus placebo added to trastuzumab and capecitabine was 21.9 versus 17.4 months initially and 24.7 versus 19.2 months at update.",
    "These estimates describe the full study population. They cannot give a separate estimate for active brain metastases.");
  report("effect", "randomized-subgroup",
    [line("mher2-climb-active-cns", exploratory, subgroup), line("mher2-climb-active-cns-2020", prior, exploratory, subgroup)],
    "For active brain metastases in HER2CLIMB, the hazard ratio for brain progression or death with added tucatinib was 0.36 initially and 0.34 at update.",
    "The analysis was exploratory and addresses intracranial progression or death in a selected subgroup.");
  report("effect", "randomized-comparison",
    ["mher2-db03-pfs-2023", line("mher2-db03-pfs-2022", prior, interim)],
    "In DESTINY-Breast03, the progression-free survival hazard ratio for trastuzumab deruxtecan versus trastuzumab emtansine was 0.28 initially and 0.33 at update.",
    "The updated comparison uses central review. It concerns disease progression or death, distinct from overall survival.");
  report("rate", "rate-description",
    [line("mher2-db03-os-2024", exploratory), line("mher2-db03-os-2022", prior, interim), line("mher2-db03-os-2023", prior, interim), line("mher2-db03-os-median", exploratory)],
    "In DESTINY-Breast03, twelve-month survival was 94.1% on trastuzumab deruxtecan versus 85.9% on trastuzumab emtansine, with later median survival of 52.6 versus 42.7 months.",
    "Neither median had been reached at the intervening analysis. The later median estimates come from exploratory follow-up.");
}

{
  const { report } = reports("hodgkin-lymphoma", hodgkin);
  report("rate", "rate-description",
    ["chl-echelon-os", line("chl-echelon-interim", prior, interim)],
    "In ECHELON-1, deaths numbered 28 on brentuximab plus AVD versus 39 on ABVD at interim analysis and 39 versus 64 at longer follow-up.",
    "The early interval for the hazard ratio spanned one. Both reports follow the same trial population.");
}

{
  const { report } = reports("metastatic-nsclc", lung);
  report("rate", "rate-description",
    ["keynote-189-os-hr-5y", line("keynote-189-os-hr-initial", prior), "keynote-189-os-rate-5y"],
    "In KEYNOTE-189, survival with pembrolizumab versus placebo added to chemotherapy was 69.2% versus 49.4% at twelve months and 19.4% versus 11.3% at five years.",
    "The two landmarks describe the same nonsquamous population over different time horizons.");
  report("rate", "rate-description",
    ["keynote-407-os-hr-5y", line("keynote-407-os-hr-initial", prior), "keynote-407-os-rate-5y"],
    "In KEYNOTE-407, median survival was initially 15.9 versus 11.3 months with added pembrolizumab versus placebo, with estimated five-year survival of 18.4% versus 9.7%.",
    "This trial studied squamous disease with carboplatin and a taxane in both arms.");
  report("rate", "rate-description",
    ["alex-os-hr-final", line("alex-os-hr-immature", prior, interim)],
    "In ALEX, median survival was initially unreached with alectinib versus 57.4 months with crizotinib and later estimated at 81.1 versus 54.2 months.",
    "The updated survival interval for the hazard ratio spans one. The arms also had different lengths of follow-up.");
  report("effect", "randomized-comparison",
    [line("crown-pfs-hr-7y", exploratory), line("crown-pfs-hr-primary", prior, interim), line("crown-pfs-hr-5y", prior, exploratory)],
    "In CROWN, the progression-free survival hazard ratio for lorlatinib versus crizotinib was 0.28 initially and 0.19 in both later reports.",
    "Longer follow-up was analysed post hoc. These estimates cannot establish an overall survival difference.");
  report("rate", "rate-description",
    ["mariposa-os-hr-final", line("mariposa-os-hr-interim", prior, interim)],
    "In MARIPOSA, the interim hazard ratio for death was 0.80, with later three-year survival of 60% on amivantamab plus lazertinib and 51% on osimertinib.",
    "The interim interval included one. The three-year estimates come from the mature comparison in the same trial.");
}

{
  const { report } = reports("rcc-treatment", rcc);
  report("effect", "randomized-comparison",
    ["kn426-os-hr-itt-2025", line("kn426-os-hr-itt-2019", prior, interim), line("kn426-os-hr-itt-2020", prior), line("kn426-os-hr-itt-2023", prior)],
    "In KEYNOTE-426, the hazard ratio for death with pembrolizumab plus axitinib versus sunitinib moved from 0.53 to 0.68, 0.73 and then 0.84 across successive reports.",
    "The estimates share patients. Their differences across analyses do not test whether the effect changes over time.");
  report("rate", "rate-description",
    ["clear-os-hr-itt-2024", line("clear-os-hr-itt-2021", prior), "clear-os-36m-itt-2024"],
    "In CLEAR, the initial hazard ratio for death was 0.66, with later 36-month survival of 66.4% on lenvatinib plus pembrolizumab and 60.2% on sunitinib.",
    "The hazard ratio summarises follow-up and cannot be read as an absolute difference in survival at three years.");
  report("rate", "rate-description",
    ["cm9er-os-hr-itt-2026", line("cm9er-os-hr-itt-2021", prior), line("cm9er-os-hr-itt-2022", prior), line("cm9er-os-hr-itt-2024", prior), "cm9er-os-60m-itt-2026"],
    "In CheckMate 9ER, survival with nivolumab plus cabozantinib versus sunitinib was 85.7% versus 75.6% at twelve months and 40.9% versus 35.4% at 60 months.",
    "The intervening reports updated median survival with further observation. They are not separate cohorts.");
  report("effect", "randomized-comparison",
    [line("kn564-dfs-hr-itt-2026", interim), line("kn564-dfs-hr-itt-2021", prior, interim), line("kn564-dfs-hr-itt-2024", prior, interim)],
    "In KEYNOTE-564, the disease-free survival hazard ratio for adjuvant pembrolizumab versus placebo was 0.68, 0.72 and 0.71 across successive reports.",
    "These are repeated estimates for recurrence or death after surgery. They do not measure mortality alone.");
  report("rate", "rate-description",
    [line("kn564-os-hr-itt-2026", interim), line("kn564-os-hr-itt-2021", prior, interim), line("kn564-os-hr-itt-2024", prior, interim), line("kn564-os-5y-itt-2026", interim)],
    "In KEYNOTE-564, overall survival with pembrolizumab versus placebo was 96.6% versus 93.5% at 24 months and 87.7% versus 82.3% at five years.",
    "The early analysis had few deaths. Survival medians remained unreached in both groups in the five-year report.");
  report("rate", "rate-description",
    ["cm214-os-hr-ip-2026", line("cm214-os-hr-ip-2018", prior), line("cm214-os-hr-ip-2024", prior), "cm214-os-18m-ip-2018", "cm214-os-108m-ip-2026"],
    "In the intermediate or poor risk group, survival on nivolumab plus ipilimumab versus sunitinib was 75% versus 60% at 18 months and 30.2% versus 18.7% at 108 months.",
    "The later hazard ratio of 0.69 was similar across updates. These rates exclude the favourable risk group.");
}

{
  const { report } = reports("nasopharyngeal-carcinoma", npc);
  report("rate", "rate-description",
    ["npc-gem2012-os-hr", line("npc-gem2012-os-early-hr", prior), "npc-gem2012-os-5y"],
    "With induction gemcitabine and cisplatin before chemoradiotherapy versus chemoradiotherapy alone, survival was 94.6% versus 90.3% at three years and 87.9% versus 78.8% at five years.",
    "The estimates compare entire treatment sequences and cannot isolate either induction drug.");
  report("effect", "randomized-comparison",
    ["npc-jup-pfs-hr", line("npc-jup-pfs-early-hr", prior, interim)],
    "The progression-free survival hazard ratio with toripalimab versus placebo added to chemotherapy was 0.52 at both interim and final analysis.",
    "The repeated value is from follow-up of the same trial. It does not represent independent confirmation.");
  report("rate", "rate-description",
    ["npc-jup-os-hr", line("npc-jup-os-early-hr", prior, interim), "npc-jup-os-median"],
    "The early hazard ratio for death with added toripalimab was 0.603, and median survival was later unreached with toripalimab versus 33.7 months with placebo.",
    "Both groups received chemotherapy. An unreached median does not provide an exact difference in months.");
  report("effect", "randomized-comparison",
    ["npc-r309-pfs-hr", line("npc-r309-pfs-early-hr", prior, interim)],
    "The progression-free survival hazard ratio for tislelizumab versus placebo added to chemotherapy was 0.52 at interim analysis and 0.53 at update.",
    "The comparison includes gemcitabine and cisplatin in both groups. It cannot estimate single-agent activity.");
}

{
  const { report } = reports("pancreatic-first", pancreas);
  report("effect", "randomized-comparison",
    ["panc-preopanc-os-long-hr", line("panc-preopanc-os-primary-hr", prior, imprecise)],
    "In PREOPANC, the hazard ratio for death with preoperative chemoradiotherapy versus immediate surgery was 0.78 initially and 0.73 with longer follow-up.",
    "The first confidence interval included one. The later analysis revisits the same randomised strategies.");
}

{
  const { report } = reports("pleural-mesothelioma", meso);
  report("rate", "rate-description",
    ["meso-cm-os", line("meso-cm-interim", prior, interim), line("meso-cm-three", prior), "meso-cm-five-rate"],
    "In pleural mesothelioma, median survival with nivolumab plus ipilimumab versus chemotherapy was 18.1 versus 14.1 months at interim analysis, with later five-year survival of 14% versus 6%.",
    "The medians were unchanged at the three-year report. A median and a long-term landmark describe different portions of the survival curve.");
  report("rate", "rate-description",
    ["meso-confirm-os", line("meso-confirm-early-os", prior, interim)],
    "In CONFIRM, median survival on nivolumab versus placebo was initially 10.2 versus 6.9 months and later 9.49 versus 6.77 months.",
    "The later interval for the hazard ratio includes one. The earlier survival comparison was based on less mature data.");
}

{
  const { report, bind, like } = reports("nsclc-resected", resected);
  report("rate", "rate-description",
    ["checkmate-816-os-hr-final-2025", line("checkmate-816-os-hr-interim-2022", prior, interim), "checkmate-816-os-5y-2025"],
    "With neoadjuvant nivolumab plus chemotherapy versus chemotherapy alone, median survival was initially unreached in both groups and five-year survival was later estimated at 65.4% versus 55.0%.",
    "The early interval crossed one at its specified confidence level. The later landmark comes from the final survival analysis.");
  bind("keynote-671-os-24m-itt-2023", like("keynote-671-os-hr-itt-2024", "overall-survival"));
  report("rate", "rate-description",
    ["keynote-671-os-hr-itt-2026", line("keynote-671-os-hr-itt-2024", prior, interim), line("keynote-671-os-24m-itt-2023", interim), "keynote-671-os-5y-itt-2026"],
    "In KEYNOTE-671, survival with perioperative pembrolizumab versus placebo was 80.9% versus 77.6% at 24 months, 71% versus 64% at 36 months and 64.6% versus 53.6% at five years.",
    "These estimates cover the full perioperative strategy. The earliest report was interim and cannot isolate benefit from the postoperative component.");
}

{
  const { report } = reports("myeloma-treatment", myeloma);
  report("effect", "randomized-comparison",
    ["mm-maia-pfs-updated", line("mm-maia-pfs-first", prior)],
    "In MAIA, the progression-free survival hazard ratio with daratumumab added to lenalidomide and dexamethasone was 0.56 initially and 0.55 at update.",
    "The duration of follow-up changed. The two analyses should be counted as a single trial.");
  report("effect", "randomized-comparison",
    ["mm-karmma-pfs-final", line("mm-karmma-pfs-first", prior, interim)],
    "In KarMMa-3, the progression-free survival hazard ratio with ide-cel versus standard regimens was 0.49 at both interim and final analysis.",
    "The comparison pools several standard regimens and cannot establish the effect against each separately.");
  report("effect", "randomized-comparison",
    ["mm-cartitude-pfs-updated", line("mm-cartitude-pfs-first", prior)],
    "In CARTITUDE-4, the progression-free survival hazard ratio with cilta-cel versus standard care was 0.26 initially and 0.29 at update.",
    "Median progression-free survival with cilta-cel was still unreached. These reports do not give an exact difference in median months.");
  report("rate", "rate-description",
    [line("mm-cartitude-os-updated", interim), line("mm-cartitude-os-first", prior)],
    "In CARTITUDE-4, 39 deaths occurred with cilta-cel and 46 with standard care initially, and median survival remained unreached in both arms at update.",
    "The early hazard ratio interval crossed one. The later interim comparison included additional deaths.");
  report("rate", "single-arm",
    ["mm-magnetismm-orr-updated", line("mm-magnetismm-orr", prior)],
    "In MagnetisMM-3, objective response to elranatamab was 61% both initially and at longer follow-up.",
    "This analysis had no control group. Repeated response estimates cannot establish a survival benefit.");
  report("rate", "rate-description",
    ["mm-maia-os-final", line("mm-maia-os-hr", prior), "mm-maia-os-60m", "mm-maia-os-7y"],
    "In MAIA, survival with added daratumumab versus lenalidomide and dexamethasone alone was 66.6% versus 53.6% at 60 months and 53.1% versus 39.3% at seven years.",
    "The initial median survival was unreached with daratumumab. The updated estimates come from longer observation of the same patients.");
}

{
  const { report } = reports("cutaneous-scc-merkel", skin);
  report("rate", "single-arm",
    ["csccm-neo-efs-54m", line("csccm-neo-efs-12m", prior)],
    "In the neoadjuvant cemiplimab study, estimated event-free survival was 89% at twelve months and 76.2% at 54 months.",
    "There was no control arm. These whole-cohort estimates include patients with different pathological responses.");
  report("rate", "single-arm",
    ["csccm-neo-os-54m", line("csccm-neo-os-12m", prior)],
    "After neoadjuvant cemiplimab, estimated overall survival was 92% at twelve months and 79.4% at 54 months.",
    "There was no control arm to separate the effects of cemiplimab, surgery and later care.");
}
