import type { Defeater } from "@/lib/reasoning/argument";
import { ENHERTU_INTERIM, KADCYLA_STRATIFICATION } from "./quotes";

/**
 * Reasons to doubt a claim or a result that the program cannot find for itself. Each names what it rests on and
 * whether it is answered.
 */
export const defeaters: Defeater[] = [
  {
    id: "db05-idfs-analysis-was-interim",
    target: { result: "db05-idfs-hr-itt" },
    kind: "undermining",
    statement: "The DESTINY-Breast05 abstract does not call its analysis interim, and the corpus result carries no analysis label. The US label says the invasive disease-free survival p-value was compared with the alpha allocated for an interim analysis at 74% of the events planned for the final one. Later cuts may move the hazard ratio of 0.47.",
    basis: { quote: ENHERTU_INTERIM },
    status: "residual",
  },
  {
    id: "katherine-prior-pertuzumab-estimate-unread",
    target: { claim: "her2-tdm1-effect-after-dual-blockade" },
    kind: "undercutting",
    statement: "KATHERINE stratified randomization by HER2-directed therapy before surgery. OnCo has not read an estimate for the people who had a second HER2 agent: the NEJM full text, where a subgroup figure would print it, refused automated reading. OnCo's KATHERINE paper record says the benefit was consistent with prior pertuzumab use, without quoting a figure. Until the stratum estimate is read, applying the whole-trial hazard ratio after dual blockade is an assumption.",
    basis: { quote: KADCYLA_STRATIFICATION },
    status: "open",
  },
  {
    id: "katherine-receptor-and-nodal-estimates-unread",
    target: { claim: "her2-tdm1-idfs-residual" },
    kind: "undercutting",
    statement: "Hormone receptor status and nodal status after neoadjuvant therapy were stratification factors in KATHERINE. OnCo has read no estimate of T-DM1's effect within either (the NEJM full text refused automated reading), so a planner applying the whole-trial hazard ratio to, say, hormone receptor-negative node-positive disease assumes the effect is the same there. The claim speaks for the whole trial and is not affected; the subgroup inputs are named as unsourced.",
    basis: { quote: KADCYLA_STRATIFICATION },
    status: "residual",
  },
  {
    id: "jia-effect-implausibly-large",
    target: { claim: "her2-tdm1-effect-after-dual-blockade", result: "jia-idfs-hr-tdm1-vs-hp-residual-adjusted" },
    kind: "undermining",
    statement: "Jia's hazard ratio of 0.17 rests on 2 events with T-DM1 and 19 with trastuzumab plus pertuzumab in patients whose treatment was chosen. It is far from KATHERINE's randomized 0.54 against trastuzumab alone, which suggests selection or chance more than a larger effect after dual blockade.",
    basis: { result: "katherine-idfs-hr-itt-2025" },
    status: "open",
  },
  {
    id: "symmans-and-yau-share-md-anderson-patients",
    target: { claim: "her2-rcb-prognostic-by-hormone-receptor" },
    kind: "undermining",
    statement: "Yau's pooled analysis includes an MD Anderson cohort and Symmans's H+T/FEC cohort is from MD Anderson. The cohort registry does not record how many patients the two share, so the two prognosis claims are not independent confirmation of each other.",
    basis: { result: "symmans-rfs-10y-by-rcb-class-her2-htfec" },
    status: "residual",
  },
];
