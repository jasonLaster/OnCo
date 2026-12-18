import type { ClaimInput } from "@/lib/reasoning/argument";
import { bindings, edpMitotane } from "./bindings";
import { highRiskGap, mitotaneAloneGap, salvageGap } from "./claims-absence";
import { accId } from "./cohorts";
import * as s from "./situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Notes = Record<string, string>;

const shared = "Both results describe the same patients, so together they count once.";

function claim(kind: NonNullable<ClaimInput["kind"]>, inference: Line["inference"], id: string, statement: string,
  applicability: Notes = {}, companions: [id: string, applicability?: Notes][] = []): ClaimInput {
  const result = accId(id);
  const binding = bindings.find(b => b.result === result);
  if (!binding) throw new Error("Missing adrenocortical carcinoma binding for " + result);
  const { intervention, comparator, endpoint, population } = binding;
  const evidence: Line[] = [{ result, direction: "supports", inference, applicability }];
  for (const [companion, notes] of companions) {
    evidence.push({ result: accId(companion), direction: "supports", inference, applicability: notes ?? {}, overlapNote: shared });
  }
  return { id: result, kind, situation: population, intervention, comparator, outcome: { endpoint }, statement, evidence };
}

const trial = (id: string, statement: string, notes?: Notes, companions?: [string, Notes?][]) =>
  claim("effect", "randomized-comparison", id, statement, notes, companions);
const series = (id: string, statement: string, notes?: Notes, companions?: [string, Notes?][]) =>
  claim("effect", "observational-comparison", id, statement, notes, companions);
const single = (id: string, statement: string, companions?: [string, Notes?][]) =>
  claim("rate", "single-arm", id, statement, {}, companions);
const review = (id: string, statement: string, companions?: [string, Notes?][]) =>
  claim("rate", "observational-rate", id, statement, {}, companions);
const safety = (id: string, statement: string) => claim("safety", "rate-description", id, statement);

const pubmed = (pmid: string) => `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`;
const label = (setid: string) => `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${setid}`;
const LYSODREN = "4046a224-8832-daa2-e063-6294a90a11d7";
const CABOMETYX = "3850cce2-6137-42e5-a792-d318c4a4b3b5";

const guidelineText = {
  highRisk: "(v) We suggest adjuvant mitotane treatment in patients after radical surgery that have a perceived high risk of recurrence (ENSAT stage III, or R1 resection, or Ki67 >10%).",
  advanced: "In these patients, we recommend either mitotane monotherapy or mitotane, etoposide, doxorubicin and cisplatin depending on prognostic parameters.",
};
const guideline = (id: string, situation: ClaimInput["situation"], intervention: ClaimInput["intervention"], text: string, statement: string): ClaimInput => ({
  id: accId(id), kind: "practice", situation, intervention, statement,
  evidence: [{ quote: { label: "ESE and ENSAT guideline on adrenocortical carcinoma", url: pubmed("30299884"), text, checkedOn: "2026-12-12" }, direction: "supports", inference: "guideline" }],
});
const fromLabel = (id: string, intervention: string[], setid: string, drug: string, texts: string[], statement: string): ClaimInput => ({
  id: accId(id), kind: "safety", situation: s.acc, intervention, statement,
  evidence: texts.map(text => ({ quote: { label: `FDA, ${drug} label (DailyMed)`, url: label(setid), text, checkedOn: "2026-12-12" }, direction: "supports", inference: "regulatory" })),
});

const crossesOne = { imprecise: "The interval includes no difference. This does not show that the two are the same." };
const notAssigned = { confounded: "Nobody was assigned by chance. Who got mitotane depended on where and how they were treated." };

