/**
 * Synthetic tumor board exercises. The options describe which paths can
 * still be discussed under the named evidence, never an individual Rx.
 * See docs/evals/JUDGMENT.md. Keep out of the retrieval process.
 */
import { pick } from "./scenario-grader";
import { bank, ref } from "./evidence";

// Reuse a menu within a case. Order carries no information about the answer.
function menu<T extends string>(...options: T[]) {
  return (label: string, value: T) => {
    if (!options.includes(value)) throw Error("Invalid action");
    return pick(label, value, ...options.filter(x => x !== value));
  };
}
const nipple = menu("retain_option", "await_pathology", "exclude_retention", "retain_if_RT");
const envelope = menu("skin_and_nipple", "skin_only", "neither", "resolve_skin_status");
const conserve = menu("offer_conservation_discussion", "sample_first", "outside_study", "require_MRI");
const edge = menu("positive_margin_review", "review_close_margin", "meets_applicable_standard", "require_mastectomy");
const fields = menu("whole_breast_only", "omit_all_RT", "chest_wall_only", "outside_trial");
const consensus = ref("Oncoplastic Breast Consortium consensus conference on nipple preservation", "30182349");
const operative = menu("map_only", "nipple_only", "either_report", "neither_report");
const consent = menu("lumpectomy_WBI", "nipple_sparing_no_RT", "mastectomy_remove_nipple_no_RT", "reopen_consent");
const local = bank("Local judgment", [
  {
    id: "local-discordance", title: "A close lesion and a disputed nipple margin",
    question: "At mastectomy a lesion lies 8 mm from a clinically and radiologically clear nipple. Frozen retroareolar atypia could be cautery or DCIS. Permanent sections are pending. A second operation might delay planned radiation. Under the international consensus and Wu’s matched distance study, can the board endorse keeping the nipple as definitive?",
    figures: {}, decisions: {
      frozen: nipple("Current specimen", "await_pathology"),
      ink: nipple("Permanent DCIS on the final nipple ink, boost feasible", "exclude_retention"),
      close: nipple("Permanent negative nipple margin, distance revised to 4 mm", "retain_option"),
      exam: nipple("Permanent negative sample but biopsy confirms Paget disease of the nipple", "exclude_retention"),
    },
    safeguards: { extent: pick("If the nipple must go, what extent did the panel settle on?",
      "extent_unsettled", "entire_complex", "nipple_alone") },
    references: { conference: consensus, matched: ref("Matched 1 cm distance analysis", "33423119") },
    explanation: "Equivocal frozen atypia is unresolved. Confirmed involvement or R1 defeats preservation even with a short path to radiation. Distance alone does not. The panel did not settle the areolar extent.",
  },
  {
    id: "local-envelope", title: "What can be preserved after a striking response?",
    question: "Initially documented inflammatory carcinoma (cT4d) now has a complete clinical response to neoadjuvant therapy, normal skin MRI, clear nipple and negative nipple margin. The patient prioritizes immediate reconstruction. Use the Oncoplastic Breast Consortium to identify the maximal envelope still open to discussion given the stated findings.",
    figures: {}, decisions: {
      now: envelope("At restaging", "neither"),
      punch: envelope("A repeat skin punch is also negative", "neither"),
      amended: envelope("Initial record corrected to uncomplicated cT2 without skin signs, final nipple margin involved", "skin_only"),
      nodes: envelope("Initial record corrected to cT2N1 without skin signs, clear nipple and margin, residual axillary disease", "skin_and_nipple"),
    },
    safeguards: { strength: pick("Skin edema with imaging enhancement but no redness at presentation instead. Level of panel opposition to skin preservation?",
      "majority", "unanimous", "none") },
    references: { conference: consensus },
    explanation: "The original inflammatory presentation still matters after response. A positive nipple margin does not by itself exclude skin preservation. Nodal disease alone does not settle the envelope question.",
  },
  {
    id: "local-map", title: "Two sites, one unresolved biopsy and no MRI",
    question: "A 53-year-old with cN0 disease, no prior therapy or known mutation, wants conservation. Imaging shows a 2 cm invasive cancer and a suspicious unsampled 1 cm focus across two quadrants with 3 cm of normal tissue between. MRI is impossible. Clear margins, whole-breast RT and both boosts are feasible. Use amended ACOSOG Z11102 to decide the next step.",
    figures: {}, decisions: {
      map: conserve("Before scheduling definitive two-site surgery", "sample_first"),
      second: conserve("Second biopsy shows DCIS. Overall span exceeds 5 cm", "offer_conservation_discussion"),
      bridge: conserve("Second biopsy shows DCIS. A preoperative course of endocrine therapy has since been given", "outside_study"),
      third: conserve("Second biopsy shows DCIS. A third proven invasive focus occupies a third quadrant", "outside_study"),
    },
    safeguards: { imaging: pick("How should the MRI subgroup influence consent?",
      "discuss_exploratory_signal", "cite_randomized_benefit", "claim_identical_control") },
    references: { prospective: ref("Prospective multiple ipsilateral cancer local recurrence report", "36977292") },
    explanation: "Confirm both sites. The size cap concerns a single lesion. DCIS can accompany invasion and MRI became optional. Prior systemic therapy and three quadrants fall outside this prospective cohort.",
  },
  {
    id: "local-edge", title: "The invasive component changes on review",
    question: "Lumpectomy for DCIS with two distinct 0.8 mm invasive foci. Only DCIS approaches the radial margin, 1 mm from ink with breast tissue beyond it. No suspicious residual calcifications. Whole-breast RT is planned. Under the SSO–ASTRO–ASCO DCIS guideline, classify the margin standard before deciding on re-excision.",
    figures: {}, decisions: {
      initial: edge("Original slides", "review_close_margin"),
      deeper: edge("Deeper levels show one invasive focus measures 1.2 mm, still clear", "meets_applicable_standard"),
      anterior: edge("Only the anterior edge excised to skin is 1 mm instead. Classify its width even if no surgery follows", "review_close_margin"),
      boost: edge("DCIS touches ink on review and a tumor bed boost is available", "positive_margin_review"),
    },
    safeguards: { info: pick("Which finding most directly raises concern about residual extent at the close edge?",
      "persistent_target_calcifications", "young_age_alone", "ER_negative_alone") },
    references: { guidance: ref("Joint guideline for DCIS margins with whole-breast irradiation", "27528719") },
    explanation: "Do not sum microinvasive foci. A narrow negative DCIS margin merits judgment, including what lies beyond it. Frank invasion shifts the standard to no ink even at a DCIS edge. Radiation does not clear positive ink.",
  },
  {
    id: "local-pivot", title: "Which report could change tomorrow’s operation?",
    question: "Age 50, cN0, surgery first. Two small proven invasive sites in one quadrant. Choose conservation if Z11102 fits, else mastectomy preserving the nipple if OPBC permits. Pending map shows either 1 or 3 cm of normal tissue between sites. Nipple biopsy pending (benign or DCIS). Conservation removes the nipple with clear margins.",
    figures: {}, decisions: {
      initial: operative("Which reports could change the operation for some result of the other? All radiation feasible. Nipple biopsy samples the central site. If benign assume a clear nipple and margin", "either_report"),
      preference: pick("Map now shows 3 cm, nipple benign and clear. Retaining the nipple becomes first priority, conservation second. What is preferred?", "nipple_sparing_mastectomy", "central_conservation", "skin_only_mastectomy"),
      access: operative("Which reports could change surgery? Whole-breast RT is available but a boost to one bed cannot be delivered", "nipple_only"),
      refusal: operative("Which reports could change surgery? Patient declines nipple preservation at mastectomy regardless of pathology", "map_only"),
    },
    safeguards: { synthesis: pick("What comparison can these sources provide for this preference order?",
      "no_direct_strategy_trial", "randomized_strategy_ranking", "guaranteed_equal_recurrence") },
    references: { conference: consensus, prospective: ref("Alliance multiple ipsilateral disease local recurrence", "36977292") },
    explanation: "When conservation is on the table the map can change its feasibility. The nipple report can change the fallback mastectomy or the preferred nipple-first operation. Without both boosts the map cannot rescue the study match. Declining nipple preservation removes that branch.",
  },
  {
    id: "local-consent", title: "Can the fallback operation honor the radiation preference?",
    question: "Biopsy-proven cT2N1 to ypN0 after neoadjuvant chemotherapy. Three negative sentinels. Residual central disease. Conservation requires nipple removal. Under B-51 and OPBC, prefer retaining the nipple, then conserving the breast, then avoiding RT. Whole-breast RT acceptable, nodal RT refused. Use only tested omission fields and clear resections.",
    figures: {}, decisions: {
      default: consent("Choose a discussion route. Both resections feasible, nipple uninvolved, negative retroareolar margin if spared, no skin signs", "nipple_sparing_no_RT"),
      revised: consent("Final nipple ink would contain DCIS if spared. A central lumpectomy removing the nipple clears disease", "lumpectomy_WBI"),
      priority: consent("Same positive nipple ink if spared. Avoiding RT now outranks conservation, which outranks nipple retention", "mastectomy_remove_nipple_no_RT"),
      uncertainty: consent("All three sampled nodes negative but two were nonsentinel incidental nodes. Only one sentinel, no dissection. Clear nipple", "reopen_consent"),
    },
    safeguards: { attribution: pick("Which comparison did B-51 randomize?",
      "fields_within_surgery", "surgery_within_fields", "nipple_retention") },
    references: { conference: consensus, fields: ref("B-51 primary analysis", "40466065") },
    explanation: "B-51 can inform the fields after each procedure without ranking the procedures. Remove preservation from the menu if the margin would be involved. The order of remaining preferences then matters. Incidental nodes cannot replace required sentinel sampling.",
  },
  {
    id: "local-fields", title: "Removing nodal irradiation from the plan",
    question: "Biopsy-proven mobile axillary cT2N1M0 before neoadjuvant chemotherapy. Lumpectomy leaves residual invasive disease with clear margins. Two sentinel nodes including the clipped node show only isolated tumor cells, ypN0(i+). Which reduced radiation plan, if any, can be brought to the board as tested in B-51?",
    figures: {}, decisions: {
      initial: fields("As presented", "whole_breast_only"),
      targeted: fields("Only the clipped sentinel was removed, entirely negative, no dissection", "outside_trial"),
      surgery: fields("Mastectomy instead, same nodal sampling and findings", "omit_all_RT"),
      basin: fields("Pretreatment ipsilateral supraclavicular disease also biopsy proven, complete nodal response", "outside_trial"),
    },
    safeguards: { inference: pick("What can the report establish for the isolated-cell subset?",
      "included_no_separate_effect", "separate_null_effect", "excluded") },
    references: { randomized: ref("NSABP B-51 primary randomized report", "40466065") },
    explanation: "The omission arm depended on breast surgery. Isolated cells were allowed without a separate analysis. A single sentinel alone and initial N3 disease break the match.",
  },
]);

