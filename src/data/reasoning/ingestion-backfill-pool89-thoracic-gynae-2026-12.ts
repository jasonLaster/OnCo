import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { PaperResultInput } from "@/lib/paper-result";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms } from "./sclc-treatment/bindings";
import { thoracic } from "./sclc-treatment/situations";
import { resistant } from "./ovarian-recurrent/situations";
import { advanced } from "./ovarian-maintenance/situations";
import batch from "../paper-results-fulltext-pool89-thoracic-gynae-2026-12.json";

// Europe PMC fullTextXML, SHA-256 before parsing.
// PMC5555437 d6086b4e9b54aa6418c1753716cba6b83e6e784a18c76a23e2687b0fe5093f0e
// PMC8601279 affd65757c676b788f24c57be16d5fc22c8e8c8becd84b9eed316e130159e80f
// PMC10346505 776914abb6419e3398b74c3e0113acd97747f64a8b09d5623ed0a2afe99181a0
// PMC11371093 542f01d223b75dfd1bcf742289625f5a1eab8d692781e3742846cd3b0dc9e7c7

// The lung and ovarian batches already quote some of these outcomes. Add graph
// metadata to the anonymous rows in the assembled catalogue without changing
// their source files or counting the same estimates twice.
type Clinical = Extract<PaperResultInput, { endpoint: string }>;
type Detail = Partial<Pick<Clinical, "analysis" | "analysisSet" | "timeOrigin" | "maturity" | "endpointDefinition" | "subgroup" | "hypothesisTest">>;
export function appendPool89Results(byPmid: Record<string, unknown[]>) {
  function identify(pmid: keyof typeof batch, index: number, kind: Clinical["kind"], endpoint: string,
    prefix: string, id: string, cohort: string, discriminator: string | number, detail: Detail = {}) {
    const row = byPmid[pmid][index] as Clinical;
    const group = row.subgroup?.definition ?? ("groups" in row && row.groups && typeof row.groups[0] === "object"
      ? row.groups[0].group : row.kind === "relative-effect" ? row.estimate : undefined);
    if (group !== discriminator || row.id || row.kind !== kind || row.endpoint !== endpoint || !row.source.text.startsWith(prefix)) {
      throw new Error(`Check original result for ${id} in PMID ${pmid}`);
    }
    byPmid[pmid][index] = { ...row, id, cohort, ...detail, source: { ...row.source, url: batch[pmid][0].source.url } };
  }
  identify("28642008", 2, "landmark-rate", "Overall survival", "2-year overall survival was 56% (95% CI 50–62) in ", "p89-convert-two-year", "sclc-convert", "Twice-daily radiotherapy", { timeOrigin: "randomization" });
  identify("28642008", 3, "landmark-rate", "Overall survival", "5-year overall survival was 34% (95% CI 27–41) in ", "p89-convert-five-year", "sclc-convert", "Twice-daily radiotherapy", { timeOrigin: "randomization" });
  identify("28642008", 4, "median-time-to-event", "Progression-free survival", "Median progression-free survival was 15·4 months (", "p89-convert-pfs-median", "sclc-convert", "Twice-daily radiotherapy", { timeOrigin: "randomization" });
  identify("28642008", 5, "relative-effect", "Progression-free survival", "Median progression-free survival was 15·4 months (", "p89-convert-pfs-hr", "sclc-convert", 1.12, { timeOrigin: "randomization" });
  identify("28642008", 6, "median-time-to-event", "Local progression-free survival", "Median local progression-free survival was 20·7 mo", "p89-convert-local", "sclc-convert", "Twice-daily radiotherapy", { timeOrigin: "randomization" });
  identify("28642008", 7, "median-time-to-event", "Metastatic progression-free survival", "Median local progression-free survival was 20·7 mo", "p89-convert-metastatic", "sclc-convert", "Twice-daily radiotherapy", { timeOrigin: "randomization" });
  identify("28642008", 8, "observed-proportion", "Radiotherapy delivered in the planned number of fractions", "The optimal number of fractions, as defined in the", "p89-convert-fractions", "p89-convert-concurrent", "Twice-daily radiotherapy");
  identify("28642008", 9, "observed-proportion", "Radiotherapy delivered in the planned overall treatment time", "Radiotherapy was delivered over the planned overal", "p89-convert-schedule", "p89-convert-concurrent", "Twice-daily radiotherapy");
  identify("28642008", 10, "observed-proportion", "Prophylactic cranial irradiation delivered", "Prophylactic cranial irradiation was delivered to ", "p89-convert-pci", "sclc-convert-all", "Twice-daily radiotherapy");
  identify("28642008", 11, "observed-proportion", "Grade 3 or 4 neutropenia", "The most common grade 3–4 adverse event was neutro", "p89-convert-neutropenia", "convert-toxicity-cohort", "Twice-daily radiotherapy");
  identify("28642008", 13, "observed-proportion", "Grade 3 or 4 acute oesophagitis", "grade 3–4 oesophagitis was reported in 47 (18%) of", "p89-convert-oesophagitis", "p89-convert-rt", "Twice-daily radiotherapy");
  identify("28642008", 14, "event-count", "Grade 3 to 5 radiation pneumonitis", "11 patients developed grade 3–5 radiation pneumoni", "p89-convert-pneumonitis", "p89-convert-rt", "Twice-daily radiotherapy");
  identify("28642008", 15, "event-count", "Death from lung cancer", "causes of death were lung cancer (152 vs 146), int", "p89-convert-cancer", "sclc-convert", "Twice-daily radiotherapy");
  identify("28642008", 16, "event-count", "Treatment-related death", "causes of death were lung cancer (152 vs 146), int", "p89-convert-related", "sclc-convert", "Twice-daily radiotherapy");
  identify("28642008", 17, "event-count", "Death from cardiovascular causes", "causes of death were lung cancer (152 vs 146), int", "p89-convert-cardiac", "sclc-convert", "Twice-daily radiotherapy");
  identify("28642008", 18, "event-count", "Intercurrent death", "causes of death were lung cancer (152 vs 146), int", "p89-convert-intercurrent", "sclc-convert", "Twice-daily radiotherapy");
  identify("34473544", 0, "median-time-to-event", "Overall survival", "Median OS was 10.1 months (95% CI, 8.3 to 14.1; ev", "p89-ninja-os-median", "ninja-cohort", "Nivolumab", { timeOrigin: "not-stated", hypothesisTest: { pValue: 0.808, relation: "equal", test: "Stratified log-rank", sidedness: "two-sided" }, maturity: { note: "At cutoff, 131 deaths were recorded with nivolumab and 125 with chemotherapy." }});
  identify("34473544", 2, "median-time-to-event", "Progression-free survival", "Median PFS was 2.0 (95% CI, 1.9 to 2.2) and 3.8 (9", "p89-ninja-pfs-median", "ninja-cohort", "Nivolumab", { timeOrigin: "randomization", analysisSet: "intention-to-treat" });
  identify("34473544", 3, "relative-effect", "Progression-free survival", "Median PFS was 2.0 (95% CI, 1.9 to 2.2) and 3.8 (9", "p89-ninja-pfs-hr", "ninja-cohort", 1.5, { timeOrigin: "randomization" });
  identify("34473544", 5, "relative-effect", "Objective response", "There was no statistical difference in ORR between", "p89-ninja-response-odds", "p89-ninja-evaluable", 0.6);
  identify("34473544", 8, "relative-effect", "Overall survival", "including patients who were PD-L1 (tumor proportio", "p89-ninja-pdl-os", "p89-ninja-pdl", "PD-L1 positive (tumour proportion score 1% or more)", { timeOrigin: "not-stated" });
  identify("34473544", 9, "relative-effect", "Overall survival", "including patients who were PD-L1 (tumor proportio", "p89-ninja-clear-os", "p89-ninja-clear", "Clear cell carcinoma (stratification factor)", { timeOrigin: "not-stated" });
  identify("34473544", 10, "relative-effect", "Overall survival", "including patients who were PD-L1 (tumor proportio", "p89-ninja-prior-os", "p89-ninja-prior", "One chemotherapy regimen already received after platinum resistance", { timeOrigin: "not-stated" });
  identify("34473544", 12, "reported-percentage", "Any treatment-related adverse event", "lower incidence of TRAEs (any grade) compared with", "p89-ninja-trae", "ninja-stop-cohort", "Nivolumab", { analysisSet: "safety" });
  identify("37440217", 1, "relative-effect", "Progression-free survival by blinded independent central review", "In the ITT population, mPFS was 24.8 months (95% C", "p89-prime-pfs-hr", "prime-cohort", 0.45, { timeOrigin: "randomization" });
  identify("37440217", 4, "median-time-to-event", "Time to first subsequent anticancer therapy or death", "In the ITT population, median TFST was 29.2 months", "p89-prime-tfst", "prime-cohort", "Niraparib", { timeOrigin: "randomization" });
  identify("37440217", 5, "relative-effect", "Time to first subsequent anticancer therapy or death", "In the ITT population, median TFST was 29.2 months", "p89-prime-tfst-hr", "prime-cohort", 0.45, { timeOrigin: "randomization" });
  identify("37440217", 7, "landmark-rate", "Alive at 24 months", "By the data cutoff, 65 patients (16.9%; 37 nirapar", "p89-prime-os-landmark", "prime-cohort", "Niraparib", { timeOrigin: "randomization", maturity: { final: false, eventsObserved: 65 }});
  identify("37440217", 2, "median-time-to-event", "Progression-free survival by blinded independent central review", "In the HRD subgroup, mPFS was not reached (95% CI,", "p89-prime-hrd-median", "p89-prime-hrd", "HRD: germline BRCA variant and/or positive tumour result on the BGI HRD assay", { timeOrigin: "randomization" });
  identify("37440217", 3, "relative-effect", "Progression-free survival by blinded independent central review", "In the HRD subgroup, mPFS was not reached (95% CI,", "p89-prime-hrd-hr", "p89-prime-hrd", "HRD: germline BRCA variant and/or positive tumour result on the BGI HRD assay", { timeOrigin: "randomization" });
  identify("37440217", 8, "median-time-to-event", "Progression-free survival by blinded independent central review", "Niraparib significantly prolonged mPFS vs placebo ", "p89-prime-brca-median", "p89-prime-brca", "Germline BRCA variant", { timeOrigin: "randomization" });
  identify("37440217", 9, "relative-effect", "Progression-free survival by blinded independent central review", "Niraparib significantly prolonged mPFS vs placebo ", "p89-prime-brca-hr", "p89-prime-brca", "Germline BRCA variant", { timeOrigin: "randomization" });
  identify("37440217", 10, "median-time-to-event", "Progression-free survival by blinded independent central review", "Niraparib significantly prolonged mPFS vs placebo ", "p89-prime-nonbrca-median", "p89-prime-nonbrca", "No germline BRCA variant", { timeOrigin: "randomization" });
  identify("37440217", 11, "relative-effect", "Progression-free survival by blinded independent central review", "Niraparib significantly prolonged mPFS vs placebo ", "p89-prime-nonbrca-hr", "p89-prime-nonbrca", "No germline BRCA variant", { timeOrigin: "randomization" });
  identify("37440217", 12, "median-time-to-event", "Progression-free survival by blinded independent central review", "In HRp and homologous recombination–indeterminate ", "p89-prime-hrp-median", "p89-prime-hrp", "No germline BRCA variant and negative tumour HRD assay", { timeOrigin: "randomization" });
  identify("37440217", 13, "relative-effect", "Progression-free survival by blinded independent central review", "In HRp and homologous recombination–indeterminate ", "p89-prime-hrp-hr", "p89-prime-hrp", "No germline BRCA variant and negative tumour HRD assay", { timeOrigin: "randomization" });
  identify("37440217", 14, "median-time-to-event", "Progression-free survival by blinded independent central review", "In HRp and homologous recombination–indeterminate ", "p89-prime-indeterminate-median", "p89-prime-indeterminate", "No germline BRCA variant and unknown tumour HRD status", { timeOrigin: "randomization" });
  identify("37440217", 15, "relative-effect", "Progression-free survival by blinded independent central review", "In HRp and homologous recombination–indeterminate ", "p89-prime-indeterminate-hr", "p89-prime-indeterminate", "No germline BRCA variant and unknown tumour HRD status", { timeOrigin: "randomization" });
  identify("37440217", 16, "median-time-to-event", "Progression-free survival by blinded independent central review", "Niraparib significantly extended mPFS vs placebo i", "p89-prime-optimal-median", "p89-prime-optimal", "Largest residual tumour 1 cm or less (R0 or R1)", { timeOrigin: "randomization" });
  identify("37440217", 17, "relative-effect", "Progression-free survival by blinded independent central review", "Niraparib significantly extended mPFS vs placebo i", "p89-prime-optimal-hr", "p89-prime-optimal", "Largest residual tumour 1 cm or less (R0 or R1)", { timeOrigin: "randomization" });
  identify("37440217", 18, "median-time-to-event", "Progression-free survival by blinded independent central review", "Niraparib significantly extended mPFS vs placebo i", "p89-prime-suboptimal-median", "p89-prime-suboptimal", "Largest residual tumour over 1 cm", { timeOrigin: "randomization" });
  identify("37440217", 19, "relative-effect", "Progression-free survival by blinded independent central review", "Niraparib significantly extended mPFS vs placebo i", "p89-prime-suboptimal-hr", "p89-prime-suboptimal", "Largest residual tumour over 1 cm", { timeOrigin: "randomization" });
  identify("38754056", 1, "reported-percentage", "Disease control (response or stable disease)", "One participant (2.4%) achieved a confirmed CR, an", "p89-opal-control", "opal-a-cohort", "Niraparib, dostarlimab and bevacizumab");
  identify("38754056", 3, "median-time-to-event", "Duration of response", "In participants with confirmed or unconfirmed resp", "p89-opal-duration", "p89-opal-any-response", "Niraparib, dostarlimab and bevacizumab", { endpointDefinition: "From first documentation of response until progression or death", subgroup: {definition: "Confirmed or unconfirmed response", basis: "observed-outcome", containedIn: "OPAL-A high-grade platinum-resistant ovarian cancer, all enrolled" }});
  identify("38754056", 4, "median-time-to-event", "Progression-free survival by investigator", "The investigator-assessed median PFS was 7.9 month", "p89-opal-pfs", "opal-a-cohort", "Niraparib, dostarlimab and bevacizumab", { timeOrigin: "start-of-treatment" });
  identify("38754056", 10, "observed-proportion", "Confirmed responders who had received bevacizumab before", "Of seven participants with a confirmed response, o", "p89-opal-prior", "p89-opal-confirmed", "Confirmed responders", { subgroup: {definition: "Confirmed responders", basis: "observed-outcome", containedIn: "OPAL-A high-grade platinum-resistant ovarian cancer, all enrolled" }, analysis: "exploratory" });
  identify("38754056", 7, "reported-percentage", "Niraparib dose reduction because of adverse events", "TEAEs led to niraparib dose reductions in 26 (63.4", "p89-opal-niraparib-reduction", "opal-a-stop-cohort", "Niraparib, dostarlimab and bevacizumab", { analysisSet: "safety" });
  identify("38754056", 8, "reported-percentage", "Niraparib dose delay because of adverse events", "TEAEs led to niraparib dose reductions in 26 (63.4", "p89-opal-niraparib-delay", "opal-a-stop-cohort", "Niraparib, dostarlimab and bevacizumab", { analysisSet: "safety" });
  identify("38754056", 19, "stated-comparison", "CD3+ T cells within the tumour, on treatment versus baseline", "In the multiplex immunofluorescence analysis, the ", "p89-opal-immune-t-cells", "p89-opal-immune", "Baseline");
  identify("38754056", 20, "stated-comparison", "CD3+CD8+ cytotoxic T cells within the tumour, on treatment versus baseline", "In the multiplex immunofluorescence analysis, the ", "p89-opal-immune-cytotoxic-t-cells", "p89-opal-immune", "Baseline");
  identify("38754056", 21, "stated-comparison", "CD3+CD4+ helper T cells within the tumour, on treatment versus baseline", "In the multiplex immunofluorescence analysis, the ", "p89-opal-immune-helper-t-cells", "p89-opal-immune", "Baseline");
  identify("38754056", 22, "stated-comparison", "CD3+/CD8+/granzyme B+ cytotoxic T cells within the tumour, on treatment versus baseline", "In the multiplex immunofluorescence analysis, the ", "p89-opal-immune-granzyme-b-positive-cytotoxic-t-cells", "p89-opal-immune", "Baseline");
  identify("38754056", 23, "stated-comparison", "CD163+ M2 macrophage marker within the tumour, on treatment versus baseline", "In the multiplex immunofluorescence analysis, the ", "p89-opal-immune-the-cd163-macrophage-marker", "p89-opal-immune", "Baseline");
  identify("38754056", 24, "stated-comparison", "Percentage of M2 macrophages within the tumour, on treatment versus baseline", "In the multiplex immunofluorescence analysis, the ", "p89-opal-immune-the-percentage-of-m2-macrophages", "p89-opal-immune", "Baseline");
  identify("38754056", 25, "stated-comparison", "Immune cell markers at baseline and their change on treatment, by clinical benefit", "Neither baseline immune cell markers nor changes i", "p89-opal-immune-benefit", "p89-opal-immune", "Clinical benefit");
  identify("38754056", 29, "stated-comparison", "Interferon alpha response pathway in baseline tumour samples, by clinical benefit", "Baseline samples for WTS were available from 25 pa", "p89-opal-alpha-benefit", "p89-opal-baseline", "Clinical benefit");
  for (const [pmid, rows] of Object.entries(batch)) byPmid[pmid].push(...rows);
}