export const claims: ClaimInput[] = [
  trial("adiuvo-rfs-hr", "In ADIUVO for completely resected lower-risk adrenocortical carcinoma (45 mitotane versus 46 surveillance), 5-year recurrence-free survival was 79% (95% CI 67 to 94) with adjuvant mitotane versus 75% (95% CI 63 to 90) with surveillance (hazard ratio 0.74, 95% CI 0.30 to 1.85).",
    crossesOne, [["adiuvo-rfs-5y"]]),
  claim("effect", "randomized-comparison", "adiuvo-os-5y",
    "In ADIUVO, after complete removal of a tumour with a low Ki-67, five-year overall survival was 95% with mitotane and 86% with surveillance. Two and five people died, and the difference was not significant."),
  safety("adiuvo-discontinued", "In ADIUVO, all 42 patients who received adjuvant mitotane had adverse events, and 19% (8 of 42) discontinued treatment."),

  series("terzolo-hr-italy", "In a look back at records, median time free of recurrence after surgery was 42 months with mitotane, against 10 and 25 months in two groups without it.",
    notAssigned, [["terzolo-rfs", notAssigned], ["terzolo-hr-germany", notAssigned]]),
  series("berruti-rfs-italy", "In the long-term follow-up by Berruti and colleagues of resected adrenocortical carcinoma (47 mitotane versus 45 Italian and 70 German untreated controls), recurrence risk remained higher in both untreated cohorts (Italian control hazard ratio 2.98, 95% CI 1.75 to 5.09; German control hazard ratio 2.61, 95% CI 1.56 to 4.36; both P < 0.0001).",
    notAssigned, [["berruti-rfs-germany", notAssigned]]),
  series("berruti-os-italy", "In that follow-up the risk of death was higher in the untreated Italian group (hazard ratio 2.03) but not clearly higher in the German group (hazard ratio 1.60, P = 0.083).",
    notAssigned, [["berruti-os-germany", { ...notAssigned, ...crossesOne }]]),
  series("calabrese-recurrence", "In the retrospective cohort by Calabrese and colleagues (152 patients with resected non-metastatic adrenocortical carcinoma: 100 adjuvant mitotane versus 52 untreated), untreated patients had a higher recurrence risk (hazard ratio 2.79, 95% CI 1.58 to 4.91, P < 0.001).",
    notAssigned),
  series("calabrese-os", "In the retrospective cohort by Calabrese and colleagues (152 patients with resected non-metastatic adrenocortical carcinoma: 100 adjuvant mitotane versus 52 untreated), overall survival did not differ significantly between groups; no numeric survival estimate was printed.", notAssigned),
  series("calabrese-os-ki67", "Splitting that group up, the risk of death was lower with mitotane in people with a raised Ki-67 (P = 0.005) and in stage III (P = 0.02).",
    { ...notAssigned, analysis: "An exploratory look made after the fact.", subgroup: "The report does not say these groups were planned in advance." },
    [["calabrese-os-stage-iii", { ...notAssigned, analysis: "An exploratory look made after the fact.", subgroup: "The report does not say this group was planned in advance." }]]),

  guideline("ese-margin-review", s.uncertainMargin, [], "We recommend that all patients with suspected and proven ACC are discussed in a multidisciplinary expert team meeting.",
    "The European guideline recommends discussion by an expert team. Ask the team to review the pathology when the surgical margin is uncertain."),
  guideline("ese-adjuvant-high-risk", s.resected, ["mitotane"], guidelineText.highRisk,
    "The European Society of Endocrinology and ENSAT guideline suggests mitotane after surgery when the risk of return is thought high: ENSAT stage III, an R1 resection, or Ki-67 above 10%."),
  guideline("ese-advanced-edp-mitotane", s.advanced, edpMitotane, guidelineText.advanced,
    "For advanced disease that cannot be completely removed, the guideline recommends mitotane with etoposide, doxorubicin and cisplatin, or mitotane on its own, depending on how the disease is likely to behave."),
  guideline("ese-advanced-mitotane", s.advanced, ["mitotane"], guidelineText.advanced,
    "The guideline keeps mitotane on its own as a choice for advanced disease, depending on how the disease is likely to behave."),

  trial("firmact-pfs-hr", "In FIRM-ACT for first-line advanced adrenocortical carcinoma, EDP-mitotane prolonged progression-free survival over streptozocin-mitotane (median 5.0 versus 2.1 months; hazard ratio 0.55, 95% CI 0.43 to 0.69, P < 0.001).",
    {}, [["firmact-pfs"]]),
  trial("firmact-orr", "Tumours shrank in more people with EDP-mitotane than with streptozocin-mitotane: 23.2% against 9.2%."),
  trial("firmact-os-hr", "In FIRM-ACT for first-line advanced adrenocortical carcinoma, overall survival did not differ significantly between EDP-mitotane and streptozocin-mitotane (median 14.8 versus 12.0 months; hazard ratio 0.79, 95% CI 0.61 to 1.02, P = 0.07).",
    crossesOne, [["firmact-os"]]),
  claim("safety", "randomized-comparison", "firmact-sae", "In FIRM-ACT for first-line advanced adrenocortical carcinoma, rates of serious adverse events did not differ significantly between EDP-mitotane and streptozocin-mitotane; exact event rates were not printed."),

  trial("galacctic-os-hr", "Linsitinib was no better than placebo for overall survival: median 323 days and 356 days (hazard ratio 0.94, P = 0.77).",
    crossesOne, [["galacctic-os"]]),

  single("cabo-pfs-4m", "In the single-arm phase 2 trial by Campbell and colleagues (18 patients with advanced adrenocortical carcinoma), 4-month progression-free survival with cabozantinib was 72.2% (13 of 18; 95% CI 46.5 to 90.3)."),
  single("cabo-mpfs", "In the single-arm phase 2 trial by Campbell and colleagues (18 patients with advanced adrenocortical carcinoma), median progression-free survival with cabozantinib was 6 months (95% CI 4.3 to not reached)."),
  safety("cabo-trae", "In the phase 2 trial by Campbell and colleagues in advanced adrenocortical carcinoma, grade 3 or worse treatment-related adverse events occurred in 61% (11 of 18) of patients on cabozantinib."),
  single("pembro-npr-27w", "In a single-group trial of pembrolizumab, 5 of 14 people were alive and free of progression at 27 weeks."),
  single("pembro-orr", "Tumours partly shrank in 2 of 14 people on pembrolizumab."),
  safety("pembro-trae", "Severe treatment-related side effects occurred in 2 of 16 people on pembrolizumab."),
  single("nivo-mpfs", "In the single-arm phase 2 trial by Carneiro and colleagues (10 patients with metastatic adrenocortical carcinoma), median progression-free survival with nivolumab was 1.8 months."),
  single("avel-orr", "After platinum-based therapy, tumours shrank in 6.0% of people on avelumab."),
  single("avel-mpfs", "In the JAVELIN Solid Tumor adrenocortical carcinoma cohort reported by Le Tourneau and colleagues (50 patients after platinum therapy), median progression-free survival with avelumab was 2.6 months (95% CI 1.4 to 4.0)."),
  single("avel-mos", "In the JAVELIN Solid Tumor adrenocortical carcinoma cohort reported by Le Tourneau and colleagues (50 patients after platinum therapy), median overall survival with avelumab was 10.6 months (95% CI 7.4 to 15.0; 1-year rate 43.4%)."),
  review("henning-mpfs", "In a look back at records of gemcitabine-based chemotherapy, median progression-free survival was 12 weeks."),
  review("henning-pr", "In that series, 4.9% had a partial response and 25.0% had stable disease.", [["henning-sd"]]),
  claim("safety", "rate-description", "henning-toxicity", "In the multicentre review by Henning and colleagues (145 patients with advanced adrenocortical carcinoma receiving gemcitabine-based chemotherapy), grade 3 or 4 adverse events occurred in 11.0% of cases."),
  single("sperone-nonprogression-4m", "In the single-arm phase 2 trial by Sperone and colleagues (28 patients with advanced adrenocortical carcinoma progressing after mitotane and chemotherapy), 46.3% had not progressed at 4 months on gemcitabine plus fluorouracil or capecitabine with mitotane."),
  single("sperone-ttp", "In the same trial, median time to progression was 5.3 months and median overall survival 9.8 months.",
    [["sperone-os", { endpoint: "This line reports overall survival, a separate figure from time to progression." }]]),

  fromLabel("label-cyp3a", ["mitotane"], LYSODREN, "Lysodren",
    ["Mitotane is a strong CYP3A inducer. Concomitant use of LYSODREN may decrease the levels of CYP3A substrates, which may reduce the activity of these substrates [see Clinical Pharmacology (12.3)]."],
    "Mitotane is a strong CYP3A inducer: it can lower the levels of other medicines handled by that enzyme, and so make them work less well."),
  fromLabel("label-adrenal", ["mitotane"], LYSODREN, "Lysodren",
    ["LYSODREN can cause adrenal insufficiency or worsen existing adrenal insufficiency in patients with adrenocortical carcinoma.",
      "Due to increased steroid clearance and increase of steroid-binding protein, high-dose replacement therapy may be required and free cortisol and corticotropin (ACTH) should be monitored to adapt the systemic corticosteroids.",
      "Patients treated with LYSODREN are at increased risk for developing adrenal crisis in the setting of shock, severe trauma or infection that may lead to death."],
    "Mitotane can stop the adrenal glands making enough steroid hormones. Replacement steroids are often needed, sometimes at a high dose, and a shock, injury or infection can bring on a crisis that may lead to death."),
  fromLabel("label-levels", ["mitotane"], LYSODREN, "Lysodren",
    ["Monitor mitotane plasma levels and increase the dose based on patient tolerance and clinical response incrementally to achieve a mitotane plasma level of 14 to 20 mg/L, or as tolerated.",
      "Severe neurotoxicity may occur with levels > 20 mg/L."],
    "Mitotane is dosed by blood tests, aiming for 14 to 20 mg/L or as tolerated. Severe nerve side effects can occur above 20 mg/L."),
  fromLabel("label-cabozantinib-inducer", ["cabozantinib"], CABOMETYX, "Cabometyx",
    ["Coadministration of a cabozantinib capsule formulation with a strong CYP3A4 inducer decreased the exposure of cabozantinib, which may reduce efficacy [see Clinical Pharmacology (12.3)]. Avoid coadministration of CABOMETYX with strong or moderate CYP3A4 inducers."],
    "The US cabozantinib label says to avoid strong CYP3A4 inducers, because a strong one lowered the amount of cabozantinib in the body."),

  highRiskGap,
  mitotaneAloneGap,
  salvageGap,
];
