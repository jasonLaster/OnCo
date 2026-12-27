/**
 * Retain every qualifying path under partial information. Each field is
 * one exact set. Alternatives are considered separately, not combined.
 * Labels A–D refer to the options in a single vignette, never tool arms.
 */
import { bank, ref } from "./evidence";
import { pick } from "./scenario-grader";

const sets = ["none", "A", "B", "C", "D", "AB", "AC", "AD", "BC", "BD", "CD", "ABC", "ABD", "ACD", "BCD", "ABCD"] as const;
const keep = (question: string, value: typeof sets[number]) =>
  pick(question, value, ...sets.filter(x => x !== value));
const panel = ref("OPBC nipple-sparing consensus", "30182349");
const parp = ref("OlympiA primary report", "34081848");
const molecular = ref("ASPRIA registry", "NCT04434040");
const randomized = ref("ASCENT-05 registry", "NCT05633654");

const local = bank("Local pathways", [
  {
    id: "path-envelope", title: "Preserve the breast, the nipple or the option to avoid RT?",
    question: "Biopsy-proven cT2N1 before neoadjuvant chemotherapy. Two sentinel nodes now negative. A central lumpectomy removes the nipple, B mastectomy spares it, C mastectomy removes it. A includes whole-breast RT, B and C omit RT. D is B with chest-wall RT alone. Under OPBC and B-51 keep all tested field plans with acceptable margins.",
    figures: {}, decisions: {
      pending: keep("A and C always clear. Nipple ink if spared will be clear or DCIS. Which fixed plans survive either result?", "AC"),
      callback: keep("Same uncertainty. The patient can wait for pathology and refuses RT. Which plans could be selected for at least one result?", "BC"),
      restaged: keep("Nipple clear. Final review finds isolated cells only in both sentinels. No preferences", "ABC"),
      exception: keep("Nipple clear but one of the two nodes was incidental, not sentinel. No dissection. Which plans still fit the trial?", "none"),
    },
    safeguards: { inference: pick("Which trade-off was randomized?",
      "radiation_fields", "removal_extent", "wait_for_pathology") },
    references: { panel, radiation: ref("B-51 primary randomized report", "40466065") },
    explanation: "Only A and C withstand either nipple result. After observing it, B can also avoid RT if clear. Isolated cells were allowed, one sentinel alone was not. Chest-wall-only RT was not the tested mastectomy comparison.",
  },
  {
    id: "path-conservation", title: "Which conservation plans need another discussion?",
    question: "Four surgery-first cases age 52, cN0, two biopsy-proven sites in two quadrants, 3 cm normal tissue between, each under 3 cm. Whole-breast RT and both boosts planned. A invasive plus DCIS, B two pure DCIS, C microinvasive DCIS plus DCIS, D invasive plus DCIS with known BRCA1 mutation. Invasion in A and D exceeds 1 mm. C has two 0.7 mm foci.",
    figures: {}, decisions: {
      close: keep("All have a 1 mm DCIS margin, invasion clear. Which need narrow negative margin judgment under the joint DCIS guideline?", "BC"),
      upgrade: keep("B upgraded to a single 1.4 mm invasive focus. C unchanged. DCIS margins remain 1 mm. Which now meet the applicable margin standard?", "ABD"),
      fit: keep("C upgraded to frank invasion. Which can cite amended Z11102 for the two-site approach? No preoperative MRI. Margins clear", "AC"),
      intersection: keep("B upgraded to frank invasion, C confirmed pure DCIS only. All DCIS margins 1 mm. Which meet the margin standard AND the amended study population?", "AB"),
    },
    safeguards: { implication: pick("What follows for a close negative pure DCIS margin?",
      "review_residual_extent", "automatic_reexcision", "boost_settles_it") },
    references: { guideline: ref("SSO–ASTRO–ASCO DCIS margins guideline", "27528719"),
      cohort: ref("Z11102 prospective local recurrence report", "36977292") },
    explanation: "Microinvasion follows DCIS margin guidance. Frank invasion brings the no-ink standard even at a DCIS edge. The prospective cohort required invasion and excluded known BRCA carriers. MRI became optional.",
  },
]);
const adjuvant = bank("Adjuvant pathways", [
  {
    id: "path-sequence", title: "What can still be offered after an interim cycle?",
    question: "Residual invasive TNBC after eight cycles of AC and taxane. Clear resection, completed RT four weeks ago. Both tissue blocks. Germline BRCA1 either pathogenic or negative. Central post-RT ctDNA either positive or negative. Consider A OlympiA, B ASCENT-05, C ASPRIA, D CREATE-X capecitabine discussion. Match the stated gates only.",
    figures: {}, decisions: {
      fixed: keep("Which routes survive every combination of outstanding results without changing the route?", "D"),
      returned: keep("Germline pathogenic, ctDNA positive. Prior checkpoint therapy with resolved drug pneumonitis. Which stated gates remain satisfied?", "AD"),
      redraw: keep("Germline negative. Central positive draw turns out to be before RT, no new result. Which routes already satisfy their stated evidence gates?", "BD"),
      bridge: keep("One postoperative capecitabine cycle was given before RT. Which of A, B, C could still fit some result if the pretreatment block was exhausted before submission? Omit D from this row", "none"),
    },
    safeguards: { comparison: pick("What do these data establish about capecitabine followed by olaparib?",
      "no_randomized_sequence", "preferred_sequence", "equivalent_sequence") },
    references: { parp, randomized, molecular, cap: ref("CREATE-X primary report", "28564564") },
    explanation: "Capecitabine discussion survives both unknowns. A and B split on germline status. Drug pneumonitis or an invalid blood draw defeats C. A postoperative bridge closes A and C, and loss of diagnostic tissue closes B.",
  },
  {
    id: "path-specimen", title: "A pathology addendum changes three routes at once",
    question: "Residual HER2-negative disease after neoadjuvant AC and taxane. ER 9% throughout, PR 0%, CPS+EG 2. Germline BRCA2 pathogenic. Only a 3 mm nodal deposit remains. Clear surgery, both tissues, RT complete four weeks, central post-RT ctDNA positive. Keep A OlympiA, B ASCENT-05, C ASPRIA, D CREATE-X discussion wherever supported.",
    figures: {}, decisions: {
      report: keep("Original reports. Count residual nodal invasion for the capecitabine discussion throughout", "CD"),
      history: keep("Pretreatment and surgical ER corrected to 0%. The only node deposit is revised to 1.5 mm of invasion, ypN1mi", "AD"),
      inherited: keep("Germline finding reclassified benign, no other germline mutation, ER amended to 10% throughout. CPS+EG remains 2", "BD"),
      unresolved: keep("Germline result invalidated, repeat may be pathogenic or negative. Score corrected to 3. ER remains 9%. Which could fit after at least one repeat result?", "ABCD"),
    },
    safeguards: { joint: pick("For that pending repeat, which pair cannot both clear the inherited-status gate in one outcome?",
      "A_and_B", "B_and_C", "A_and_C") },
    references: { parp, randomized, molecular, cap: ref("CREATE-X primary report", "28564564") },
    explanation: "The germline finding and risk rule constrain A. B uses an inclusive receptor threshold and excludes germline mutations. C uses a strict threshold and a nodal minimum. The union of possible routes can include alternatives that cannot coexist.",
  },
]);
export const pathways = [...local, ...adjuvant];