function addition(): SliceAddition {
  return { cohorts: [], bindings: [], claims: [], defeaters: [] };
}
const sclc = addition(), recurrent = addition(), maintenance = addition();
const additions: Record<string, SliceAddition> = {
  "sclc-treatment": sclc,
  "ovarian-recurrent": recurrent,
  "ovarian-maintenance": maintenance,
};

export function appendPool89(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    claims: [...slice.claims, ...extra.claims],
    bindings: [...slice.bindings, ...extra.bindings],
    cohorts: [...slice.cohorts, ...extra.cohorts],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}

const ae = "adverse-event", stop = "treatment-discontinuation", care = "treatment-received";
const os = "overall-survival", pfs = "progression-free-survival", specific = "disease-specific-survival";
const orr = "objective-response", cr = "complete-response", progress = "clinical-progression";
const cardiac = "cardiac-event", time = "time-to-treatment", qol = "quality-of-life";
type Note = "prespecified" | "unresolved" | "analysis" | "subgroup" | "imprecise" | "immature" | "confounded" | "describe" | "intervention-only" | "comparator-only"
  | "randomization" | "not-stated" | "start-of-treatment";
type Treatment = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen">;

function report(slice: SliceAddition, situation: Situation, design: Treatment) {
  return (id: string, endpoint: Endpoint, statement: string, limit: string, ...notes: Note[]) => {
    const safety = endpoint === ae || endpoint === stop || endpoint === cardiac;
    const descriptive = safety || notes.includes("describe");
    const oneArm = notes.includes("intervention-only") || notes.includes("comparator-only");
    const unresolved = notes.includes("unresolved");
    const single = design.comparatorKind === "none" || oneArm || unresolved;
    const { comparatorKind, ...treatment } = design;
    if (unresolved) {
      treatment.intervention = [{ kind: "strategy", id: "convert-radiotherapy-schedule-unresolved" }, "cisplatin", "etoposide"];
      treatment.regimen = "Chemoradiotherapy with unresolved radiotherapy schedule";
      treatment.comparator = [];
    } else if (oneArm) {
      if (notes.includes("comparator-only")) {
        treatment.intervention = comparatorKind === "placebo" ? [{ kind: "strategy", id: "placebo" }] : design.comparator;
      }
      treatment.regimen = undefined;
      treatment.comparator = [];
    }
    const applicability: Record<string, string> = {};
    let timeOrigin: Clinical["timeOrigin"];
    for (const note of notes) {
      if (note === "randomization" || note === "not-stated" || note === "start-of-treatment") timeOrigin = note;
      if (note === "analysis" || note === "subgroup" || note === "immature") applicability[note] = limit;
      if (note === "imprecise") applicability.imprecise = "The interval includes no difference between groups.";
    }
    slice.bindings.push({ result: id, population: situation, endpoint, ...treatment, comparatorKind: single ? "none" : comparatorKind });
    slice.claims.push({
      id, statement, situation, ...treatment, outcome: { endpoint, timeOrigin },
      kind: safety ? "safety" : single || descriptive ? "rate" : "effect",
      evidence: [{ result: id, direction: "supports", applicability,
        inference: notes.includes("confounded") ? "rate-description" : single ? "single-arm" : descriptive ? "rate-description"
          : notes.includes("subgroup") || notes.includes("prespecified") ? "randomized-subgroup" : "randomized-comparison" }],
    });
    slice.defeaters.push({
      id: id + (single ? "-no-control" : "-limit"), kind: "undercutting",
      target: { claim: id }, basis: { result: id }, status: single ? "open" : "residual",
      statement: (unresolved ? "A reliable control comparison is unavailable. " : oneArm ? "This estimate describes one arm without a control estimate for comparison. " : single ? "OPAL-A had no concurrent control group. " : "") + limit
        + (notes.includes("confounded") ? " Exposure and follow-up can differ between groups." : ""),
    });
  };
}

const convert = report(sclc, thoracic, { ...arms.convert, comparatorKind: "active",
  regimen: "Once-daily versus twice-daily thoracic radiotherapy with cisplatin and etoposide" });
const ninja = report(recurrent, resistant, { intervention: ["nivolumab"],
  comparator: [{ kind: "strategy", id: "gemcitabine-or-liposomal-doxorubicin" }], comparatorKind: "active" });
const prime = report(maintenance, { ...advanced, platinumResponse: ["complete-or-partial"] },
  { intervention: ["niraparib"], comparator: [], comparatorKind: "placebo" });
const opal = report(recurrent, { ...resistant, ovarianGrade: ["high-grade"], priorParpInhibitor: ["naive"] },
  { intervention: ["niraparib", "dostarlimab", "bevacizumab"], comparator: [], comparatorKind: "none" });

const cSurvival = "CONVERT tested superiority of once-daily radiotherapy. Failure to show superiority cannot establish equivalence. Four randomised patients lacked follow-up.";
const delivery = "Treatment delivery depended on logistics and tolerability. Completion rates alone cannot establish which schedule controls cancer better.";
const cToxicity = "Chemotherapy toxicity required survival to the first assessment. Radiation toxicity required radiotherapy. The two populations differ and patients received chemotherapy too.";
const acuteTest = "The table gives a single test per toxicity across schedules. It cannot establish separate differences at each grade.";
const lateToxicity = "Late toxicity was assessed in fewer patients than acute toxicity. Death or loss to follow-up could prevent later events from being recorded.";
const otherToxicity = "The authors label both grade four lists as once daily. The schedule for each list remains uncertain. An unlisted event does not imply zero cases.";
const conflict = "The arm totals give three and eight treatment-related deaths, but the authors introduce their list of causes as twelve. The discrepancy remains unresolved.";
const cause = "Attribution of cause of death can be uncertain. A cause-specific count cannot replace the randomised overall survival analysis.";
const nSurvival = "The trial tested superiority and found no survival advantage. The main text does not define the overall survival clock.";
const nPfs = "Investigators knew the assigned treatment when assessing progression. Imaging was scheduled at intervals.";
const nResponse = "Response analysis required measurable disease and evaluable imaging after randomisation. Missing scans could change the comparison.";
const responders = "Response selects patients after randomisation. The responders in each group may differ, and few patients responded.";
const nQol = "The open-label design and small number of later questionnaires limit the comparison. The report gives no numerical between-group estimate here.";
const nSub = "NINJA lacked power to compare subgroups. The intervals include no difference and the subgroup estimates do not establish a predictive marker.";
const nSafety = "Only patients given study treatment contributed to safety. Investigators knew the assignment and included events for which they could not exclude a treatment cause.";
const pPfs = "PRIME enrolled patients responding to first-line platinum chemotherapy in China. The calendar cutoff came before the planned number of progression events.";
const pNext = "This endpoint combines starting another treatment with death. The timing of treatment also depends on clinical decisions.";
const pOs = "Overall survival was immature. Few deaths had occurred and the hazard ratio interval included no difference.";
const pStrata = "Subgroups overlap and the analyses lacked adjustment for multiple testing. A consistent direction does not establish equal benefit across groups.";
const pPost = "The authors analysed this subgroup separately after the original analysis plan. They did not adjust for multiple comparisons.";
const pMarker = "This comparison is confined to placebo recipients. The study used an unvalidated assay, and prognosis on placebo cannot establish differential benefit from niraparib.";
const pSafety = "All randomised patients received treatment, but exposure lasted longer on niraparib. A treatment-emergent event can have other causes.";
const pRare = "An isolated case after chemotherapy cannot establish how much niraparib contributed to the event.";
const oResponse = "Investigators assessed response. Two participants missed their first scan and remained in the efficacy denominator.";
const oDuration = "The estimate starts at first response and includes unconfirmed responses. It cannot describe all participants who started treatment.";
const oPrior = "Prior bevacizumab use among responders gives no response probability for people who had previously received that drug.";
const oPfs = "The cohort was small and selected for prior treatment. Historical comparisons cannot isolate an effect of adding either antibody.";
const oSafety = "Participants received three drugs. Events during treatment can reflect the cancer, prior treatment or any component of the regimen.";
const attribution = "The agents have overlapping toxicities. Attribution to individual drugs reflects investigator judgement.";
const oBaseline = "Baseline marker prevalence describes the study population. It cannot establish a marker's ability to select treatment.";
const oLab = "Only participants with available samples contributed. Few responded and the exploratory associations cannot identify who benefits from the combination.";
const oImmune = "The paired immunofluorescence analysis contained only stable or progressive disease. A change in immune cells does not demonstrate tumour response.";

