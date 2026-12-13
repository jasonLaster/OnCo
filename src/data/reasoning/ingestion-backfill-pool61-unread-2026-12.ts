import type { ClaimInput, Endpoint, EvidenceLine, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

const additions: Record<string, SliceAddition> = {};
const limits = {
  pool: "The trials used different drugs and schedules. This pooled estimate does not identify the best schedule for an individual.",
  dense: "These comparisons changed the spacing of cycles. Growth factor support accompanied the shorter schedule in the trials using identical drugs and doses.",
  omit: "Excluding studies with lower anthracycline doses changes the mix of trials. These women also contribute to the main comparison.",
  er: "The receptor groups were not randomised. Separate estimates cannot establish a difference in benefit between groups.",
  extra: "The arms also differed in drugs or doses, so the effect of a shorter interval alone cannot be isolated.",
  seq: "Giving the drugs in sequence also changed the dose per cycle and the number of cycles.",
  both: "These studies changed both the interval and the order of drugs. They cannot separate the contributions of the two changes.",
  high: "The interval includes no difference. These studies tested higher doses over fewer cycles, a different approach to increasing dose intensity.",
  cycles: "The number of accelerated cycles varied across trials. Differences between these estimates are indirect and may reflect the regimens used.",
  period: "These periods come from the same trials and include fewer women at risk as follow-up extends. The paper used wider intervals for period estimates.",
  site: "The analysis counted distant recurrence at any time, but local and contralateral events only as first events.",
  death: "The cause was unknown for about half the deaths without recorded recurrence. This outcome cannot establish a reduction in treatment toxicity.",
  toxicity: "The authors reviewed published toxicity summaries. Individual records of nonfatal toxicity were unavailable and reporting differed across trials.",
  complete: "Incomplete treatment was more common mainly in longer sequential regimens. Completion was similar when only the interval changed.",
  hetero: "A test across trial groups has limited power to distinguish the effects of individual schedules.",
  margins: "Most studies were retrospective and used different definitions of a clear margin. Margin width was not assigned at random.",
  network: "These indirect estimates depend on the network model. Each width was compared with positive margins. The estimates do not rank the widths against each other.",
  pair: "The credible interval allows both lower and higher odds. The comparison cannot establish that the widths are equivalent.",
  threshold: "The reference combined studies using no ink on tumour or a millimetre of clearance. Pairwise comparisons among the wider thresholds showed no clear differences.",
  radiation: "The panel summarised earlier trials. Margin status was measured, and the separate rates cannot establish whether the effect of radiation varies by margin.",
  good: "This trial selected small screen-detected lesions with clear margins. The rates may differ in higher-grade or more extensive disease.",
  ecog: "Size criteria were stricter for high-grade disease. The grade groups were selected differently and everyone underwent excision alone.",
  van: "This was a series of women selected for excision alone. Differences in tumour extent could also affect recurrence.",
  tam: "These are subgroup estimates from a trial of tamoxifen. The panel found no evidence that negative margin width predicts endocrine benefit.",
  b17: "Only the subset with central pathology review contributed. Annual hazards differ from cumulative recurrence probabilities.",
  infection: "The event was a new persistent cervical HPV infection. The trial did not measure prevention of cancer or establish the duration of protection.",
  conflict: "Table 2a and the abstract agree. The results paragraph exchanges the lower confidence limits between vaccines. Neither estimate measures prevention of cervical cancer.",
  extended: "This sensitivity analysis required another negative test at month six and included later visits. It overlaps with the primary analysis.",
  swab: "The investigators excluded self-collected samples after the analysis plan was set. The restricted sample may differ from all participants.",
  absolute: "These absolute differences were estimated after the planned analysis. The clock started at the month-three visit and the analysis ended at month eighteen.",
  sae: "Investigators judged serious events unrelated to vaccination. A participant could appear in more than one category. The trial had limited power for rare harms.",
  social: "This is a count across the entire trial. The authors included lack of support from friends or family for participation.",
  mortality: "The investigators reported one death across the trial and judged serious events unrelated to the study vaccines. The report gives no comparison of mortality by vaccine.",
  mail: "Response varied substantially between trials. The absolute gain depends on how many women would respond to a conventional invitation.",
  opt: "An opt-in offer requires women to request the kit. Responses differed across settings, and the interval for the relative effect includes no difference.",
  community: "Only one trial used this approach. Its result may reflect local outreach and screening access.",
  door: "Few trials tested direct delivery. The wide intervals reflect substantial variation between settings.",
  history: "Studies used different categories for prior screening. The review could not pool these subgroups or test an interaction.",
  adherence: "This comparison is restricted to women testing positive after screening. Triage policies varied, and the interval includes no difference.",
  follow: "The trials differed in triage policy. The pooled proportion does not show that everyone with a positive test received diagnostic assessment.",
  belgian: "These figures come from control groups in a single Belgian study. The review does not give a test of the difference between them.",
};

const strategies = {
  intense: ["dose-intense-chemotherapy", "standard-chemotherapy-schedule"],
  dense: ["two-weekly-chemotherapy", "three-weekly-chemotherapy"],
  allDense: ["dose-dense-chemotherapy", "standard-chemotherapy-schedule"],
  extraControl: ["dose-dense-chemotherapy", "standard-schedule-extra-drugs"],
  extraDense: ["dose-dense-higher-dose-or-extra-drugs", "standard-chemotherapy-schedule"],
  sequence: ["sequential-anthracycline-taxane", "concurrent-anthracycline-taxane"],
  combined: ["dose-dense-sequential-chemotherapy", "standard-chemotherapy-schedule"],
  higher: ["higher-dose-fewer-cycles", "standard-chemotherapy-schedule"],

  clear: ["negative-margin", "positive-margin"],
  close: ["negative-margin", "positive-or-close-margin"],
  two: ["margin-2mm", "minimal-clearance"],
  threeFive: ["margin-3-or-5mm", "minimal-clearance"],
  ten: ["margin-10mm", "minimal-clearance"],
  widths: ["margin-2mm", "margin-3-or-5mm-or-10mm"],
  minimal: ["minimal-clearance", "positive-margin"],
  twoPos: ["margin-2mm", "positive-margin"],
  threePos: ["margin-3mm", "positive-margin"],
  tenPos: ["margin-10mm", "positive-margin"],
  tenTwo: ["margin-10mm", "margin-2mm"],
  ink: ["positive-margin-with-irradiation", "negative-margin-with-irradiation"],
  alone: ["positive-margin-excision-alone", "negative-margin-excision-alone"],
  rt: ["excision-alone", "excision-plus-whole-breast-irradiation"],
  grade: ["nonhigh-grade-excision-alone", "high-grade-excision-alone"],
  series: ["excision-alone-widest-margin", "excision-alone-narrower-or-positive-margins"],
  tam: ["placebo-after-irradiation", "tamoxifen-after-irradiation"],

  vaccines: ["bivalent-or-nonavalent-hpv-vaccination", "meningococcal-vaccination"],
  nona: ["nonavalent-hpv-vaccination", "meningococcal-vaccination"],
  bi: ["bivalent-hpv-vaccination", "meningococcal-vaccination"],
  participation: ["trial-participation"],
  mail: ["hpv-kit-by-mail", "usual-screening-invitation"],
  opt: ["hpv-kit-on-request", "usual-screening-invitation"],
  community: ["hpv-kit-community-campaign", "usual-screening-invitation"],
  door: ["hpv-kit-direct-delivery", "usual-screening-invitation"],
  reminder: ["screening-reminder", "no-screening-reminder"],
  self: ["self-sampling-offer", "usual-screening-invitation"],
  positive: ["positive-hpv-self-sample"],
} as const;

type Design = EvidenceLine["inference"];
type Note = "subgroup" | "imprecise" | "analysis";

function study(name: string, population: Situation, cohorts: SliceAddition["cohorts"]) {
  const data: SliceAddition = additions[name] ??= { cohorts: [], bindings: [], claims: [], defeaters: [] };
  data.cohorts.push(...cohorts);
  return (result: string, endpoint: Endpoint, arms: keyof typeof strategies, kind: ClaimInput["kind"],
    inference: Design, limit: keyof typeof limits, statement: string, notes: Note[] = []) => {
    const [first, second] = strategies[arms];
    const measured = population.cancer === "ductal-carcinoma-in-situ" && arms !== "rt" && arms !== "tam";
    const item = (id: string) => ({ kind: measured ? "observation" as const : "strategy" as const, id });
    const contrast = {
      intervention: [item(first)], comparator: second ? [item(second)] : [],
      regimen: strategies[arms].map(id => id.replaceAll("-", " ")).join(" versus "),
    };
    const binding: ResultBindingInput = { result, endpoint, population, ...contrast, comparatorKind: !second ? "none" : measured ? "observation" : "active" };
    data.bindings.push(binding);
    const applicability = Object.fromEntries(notes.map(note => [note, note === "imprecise"
      ? "The interval includes both lower and higher rates." : limits[limit]]));
    data.claims.push({
      id: result, statement, kind, situation: population, outcome: { endpoint }, ...contrast,
      evidence: [{ result, inference, direction: "supports", applicability }],
    });
    const target = { claim: result }, basis = { result };
    data.defeaters.push({ id: result + "-limit", target, basis, kind: "undercutting", status: "residual", statement: limits[limit] });
    if (inference === "single-arm" || inference === "observational-rate") {
      data.defeaters.push({ id: result + "-no-control", target, basis, kind: "undercutting", status: "open",
        statement: "There is no control arm for this estimate, so it cannot establish the effect of treatment." });
    }
    if (endpoint === "event-free-survival") {
      data.defeaters.push({ id: result + "-surrogate", target, basis, kind: "undermining", status: "open",
        statement: "The event is persistent HPV infection. Preventing infection does not directly establish the effect on cervical cancer incidence or survival." });
    }
  };
}

// PMC6451189. EBCTCG pooled early breast cancer trials, including both adjuvant and neoadjuvant schedules.
const eb = study("breast-survivorship", { cancer: "breast-cancer" }, [
  { id: "p61-eb", description: "EBCTCG individual participant meta-analysis of early breast cancer chemotherapy schedules", n: 37298 },
  { id: "p61-eb-dense", description: "All trials shortening the interval between cycles", n: 15512, containedIn: "p61-eb" },
  { id: "p61-eb-same", description: "Dose-dense trials keeping drugs, doses and cycle counts fixed", n: 10004, containedIn: "p61-eb-dense" },
  { id: "p61-eb-seq", description: "Sequential versus concurrent chemotherapy using the same drugs", n: 9644, containedIn: "p61-eb" },
  { id: "p61-eb-both", description: "Shorter intervals plus sequential chemotherapy", n: 6532, containedIn: "p61-eb" },
  { id: "p61-eb-high", description: "Higher anthracycline doses in fewer cycles", n: 4226, containedIn: "p61-eb" },
  { id: "p61-eb-extra", description: "Dose-dense trials with additional treatment in one arm", n: 5508, containedIn: "p61-eb-dense" },
]);
eb("p61-eb-recurrence", "time-to-recurrence", "intense", "effect", "systematic-review", "pool",
  "Across the early breast cancer trials, the recurrence rate ratio for more intensive versus standard chemotherapy was 0.86.");
eb("p61-eb-recurrence-ten", "time-to-recurrence", "intense", "effect", "systematic-review", "pool",
  "At ten years the risk of invasive recurrence was 28% with dose-intense chemotherapy and 31.4% with standard schedules.");
eb("p61-eb-breast-death-ten", "breast-cancer-mortality", "intense", "effect", "systematic-review", "pool",
  "At ten years the risk of death from breast cancer was 18.9% with dose-intense chemotherapy and 21.3% with standard schedules.");
eb("p61-eb-death-ten", "overall-survival", "intense", "effect", "systematic-review", "pool",
  "At ten years the risk of death from any cause was 22.1% with dose-intense chemotherapy and 24.8% with standard schedules.");
eb("p61-eb-same-absolute", "time-to-recurrence", "dense", "effect", "systematic-review", "dense",
  "With identical drugs and doses, ten-year recurrence was 24% with two-weekly cycles and 28.3% with three-weekly cycles.");
eb("p61-eb-same", "time-to-recurrence", "dense", "effect", "systematic-review", "dense",
  "With the same drugs and doses, shortening the gap between cycles gave a recurrence rate ratio of 0.83.");
eb("p61-eb-omit", "time-to-recurrence", "dense", "effect", "systematic-review", "omit",
  "Excluding the lower-dose studies gave a recurrence rate ratio of 0.82 for shorter intervals.", ["subgroup"]);
eb("p61-eb-same-breast-death", "breast-cancer-mortality", "dense", "effect", "systematic-review", "dense",
  "When the drugs and doses were unchanged, the rate ratio for breast cancer mortality with shorter intervals was 0.86.");
eb("p61-eb-same-death", "overall-survival", "dense", "effect", "systematic-review", "dense",
  "When the drugs and doses were unchanged, the rate ratio for all-cause mortality with shorter intervals was 0.88.");
eb("p61-eb-er-negative", "time-to-recurrence", "dense", "effect", "systematic-review", "er",
  "For ER-negative tumours the recurrence rate ratio with shorter intervals and unchanged doses was 0.82.");
eb("p61-eb-er-positive", "time-to-recurrence", "dense", "effect", "systematic-review", "er",
  "For ER-positive tumours the recurrence rate ratio with shorter intervals and unchanged doses was 0.83.");
eb("p61-eb-extra-control", "time-to-recurrence", "extraControl", "effect", "systematic-review", "extra",
  "In trials with extra drugs in the control arm, the recurrence rate ratio for the dose-dense arm versus control was 0.89.", ["subgroup","imprecise"]);
eb("p61-eb-extra-dense", "time-to-recurrence", "extraDense", "effect", "systematic-review", "extra",
  "In trials with higher doses or extra drugs in the dose-dense arm, the recurrence rate ratio for the dose-dense arm versus control was 0.79.", ["subgroup"]);
eb("p61-eb-dense-recurrence", "time-to-recurrence", "allDense", "effect", "systematic-review", "dense",
  "Across trials of closer spacing, the rate ratio for invasive breast cancer recurrence was 0.84.");
eb("p61-eb-dense-breast-death", "breast-cancer-mortality", "allDense", "effect", "systematic-review", "dense",
  "Across trials of closer spacing, the rate ratio for breast cancer mortality was 0.86.");
eb("p61-eb-sequential", "time-to-recurrence", "sequence", "effect", "systematic-review", "seq",
  "Giving the same drugs in sequence versus together yielded a recurrence rate ratio of 0.87.");
eb("p61-eb-combined", "time-to-recurrence", "combined", "effect", "systematic-review", "both",
  "The recurrence rate ratio was 0.82 when trials combined shorter intervals with sequential dosing.");
eb("p61-eb-higher", "time-to-recurrence", "higher", "effect", "systematic-review", "high",
  "Higher anthracycline doses over fewer cycles showed no clear reduction in recurrence.", ["imprecise"]);
eb("p61-eb-schedule-test", "time-to-recurrence", "intense", "effect", "systematic-review", "hetero",
  "The recurrence rate ratios did not differ clearly across the schedule groups in the test for heterogeneity.");
eb("p61-eb-long-a", "time-to-recurrence", "dense", "effect", "systematic-review", "cycles",
  "In trials of six to eight accelerated anthracycline-based cycles, the recurrence rate ratio versus standard scheduling was 0.83.");
eb("p61-eb-long-at", "time-to-recurrence", "dense", "effect", "systematic-review", "cycles",
  "In trials of six to eight accelerated cycles including a taxane, the recurrence rate ratio versus standard scheduling was 0.78.");
eb("p61-eb-short-at", "time-to-recurrence", "allDense", "effect", "systematic-review", "cycles",
  "In trials of three to four accelerated cycles including a taxane, the recurrence rate ratio versus standard scheduling was 0.84.", ["imprecise"]);
eb("p61-eb-short-a", "time-to-recurrence", "allDense", "effect", "systematic-review", "cycles",
  "In trials of three to four accelerated cycles without a taxane, the recurrence rate ratio versus standard scheduling was 0.94.", ["imprecise"]);
eb("p61-eb-no-taxane-intensification", "time-to-recurrence", "intense", "effect", "systematic-review", "cycles",
  "In trials of anthracycline intensification without taxane intensification, the recurrence rate ratio versus standard scheduling was 0.9.");
eb("p61-eb-early", "time-to-recurrence", "intense", "effect", "systematic-review", "period",
  "In years 0–1 of follow-up the recurrence rate ratio with more intensive chemotherapy was 0.83.");
eb("p61-eb-middle", "time-to-recurrence", "intense", "effect", "systematic-review", "period",
  "In years 2–4 of follow-up the recurrence rate ratio with more intensive chemotherapy was 0.84.");
eb("p61-eb-late", "time-to-recurrence", "intense", "effect", "systematic-review", "period",
  "In years 5–9 of follow-up the recurrence rate ratio with more intensive chemotherapy was 0.91.", ["imprecise"]);
eb("p61-eb-distant", "distant-metastasis", "intense", "effect", "systematic-review", "site",
  "The rate ratio for distant recurrence with more intensive chemotherapy was 0.87.");
eb("p61-eb-local", "local-recurrence", "intense", "effect", "systematic-review", "site",
  "The rate ratio for local recurrence as first event with more intensive chemotherapy was 0.79.");
eb("p61-eb-contralateral", "contralateral-breast-cancer", "intense", "effect", "systematic-review", "site",
  "The rate ratio for new contralateral breast cancer as first event with more intensive chemotherapy was 0.77.");
eb("p61-eb-other-death", "adverse-event", "intense", "safety", "systematic-review", "death",
  "The rate ratio for death without recorded recurrence was 0.88 with more intensive chemotherapy.");
eb("p61-eb-other-ten", "adverse-event", "intense", "safety", "systematic-review", "death",
  "Ten-year mortality without recurrence was 4.1% with more intensive chemotherapy and 4.6% with standard treatment.");
eb("p61-eb-early-death", "early-death", "intense", "safety", "systematic-review", "death",
  "Death without recorded recurrence during the first year occurred in 0.3% with more intensive chemotherapy and 0.4% with standard treatment.");
eb("p61-eb-cardiac", "cardiac-event", "intense", "safety", "systematic-review", "death",
  "The trials recorded 17 deaths from cardiovascular disease with dose-intense chemotherapy and 18 with standard treatment.");
eb("p61-eb-aml", "adverse-event", "intense", "safety", "systematic-review", "death",
  "The trials recorded 33 deaths from acute myeloid leukaemia with dose-intense chemotherapy and 27 with standard treatment.");
eb("p61-eb-cancer", "adverse-event", "intense", "safety", "systematic-review", "death",
  "The trials recorded 56 deaths from other cancers with dose-intense chemotherapy and 66 with standard treatment.");
eb("p61-eb-incomplete", "treatment-discontinuation", "intense", "safety", "systematic-review", "complete",
  "In the dose-intense arms 11.9% did not complete chemotherapy, compared with 9.2% on standard schedules.");
eb("p61-eb-neutropenia", "adverse-event", "allDense", "safety", "systematic-review", "toxicity",
  "The trials reported less severe neutropenia with dose-dense chemotherapy and growth factor support.");
eb("p61-eb-sepsis", "adverse-event", "allDense", "safety", "systematic-review", "toxicity",
  "The trials reported less neutropenic sepsis with dose-dense chemotherapy and growth factor support.");
eb("p61-eb-anaemia", "adverse-event", "intense", "safety", "systematic-review", "toxicity",
  "Some trials reported more severe anaemia with dose-intense schedules.");
eb("p61-eb-cardiotoxicity", "cardiac-event", "intense", "safety", "systematic-review", "toxicity",
  "The trial reports showed no consistent difference in heart toxicity between schedules.");

// PMC5477830. DCIS panel synthesis. The margin comparisons are observational, even within trials of radiation or tamoxifen.
const dc = study("breast-surgery", { cancer: "ductal-carcinoma-in-situ" }, [
  { id: "p61-dc", description: "Marinovich meta-analysis of ipsilateral breast tumour recurrence after excision of ductal carcinoma in situ (DCIS)", n: 7883 },
  { id: "p61-dc-rt", description: "EBCTCG randomised DCIS radiotherapy trials reported by the margin panel" },
  { id: "p61-dc-low", description: "RTOG 9804, mammographically detected low or intermediate grade DCIS with margins of at least 3 mm" },
  { id: "p61-dc-ecog", description: "ECOG E5194, selected DCIS after excision with margins of at least 3 mm and no radiotherapy" },
  { id: "p61-dc-van", description: "Van Zee cohort with DCIS treated by excision alone", n: 1266 },
  { id: "p61-dc-tam", description: "NSABP B-24, tamoxifen versus placebo after lumpectomy and whole-breast irradiation for DCIS" },
  { id: "p61-dc-b17", description: "NSABP B-17 participants with central pathology review", n: 573 },
]);
dc("p61-dc-clear", "ipsilateral-breast-tumour-recurrence", "clear", "rate", "systematic-review", "margins",
  "After accounting for study follow-up, the Bayesian odds ratio for same-breast recurrence with negative versus positive margins was 0.45.");
dc("p61-dc-close", "ipsilateral-breast-tumour-recurrence", "close", "rate", "systematic-review", "margins",
  "The frequentist analysis found lower odds of same-breast recurrence with clear margins than with positive or close margins (odds ratio 0.53).");
dc("p61-dc-two", "ipsilateral-breast-tumour-recurrence", "two", "rate", "systematic-review", "threshold",
  "At a 2 mm margin threshold, the odds ratio for recurrence in the same breast was 0.51 versus the narrower reference threshold.");
dc("p61-dc-three-five", "ipsilateral-breast-tumour-recurrence", "threeFive", "rate", "systematic-review", "threshold",
  "At a 3 or 5 mm margin threshold, the odds ratio for recurrence in the same breast was 0.42 versus the narrower reference threshold.");
dc("p61-dc-ten", "ipsilateral-breast-tumour-recurrence", "ten", "rate", "systematic-review", "threshold",
  "At a 10 mm margin threshold, the odds ratio for recurrence in the same breast was 0.6 versus the narrower reference threshold.");
dc("p61-dc-predicted", "ipsilateral-breast-tumour-recurrence", "widths", "rate", "systematic-review", "threshold",
  "The model predicted ten-year same-breast recurrence rates of 10.1%, 8.5% and 11.7% at successively wider margin thresholds.");
dc("p61-dc-network-minimal", "ipsilateral-breast-tumour-recurrence", "minimal", "rate", "systematic-review", "network",
  "In the network model the odds ratio for same-breast recurrence at the > 0 or 1 mm threshold versus positive margins was 0.45.");
dc("p61-dc-network-two", "ipsilateral-breast-tumour-recurrence", "twoPos", "rate", "systematic-review", "network",
  "In the network model the odds ratio for same-breast recurrence at the 2 mm threshold versus positive margins was 0.32.");
dc("p61-dc-network-three", "ipsilateral-breast-tumour-recurrence", "threePos", "rate", "systematic-review", "network",
  "In the network model the odds ratio for same-breast recurrence at the 3 mm threshold versus positive margins was 0.3.");
dc("p61-dc-network-ten", "ipsilateral-breast-tumour-recurrence", "tenPos", "rate", "systematic-review", "network",
  "In the network model the odds ratio for same-breast recurrence at the 10 mm threshold versus positive margins was 0.32.");
dc("p61-dc-ten-two", "ipsilateral-breast-tumour-recurrence", "tenTwo", "rate", "systematic-review", "pair",
  "The relative odds ratio for same-breast recurrence at 10 mm versus 2 mm was 0.99, with uncertainty spanning no difference.");
dc("p61-dc-two-small", "ipsilateral-breast-tumour-recurrence", "two", "rate", "systematic-review", "pair",
  "The relative odds ratio for same-breast recurrence at 2 mm versus smaller margins was 0.72, with uncertainty spanning no difference.");
dc("p61-dc-rt-status", "ipsilateral-breast-tumour-recurrence", "ink", "rate", "systematic-review", "radiation",
  "Among women given whole-breast irradiation, ten-year same-breast recurrence was 24% with positive margins and 12% with negative margins.");
dc("p61-dc-rt-negative", "ipsilateral-breast-tumour-recurrence", "rt", "rate", "systematic-review", "radiation",
  "With negative margins, ten-year same-breast recurrence was 26% after excision alone and 12% with added radiation.", ["subgroup"]);
dc("p61-dc-rt-positive", "ipsilateral-breast-tumour-recurrence", "rt", "rate", "systematic-review", "radiation",
  "With positive margins, ten-year same-breast recurrence was 48.3% after excision alone and 24.2% with added radiation.", ["subgroup"]);
dc("p61-dc-good", "ipsilateral-breast-tumour-recurrence", "rt", "effect", "randomized-comparison", "good",
  "In selected low-risk DCIS, seven-year recurrence in the same breast was 6.7% after excision alone and 0.9% with added radiation.");
dc("p61-dc-grade", "ipsilateral-breast-tumour-recurrence", "grade", "rate", "observational-rate", "ecog",
  "After excision alone, twelve-year same-breast recurrence was 14.4% in the lower-grade cohort and 24.6% in the high-grade cohort.");
dc("p61-dc-van", "ipsilateral-breast-tumour-recurrence", "series", "rate", "observational-rate", "van",
  "In the Van Zee excision-only series, ten-year same-breast recurrence ranged from 16% with the widest margins to 41% with positive margins.");
dc("p61-dc-tam-positive", "ipsilateral-breast-tumour-recurrence", "tam", "rate", "randomized-subgroup", "tam",
  "With positive margins after breast conservation and irradiation, fifteen-year same-breast recurrence was 17.4% with placebo and 11.5% with tamoxifen.", ["subgroup"]);
dc("p61-dc-tam-negative", "ipsilateral-breast-tumour-recurrence", "tam", "rate", "randomized-subgroup", "tam",
  "With negative margins after breast conservation and irradiation, fifteen-year same-breast recurrence was 7.4% with placebo and 7.5% with tamoxifen.", ["subgroup"]);
dc("p61-dc-b17-alone", "ipsilateral-breast-tumour-recurrence", "alone", "rate", "systematic-review", "b17",
  "In the pathology review, the annual hazard of same-breast recurrence after lumpectomy alone was 8.1% with positive and 3.3% with negative margins.");
dc("p61-dc-b17-irradiated", "ipsilateral-breast-tumour-recurrence", "ink", "rate", "systematic-review", "b17",
  "In the pathology review, the annual hazard of same-breast recurrence after lumpectomy and irradiation was 2.7% with positive and 1.2% with negative margins.");

// PMC9172784. KEN SHE prevention cohort. The event in the time-to-event analysis is persistent infection.
const ke = study("gynae-endometrial-cervical", { cancer: "cervical" }, [
  { id: "p61-ke", description: "KEN SHE in Kenya, all randomised participants aged 15 to 20 years", n: 2275, trial: "ken-she" },
  { id: "p61-ke-two", description: "KEN SHE, negative for HPV 16/18 antibodies at enrolment and DNA at enrolment and month three", n: 1458, containedIn: "p61-ke", trial: "ken-she" },
  { id: "p61-ke-seven", description: "KEN SHE, negative for all seven oncogenic vaccine types at the corresponding antibody and DNA assessments, excluding the bivalent arm", n: 615, containedIn: "p61-ke", trial: "ken-she" },
  { id: "p61-ke-two-extended", description: "KEN SHE extended sensitivity cohort, also DNA negative at month six", containedIn: "p61-ke-two", trial: "ken-she" },
  { id: "p61-ke-seven-extended", description: "KEN SHE extended sensitivity cohort, also DNA negative at month six", containedIn: "p61-ke-seven", trial: "ken-she" },
]);
ke("p61-ke-two-rate", "event-free-survival", "vaccines", "effect", "randomized-comparison", "infection",
  "Persistent HPV 16/18 infection occurred at 0.17 per 100 woman-years with either HPV vaccine and 6.83 with control.");
ke("p61-ke-two-observed", "event-free-survival", "vaccines", "effect", "randomized-comparison", "infection",
  "The primary analysis recorded one persistent infection in each HPV vaccine arm and 36 in the control arm.");
ke("p61-ke-seven-rate", "event-free-survival", "nona", "effect", "randomized-comparison", "infection",
  "Persistent infection with any of the seven high-risk types occurred at 1.03 per 100 woman-years with the nonavalent vaccine and 9.42 with control.");
ke("p61-ke-seven-observed", "event-free-survival", "nona", "effect", "randomized-comparison", "infection",
  "Among those eligible for the seven-type analysis, there were 4 persistent infections in 325 nonavalent vaccine recipients and 29 in 290 controls.");
ke("p61-ke-nona-ve", "event-free-survival", "nona", "effect", "randomized-comparison", "conflict",
  "KEN SHE estimated nonavalent hpv vaccine efficacy against persistent infection with HPV 16/18 at 97.5% relative to control.");
ke("p61-ke-nona-extended", "event-free-survival", "nona", "effect", "randomized-comparison", "extended",
  "With the later start for follow-up, estimated nonavalent hpv vaccine efficacy against persistent infection with HPV 16/18 was 100%.");
ke("p61-ke-nona-swab", "event-free-survival", "nona", "effect", "randomized-comparison", "swab",
  "Using only clinician-collected cervical swabs, estimated nonavalent hpv vaccine efficacy against persistent infection with HPV 16/18 was 97.3%.", ["analysis"]);
ke("p61-ke-nona-absolute", "event-free-survival", "nona", "effect", "randomized-comparison", "absolute",
  "Persistent infection with HPV 16/18 was estimated at 0.2% with the nonavalent hpv vaccine and 7.9% with control.", ["analysis"]);
ke("p61-ke-bi-ve", "event-free-survival", "bi", "effect", "randomized-comparison", "conflict",
  "KEN SHE estimated bivalent hpv vaccine efficacy against persistent infection with HPV 16/18 at 97.5% relative to control.");
ke("p61-ke-bi-extended", "event-free-survival", "bi", "effect", "randomized-comparison", "extended",
  "With the later start for follow-up, estimated bivalent hpv vaccine efficacy against persistent infection with HPV 16/18 was 100%.");
ke("p61-ke-bi-swab", "event-free-survival", "bi", "effect", "randomized-comparison", "swab",
  "Using only clinician-collected cervical swabs, estimated bivalent hpv vaccine efficacy against persistent infection with HPV 16/18 was 97.3%.", ["analysis"]);
ke("p61-ke-bi-absolute", "event-free-survival", "bi", "effect", "randomized-comparison", "absolute",
  "Persistent infection with HPV 16/18 was estimated at 0.2% with the bivalent hpv vaccine and 7.9% with control.", ["analysis"]);
ke("p61-ke-seven-ve", "event-free-survival", "nona", "effect", "randomized-comparison", "infection",
  "KEN SHE estimated nonavalent hpv vaccine efficacy against persistent infection with the seven oncogenic vaccine types at 88.9% relative to control.");
ke("p61-ke-seven-extended", "event-free-survival", "nona", "effect", "randomized-comparison", "extended",
  "With the later start for follow-up, estimated nonavalent hpv vaccine efficacy against persistent infection with the seven oncogenic vaccine types was 95%.");
ke("p61-ke-seven-swab", "event-free-survival", "nona", "effect", "randomized-comparison", "swab",
  "Using only clinician-collected cervical swabs, estimated nonavalent hpv vaccine efficacy against persistent infection with the seven oncogenic vaccine types was 91.4%.", ["analysis"]);
ke("p61-ke-seven-absolute", "event-free-survival", "nona", "effect", "randomized-comparison", "absolute",
  "Persistent infection with the seven oncogenic vaccine types was estimated at 1.3% with the nonavalent hpv vaccine and 10.6% with control.", ["analysis"]);
ke("p61-ke-sae-any", "adverse-event", "vaccines", "safety", "rate-description", "sae",
  "The percentages with any serious adverse event were 4.5% for nonavalent HPV vaccination, 5.1% for bivalent HPV vaccination and 5.2% for control.");
ke("p61-ke-sae-pregnancy", "adverse-event", "vaccines", "safety", "rate-description", "sae",
  "The percentages with a serious pregnancy-related event were 3.2% for nonavalent HPV vaccination, 2.5% for bivalent HPV vaccination and 1.8% for control.");
ke("p61-ke-sae-infection", "adverse-event", "vaccines", "safety", "rate-description", "sae",
  "The percentages with serious infection or inflammation were 1.2% for nonavalent HPV vaccination, 2.1% for bivalent HPV vaccination and 2.8% for control.");
ke("p61-ke-sae-injury", "adverse-event", "vaccines", "safety", "rate-description", "sae",
  "The percentages with serious injury were 0% for nonavalent HPV vaccination, 0.4% for bivalent HPV vaccination and 0.5% for control.");
ke("p61-ke-sae-mental", "adverse-event", "vaccines", "safety", "rate-description", "sae",
  "The percentages with a serious mental health event were 0.3% for nonavalent HPV vaccination, 0.1% for bivalent HPV vaccination and 0.3% for control.");
ke("p61-ke-social", "adverse-event", "participation", "safety", "single-arm", "social",
  "Across KEN SHE, 0.09% of participants reported social harms.");
ke("p61-ke-death", "overall-survival", "participation", "safety", "single-arm", "mortality",
  "KEN SHE reported one death from septic abortion and systemic sepsis among trial participants.");

// PMC6278587. Arbyn participation trials. Receipt of care here means screening or follow-up, with no cancer treatment implied.
const hp = study("gynae-endometrial-cervical", { cancer: "cervical" }, [
  { id: "p61-hp", description: "Arbyn review of randomised invitations to cervical screening among women who were never screened, under-screened or did not respond" },
  { id: "p61-hp-mail", description: "Self-sampling kits sent directly by mail", containedIn: "p61-hp" },
  { id: "p61-hp-opt", description: "Women had to request the kit", containedIn: "p61-hp" },
  { id: "p61-hp-community", description: "Community campaign offering self-sampling", containedIn: "p61-hp" },
  { id: "p61-hp-door", description: "Health workers delivered kits to homes or workplaces", containedIn: "p61-hp" },
  { id: "p61-hp-follow", description: "Women with a positive high-risk HPV test in trials reporting follow-up", containedIn: "p61-hp" },
  { id: "p61-hp-belgium", description: "Belgian trial comparing invitation strategies for non-responders", containedIn: "p61-hp" },
]);
hp("p61-hp-mail-pp", "treatment-received", "mail", "rate", "systematic-review", "mail",
  "Counting only self-sampling in the offer arm, participation with mailing kits directly was 19.2% versus 11.5% in controls.");
hp("p61-hp-mail-pp-relative", "treatment-received", "mail", "effect", "systematic-review", "mail",
  "Counting only self-sampling in the offer arm, the participation ratio for mailing kits directly versus usual invitations was 1.87.");
hp("p61-hp-opt-pp", "treatment-received", "opt", "rate", "systematic-review", "opt",
  "Counting only self-sampling in the offer arm, participation with requiring a kit request was 7.8% versus 13.4% in controls.");
hp("p61-hp-opt-pp-relative", "treatment-received", "opt", "effect", "systematic-review", "opt",
  "Counting only self-sampling in the offer arm, the participation ratio for requiring a kit request versus usual invitations was 0.73.", ["imprecise"]);
hp("p61-hp-community-pp", "treatment-received", "community", "rate", "systematic-review", "community",
  "Counting only self-sampling in the offer arm, participation with community outreach was 15.6% versus 6% in controls.");
hp("p61-hp-community-pp-relative", "treatment-received", "community", "effect", "systematic-review", "community",
  "Counting only self-sampling in the offer arm, the participation ratio for community outreach versus usual invitations was 2.58.");
hp("p61-hp-door-pp", "treatment-received", "door", "rate", "systematic-review", "door",
  "Counting only self-sampling in the offer arm, participation with direct delivery by health workers was 94.2% versus 53.3% in controls.");
hp("p61-hp-door-pp-relative", "treatment-received", "door", "effect", "systematic-review", "door",
  "Counting only self-sampling in the offer arm, the participation ratio for direct delivery by health workers versus usual invitations was 1.99.", ["imprecise"]);
hp("p61-hp-mail-itt", "treatment-received", "mail", "rate", "systematic-review", "mail",
  "Counting either sampling route after the offer, participation with mailing kits directly was 24.8% versus 11.5% in controls.");
hp("p61-hp-mail-itt-relative", "treatment-received", "mail", "effect", "systematic-review", "mail",
  "Counting either sampling route after the offer, the participation ratio for mailing kits directly versus usual invitations was 2.33.");
hp("p61-hp-opt-itt", "treatment-received", "opt", "rate", "systematic-review", "opt",
  "Counting either sampling route after the offer, participation with requiring a kit request was 17.7% versus 13.4% in controls.");
hp("p61-hp-opt-itt-relative", "treatment-received", "opt", "effect", "systematic-review", "opt",
  "Counting either sampling route after the offer, the participation ratio for requiring a kit request versus usual invitations was 1.22.", ["imprecise"]);
hp("p61-hp-door-itt", "treatment-received", "door", "rate", "systematic-review", "door",
  "Counting either sampling route after the offer, participation with direct delivery by health workers was 94.6% versus 53.3% in controls.");
hp("p61-hp-door-itt-relative", "treatment-received", "door", "effect", "systematic-review", "door",
  "Counting either sampling route after the offer, the participation ratio for direct delivery by health workers versus usual invitations was 2.01.", ["imprecise"]);
hp("p61-hp-reminder", "treatment-received", "reminder", "rate", "systematic-review", "belgian",
  "In Belgium, 10.5% participated after a reminder letter and 8% without a reminder.");
hp("p61-hp-history", "treatment-received", "self", "rate", "systematic-review", "history",
  "The authors saw a tendency toward higher relative participation with self-sampling among women with the longest gaps in screening.");
hp("p61-hp-follow", "treatment-received", "positive", "rate", "single-arm", "follow",
  "Across studies reporting follow-up, 80.6% of women with a positive self-sample attended a follow-up examination.");
hp("p61-hp-adherence", "treatment-received", "self", "rate", "systematic-review", "adherence",
  "Among women testing positive, the ratio of follow-up attendance with self-sampling versus control was 0.91, with no clear difference.", ["subgroup"]);

export function appendPool61(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
    cohorts: [...slice.cohorts, ...extra.cohorts],
  });
}
