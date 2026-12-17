import type { ClaimInput, EvidenceLine } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { results } from "./bindings";
import { absenceClaims } from "./claims-absence";
import { advanced, negativeSample, post, residual, residualSample, responder } from "./situations";

function finding(key: keyof typeof results, kind: ClaimInput["kind"], inference: EvidenceLine["inference"],
  statement: string, applicability?: EvidenceLine["applicability"]): ClaimInput {
  const { result, population, endpoint } = results[key];
  return {
    id: result, kind, statement, situation: population, outcome: { endpoint },
    evidence: [{ result, direction: "supports", inference, applicability }],
  };
}

const seom = { label: "SEOM-GEICAM-SOLTI, early breast cancer, locoregional therapy", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12790541/" };
const pmrt = { label: "ASTRO/ASCO/SSO, postmastectomy radiation therapy, recommendations", url: "https://pubmed.ncbi.nlm.nih.gov/40956531/" };
function practice(id: string, situation: Situation, statement: string, source: typeof seom, text: string): ClaimInput {
  return {
    id: "axrt-" + id, kind: "practice", situation, statement,
    evidence: [{ direction: "supports", inference: "guideline", quote: { ...source, text, checkedOn: "2026-12-11" } }],
  };
}

export const claims: ClaimInput[] = [
  finding("z1071", "rate", "rate-description",
    "In Z1071, the false-negative rate for sentinel surgery was 12.6% among initially cN1 patients with at least two sentinel nodes examined."),
  finding("sentina", "rate", "rate-description",
    "In SENTINA arm C, the false-negative rate for sentinel biopsy after a clinical nodal response was 14.2% (32 of 226 patients with residual nodal disease)."),
  finding("clip", "rate", "rate-description",
    "In the paired analysis, adding assessment of the clipped node to sentinel surgery reduced the observed false-negative rate from 10.1% to 1.4%."),
  finding("tad", "rate", "rate-description",
    "Targeted axillary dissection (TAD) combines sentinel biopsy with retrieval of the marked node and missed one of 50 cases with residual disease (2.0%) in the prospective validation group."),
  finding("barrio", "rate", "single-arm",
    "In a selected cohort of 234 clinical responders with at least three negative sentinel nodes after dual mapping, one axillary recurrence occurred over a median follow-up of 40 months."),
  finding("oma", "rate", "single-arm",
    "In the retrospective OMA cohort with nodal clearance after chemotherapy, the five-year risk of any axillary recurrence after sentinel or targeted surgery without dissection was 1.0%."),
  finding("icaro", "rate", "rate-description",
    "In ICARO, the three-year risk of any axillary recurrence was 2% across patients with isolated tumour cells treated with or without further dissection."),
  practice("omit-alnd", negativeSample,
    "After cN1 disease becomes clinically node-negative, SEOM allows discussion of omitting axillary lymph node dissection (ALND) if at least three sentinel nodes are negative or the marked node and sentinel nodes are all negative.", seom,
    "In those with a clinically positive axillary node (cN1) who achieve a complete clinical response after NST, axillary dissection can be avoided if ≥ 3 sentinel nodes are identified and all are negative, or when the marked involved node(s) at diagnoses is/are removed, in addition to the sentinel node, and all of them are free of tumor cells (II, B)"),
  practice("alnd", residualSample,
    "SEOM generally advises completion dissection for residual sentinel nodal metastases after preoperative therapy and explicitly separates isolated tumour cells.", seom,
    "Any residual nodal disease (except for isolated tumor cells, which are not considered as residual disease) after NST on sentinel node biopsy usually warrants ALND (RT vs surgery trials are on-going) (I, A)."),
  practice("advanced", advanced, "SEOM advises dissection for initial cN2 or cN3 disease regardless of response.", seom,
    "Patients with cN2–N3 axillary disease should undergo ALND, regardless of response to NST (I, A)"),
  practice("persistent", { ...post, postNeoadjuvantClinicalNodes: ["ycN-positive"] },
    "SEOM advises dissection if the nodes remain clinically positive after preoperative therapy.", seom,
    "Clinically node-positive patients after NST are advised to undergo complete axillary dissection (I, A)."),

  // cN0 at presentation. None estimates an effect among patients with residual ypN+ disease.
  finding("senomac", "effect", "randomized-comparison",
    "In SENOMAC, sentinel biopsy alone met the noninferiority criterion for recurrence-free survival with limited sentinel macrometastases and frequent nodal radiation.",
    { imprecise: "The interval includes no effect. Noninferiority was tested against a margin for a secondary endpoint." }),
  finding("sound", "effect", "randomized-comparison",
    "SOUND found five-year distant disease-free survival of 98.0% without axillary surgery and 97.7% with sentinel biopsy for small tumours with negative axillary ultrasound."),
  finding("insema", "effect", "randomized-comparison",
    "In INSEMA, omitting sentinel surgery met the noninferiority criterion for invasive disease-free survival with planned breast conservation.",
    { imprecise: "The interval spans no effect and allows differences within the noninferiority margin." }),

  // The randomized estimate is direct for the entire enrolled population. Applying it to a particular
  // operation or subtype is a separate inference, with its own limits on both omission cards.
  finding("b51", "effect", "randomized-comparison",
    "Across both operations and all subtypes in B-51, regional nodal irradiation did not significantly improve the invasive breast cancer recurrence-free interval after nodal response (HR 0.88, 95% CI 0.60 to 1.28, median follow-up 59.5 months). The interval allows both benefit and harm.",
    { imprecise: "The interval includes benefit and harm. A superiority trial with 109 events cannot establish equivalence." }),
  {
    id: "axrt-b51-application", kind: "translation", situation: responder, premises: ["axrt-b51"],
    statement: "B-51 supports discussing omission after a complete nodal response within the trial criteria. The pooled result cannot establish equal outcomes for each operation, breast cancer subtype or group with isolated tumour cells.",
    assumptions: [{
      id: "average-effect-holds-across-operation-and-subtype", kind: "modifier-independence",
      statement: "Applying the average effect to a person assumes that the operation, subtype and residual isolated tumour cells do not materially change that effect.",
      from: ["axrt-b51"],
      bridges: ["postNeoadjuvantPathNodes"], carries: "relative-effect", failsTo: "unknown-direction",
    }],
  },
  finding("tnbc", "effect", "randomized-subgroup",
    "In the exploratory triple-negative subgroup of B-51 (invasive breast cancer recurrence-free interval with versus without regional nodal irradiation after nodal response), the estimate was imprecise (hazard ratio 2.30, 95% CI 1.00 to 5.25) and cannot establish harm from irradiation.",
    { subgroup: "A smaller subtype stratum within the whole trial.", analysis: "Exploratory comparison with wide limits and multiple subgroups." }),
  finding("rapchem", "rate", "single-arm",
    "In RAPCHEM, five-year locoregional recurrence was 2.2% across all risk groups in a prospective registry of risk-adapted radiotherapy."),
  practice("residual-rni", residual, "SEOM recommends regional nodal irradiation for residual nodal disease after either breast operation.", seom,
    "Regional nodal irradiation is recommended in patients with residual nodal disease after NST and BCS or mastectomy"),
  practice("advanced-rni", { ...advanced, postNeoadjuvantPathNodes: ["ypN0"] },
    "A published summary of the St Gallen consensus places initial cN2 or cN3 disease with a complete nodal response in the group for regional irradiation.",
    { label: "Discussion summarising St Gallen consensus on regional irradiation", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11372074/" },
    "The 2023 St.Gallen International Consensus Conference strongly endorsed that the extent of RNI could be individualized by several risk factors: (1) lowest-risk patients (cN0 at baseline with apCR after NAT) not required RNI; (2) intermediate-risk patients (cN1 at baseline with apCR after NAT; or without ALND) receiving exclusive level 1–2 axillary radiotherapy; (3) highest-risk patients (cN2-3 at baseline with apCR after NAT ; or those with residual nodal involvement after NAT) receiving RNI to level 1–3 ALN, and to supraclavicular and internal mammary nodes"),
  practice("high-pmrt", { ...post, breastProcedure: ["mastectomy"] },
    "ASTRO, ASCO and SSO recommend postmastectomy radiotherapy for locally advanced disease at presentation or residual nodal disease after preoperative treatment.", pmrt,
    "PMRT is also recommended after neoadjuvant systemic therapy, both for patients presenting with locally advanced disease and for those with residual nodal disease at the time of surgery."),
  practice("conditional", { ...responder, breastProcedure: ["mastectomy"] },
    "For initially cN1 disease within the trial stage range that becomes ypN0, the joint guideline gives a conditional recommendation for postmastectomy radiation.", pmrt,
    "PMRT is conditionally recommended for patients with cT1-3N1 or cT3N0 breast cancer with pathologically negative nodes after neoadjuvant systemic therapy (ypNO)."),

  finding("supremo", "effect", "randomized-comparison",
    "In SUPREMO, ten-year survival was 81.4% with chest-wall irradiation and 81.9% without it after intermediate-risk mastectomy.",
    { imprecise: "The mortality hazard ratio interval spans a reduction and an increase." }),
  finding("local", "effect", "randomized-comparison",
    "SUPREMO recorded fewer chest-wall recurrences with irradiation (1.1% versus 2.5%)."),
  finding("ma20", "effect", "randomized-comparison",
    "Adding regional irradiation after breast conservation improved disease-free survival (HR 0.76) without a significant overall survival difference in MA.20."),
  finding("arm", "safety", "randomized-comparison",
    "MA.20 reported more lymphoedema with regional irradiation than with breast irradiation alone (8.4% versus 4.5%)."),
  finding("eortc", "effect", "randomized-comparison",
    "The EORTC comparison of internal mammary and medial supraclavicular irradiation found no statistically significant ten-year survival difference (HR 0.87, P=0.06)."),
  finding("dbcg", "effect", "observational-comparison",
    "In DBCG-IMN, internal mammary irradiation was associated with better survival (adjusted HR 0.82).",
    { confounded: "Tumour side determined treatment, so adjustment cannot ensure comparable groups." }),
  finding("pmrt", "effect", "randomized-comparison",
    "In older EBCTCG trials after mastectomy and dissection with one to three positive nodes, chest-wall and regional irradiation reduced breast cancer mortality (rate ratio 0.80)."),
  finding("nodes", "effect", "randomized-comparison",
    "In the newer studies pooled by EBCTCG, regional irradiation reduced breast cancer mortality (rate ratio 0.87)."),
  ...absenceClaims,
];