// CONVERT · PMID 28642008. Tables list twice daily first. The hazard ratios
// and the slice treatment contrast use once daily versus twice daily.
sclc.cohorts.push({ id: "p89-convert-rt", description: "CONVERT patients assessed for acute radiotherapy toxicity", containedIn: "sclc-convert", n: 500, trial: "convert", overlapsWith: ["convert-toxicity-cohort"] });
sclc.cohorts.push({ id: "p89-convert-late", description: "CONVERT patients assessed for late radiotherapy toxicity", containedIn: "p89-convert-rt", n: 481, trial: "convert" });
sclc.cohorts.push({ id: "p89-convert-concurrent", description: "CONVERT patients given concurrent chemoradiotherapy", containedIn: "sclc-convert-all", n: 489, trial: "convert", overlapsWith: ["p89-convert-rt", "convert-toxicity-cohort"] });
sclc.cohorts.push({ id: "p89-convert-any-rt", description: "CONVERT radiotherapy delivery analysis including one unknown schedule", containedIn: "sclc-convert-all", n: 501, trial: "convert", overlapsWith: ["p89-convert-rt", "p89-convert-concurrent"] });
sclc.cohorts.push({ id: "p89-convert-acute-twice-daily", description: "CONVERT twice-daily group assessed for chemotherapy toxicity", containedIn: "convert-toxicity-cohort", n: 266, trial: "convert" });
sclc.cohorts.push({ id: "p89-convert-acute-once-daily", description: "CONVERT once-daily group assessed for chemotherapy toxicity", containedIn: "convert-toxicity-cohort", n: 263, trial: "convert" });
sclc.cohorts.push({ id: "p89-convert-radiation-twice-daily", description: "CONVERT twice-daily group assessed for acute radiation toxicity", containedIn: "p89-convert-rt", n: 254, trial: "convert" });
sclc.cohorts.push({ id: "p89-convert-late-once-daily", description: "CONVERT once-daily group assessed for late radiation toxicity", containedIn: "p89-convert-late", n: 233, trial: "convert" });
convert("p89-convert-two-year", os, "In CONVERT, at 2 years, estimated overall survival was 56% with twice-daily and 51% with once-daily radiotherapy.", cSurvival, "randomization");
convert("p89-convert-five-year", os, "In CONVERT, at 5 years, estimated overall survival was 34% with twice-daily and 31% with once-daily radiotherapy.", cSurvival, "randomization");
convert("p89-convert-pfs-median", pfs, "In CONVERT, median progression-free survival was 15.4 months with twice-daily and 14.3 months with once-daily radiotherapy.", cSurvival, "randomization");
convert("p89-convert-pfs-hr", pfs, "In CONVERT, the hazard ratio for progression or death with once-daily versus twice-daily radiotherapy was 1.12 (95% CI 0.92 to 1.38).", cSurvival, "randomization", "imprecise");
convert("p89-convert-local", pfs, "In CONVERT, median local progression-free survival was 20.7 months with twice-daily and 17.9 months with once-daily radiotherapy.", cSurvival, "randomization");
convert("p89-convert-metastatic", pfs, "In CONVERT, median metastatic progression-free survival was 20.2 months with twice-daily and 16.6 months with once-daily radiotherapy.", cSurvival, "randomization");
convert("p89-convert-deaths", os, "By the CONVERT cutoff, 164 of 273 patients in the twice-daily group and 176 of 270 in the once-daily group had died.", cSurvival);
convert("p89-convert-progression", progress, "By the CONVERT cutoff, disease had progressed in 181 of 273 participants with twice-daily and 189 of 270 with once-daily radiotherapy.", cSurvival);
convert("p89-convert-fractions", care, "In CONVERT, with twice-daily and once-daily radiotherapy respectively, 213 of 249 and 192 of 240 received the planned number of fractions.", delivery, "describe");
convert("p89-convert-schedule", care, "In CONVERT, with twice-daily and once-daily radiotherapy respectively, 158 of 249 and 114 of 240 completed radiotherapy in the planned time.", delivery, "describe");
convert("p89-convert-pci", care, "In CONVERT, with twice-daily and once-daily radiotherapy respectively, 229 of 274 and 220 of 273 received prophylactic cranial irradiation.", delivery, "describe");
convert("p89-convert-neutropenia", ae, "In CONVERT, with twice-daily and once-daily radiotherapy respectively, grade 3 or 4 neutropenia affected 197 of 266 and 170 of 263 patients.", cToxicity);
convert("p89-convert-oesophagitis", ae, "In CONVERT, with twice-daily and once-daily radiotherapy respectively, grade 3 or 4 acute oesophagitis affected 47 of 254 and 47 of 246 patients.", cToxicity);
convert("p89-convert-pneumonitis", ae, "In CONVERT, with twice-daily and once-daily radiotherapy respectively, grade 3 to 5 pneumonitis affected five and six patients.", cToxicity);
convert("p89-convert-cancer", specific, "CONVERT reported 152 and 146 deaths from lung cancer in the twice-daily and once-daily groups respectively.", cause);
convert("p89-convert-related", ae, "CONVERT reported three and eight treatment-related deaths in the twice-daily and once-daily groups respectively.", conflict);
convert("p89-convert-cardiac", cardiac, "CONVERT reported three and eight cardiovascular deaths in the twice-daily and once-daily groups respectively.", cause);
convert("p89-convert-intercurrent", os, "CONVERT reported six and 14 intercurrent deaths in the twice-daily and once-daily groups respectively.", cause);
convert("p89-convert-fatal-lung", ae, "For radiation pneumonitis, CONVERT listed 1 treatment-related death in the twice-daily group and 2 in the once-daily group.", conflict);
convert("p89-convert-fatal-dementia", ae, "For dementia possibly related to cranial irradiation, CONVERT listed 0 treatment-related deaths in the twice-daily group and 1 in the once-daily group.", conflict);
convert("p89-convert-fatal-sepsis", ae, "For neutropenic sepsis, CONVERT listed 1 treatment-related death in the twice-daily group and 3 in the once-daily group.", conflict);
convert("p89-convert-fatal-shock", ae, "For septic shock, CONVERT listed 1 treatment-related death in the twice-daily group and 0 in the once-daily group.", conflict);
convert("p89-convert-fatal-pneumonia", ae, "For bronchial pneumonia, CONVERT listed 0 treatment-related deaths in the twice-daily group and 2 in the once-daily group.", conflict);
convert("p89-convert-fatal-ischaemia", ae, "For peripheral vascular ischaemia, CONVERT listed 1 treatment-related death in the twice-daily group and 0 in the once-daily group.", conflict);
convert("p89-convert-acute-nausea-2", ae, "In CONVERT, acute grade 1 or 2 nausea was recorded in 172 of 266 in the twice-daily group and 171 of 263 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-nausea-3", ae, "In CONVERT, acute grade 3 nausea was recorded in 23 of 266 in the twice-daily group and 26 of 263 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-vomiting-2", ae, "In CONVERT, acute grade 1 or 2 vomiting was recorded in 105 of 266 in the twice-daily group and 95 of 263 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-vomiting-3", ae, "In CONVERT, acute grade 3 vomiting was recorded in 13 of 266 in the twice-daily group and 13 of 263 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-mucositis-2", ae, "In CONVERT, acute grade 1 or 2 mucositis was recorded in 88 of 266 in the twice-daily group and 87 of 263 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-mucositis-3", ae, "In CONVERT, acute grade 3 mucositis was recorded in 3 of 266 in the twice-daily group and 5 of 263 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-mucositis-4", ae, "In CONVERT, acute grade 4 mucositis was recorded in 1 of 263 in the once-daily group.", cToxicity, "confounded", "intervention-only");
convert("p89-convert-acute-fatigue-2", ae, "In CONVERT, acute grade 1 or 2 fatigue was recorded in 212 of 266 in the twice-daily group and 216 of 263 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-fatigue-3", ae, "In CONVERT, acute grade 3 fatigue was recorded in 31 of 266 in the twice-daily group and 31 of 263 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-fatigue-4", ae, "In CONVERT, acute grade 4 fatigue was recorded in 2 of 263 in the once-daily group.", cToxicity, "confounded", "intervention-only");
convert("p89-convert-acute-neuropathy-motor-2", ae, "In CONVERT, acute grade 1 or 2 neuropathy (motor) was recorded in 12 of 266 in the twice-daily group and 15 of 263 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-neuropathy-motor-3", ae, "In CONVERT, acute grade 3 neuropathy (motor) was recorded in 1 of 266 in the twice-daily group and 2 of 263 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-neuropathy-sensory-2", ae, "In CONVERT, acute grade 1 or 2 neuropathy (sensory) was recorded in 63 of 266 in the twice-daily group and 61 of 263 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-neuropathy-sensory-3", ae, "In CONVERT, acute grade 3 neuropathy (sensory) was recorded in 3 of 266 in the twice-daily group and 5 of 263 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-neuropathy-sensory-4", ae, "In CONVERT, acute grade 4 neuropathy (sensory) was recorded in 1 of 266 in the twice-daily group.", cToxicity, "confounded", "comparator-only");
convert("p89-convert-acute-neuropathy-sensory-5", ae, "In CONVERT, acute grade 5 neuropathy (sensory) was recorded in 1 of 266 in the twice-daily group.", cToxicity, "confounded", "comparator-only");
convert("p89-convert-acute-infection-2", ae, "In CONVERT, acute grade 1 or 2 infection was recorded in 43 of 266 in the twice-daily group and 52 of 263 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-infection-3", ae, "In CONVERT, acute grade 3 infection was recorded in 27 of 266 in the twice-daily group and 27 of 263 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-infection-4", ae, "In CONVERT, acute grade 4 infection was recorded in 7 of 266 in the twice-daily group and 2 of 263 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-infection-5", ae, "In CONVERT, acute grade 5 infection was recorded in 2 of 263 in the once-daily group.", cToxicity, "confounded", "intervention-only");
convert("p89-convert-acute-anaemia-2", ae, "In CONVERT, acute grade 1 or 2 anaemia was recorded in 194 of 266 in the twice-daily group and 184 of 263 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-anaemia-3", ae, "In CONVERT, acute grade 3 anaemia was recorded in 32 of 266 in the twice-daily group and 34 of 263 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-anaemia-4", ae, "In CONVERT, acute grade 4 anaemia was recorded in 1 of 266 in the twice-daily group and 1 of 263 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-febrile-neutropenia-3", ae, "In CONVERT, acute grade 3 febrile neutropenia was recorded in 49 of 266 in the twice-daily group and 38 of 263 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-febrile-neutropenia-4", ae, "In CONVERT, acute grade 4 febrile neutropenia was recorded in 13 of 266 in the twice-daily group and 8 of 263 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-febrile-neutropenia-5", ae, "In CONVERT, acute grade 5 febrile neutropenia was recorded in 1 of 266 in the twice-daily group and 3 of 263 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-neutropenia-2", ae, "In CONVERT, acute grade 1 or 2 neutropenia was recorded in 38 of 266 in the twice-daily group and 47 of 263 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-neutropenia-3", ae, "In CONVERT, acute grade 3 neutropenia was recorded in 68 of 266 in the twice-daily group and 69 of 263 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-anorexia-2", ae, "In CONVERT, acute grade 1 or 2 anorexia was recorded in 135 of 266 in the twice-daily group and 129 of 263 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-anorexia-3", ae, "In CONVERT, acute grade 3 anorexia was recorded in 18 of 266 in the twice-daily group and 21 of 263 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-other-2", ae, "In CONVERT, acute grade 1 or 2 other toxicity was recorded in 150 of 266 in the twice-daily group and 177 of 263 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-other-3", ae, "In CONVERT, acute grade 3 other toxicity was recorded in 65 of 266 in the twice-daily group and 44 of 263 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-other-4", ae, "In CONVERT, acute grade 4 other toxicity was recorded in 9 of 266 in the twice-daily group and 8 of 263 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-other-5", ae, "In CONVERT, acute grade 5 other toxicity was recorded in 1 of 266 in the twice-daily group and 1 of 263 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-oesophagitis-2", ae, "In CONVERT, acute grade 1 or 2 oesophagitis was recorded in 159 of 254 in the twice-daily group and 135 of 246 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-oesophagitis-3", ae, "In CONVERT, acute grade 3 oesophagitis was recorded in 46 of 254 in the twice-daily group and 47 of 246 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-oesophagitis-4", ae, "In CONVERT, acute grade 4 oesophagitis was recorded in 1 of 254 in the twice-daily group.", cToxicity, "confounded", "comparator-only");
convert("p89-convert-acute-pneumonitis-2", ae, "In CONVERT, acute grade 1 or 2 pneumonitis was recorded in 51 of 254 in the twice-daily group and 49 of 246 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-pneumonitis-3", ae, "In CONVERT, acute grade 3 pneumonitis was recorded in 3 of 254 in the twice-daily group and 3 of 246 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-pneumonitis-4", ae, "In CONVERT, acute grade 4 pneumonitis was recorded in 1 of 254 in the twice-daily group and 1 of 246 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-acute-pneumonitis-5", ae, "In CONVERT, acute grade 5 pneumonitis was recorded in 1 of 254 in the twice-daily group and 2 of 246 in the once-daily group.", cToxicity, "confounded");
convert("p89-convert-late-dermatitis-2", ae, "In CONVERT, late grade 1 or 2 dermatitis was recorded in 15 of 248 in the twice-daily group and 17 of 233 in the once-daily group.", lateToxicity, "confounded");
convert("p89-convert-late-oesophagitis-2", ae, "In CONVERT, late grade 1 or 2 oesophagitis was recorded in 29 of 248 in the twice-daily group and 39 of 233 in the once-daily group.", lateToxicity, "confounded");
convert("p89-convert-late-oesophagitis-3", ae, "In CONVERT, late grade 3 oesophagitis was recorded in 4 of 233 in the once-daily group.", lateToxicity, "confounded", "intervention-only");
convert("p89-convert-late-test-oesophagitis", ae, "CONVERT compared late grade 3 or 4 oesophagitis across schedules (P = 0.06).", lateToxicity, "confounded");
convert("p89-convert-late-oesophageal-stricture-or-fistula-2", ae, "In CONVERT, late grade 1 or 2 oesophageal stricture or fistula was recorded in 8 of 248 in the twice-daily group and 6 of 233 in the once-daily group.", lateToxicity, "confounded");
convert("p89-convert-late-oesophageal-stricture-or-fistula-3", ae, "In CONVERT, late grade 3 oesophageal stricture or fistula was recorded in 1 of 233 in the once-daily group.", lateToxicity, "confounded", "intervention-only");
convert("p89-convert-late-test-oesophageal-stricture-or-fistula", ae, "CONVERT compared late grade 3 or 4 oesophageal stricture or fistula across schedules (P = 0.48).", lateToxicity, "confounded");
convert("p89-convert-late-pulmonary-fibrosis-2", ae, "In CONVERT, late grade 1 or 2 pulmonary fibrosis was recorded in 119 of 248 in the twice-daily group and 106 of 233 in the once-daily group.", lateToxicity, "confounded");
convert("p89-convert-late-pulmonary-fibrosis-3", ae, "In CONVERT, late grade 3 pulmonary fibrosis was recorded in 3 of 248 in the twice-daily group and 2 of 233 in the once-daily group.", lateToxicity, "confounded");
convert("p89-convert-late-test-pulmonary-fibrosis", ae, "CONVERT compared late grade 3 or 4 pulmonary fibrosis across schedules (P > 0.99).", lateToxicity, "confounded");
convert("p89-convert-late-pneumonitis-2", ae, "In CONVERT, late grade 1 or 2 pneumonitis was recorded in 71 of 248 in the twice-daily group and 70 of 233 in the once-daily group.", lateToxicity, "confounded");
convert("p89-convert-late-pneumonitis-3", ae, "In CONVERT, late grade 3 pneumonitis was recorded in 5 of 248 in the twice-daily group and 5 of 233 in the once-daily group.", lateToxicity, "confounded");
convert("p89-convert-late-pneumonitis-4", ae, "In CONVERT, late grade 4 pneumonitis was recorded in 1 of 248 in the twice-daily group and 1 of 233 in the once-daily group.", lateToxicity, "confounded");
convert("p89-convert-late-test-pneumonitis", ae, "CONVERT compared late grade 3 or 4 pneumonitis across schedules (P = 0.9).", lateToxicity, "confounded");
convert("p89-convert-late-myelitis-2", ae, "In CONVERT, late grade 1 or 2 myelitis was recorded in 1 of 248 in the twice-daily group and 8 of 233 in the once-daily group.", lateToxicity, "confounded");
convert("p89-convert-late-other-2", ae, "In CONVERT, late grade 1 or 2 other toxicity was recorded in 131 of 248 in the twice-daily group and 113 of 233 in the once-daily group.", lateToxicity, "confounded");
convert("p89-convert-late-other-3", ae, "In CONVERT, late grade 3 other toxicity was recorded in 20 of 248 in the twice-daily group and 18 of 233 in the once-daily group.", lateToxicity, "confounded");
convert("p89-convert-late-other-4", ae, "In CONVERT, late grade 4 other toxicity was recorded in 3 of 248 in the twice-daily group and 2 of 233 in the once-daily group.", lateToxicity, "confounded");
convert("p89-convert-late-test-other", ae, "CONVERT compared late grade 3 or 4 other toxicity across schedules (P = 0.78).", lateToxicity, "confounded");
convert("p89-convert-cycles-0", care, "CONVERT recorded 0 chemotherapy cycles for 6 of 274 in the twice-daily and 7 of 273 in the once-daily group.", delivery, "describe");
convert("p89-convert-cycles-1", care, "CONVERT recorded 1 chemotherapy cycle for 15 of 274 in the twice-daily and 15 of 273 in the once-daily group.", delivery, "describe");
convert("p89-convert-cycles-2", care, "CONVERT recorded 2 chemotherapy cycles for 8 of 274 in the twice-daily and 6 of 273 in the once-daily group.", delivery, "describe");
convert("p89-convert-cycles-3", care, "CONVERT recorded 3 chemotherapy cycles for 23 of 274 in the twice-daily and 24 of 273 in the once-daily group.", delivery, "describe");
convert("p89-convert-cycles-4", care, "CONVERT recorded 4 chemotherapy cycles for 161 of 274 in the twice-daily and 156 of 273 in the once-daily group.", delivery, "describe");
convert("p89-convert-cycles-5", care, "CONVERT recorded 5 chemotherapy cycles for 5 of 274 in the twice-daily and 12 of 273 in the once-daily group.", delivery, "describe");
convert("p89-convert-cycles-6", care, "CONVERT recorded 6 chemotherapy cycles for 56 of 274 in the twice-daily and 53 of 273 in the once-daily group.", delivery, "describe");
convert("p89-convert-concurrent-cycles-1", care, "CONVERT recorded 1 chemotherapy cycle during concurrent treatment for 3 of 249 in the twice-daily and 1 of 240 in the once-daily group.", delivery, "describe");
convert("p89-convert-concurrent-cycles-2", care, "CONVERT recorded 2 chemotherapy cycles during concurrent treatment for 5 of 249 in the twice-daily and 5 of 240 in the once-daily group.", delivery, "describe");
convert("p89-convert-concurrent-cycles-3", care, "CONVERT recorded 3 chemotherapy cycles during concurrent treatment for 21 of 249 in the twice-daily and 20 of 240 in the once-daily group.", delivery, "describe");
convert("p89-convert-concurrent-cycles-4", care, "CONVERT recorded 4 chemotherapy cycles during concurrent treatment for 161 of 249 in the twice-daily and 150 of 240 in the once-daily group.", delivery, "describe");
convert("p89-convert-concurrent-cycles-5", care, "CONVERT recorded 5 chemotherapy cycles during concurrent treatment for 5 of 249 in the twice-daily and 12 of 240 in the once-daily group.", delivery, "describe");
convert("p89-convert-concurrent-cycles-6", care, "CONVERT recorded 6 chemotherapy cycles during concurrent treatment for 54 of 249 in the twice-daily and 52 of 240 in the once-daily group.", delivery, "describe");
convert("p89-convert-concurrent-rt", care, "CONVERT recorded concurrent chemoradiotherapy for 249 of 274 in the twice-daily and 240 of 273 in the once-daily group.", delivery, "describe");
convert("p89-convert-sequential-rt", care, "CONVERT recorded sequential chemoradiotherapy for 5 of 274 in the twice-daily and 6 of 273 in the once-daily group.", delivery, "describe");
convert("p89-convert-no-rt", care, "CONVERT recorded no radiotherapy for 20 of 274 in the twice-daily and 26 of 273 in the once-daily group.", delivery, "describe");
convert("p89-convert-imrt", care, "CONVERT recorded intensity-modulated radiotherapy for 40 of 254 in the twice-daily and 43 of 247 in the once-daily group.", delivery, "describe");
convert("p89-convert-full", care, "In CONVERT, 245 of 249 twice-daily and 199 of 240 once-daily recipients had the full dose of radiotherapy.", delivery, "describe");
convert("p89-convert-early", care, "In CONVERT, 15 of 249 twice-daily and 41 of 240 once-daily recipients had a shorter course than planned.", delivery, "describe");
convert("p89-convert-deviation", care, "In CONVERT, 24 of 249 twice-daily and 43 of 240 once-daily recipients had a minor delay in radiotherapy completion.", delivery, "describe");
convert("p89-convert-violation", care, "In CONVERT, 52 of 249 twice-daily and 42 of 240 once-daily recipients had a delay classified as a protocol violation.", delivery, "describe");
convert("p89-convert-full-dose-test", care, "In CONVERT, more patients received the full radiotherapy dose on the twice-daily schedule (P < 0.0001).", delivery, "describe");
convert("p89-convert-local-test", pfs, "CONVERT found no statistically significant difference in local progression-free survival (P = 0.2).", cSurvival, "randomization");
convert("p89-convert-metastatic-test", pfs, "CONVERT found no statistically significant difference in metastatic progression-free survival (P = 0.24).", cSurvival, "randomization");
convert("p89-convert-other-diarrhoea", ae, "For grade 3 diarrhoea, the CONVERT footnote reports 3 in the twice-daily group and 7 in the once-daily group.", otherToxicity, "confounded");
convert("p89-convert-other-hyponatremia", ae, "For grade 3 hyponatremia, the CONVERT footnote reports 1 in the twice-daily group and 1 in the once-daily group.", otherToxicity, "confounded");
convert("p89-convert-other-urinary-retention", ae, "For grade 3 urinary retention, the CONVERT footnote reports 5 in the once-daily group.", otherToxicity, "confounded", "intervention-only");
convert("p89-convert-other-dysphagia", ae, "For grade 3 dysphagia, the CONVERT footnote reports 8 in the twice-daily group and 5 in the once-daily group.", otherToxicity, "confounded");
convert("p89-convert-other-lymphopenia", ae, "For grade 3 lymphopenia, the CONVERT footnote reports 8 in the twice-daily group and 6 in the once-daily group.", otherToxicity, "confounded");
convert("p89-convert-other-constipation", ae, "For grade 3 constipation, the CONVERT footnote reports 7 in the twice-daily group.", otherToxicity, "confounded", "comparator-only");
convert("p89-convert-other-dyspnoea", ae, "For grade 3 dyspnoea, the CONVERT footnote reports 8 in the twice-daily group.", otherToxicity, "confounded", "comparator-only");
convert("p89-convert-other-leucopenia", ae, "For grade 3 leucopenia, the CONVERT footnote reports 4 in the twice-daily group.", otherToxicity, "confounded", "comparator-only");
convert("p89-convert-other-severe", ae, "The CONVERT footnote labels both lists of other grade 4 toxicities as once daily, leaving their allocation uncertain.", otherToxicity, "confounded", "unresolved");
convert("p89-convert-unresolved-pulmonary-embolism", ae, "For grade 4 pulmonary embolism, the CONVERT footnote reports 4 in the first list and 2 in the second list. Both lists carry the same schedule label.", otherToxicity, "confounded", "unresolved");
convert("p89-convert-unresolved-hyponatremia", ae, "For grade 4 hyponatremia, the CONVERT footnote reports 2 in the first list and 3 in the second list. Both lists carry the same schedule label.", otherToxicity, "confounded", "unresolved");
convert("p89-convert-unresolved-dyspnoea", ae, "For grade 4 dyspnoea, the CONVERT footnote reports 1 in the first list. Both lists carry the same schedule label.", otherToxicity, "confounded", "unresolved");
convert("p89-convert-unresolved-myocardial-infarction", ae, "For grade 4 myocardial infarction, the CONVERT footnote reports 1 in the first list. Both lists carry the same schedule label.", otherToxicity, "confounded", "unresolved");
convert("p89-convert-unresolved-lymphopenia", ae, "For grade 4 lymphopenia, the CONVERT footnote reports 3 in the second list. Both lists carry the same schedule label.", otherToxicity, "confounded", "unresolved");
convert("p89-convert-unresolved-fast-atrial-fibrillation", ae, "For grade 4 fast atrial fibrillation, the CONVERT footnote reports 1 in the second list. Both lists carry the same schedule label.", otherToxicity, "confounded", "unresolved");
convert("p89-convert-acute-test-nausea", ae, "For acute nausea, CONVERT reported a comparison across radiotherapy schedules (P = 0.63).", acuteTest, "confounded");
convert("p89-convert-acute-test-vomiting", ae, "For acute vomiting, CONVERT reported a comparison across radiotherapy schedules (P = 0.99).", acuteTest, "confounded");
convert("p89-convert-acute-test-mucositis", ae, "For acute mucositis, CONVERT reported a comparison across radiotherapy schedules (P = 0.34).", acuteTest, "confounded");
convert("p89-convert-acute-test-fatigue", ae, "For acute fatigue, CONVERT reported a comparison across radiotherapy schedules (P = 0.77).", acuteTest, "confounded");
convert("p89-convert-acute-test-neuropathy-motor", ae, "For acute neuropathy (motor), CONVERT reported a comparison across radiotherapy schedules (P = 0.62).", acuteTest, "confounded");
convert("p89-convert-acute-test-neuropathy-sensory", ae, "For acute neuropathy (sensory), CONVERT reported a comparison across radiotherapy schedules (P > 0.99).", acuteTest, "confounded");
convert("p89-convert-acute-test-infection", ae, "For acute infection, CONVERT reported a comparison across radiotherapy schedules (P = 0.52).", acuteTest, "confounded");
convert("p89-convert-acute-test-anaemia", ae, "For acute anaemia, CONVERT reported a comparison across radiotherapy schedules (P = 0.72).", acuteTest, "confounded");
convert("p89-convert-acute-test-febrile-neutropenia", ae, "For acute febrile neutropenia, CONVERT reported a comparison across radiotherapy schedules (P = 0.13).", acuteTest, "confounded");
convert("p89-convert-acute-test-neutropenia", ae, "For acute neutropenia, CONVERT reported a comparison across radiotherapy schedules (P = 0.05).", acuteTest, "confounded");
convert("p89-convert-acute-test-anorexia", ae, "For acute anorexia, CONVERT reported a comparison across radiotherapy schedules (P = 0.6).", acuteTest, "confounded");
convert("p89-convert-acute-test-other-toxicities", ae, "For acute other toxicities, CONVERT reported a comparison across radiotherapy schedules (P = 0.02).", acuteTest, "confounded");
convert("p89-convert-acute-test-oesophagitis", ae, "For acute oesophagitis, CONVERT reported a comparison across radiotherapy schedules (P = 0.85).", acuteTest, "confounded");
convert("p89-convert-acute-test-pneumonitis", ae, "For acute pneumonitis, CONVERT reported a comparison across radiotherapy schedules (P = 0.7).", acuteTest, "confounded");
convert("p89-convert-cycles-test", care, "CONVERT compared the number of chemotherapy cycles between schedules (P = 0.89).", delivery, "describe");
convert("p89-convert-radiotherapy-test", care, "CONVERT compared radiotherapy delivery between schedules (P = 0.6).", delivery, "describe");
convert("p89-convert-imrt-test", care, "CONVERT compared use of intensity-modulated radiotherapy between schedules (P = 0.59).", delivery, "describe");
convert("p89-convert-pci-test", care, "CONVERT compared use of prophylactic cranial irradiation between schedules (P = 0.36).", delivery, "describe");