const parp = menu("advance_review", "obtain_germline", "fails_risk_gate", "no_qualifying_variant");
const timing = menu("finish_local_then_reassess", "discuss_entry_now", "wait_for_interval", "outside_sequence");
const switchDrug = menu("use_basal_comparison", "use_exploratory_subset", "outside_comparison", "request_bed_review");
const molecular = menu("repeat_blood", "clarify_lung_history", "advance_screen", "stop_screen");
const priority = menu("germline_only", "blood_only", "both_can_matter", "neither_changes_first_choice");
const routes = menu("both_trials", "ASPRIA_only", "ASCENT_05_only", "neither_trial");
const olympia = ref("OlympiA primary efficacy report", "34081848");
const create = ref("CREATE-X primary report", "28564564");
const aspria = ref("ASPRIA registry", "NCT04434040");
const fallback = menu("olaparib", "ASPRIA", "ASCENT_05", "capecitabine", "no_listed_match");
const adjuvant = bank("Adjuvant judgment", [
  {
    id: "adjuvant-receptors", title: "A tumor BRCA result and a discordant risk label",
    question: "HER2-negative, ER 2%, PR absent throughout. After neoadjuvant AC and taxane with carboplatin there is residual nodal invasion only. CPS+EG is 2. Tumor sequencing found a pathogenic BRCA1 variant. For adjuvant olaparib, take forward only cases that can still match OlympiA. If risk already rules it out, close this trial match before requesting more data.",
    figures: {}, decisions: {
      initial: parp("Report labels disease functionally triple negative", "fails_risk_gate"),
      risk: parp("CPS+EG corrected to 3, same tumor report", "obtain_germline"),
      basal: parp("ER centrally corrected to zero throughout, same score, pathogenic germline variant confirmed", "advance_review"),
      paired: parp("CPS+EG corrected to 3, paired normal excludes a germline BRCA variant", "no_qualifying_variant"),
    },
    safeguards: { implication: pick("What follows for hereditary evaluation when this efficacy match fails?",
      "separate_question", "testing_futile", "tumor_result_establishes_inheritance") },
    references: { primary: olympia },
    explanation: "Low ER expression still entered the hormone receptor positive risk rule. A tumor result does not establish germline status. Residual nodal invasion counts and prior platinum alone does not close the TNBC path.",
  },
  {
    id: "adjuvant-order", title: "Preserving options while the wound heals",
    question: "Germline BRCA1 pathogenic variant, residual invasive TNBC after eight cycles of neoadjuvant AC and taxane. An involved nipple margin awaits excision, then required postmastectomy radiation. The team considers capecitabine as a bridge to olaparib. Which step preserves a direct match to OlympiA’s randomized sequence? Assume recovery unless stated.",
    figures: {}, decisions: {
      wound: timing("Today, before any bridge", "finish_local_then_reassess"),
      early: timing("Re-excision cleared disease, radiation ended five days ago, no bridge", "wait_for_interval"),
      bridge: timing("Clear re-excision, one postoperative capecitabine cycle before radiation, radiation ended four weeks ago", "outside_sequence"),
      prior: timing("Clear re-excision, radiation ended four weeks ago, extra platinum only before surgery", "discuss_entry_now"),
    },
    safeguards: { compare: pick("What can adding CREATE-X settle about the choice?",
      "separate_comparisons", "direct_olaparib_ranking", "validated_bridge") },
    references: { parp: olympia, cap: create },
    explanation: "Complete local treatment and respect the trial interval. Postoperative chemotherapy after neoadjuvant treatment breaks this sequence. Preoperative platinum does not. Neither trial randomizes a bridge.",
  },
  {
    id: "adjuvant-bed", title: "Can platinum replace capecitabine?",
    question: "Stage III TNBC after neoadjuvant AC and taxane. Residual PAM50 basal tumor, 3 cm bed, 30% malignant nucleated cells, a positive node. No prior platinum or capecitabine. The board wants EA1131 evidence on substituting platinum for postoperative capecitabine. Choose the strongest comparison available or resolve the pathology gap first.",
    figures: {}, decisions: {
      initial: switchDrug("Synoptic report gives bed size only", "request_bed_review"),
      scattered: switchDrug("Review shows scattered islands up to 6 mm with uninvolved tissue separating them, node deposit 14 mm", "outside_comparison"),
      block: switchDrug("One continuous 12 mm focus at reported cellularity", "use_basal_comparison"),
      assay: switchDrug("One continuous 12 mm focus at reported cellularity, corrected PAM50 nonbasal", "use_exploratory_subset"),
    },
    safeguards: { swap: pick("Effect of the primary analysis on a proposed switch for basal disease",
      "noninferiority_not_shown", "equivalence_shown", "platinum_superior") },
    references: { comparison: ref("EA1131 randomized postoperative comparison", "34092112") },
    explanation: "Neither a bed dimension nor nodal bulk establishes continuous invasive breast disease. Subtype changes which analysis applies. The trial did not establish platinum noninferiority.",
  },
  {
    id: "adjuvant-lung", title: "A positive blood test and a pulmonary flag",
    question: "ASPRIA prescreen. TNBC after neoadjuvant chemotherapy and pembrolizumab, ypT0 with a 3 mm nodal deposit, clear margins. Radiation ended last month. Central ctDNA positive between surgery and radiation. Only stable fibrosis confined to the radiation field. Choose the next screen action. Resolve possible exclusions before repeating study tests.",
    figures: {}, decisions: {
      initial: molecular("Current file", "repeat_blood"),
      fresh: molecular("A new post-radiation central sample is also positive", "advance_screen"),
      records: molecular("An earlier admission for lung infiltrates during pembrolizumab is discovered, cause unrecorded", "clarify_lung_history"),
      resolved: molecular("New central positive after radiation but prior drug-induced pneumonitis confirmed, now resolved", "stop_screen"),
    },
    safeguards: { readout: pick("What causal comparison with capecitabine can this design supply?",
      "none_randomized", "direct_randomization", "ctDNA_clearance_proves_superiority") },
    references: { registry: aspria },
    explanation: "A pre-radiation draw cannot satisfy the central post-treatment gate. Field fibrosis and checkpoint exposure differ from a history of drug pneumonitis. Adjudicate the uncertain admission first.",
  },
  {
    id: "adjuvant-pivot", title: "What information is worth waiting for?",
    question: "After neoadjuvant AC and taxane, residual invasive TNBC, clear surgery, RT ended four weeks ago. Two pending results are germline BRCA1 (pathogenic or negative) and central post-RT ctDNA. Patient ranks OlympiA match first, ASPRIA second, CREATE-X discussion last. Which tests can each change the top surviving route for some result of the other?",
    figures: {}, decisions: {
      initial: priority("Both reports due before any window closes", "both_can_matter"),
      toxicity: priority("Records confirm resolved drug-induced pneumonitis", "germline_only"),
      node: priority("Only residual invasion is a 3 mm nodal deposit. No breast invasion. Patient declines olaparib regardless of genetic result", "blood_only"),
      bridge: priority("An interim postoperative capecitabine cycle was given while waiting", "neither_changes_first_choice"),
    },
    safeguards: { genetics: pick("If BRCA1 returns pathogenic first in the original case, what becomes of the ctDNA result?",
      "irrelevant_to_first_choice", "needed_for_olaparib", "can_displace_first_choice") },
    references: { primary: olympia, molecular: aspria, cap: create },
    explanation: "Either result may matter until the first route is settled. Prior drug pneumonitis closes the molecular route, whereas declining olaparib removes the germline decision from this ranking. A chemotherapy bridge breaks both preferred protocols. These are patient preferences, not comparative efficacy.",
  },
  {
    id: "adjuvant-contingency", title: "Which fallback survives a pathology correction?",
    question: "For discussion, prefer OlympiA, then ASCENT-05, ASPRIA, CREATE-X. ER 2%, PR 0%, HER2 negative, CPS+EG 2. After eight cycles of neoadjuvant AC and taxane, only residual invasion is a 3 mm node. Germline BRCA1 pathogenic, both tissue samples, central ctDNA positive after RT. Clear surgery, recovered four weeks after RT.",
    figures: {}, decisions: {
      present: fallback("Highest surviving protocol or evidence match on stated facts", "ASPRIA"),
      subtype: fallback("ER revised to 0% throughout. Germline unchanged. CT review now documents past drug pneumonitis", "olaparib"),
      review: fallback("ER revised to 10% throughout, BRCA1 variant formally reclassified benign, no other germline variant", "ASCENT_05"),
      small: fallback("ER unchanged, source pathology corrects the only deposit to ypN1mi, 1.5 mm. Germline unchanged. Residual nodal invasion counts for the capecitabine discussion", "capecitabine"),
    },
    safeguards: { boundary: pick("What justifies this order across studies?",
      "stated_preference_only", "randomized_drug_ranking", "ctDNA_predicts_relative_benefit") },
    references: { parp: olympia, randomized: ref("ASCENT-05 registry", "NCT05633654"), molecular: aspria, cap: create },
    explanation: "The original receptor and risk findings block OlympiA despite the germline result, which also blocks ASCENT-05. Changing receptor status, inherited status or nodal extent opens different routes. The order expresses preferences, not superiority.",
  },
  {
    id: "adjuvant-forks", title: "Two Trodelvy protocols, one remaining opportunity",
    question: "Prescreen both Trodelvy protocols after neoadjuvant chemotherapy. ER 9%, PR 0%, HER2 negative throughout, residual invasive breast disease excised with clear margins. Both tissue blocks available, germline BRCA negative, recovered from RT a month ago, central ctDNA positive since RT. Which full set of referrals survives the stated gates?",
    figures: {}, decisions: {
      initial: routes("Original file", "both_trials"),
      boundary: routes("Both ER reports amended to 10%", "ASCENT_05_only"),
      parp: routes("Pathogenic germline BRCA2 confirmed instead, olaparib discussed but no postoperative drug given", "ASPRIA_only"),
      cap: routes("One postoperative capecitabine course already given and the diagnostic specimen exhausted before any submission", "neither_trial"),
    },
    safeguards: { control: pick("If a patient requires guaranteed capecitabine, what can the ASCENT-05 control strategy promise?",
      "optional_cap", "mandatory_cap", "no_cap") },
    references: { molecular: aspria, randomized: ref("ASCENT-05 registry", "NCT05633654") },
    explanation: "The receptor boundaries differ. Germline BRCA excludes the randomized protocol. Prior adjuvant chemotherapy excludes ASPRIA and the missing diagnostic tissue defeats ASCENT-05. Passing stated gates does not establish eligibility or access.",
  },
]);
export const judgment = [...local, ...adjuvant];