// NINJA · PMID 34473544. Tables and the subgroup forest plot are graphics.
// Only values also printed in the XML prose are used here.
recurrent.cohorts.push({ id: "p89-ninja-evaluable", description: "NINJA patients with measurable disease and evaluable follow-up imaging", containedIn: "ninja-cohort", n: 233, overlapsWith: ["ninja-stop-cohort"] });
recurrent.cohorts.push({ id: "p89-ninja-responders", description: "NINJA patients with complete or partial response", containedIn: "p89-ninja-evaluable", n: 24 });
recurrent.cohorts.push({ id: "p89-ninja-nivolumab", description: "NINJA nivolumab safety population", containedIn: "ninja-stop-cohort", n: 156 });
recurrent.cohorts.push({ id: "p89-ninja-chemotherapy", description: "NINJA chemotherapy safety population", containedIn: "ninja-stop-cohort", n: 155 });
ninja("p89-ninja-os-median", os, "In NINJA, median overall survival was 10.1 months with nivolumab and 12.1 months with chemotherapy.", nSurvival, "not-stated");
ninja("p89-ninja-pfs-median", pfs, "In NINJA, median progression-free survival was 2.0 months with nivolumab and 3.8 months with chemotherapy.", nPfs, "randomization");
ninja("p89-ninja-pfs-hr", pfs, "In NINJA, the hazard ratio for progression or death with nivolumab versus chemotherapy was 1.5 (95% CI 1.2 to 1.9).", nPfs, "randomization");
ninja("p89-ninja-response-odds", orr, "In evaluable NINJA participants, the odds ratio for response with nivolumab versus chemotherapy was 0.6 (95% CI 0.2 to 1.3).", nResponse, "imprecise");
ninja("p89-ninja-response", orr, "In the NINJA response analysis, 7.6% responded with nivolumab and 13.2% with chemotherapy.", nResponse);
ninja("p89-ninja-shrinkage", orr, "In NINJA, nine patients on nivolumab and 15 on chemotherapy had a complete or partial response with at least 30% shrinkage.", nResponse);
ninja("p89-ninja-dor", orr, "Among NINJA responders, median response duration was 18.7 months with nivolumab and 7.4 months with chemotherapy.", responders, "subgroup", "describe");
ninja("p89-ninja-ttr", orr, "Among NINJA responders, the authors described time to response with nivolumab as similar to or shorter than with chemotherapy.", responders, "randomization", "describe");
ninja("p89-ninja-qol-fact", qol, "In NINJA, mean FACT-O total score values were similar between groups at most visits through about week 100.", nQol);
ninja("p89-ninja-qol-eq", qol, "In NINJA, mean EQ-5D index values were similar between groups at most visits through about week 100.", nQol);
ninja("p89-ninja-qol-vas", qol, "In NINJA, mean EQ-5D visual analogue scale values were similar between groups at most visits through about week 100.", nQol);
recurrent.cohorts.push({ id: "p89-ninja-pdl", description: "NINJA participants with PD-L1 tumour proportion score of at least 1%", containedIn: "ninja-cohort" });
ninja("p89-ninja-pdl-os", os, "In NINJA participants with PD-L1 tumour proportion score of at least 1%, the hazard ratio for death with nivolumab versus chemotherapy was 1.09 (95% CI 0.73 to 1.64).", nSub, "not-stated", "analysis", "prespecified", "imprecise");
recurrent.cohorts.push({ id: "p89-ninja-clear", description: "NINJA participants with clear cell histology", containedIn: "ninja-cohort" });
ninja("p89-ninja-clear-os", os, "In NINJA participants with clear cell histology, the hazard ratio for death with nivolumab versus chemotherapy was 0.78 (95% CI 0.46 to 1.32).", nSub, "not-stated", "analysis", "prespecified", "imprecise");
recurrent.cohorts.push({ id: "p89-ninja-prior", description: "NINJA participants with one prior chemotherapy regimen after platinum resistance", containedIn: "ninja-cohort" });
ninja("p89-ninja-prior-os", os, "In NINJA participants with one prior chemotherapy regimen after platinum resistance, the hazard ratio for death with nivolumab versus chemotherapy was 0.74 (95% CI 0.48 to 1.14).", nSub, "not-stated", "analysis", "prespecified", "imprecise");
ninja("p89-ninja-trae", ae, "In NINJA, 61.5% receiving nivolumab and 98.1% receiving chemotherapy had a treatment-related adverse event.", nSafety);
ninja("p89-ninja-severe", ae, "In NINJA, grade 3 or 4 treatment-related events occurred in 10.9% with nivolumab and 65.2% with chemotherapy.", nSafety, "confounded");
ninja("p89-ninja-anaemia", ae, "In NINJA, grade 3 or 4 treatment-related anaemia occurred in 2.6% with nivolumab and 14.2% with chemotherapy.", nSafety, "confounded");
ninja("p89-ninja-neutrophils", ae, "In NINJA, grade 3 or 4 treatment-related neutrophil count decrease occurred in 0.6% with nivolumab and 40% with chemotherapy.", nSafety, "confounded");
ninja("p89-ninja-immune", ae, "In NINJA, any-grade immune-related events occurred in 50% with nivolumab and 55.5% with chemotherapy.", nSafety, "confounded");
ninja("p89-ninja-serious", ae, "In NINJA, any-grade serious treatment-related events occurred in 6.4% with nivolumab and 10.3% with chemotherapy.", nSafety, "confounded");
ninja("p89-ninja-serious-severe", ae, "In NINJA, grade 3 or 4 serious treatment-related events occurred in 3.8% with nivolumab and 9% with chemotherapy.", nSafety, "confounded");
ninja("p89-ninja-white", ae, "In NINJA, grade 3 or 4 treatment-related white blood cell count decrease occurred in 0% with nivolumab and 13.5% with chemotherapy.", nSafety, "confounded");
ninja("p89-ninja-platelets", ae, "In NINJA, grade 3 or 4 treatment-related platelet count decrease occurred in 0% with nivolumab and 12.9% with chemotherapy.", nSafety, "confounded");
ninja("p89-ninja-niv-rash", ae, "In NINJA, 10.3% of patients on nivolumab had treatment-related rash.", nSafety, "confounded", "intervention-only");
ninja("p89-ninja-niv-fatigue", ae, "In NINJA, 9% of patients on nivolumab had treatment-related fatigue.", nSafety, "confounded", "intervention-only");
ninja("p89-ninja-niv-nausea", ae, "In NINJA, 6.4% of patients on nivolumab had treatment-related nausea.", nSafety, "confounded", "intervention-only");
ninja("p89-ninja-chemo-decreased-neutrophil-count", ae, "In NINJA, 64.5% of patients on chemotherapy had treatment-related decreased neutrophil count.", nSafety, "confounded", "comparator-only");
ninja("p89-ninja-chemo-decreased-platelet-count", ae, "In NINJA, 33.5% of patients on chemotherapy had treatment-related decreased platelet count.", nSafety, "confounded", "comparator-only");
ninja("p89-ninja-chemo-nausea", ae, "In NINJA, 32.9% of patients on chemotherapy had treatment-related nausea.", nSafety, "confounded", "comparator-only");
ninja("p89-ninja-immune-adrenal-insufficiency", ae, "In NINJA, 1 of 156 nivolumab recipients had grade 3 or 4 immune-related adrenal insufficiency.", nSafety, "confounded", "intervention-only");
ninja("p89-ninja-immune-increased-alt", ae, "In NINJA, 1 of 156 nivolumab recipients had grade 3 or 4 immune-related increased ALT.", nSafety, "confounded", "intervention-only");
ninja("p89-ninja-immune-increased-ast", ae, "In NINJA, 1 of 156 nivolumab recipients had grade 3 or 4 immune-related increased AST.", nSafety, "confounded", "intervention-only");
ninja("p89-ninja-immune-urticaria", ae, "In NINJA, 1 of 156 nivolumab recipients had grade 3 or 4 immune-related urticaria.", nSafety, "confounded", "intervention-only");
ninja("p89-ninja-immune-increased-gamma-glutamyltransferase", ae, "In NINJA, 2 of 156 nivolumab recipients had grade 3 or 4 immune-related increased gamma-glutamyltransferase.", nSafety, "confounded", "intervention-only");
ninja("p89-ninja-immune-colitis", ae, "In NINJA, 1 of 156 nivolumab recipients had colitis. No pneumonitis was reported in that group.", nSafety, "confounded", "intervention-only");
ninja("p89-ninja-fatal", ae, "NINJA reported no grade 5 treatment-related events or treatment-related deaths in either group.", nSafety, "confounded");

// PRIME · PMID 37440217. The HRD survival estimates are in supplementary eTable 5 only.
maintenance.cohorts.push({ id: "p89-prime-niraparib", description: "PRIME niraparib recipients", containedIn: "prime-cohort", n: 255 });
prime("p89-prime-pfs-hr", pfs, "In PRIME, the hazard ratio for progression or death with niraparib versus placebo was 0.45 (95% CI 0.34 to 0.60).", pPfs, "randomization");
prime("p89-prime-tfst", time, "In PRIME, median time to subsequent treatment or death was 29.2 months with niraparib and 11.9 months with placebo.", pNext, "randomization");
prime("p89-prime-tfst-hr", time, "In PRIME, the hazard ratio for subsequent treatment or death with niraparib versus placebo was 0.45 (95% CI 0.34 to 0.59).", pNext, "randomization");
prime("p89-prime-os-landmark", os, "Estimated overall survival at 24 months in PRIME was 87.3% with niraparib and 82.7% with placebo.", pOs, "randomization", "immature");
prime("p89-prime-events", pfs, "At the PRIME cutoff, 209 patients had progressed or died, including 123 assigned niraparib and 86 assigned placebo.", pPfs, "randomization");
prime("p89-prime-assessment", pfs, "PRIME reported comparable progression-free survival findings from investigator and independent central assessments.", pPfs, "randomization");
maintenance.cohorts.push({ id: "p89-prime-hrd", description: "PRIME participants with homologous recombination deficiency", containedIn: "prime-cohort", n: 257 });
prime("p89-prime-hrd-median", pfs, "In PRIME participants with homologous recombination deficiency, median progression-free survival was not reached with niraparib versus 11.0 months with placebo.", pStrata, "randomization", "prespecified");
prime("p89-prime-hrd-hr", pfs, "In PRIME participants with homologous recombination deficiency, the hazard ratio for progression or death with niraparib versus placebo was 0.48 (95% CI 0.34 to 0.68).", pStrata, "randomization", "prespecified");
maintenance.cohorts.push({ id: "p89-prime-brca", description: "PRIME participants with a germline BRCA variant", containedIn: "prime-cohort", n: 125 });
prime("p89-prime-brca-median", pfs, "In PRIME participants with a germline BRCA variant, median progression-free survival was not reached with niraparib versus 10.8 months with placebo.", pStrata, "randomization", "analysis", "prespecified");
prime("p89-prime-brca-hr", pfs, "In PRIME participants with a germline BRCA variant, the hazard ratio for progression or death with niraparib versus placebo was 0.4 (95% CI 0.23 to 0.68).", pStrata, "randomization", "analysis", "prespecified");
maintenance.cohorts.push({ id: "p89-prime-nonbrca", description: "PRIME participants with no germline BRCA variant", containedIn: "prime-cohort", n: 259 });
prime("p89-prime-nonbrca-median", pfs, "In PRIME participants with no germline BRCA variant, median progression-free survival was 19.3 months with niraparib versus 8.3 months with placebo.", pStrata, "randomization", "analysis", "prespecified");
prime("p89-prime-nonbrca-hr", pfs, "In PRIME participants with no germline BRCA variant, the hazard ratio for progression or death with niraparib versus placebo was 0.48 (95% CI 0.34 to 0.67).", pStrata, "randomization", "analysis", "prespecified");
maintenance.cohorts.push({ id: "p89-prime-hrp", description: "PRIME participants with homologous recombination proficiency", containedIn: "prime-cohort", n: 85 });
prime("p89-prime-hrp-median", pfs, "In PRIME participants with homologous recombination proficiency, median progression-free survival was 16.6 months with niraparib versus 5.5 months with placebo.", pPost, "randomization", "analysis", "subgroup");
prime("p89-prime-hrp-hr", pfs, "In PRIME participants with homologous recombination proficiency, the hazard ratio for progression or death with niraparib versus placebo was 0.41 (95% CI 0.22 to 0.75).", pPost, "randomization", "analysis", "subgroup");
maintenance.cohorts.push({ id: "p89-prime-indeterminate", description: "PRIME participants with indeterminate homologous recombination status", containedIn: "prime-cohort", n: 42 });
prime("p89-prime-indeterminate-median", pfs, "In PRIME participants with indeterminate homologous recombination status, median progression-free survival was 13.8 months with niraparib versus 5.4 months with placebo.", pPost, "randomization", "analysis", "subgroup");
prime("p89-prime-indeterminate-hr", pfs, "In PRIME participants with indeterminate homologous recombination status, the hazard ratio for progression or death with niraparib versus placebo was 0.36 (95% CI 0.15 to 0.86).", pPost, "randomization", "analysis", "subgroup");
maintenance.cohorts.push({ id: "p89-prime-optimal", description: "PRIME participants with optimal debulking", containedIn: "prime-cohort", n: 298 });
prime("p89-prime-optimal-median", pfs, "In PRIME participants with optimal debulking, median progression-free survival was 24.8 months with niraparib versus 8.3 months with placebo.", pStrata, "randomization", "analysis", "prespecified");
prime("p89-prime-optimal-hr", pfs, "In PRIME participants with optimal debulking, the hazard ratio for progression or death with niraparib versus placebo was 0.44 (95% CI 0.32 to 0.61).", pStrata, "randomization", "analysis", "prespecified");
maintenance.cohorts.push({ id: "p89-prime-suboptimal", description: "PRIME participants with suboptimal debulking", containedIn: "prime-cohort", n: 50 });
prime("p89-prime-suboptimal-median", pfs, "In PRIME participants with suboptimal debulking, median progression-free survival was 16.5 months with niraparib versus 8.3 months with placebo.", pPost, "randomization", "analysis", "subgroup");
prime("p89-prime-suboptimal-hr", pfs, "In PRIME participants with suboptimal debulking, the hazard ratio for progression or death with niraparib versus placebo was 0.27 (95% CI 0.1 to 0.72).", pPost, "randomization", "analysis", "subgroup");
prime("p89-prime-consistency", pfs, "PRIME reported a consistent direction of the progression-free survival estimates across biomarker groups.", pStrata, "randomization", "analysis");
maintenance.cohorts.push({ id: "p89-prime-placebo-marker", description: "PRIME placebo recipients with a deficient or proficient homologous recombination result", containedIn: "prime-cohort", n: 112 });
prime("p89-prime-placebo-marker", pfs, "In the PRIME placebo group, median progression-free survival was 5.5 months with proficient and 11 months with deficient homologous recombination.", pMarker, "randomization", "analysis", "describe", "comparator-only");
prime("p89-prime-severe", ae, "PRIME reported grade 3 or higher treatment-emergent events in 54.5% with niraparib and 17.8% with placebo.", pSafety, "confounded");
prime("p89-prime-serious", ae, "PRIME reported serious treatment-emergent events in 18.8% with niraparib and 8.5% with placebo.", pSafety, "confounded");
prime("p89-prime-dose", ae, "PRIME reported dose reductions for treatment-emergent events in 40.4% with niraparib and 6.2% with placebo.", pSafety, "confounded");
prime("p89-prime-stop", stop, "PRIME reported discontinuation for treatment-emergent events in 6.7% with niraparib and 5.4% with placebo.", pSafety, "confounded");
prime("p89-prime-severe-anaemia", ae, "In PRIME, 18% of niraparib recipients had grade 3 or higher anaemia.", pSafety, "confounded", "intervention-only");
prime("p89-prime-reduce-anaemia", ae, "In PRIME, 10.2% of niraparib recipients had a dose reduction for anaemia.", pSafety, "confounded", "intervention-only");
prime("p89-prime-severe-decreased-neutrophil-count", ae, "In PRIME, 17.3% of niraparib recipients had grade 3 or higher decreased neutrophil count.", pSafety, "confounded", "intervention-only");
prime("p89-prime-reduce-decreased-neutrophil-count", ae, "In PRIME, 9.8% of niraparib recipients had a dose reduction for decreased neutrophil count.", pSafety, "confounded", "intervention-only");
prime("p89-prime-severe-decreased-platelet-count", ae, "In PRIME, 14.1% of niraparib recipients had grade 3 or higher decreased platelet count.", pSafety, "confounded", "intervention-only");
prime("p89-prime-reduce-decreased-platelet-count", ae, "In PRIME, 24.3% of niraparib recipients had a dose reduction for decreased platelet count.", pSafety, "confounded", "intervention-only");
prime("p89-prime-severe-decreased-white-blood-cell-count", ae, "In PRIME, 6.7% of niraparib recipients had grade 3 or higher decreased white blood cell count.", pSafety, "confounded", "intervention-only");
prime("p89-prime-reduce-decreased-white-blood-cell-count", ae, "In PRIME, 3.1% of niraparib recipients had a dose reduction for decreased white blood cell count.", pSafety, "confounded", "intervention-only");
prime("p89-prime-aml", ae, "PRIME reported one case of acute myeloid leukaemia with niraparib, which was fatal.", pRare, "confounded", "intervention-only");
prime("p89-prime-mds", ae, "PRIME reported one case of myelodysplastic syndrome with niraparib.", pRare, "confounded", "intervention-only");

// OPAL · PMID 38754056. Biomarker outcomes use the response family for indexing.
// Their endpointType and statements distinguish tumour assays from clinical response.
recurrent.cohorts.push({ id: "p89-opal-any-response", description: "OPAL-A confirmed or unconfirmed responders", containedIn: "opal-a-cohort", n: 11 });
recurrent.cohorts.push({ id: "p89-opal-confirmed", description: "OPAL-A confirmed responders", containedIn: "p89-opal-any-response", n: 7 });
recurrent.cohorts.push({ id: "p89-opal-paired", description: "OPAL-A participants with paired biopsies", containedIn: "opal-a-cohort", n: 17 });
recurrent.cohorts.push({ id: "p89-opal-immune", description: "OPAL-A paired immunofluorescence samples from participants with stable or progressive disease", containedIn: "p89-opal-paired", n: 14 });
recurrent.cohorts.push({ id: "p89-opal-baseline", description: "OPAL-A participants with baseline transcriptome sequencing", containedIn: "opal-a-cohort", n: 25, overlapsWith: ["p89-opal-paired"] });
recurrent.cohorts.push({ id: "p89-opal-hypertension", description: "OPAL-A participants with treatment-related hypertension", containedIn: "opal-a-stop-cohort", n: 18 });
opal("p89-opal-control", orr, "In OPAL-A, disease control including stable disease was 73.2% (80% CI 62.3 to 82.2%).", oResponse);
opal("p89-opal-duration", orr, "Among 11 OPAL-A participants with confirmed or unconfirmed responses, median duration was 11.8 months.", oDuration, "subgroup");
opal("p89-opal-pfs", pfs, "In OPAL-A, investigator-assessed median progression-free survival was 7.9 months (95% CI 4.2 to 10.9).", oPfs, "start-of-treatment");
opal("p89-opal-prior", orr, "One of seven confirmed OPAL-A responders had previously received bevacizumab.", oPrior, "analysis", "subgroup", "describe");
opal("p89-opal-response-confirmed-complete-response", cr, "In OPAL-A, 1 of 41 participants had a confirmed complete response (2.4%).", oResponse);
opal("p89-opal-response-confirmed-partial-response", orr, "In OPAL-A, 6 of 41 participants had a confirmed partial response (14.6%).", oResponse);
opal("p89-opal-response-stable-disease", orr, "In OPAL-A, 23 of 41 participants had stable disease (56.1%).", oResponse);
opal("p89-opal-response-progressive-disease", orr, "In OPAL-A, 8 of 41 participants had progressive disease (19.5%).", oResponse);
opal("p89-opal-response-an-inconclusive-or-unevaluable-response", orr, "In OPAL-A, 1 of 41 participants had an inconclusive or unevaluable response (2.4%).", oResponse);
opal("p89-opal-response-missing-response-data", orr, "In OPAL-A, 2 of 41 participants had missing response data (4.9%).", oResponse);
opal("p89-opal-new-lesions", progress, "In OPAL-A, 20 participants developed new lesions.", oPfs);
opal("p89-opal-shrinkage", orr, "In OPAL-A, 12 participants had at least a 30% decrease in lesion size.", oResponse, "analysis");
opal("p89-opal-deaths", os, "OPAL-A reported 25 deaths during follow-up.", oPfs, "start-of-treatment");
opal("p89-opal-death-progression", os, "OPAL-A recorded 20 deaths from disease progression.", oPfs);
opal("p89-opal-death-unknown", os, "OPAL-A recorded 5 deaths from unknown causes.", oPfs);
opal("p89-opal-niraparib-reduction", ae, "In OPAL-A, adverse events led to niraparib dose reductions in 63.4% of participants.", oSafety);
opal("p89-opal-niraparib-delay", ae, "In OPAL-A, adverse events led to niraparib dose delays in 65.9% of participants.", oSafety);
opal("p89-opal-all-adverse-events", ae, "All 41 OPAL-A participants had at least one treatment-emergent adverse event.", oSafety);
opal("p89-opal-severe-adverse-events", ae, "In OPAL-A, 38 of 41 participants (92.7%) had adverse events of grade 3 or higher during treatment.", oSafety);
opal("p89-opal-all-fatigue", ae, "In OPAL-A, 30 of 41 participants (73.2%) had fatigue of any grade during treatment.", oSafety);
opal("p89-opal-severe-fatigue", ae, "In OPAL-A, 7 of 41 participants (17.1%) had fatigue of grade 3 or higher during treatment.", oSafety);
opal("p89-opal-all-nausea", ae, "In OPAL-A, 28 of 41 participants (68.3%) had nausea of any grade during treatment.", oSafety);
opal("p89-opal-severe-nausea", ae, "In OPAL-A, 2 of 41 participants (4.9%) had nausea of grade 3 or higher during treatment.", oSafety);
opal("p89-opal-all-vomiting", ae, "In OPAL-A, 23 of 41 participants (56.1%) had vomiting of any grade during treatment.", oSafety);
opal("p89-opal-severe-vomiting", ae, "In OPAL-A, 3 of 41 participants (7.3%) had vomiting of grade 3 or higher during treatment.", oSafety);
opal("p89-opal-all-hypertension", ae, "In OPAL-A, 21 of 41 participants (51.2%) had hypertension of any grade during treatment.", oSafety);
opal("p89-opal-severe-hypertension", ae, "In OPAL-A, 11 of 41 participants (26.8%) had hypertension of grade 3 or higher during treatment.", oSafety);
opal("p89-opal-all-anaemia", ae, "In OPAL-A, 19 of 41 participants (46.3%) had anaemia of any grade during treatment.", oSafety);
opal("p89-opal-severe-anaemia", ae, "In OPAL-A, 8 of 41 participants (19.5%) had anaemia of grade 3 or higher during treatment.", oSafety);
opal("p89-opal-all-decreased-platelet-count", ae, "In OPAL-A, 17 of 41 participants (41.5%) had decreased platelet count of any grade during treatment.", oSafety);
opal("p89-opal-severe-decreased-platelet-count", ae, "In OPAL-A, 6 of 41 participants (14.6%) had decreased platelet count of grade 3 or higher during treatment.", oSafety);
opal("p89-opal-all-headache", ae, "In OPAL-A, 16 of 41 participants (39.0%) had headache of any grade during treatment.", oSafety);
opal("p89-opal-severe-headache", ae, "In OPAL-A, 0 of 41 participants (0%) had headache of grade 3 or higher during treatment.", oSafety);
opal("p89-opal-all-constipation", ae, "In OPAL-A, 15 of 41 participants (36.6%) had constipation of any grade during treatment.", oSafety);
opal("p89-opal-severe-constipation", ae, "In OPAL-A, 1 of 41 participants (2.4%) had constipation of grade 3 or higher during treatment.", oSafety);
opal("p89-opal-all-decreased-appetite", ae, "In OPAL-A, 15 of 41 participants (36.6%) had decreased appetite of any grade during treatment.", oSafety);
opal("p89-opal-severe-decreased-appetite", ae, "In OPAL-A, 0 of 41 participants (0%) had decreased appetite of grade 3 or higher during treatment.", oSafety);
opal("p89-opal-all-abdominal-pain", ae, "In OPAL-A, 14 of 41 participants (34.1%) had abdominal pain of any grade during treatment.", oSafety);
opal("p89-opal-severe-abdominal-pain", ae, "In OPAL-A, 3 of 41 participants (7.3%) had abdominal pain of grade 3 or higher during treatment.", oSafety);
opal("p89-opal-all-increased-aspartate-aminotransferase", ae, "In OPAL-A, 14 of 41 participants (34.1%) had increased aspartate aminotransferase of any grade during treatment.", oSafety);
opal("p89-opal-severe-increased-aspartate-aminotransferase", ae, "In OPAL-A, 2 of 41 participants (4.9%) had increased aspartate aminotransferase of grade 3 or higher during treatment.", oSafety);
opal("p89-opal-all-diarrhoea", ae, "In OPAL-A, 14 of 41 participants (34.1%) had diarrhoea of any grade during treatment.", oSafety);
opal("p89-opal-severe-diarrhoea", ae, "In OPAL-A, 0 of 41 participants (0%) had diarrhoea of grade 3 or higher during treatment.", oSafety);
opal("p89-opal-all-dyspnoea", ae, "In OPAL-A, 14 of 41 participants (34.1%) had dyspnoea of any grade during treatment.", oSafety);
opal("p89-opal-severe-dyspnoea", ae, "In OPAL-A, 1 of 41 participants (2.4%) had dyspnoea of grade 3 or higher during treatment.", oSafety);
opal("p89-opal-all-hyponatraemia", ae, "In OPAL-A, 14 of 41 participants (34.1%) had hyponatraemia of any grade during treatment.", oSafety);
opal("p89-opal-severe-hyponatraemia", ae, "In OPAL-A, 5 of 41 participants (12.2%) had hyponatraemia of grade 3 or higher during treatment.", oSafety);
opal("p89-opal-all-insomnia", ae, "In OPAL-A, 14 of 41 participants (34.1%) had insomnia of any grade during treatment.", oSafety);
opal("p89-opal-severe-insomnia", ae, "In OPAL-A, 0 of 41 participants (0%) had insomnia of grade 3 or higher during treatment.", oSafety);
opal("p89-opal-all-arthralgia", ae, "In OPAL-A, 12 of 41 participants (29.3%) had arthralgia of any grade during treatment.", oSafety);
opal("p89-opal-severe-arthralgia", ae, "In OPAL-A, 1 of 41 participants (2.4%) had arthralgia of grade 3 or higher during treatment.", oSafety);
opal("p89-opal-all-increased-blood-creatinine", ae, "In OPAL-A, 11 of 41 participants (26.8%) had increased blood creatinine of any grade during treatment.", oSafety);
opal("p89-opal-severe-increased-blood-creatinine", ae, "In OPAL-A, 0 of 41 participants (0%) had increased blood creatinine of grade 3 or higher during treatment.", oSafety);
opal("p89-opal-all-decreased-neutrophil-count", ae, "In OPAL-A, 11 of 41 participants (26.8%) had decreased neutrophil count of any grade during treatment.", oSafety);
opal("p89-opal-severe-decreased-neutrophil-count", ae, "In OPAL-A, 4 of 41 participants (9.8%) had decreased neutrophil count of grade 3 or higher during treatment.", oSafety);
opal("p89-opal-all-increased-alanine-aminotransferase", ae, "In OPAL-A, 10 of 41 participants (24.4%) had increased alanine aminotransferase of any grade during treatment.", oSafety);
opal("p89-opal-severe-increased-alanine-aminotransferase", ae, "In OPAL-A, 2 of 41 participants (4.9%) had increased alanine aminotransferase of grade 3 or higher during treatment.", oSafety);
opal("p89-opal-all-cough", ae, "In OPAL-A, 10 of 41 participants (24.4%) had cough of any grade during treatment.", oSafety);
opal("p89-opal-severe-cough", ae, "In OPAL-A, 0 of 41 participants (0%) had cough of grade 3 or higher during treatment.", oSafety);
opal("p89-opal-all-myalgia", ae, "In OPAL-A, 10 of 41 participants (24.4%) had myalgia of any grade during treatment.", oSafety);
opal("p89-opal-severe-myalgia", ae, "In OPAL-A, 0 of 41 participants (0%) had myalgia of grade 3 or higher during treatment.", oSafety);
opal("p89-opal-all-rash", ae, "In OPAL-A, 10 of 41 participants (24.4%) had rash of any grade during treatment.", oSafety);
opal("p89-opal-severe-rash", ae, "In OPAL-A, 2 of 41 participants (4.9%) had rash of grade 3 or higher during treatment.", oSafety);
opal("p89-opal-all-back-pain", ae, "In OPAL-A, 9 of 41 participants (22.0%) had back pain of any grade during treatment.", oSafety);
opal("p89-opal-severe-back-pain", ae, "In OPAL-A, 1 of 41 participants (2.4%) had back pain of grade 3 or higher during treatment.", oSafety);
opal("p89-opal-all-increased-blood-alkaline-phosphatase", ae, "In OPAL-A, 9 of 41 participants (22.0%) had increased blood alkaline phosphatase of any grade during treatment.", oSafety);
opal("p89-opal-severe-increased-blood-alkaline-phosphatase", ae, "In OPAL-A, 1 of 41 participants (2.4%) had increased blood alkaline phosphatase of grade 3 or higher during treatment.", oSafety);
opal("p89-opal-all-thrombocytopenia", ae, "In OPAL-A, 8 of 41 participants (19.5%) had thrombocytopenia of any grade during treatment.", oSafety);
opal("p89-opal-severe-thrombocytopenia", ae, "In OPAL-A, 5 of 41 participants (12.2%) had thrombocytopenia of grade 3 or higher during treatment.", oSafety);
opal("p89-opal-all-small-intestinal-obstruction", ae, "In OPAL-A, 6 of 41 participants (14.6%) had small intestinal obstruction of any grade during treatment.", oSafety);
opal("p89-opal-severe-small-intestinal-obstruction", ae, "In OPAL-A, 5 of 41 participants (12.2%) had small intestinal obstruction of grade 3 or higher during treatment.", oSafety);
opal("p89-opal-sae-serious", ae, "In OPAL-A, 22 participants (53.7%) had a serious treatment-emergent event.", oSafety);
opal("p89-opal-sae-bowel", ae, "In OPAL-A, 4 participants (9.8%) had serious small intestinal obstruction.", oSafety);
opal("p89-opal-sae-pain", ae, "In OPAL-A, 3 participants (7.3%) had serious abdominal pain.", oSafety);
opal("p89-opal-sae-anaemia", ae, "In OPAL-A, 2 participants (4.9%) had serious anaemia.", oSafety);
opal("p89-opal-sae-hypertension", ae, "In OPAL-A, 2 participants (4.9%) had serious hypertension.", oSafety);
opal("p89-opal-sae-thrombocytopenia", ae, "In OPAL-A, 2 participants (4.9%) had serious thrombocytopenia.", oSafety);
opal("p89-opal-sae-vomiting", ae, "In OPAL-A, 2 participants (4.9%) had serious vomiting.", oSafety);
opal("p89-opal-reductions-decreased-platelet-count", ae, "In OPAL-A, decreased platelet count led to niraparib dose reductions in 19.5%.", oSafety);
opal("p89-opal-reductions-anaemia", ae, "In OPAL-A, anaemia led to niraparib dose reductions in 9.8%.", oSafety);
opal("p89-opal-reductions-fatigue", ae, "In OPAL-A, fatigue led to niraparib dose reductions in 9.8%.", oSafety);
opal("p89-opal-reductions-thrombocytopenia", ae, "In OPAL-A, thrombocytopenia led to niraparib dose reductions in 9.8%.", oSafety);
opal("p89-opal-delays-decreased-platelet-count", ae, "In OPAL-A, decreased platelet count led to niraparib dose delays in 24.4%.", oSafety);
opal("p89-opal-delays-anaemia", ae, "In OPAL-A, anaemia led to niraparib dose delays in 12.2%.", oSafety);
opal("p89-opal-delays-fatigue", ae, "In OPAL-A, fatigue led to niraparib dose delays in 12.2%.", oSafety);
opal("p89-opal-delays-thrombocytopenia", ae, "In OPAL-A, thrombocytopenia led to niraparib dose delays in 12.2%.", oSafety);
opal("p89-opal-delays-vomiting", ae, "In OPAL-A, vomiting led to niraparib dose delays in 12.2%.", oSafety);
opal("p89-opal-interrupt", ae, "In OPAL-A, treatment-emergent events led to dostarlimab infusion interruption in 3 participants (7.3%).", oSafety);
opal("p89-opal-delay-d", ae, "In OPAL-A, treatment-emergent events led to dostarlimab dose delay in 17 participants (41.5%).", oSafety);
opal("p89-opal-delay-b", ae, "In OPAL-A, treatment-emergent events led to bevacizumab delays in 19 participants (46.3%). No infusion interruptions occurred with that drug.", oSafety);
opal("p89-opal-stop-n", stop, "In OPAL-A, treatment-emergent events led to niraparib discontinuation in 15 participants (36.6%).", oSafety);
opal("p89-opal-stop-d", stop, "In OPAL-A, treatment-emergent events led to dostarlimab discontinuation in 10 participants (24.4%).", oSafety);
opal("p89-opal-stop-b", stop, "In OPAL-A, treatment-emergent events led to bevacizumab discontinuation in 11 participants (26.8%).", oSafety);
opal("p89-opal-stop-triplet", stop, "In OPAL-A, treatment-emergent events led to discontinuation of all three drugs in 5 participants (12.2%). No treatment-emergent event led to death.", oSafety);
opal("p89-opal-stop-related", stop, "In OPAL-A, treatment-related events led to discontinuation of at least one drug in 17 participants (41.5%).", oSafety);
opal("p89-opal-delay-dostarlimab-rash", ae, "In OPAL-A, rash delayed dostarlimab for 3 participants.", oSafety);
opal("p89-opal-delay-dostarlimab-fatigue", ae, "In OPAL-A, fatigue delayed dostarlimab for 2 participants.", oSafety);
opal("p89-opal-delay-dostarlimab-increased-alanine-aminotransferase", ae, "In OPAL-A, increased alanine aminotransferase delayed dostarlimab for 2 participants.", oSafety);
opal("p89-opal-delay-dostarlimab-decreased-platelet-count", ae, "In OPAL-A, decreased platelet count delayed dostarlimab for 2 participants.", oSafety);
opal("p89-opal-delay-dostarlimab-pneumonitis", ae, "In OPAL-A, pneumonitis delayed dostarlimab for 2 participants.", oSafety);
opal("p89-opal-delay-bevacizumab-proteinuria", ae, "In OPAL-A, proteinuria delayed bevacizumab for 3 participants.", oSafety);
opal("p89-opal-delay-bevacizumab-anaemia", ae, "In OPAL-A, anaemia delayed bevacizumab for 2 participants.", oSafety);
opal("p89-opal-delay-bevacizumab-fatigue", ae, "In OPAL-A, fatigue delayed bevacizumab for 2 participants.", oSafety);
opal("p89-opal-delay-bevacizumab-hypertension", ae, "In OPAL-A, hypertension delayed bevacizumab for 2 participants.", oSafety);
opal("p89-opal-delay-bevacizumab-decreased-platelet-count", ae, "In OPAL-A, decreased platelet count delayed bevacizumab for 2 participants.", oSafety);
opal("p89-opal-delay-bevacizumab-rash", ae, "In OPAL-A, rash delayed bevacizumab for 2 participants.", oSafety);
opal("p89-opal-delay-bevacizumab-thrombocytopenia", ae, "In OPAL-A, thrombocytopenia delayed bevacizumab for 2 participants.", oSafety);
opal("p89-opal-reaction", ae, "An infusion reaction interrupted dostarlimab in two OPAL-A participants.", oSafety);
opal("p89-opal-niraparib-fatigue", ae, "OPAL-A investigators attributed fatigue to niraparib in 65.9% of participants.", attribution);
opal("p89-opal-niraparib-nausea", ae, "OPAL-A investigators attributed nausea to niraparib in 46.3% of participants.", attribution);
opal("p89-opal-niraparib-anaemia", ae, "OPAL-A investigators attributed anaemia to niraparib in 41.5% of participants.", attribution);
opal("p89-opal-niraparib-decreased-platelet-count", ae, "OPAL-A investigators attributed decreased platelet count to niraparib in 41.5% of participants.", attribution);
opal("p89-opal-niraparib-vomiting", ae, "OPAL-A investigators attributed vomiting to niraparib in 34.1% of participants.", attribution);
opal("p89-opal-dostarlimab-fatigue", ae, "OPAL-A investigators attributed fatigue to dostarlimab in 39% of participants.", attribution);
opal("p89-opal-bevacizumab-hypertension", ae, "OPAL-A investigators attributed hypertension to bevacizumab in 43.9% of participants.", attribution);
opal("p89-opal-hypertension-both", ae, "Among 18 OPAL-A participants with treatment-related hypertension, investigators attributed 11 cases to both niraparib and bevacizumab.", attribution, "subgroup");
opal("p89-opal-hypertension-bev", ae, "Among 18 OPAL-A participants with treatment-related hypertension, investigators attributed 7 cases to bevacizumab alone.", attribution, "subgroup");
opal("p89-opal-gamma", orr, "In OPAL-A, the interferon gamma response was the most enriched pathway on treatment compared with baseline.", oLab, "analysis");
opal("p89-opal-alpha", orr, "In OPAL-A, the interferon alpha response pathway was significantly enriched on treatment compared with baseline.", oLab, "analysis");
opal("p89-opal-emt-response", orr, "In baseline OPAL-A samples, epithelial to mesenchymal transition signalling was the most enriched pathway in responders compared with nonresponders.", oLab, "analysis", "describe");
opal("p89-opal-emt-benefit", orr, "In baseline OPAL-A samples, epithelial to mesenchymal transition signalling was the most enriched pathway in participants with clinical benefit.", oLab, "analysis", "describe");
opal("p89-opal-alpha-response", orr, "In OPAL-A, the baseline interferon alpha pathway was significantly enriched in nonresponders.", oLab, "analysis", "describe");
opal("p89-opal-immune-t-cells", orr, "Paired OPAL-A samples showed a significant increase in T cells within the tumour on treatment.", oImmune, "analysis");
opal("p89-opal-immune-cytotoxic-t-cells", orr, "Paired OPAL-A samples showed a significant increase in cytotoxic T cells within the tumour on treatment.", oImmune, "analysis");
opal("p89-opal-immune-helper-t-cells", orr, "Paired OPAL-A samples showed a significant increase in helper T cells within the tumour on treatment.", oImmune, "analysis");
opal("p89-opal-immune-granzyme-b-positive-cytotoxic-t-cells", orr, "Paired OPAL-A samples showed a significant increase in granzyme B positive cytotoxic T cells within the tumour on treatment.", oImmune, "analysis");
opal("p89-opal-immune-the-cd163-macrophage-marker", orr, "Paired OPAL-A samples showed a significant increase in the CD163 macrophage marker within the tumour on treatment.", oImmune, "analysis");
opal("p89-opal-immune-the-percentage-of-m2-macrophages", orr, "Paired OPAL-A samples showed a significant increase in the percentage of M2 macrophages within the tumour on treatment.", oImmune, "analysis");
opal("p89-opal-immune-benefit", orr, "OPAL-A investigators found no association of baseline immune markers or their changes with clinical benefit.", oImmune, "analysis", "describe");
opal("p89-opal-alpha-benefit", orr, "In OPAL-A, higher baseline interferon alpha pathway activity with clinical benefit was not statistically significant.", oLab, "analysis", "describe");
recurrent.cohorts.push({ id: "p89-opal-biomarker", description: "OPAL-A patients with tumour samples and follow-up assessment for exploratory response analyses", containedIn: "opal-a-cohort" });
opal("p89-opal-markers", orr, "OPAL-A reported similar response rates in most subgroups defined by tumour BRCA, HRD, HRR or PD-L1 status.", oLab, "analysis", "describe");
opal("p89-opal-baseline-a-tumour-brca-mutation", orr, "At baseline, 4 of 41 OPAL-A participants had a tumour BRCA mutation (9.8%).", oBaseline, "analysis");
opal("p89-opal-baseline-wild-type-tumour-brca", orr, "At baseline, 34 of 41 OPAL-A participants had wild-type tumour BRCA (82.9%).", oBaseline, "analysis");
opal("p89-opal-baseline-unknown-tumour-brca-status", orr, "At baseline, 3 of 41 OPAL-A participants had unknown tumour BRCA status (7.3%).", oBaseline, "analysis");
opal("p89-opal-baseline-homologous-recombination-deficiency", orr, "At baseline, 8 of 41 OPAL-A participants had homologous recombination deficiency (19.5%).", oBaseline, "analysis");
opal("p89-opal-baseline-homologous-recombination-proficiency", orr, "At baseline, 20 of 41 OPAL-A participants had homologous recombination proficiency (48.8%).", oBaseline, "analysis");
opal("p89-opal-baseline-unknown-homologous-recombination-status", orr, "At baseline, 13 of 41 OPAL-A participants had unknown homologous recombination status (31.7%).", oBaseline, "analysis");
opal("p89-opal-baseline-an-hrr-gene-mutation", orr, "At baseline, 7 of 41 OPAL-A participants had an HRR gene mutation (17.1%).", oBaseline, "analysis");
opal("p89-opal-baseline-no-detected-hrr-gene-mutation", orr, "At baseline, 31 of 41 OPAL-A participants had no detected HRR gene mutation (75.6%).", oBaseline, "analysis");
opal("p89-opal-baseline-unknown-hrr-mutation-status", orr, "At baseline, 3 of 41 OPAL-A participants had unknown HRR mutation status (7.3%).", oBaseline, "analysis");
opal("p89-opal-baseline-positive-pd-l1-staining", orr, "At baseline, 28 of 41 OPAL-A participants had positive PD-L1 staining (68.3%).", oBaseline, "analysis");
opal("p89-opal-baseline-negative-pd-l1-staining", orr, "At baseline, 9 of 41 OPAL-A participants had negative PD-L1 staining (22.0%).", oBaseline, "analysis");
opal("p89-opal-baseline-unknown-pd-l1-status", orr, "At baseline, 4 of 41 OPAL-A participants had unknown PD-L1 status (9.8%).", oBaseline, "analysis");
recurrent.cohorts.push({ id: "p89-opal-hrd", description: "OPAL-A homologous recombination deficient tumours", containedIn: "opal-a-cohort", n: 8 });
opal("p89-opal-hrd-mutated", orr, "In the OPAL-A homologous recombination deficient group, 4 of eight participants had a tumour BRCA mutation.", oBaseline, "analysis", "subgroup");
opal("p89-opal-hrd-wild", orr, "In the OPAL-A homologous recombination deficient group, 4 of eight participants had wild-type tumour BRCA.", oBaseline, "analysis", "subgroup");
opal("p89-opal-hrd-unknown", orr, "In the OPAL-A homologous recombination deficient group, 0 of eight participants had unknown tumour BRCA status.", oBaseline, "analysis", "subgroup");
