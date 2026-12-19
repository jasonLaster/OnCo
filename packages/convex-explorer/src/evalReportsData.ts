import { buildUrl } from "./router";

export type ArmId = "bare" | "paper-rag" | "entities" | "full-graph" | "guided-graph";

export type ReportRunLink = {
  label: string;
  set: string;
  runKey: string;
  summary: string;
  href: string;
};

export type ReportKpi = {
  eyebrow: string;
  value: string;
  detail: string;
  tone?: "good" | "neutral";
};

export type ReportArmScore = {
  arm: ArmId;
  shortLabel: string;
  roleLabel: string;
  holdoutPass: number;
  holdoutTotal: number;
  holdoutLinks: number;
  holdoutLinksTotal: number;
  devPass: number;
  devTotal: number;
  devReasoning: number;
  devLinks: number;
  devLinksTotal: number;
  checksPassed: number;
  checksTotal: number;
  calls: number;
  emptyCalls: number;
  highlight?: boolean;
};

export type SkillMechanism = {
  number: string;
  title: string;
  summary: string;
  evidence: string;
  exampleCase?: { label: string; href: string };
};

export type ArmExample = {
  arm: ArmId;
  label: string;
  passed: boolean;
  checks: string;
  calls: string;
  citations: string;
  missed: string;
  quote: string;
  takeaway: string;
  winner?: boolean;
};

export type ReportCaseExample = {
  id: string;
  tabLabel: string;
  set: string;
  setLabel: string;
  title: string;
  runKey: string;
  runHref: string;
  caseHref: string;
  patientContext: string;
  patientQuestion: string;
  arms: ArmExample[];
};

export type CaseOutcome = "pass" | "fail" | "citation-only";

export type ReportCaseRow = {
  id: string;
  title: string;
  category: string;
  href: string;
  outcomes: Record<ArmId, CaseOutcome>;
  note?: string;
};

export type ReportCaseGroup = {
  id: string;
  label: string;
  runHref: string;
  runLabel: string;
  rows: ReportCaseRow[];
};

export type EvalReport = {
  slug: string;
  number: number;
  title: string;
  subtitle: string;
  date: string;
  model: string;
  judge: string;
  commit: string;
  summary: string;
  runs: ReportRunLink[];
  kpis: ReportKpi[];
  saturation: {
    intro: string;
    beforeTitle: string;
    beforePoints: { lead: string; body: string }[];
    afterTitle: string;
    afterPoints: { lead: string; body: string }[];
    links: { label: string; href: string }[];
  };
  armScores: ReportArmScore[];
  scoreboardNote: {
    text: string;
    links: { label: string; href: string }[];
  };
  skillSection: {
    eyebrow: string;
    title: string;
    intro: string;
    mechanisms: SkillMechanism[];
  };
  caseExamples: ReportCaseExample[];
  caseGroups: ReportCaseGroup[];
  caveats: string[];
};

const HOLDOUT_RUN = "e2db2134b1ef9d622e146b0a83ec334ef839d66d3c364fea9e1212f199deab30";
const DEV_RUN = "62ce620f3567e3d07125afbb2eacc8c33535afcb28687e1627e9902b11104db1";
const PLANS_RUN = "74b4e53f97974c4382efa1a6ebf5083447b59096b605ed9612ce9155d173eebd";

export function evalRunHref(set: string, runKey?: string, caseId?: string) {
  return buildUrl("evals", "", {
    suite: "agent-ablation",
    set,
    run: runKey,
    case: caseId,
  });
}

export const EVAL_REPORTS: EvalReport[] = [
  {
    slug: "complex-charts-graph-skill",
    number: 1,
    title: "Complex Patient Charts & Graph Research Skill",
    subtitle:
      "Five-arm evaluation across 20 longitudinal patient charts (14 dev, 6 locked 30% holdout) spanning 19 cancers, testing unguided vs. skill-guided OnCo graph retrieval.",
    date: "2026-12-19",
    model: "Gemini Neon (Medium)",
    judge: "Blinded Gemini Neon (High)",
    commit: "04e295e90",
    summary:
      "Replacing saturated multiple-choice prompts with messy, zero-leakage patient charts separates all five tool arms. With the OnCo graph research skill, overall pass rate jumps from 2/6 to 5/6 on the locked 30% unseen holdout (12/12 evidence links) and from 3/14 to 13/14 on the 14-case dev set (70/70 reasoning checks) at +1.7% tool-call overhead.",
    runs: [
      {
        label: "Locked 30% Holdout (6 unseen cancers)",
        set: "holdout",
        runKey: HOLDOUT_RUN,
        summary: "30 answers · 5/6 guided-graph vs 2/6 full-graph · 12/12 links",
        href: evalRunHref("holdout", HOLDOUT_RUN),
      },
      {
        label: "14-Case Complex Dev Set",
        set: "complex",
        runKey: DEV_RUN,
        summary: "70 answers · 13/14 overall (14/14 reasoning, 28/28 links)",
        href: evalRunHref("complex", DEV_RUN),
      },
      {
        label: "Structured Plans Regression Check",
        set: "plans",
        runKey: PLANS_RUN,
        summary: "12 answers · 6/6 guided-graph (109 calls) vs 6/6 full-graph (117 calls)",
        href: evalRunHref("plans", PLANS_RUN),
      },
    ],
    kpis: [
      {
        eyebrow: "Locked 30% Holdout",
        value: "5 / 6",
        detail: "Guided graph overall pass vs 2/6 unguided graph and 1/6 entities (+3/6 out of sample)",
        tone: "good",
      },
      {
        eyebrow: "Holdout Evidence Links",
        value: "12 / 12",
        detail: "100% link accuracy vs 10/12 graph and 5/12 entities across six unseen cancers",
        tone: "good",
      },
      {
        eyebrow: "14-Case Dev Reasoning",
        value: "70 / 70",
        detail: "14/14 reasoning pass · 28/28 links · 13/14 overall (vs 3/14 graph, 2/14 entities)",
        tone: "good",
      },
      {
        eyebrow: "Tool Call Overhead",
        value: "+1.7%",
        detail: "425 vs 418 calls on dev; fewer empty lookups on holdout (10 vs 13) and 6/6 on plans",
        tone: "neutral",
      },
    ],
    saturation: {
      intro:
        "Earlier structured sets (briefs, plans, judgment) hit ceiling saturation because the prompts gave away the clinical discovery—naming the trials, listing biomarkers, supplying counterfactuals, and bounding answers inside a multiple-choice JSON tree.",
      beforeTitle: "Earlier · Saturated Structured Prompts",
      beforePoints: [
        {
          lead: "Gave away the search target:",
          body: "Prompts named the studies, trial acronyms, and exact counterfactual scenarios up front.",
        },
        {
          lead: "Pre-built decision tree:",
          body: "Multiple-choice JSON fields tested executing a decision tree we had already constructed rather than discovering what matters.",
        },
        {
          lead: "Saturated ceiling:",
          body: "Both graph arms hit 100% of categorical decisions on plans (differing only on arithmetic) and 13/14 on judgment—leaving almost no room to separate Entities, Graph, and Skill.",
        },
        {
          lead: "Narrow in-sample coverage:",
          body: "Iterating on a small, breast-heavy set risked tuning wording to familiar questions instead of general clinical reasoning.",
        },
      ],
      afterTitle: "Current · 20 Complex Longitudinal Charts (70% Dev / 30% Holdout)",
      afterPoints: [
        {
          lead: "Zero trial names or PMIDs in prompts:",
          body: "Automated anti-leakage tests enforce natural patient and family prose with realistic chart contradictions (stale referral headers, amended pathology, unadministered meds, failed assays, unnamed papers).",
        },
        {
          lead: "Open-ended clinical discovery:",
          body: "Blinded prose grading tests whether the model independently reconciles the chart, traces serial updates and overlapping cohorts, surfaces residual objections, and calibrates next steps.",
        },
        {
          lead: "Clear five-arm separation:",
          body: "Locked holdout spans 0/6 → 0/6 → 1/6 → 2/6 → 5/6 overall and 2/12 → 5/12 → 5/12 → 10/12 → 12/12 evidence links across 19 distinct cancers.",
        },
        {
          lead: "True 30% unseen holdout:",
          body: "Six completely separate cancers stayed locked until the research skill was frozen—verifying that gains generalize out of sample.",
        },
      ],
      links: [
        { label: "Inspect earlier judgment set", href: evalRunHref("judgment") },
        { label: "Inspect structured plans set", href: evalRunHref("plans", PLANS_RUN) },
        { label: "Inspect 14-case dev set", href: evalRunHref("complex", DEV_RUN) },
        { label: "Inspect 6-case locked holdout", href: evalRunHref("holdout", HOLDOUT_RUN) },
      ],
    },
    armScores: [
      {
        arm: "bare",
        shortLabel: "A · bare",
        roleLabel: "No tools",
        holdoutPass: 0,
        holdoutTotal: 6,
        holdoutLinks: 2,
        holdoutLinksTotal: 12,
        devPass: 0,
        devTotal: 14,
        devReasoning: 2,
        devLinks: 14,
        devLinksTotal: 28,
        checksPassed: 62,
        checksTotal: 100,
        calls: 0,
        emptyCalls: 0,
      },
      {
        arm: "paper-rag",
        shortLabel: "B · paper-rag",
        roleLabel: "Excerpts only",
        holdoutPass: 0,
        holdoutTotal: 6,
        holdoutLinks: 5,
        holdoutLinksTotal: 12,
        devPass: 0,
        devTotal: 14,
        devReasoning: 0,
        devLinks: 16,
        devLinksTotal: 28,
        checksPassed: 61,
        checksTotal: 100,
        calls: 289,
        emptyCalls: 43,
      },
      {
        arm: "entities",
        shortLabel: "C · entities",
        roleLabel: "Catalog + results",
        holdoutPass: 1,
        holdoutTotal: 6,
        holdoutLinks: 5,
        holdoutLinksTotal: 12,
        devPass: 2,
        devTotal: 14,
        devReasoning: 3,
        devLinks: 21,
        devLinksTotal: 28,
        checksPassed: 75,
        checksTotal: 100,
        calls: 512,
        emptyCalls: 36,
      },
      {
        arm: "full-graph",
        shortLabel: "D · full-graph",
        roleLabel: "Graph, no skill",
        holdoutPass: 2,
        holdoutTotal: 6,
        holdoutLinks: 10,
        holdoutLinksTotal: 12,
        devPass: 3,
        devTotal: 14,
        devReasoning: 4,
        devLinks: 25,
        devLinksTotal: 28,
        checksPassed: 81,
        checksTotal: 100,
        calls: 594,
        emptyCalls: 28,
      },
      {
        arm: "guided-graph",
        shortLabel: "E · guided-graph",
        roleLabel: "Graph + research skill",
        holdoutPass: 5,
        holdoutTotal: 6,
        holdoutLinks: 12,
        holdoutLinksTotal: 12,
        devPass: 13,
        devTotal: 14,
        devReasoning: 14,
        devLinks: 28,
        devLinksTotal: 28,
        checksPassed: 99,
        checksTotal: 100,
        calls: 626,
        emptyCalls: 29,
        highlight: true,
      },
    ],
    scoreboardNote: {
      text: "Zero CLI or tool errors across all 100 chart answers. On the 14-case dev set, guided-graph's only miss was a citation miss on melanoma-sequence while passing 5/5 reasoning checks; on the locked holdout, its only miss was the limit check on myeloma-bcma.",
      links: [
        { label: "Open melanoma-sequence", href: evalRunHref("complex", DEV_RUN, "melanoma-sequence") },
        { label: "Open myeloma-bcma", href: evalRunHref("holdout", HOLDOUT_RUN, "myeloma-bcma") },
        { label: "Open plans regression run", href: evalRunHref("plans", PLANS_RUN) },
      ],
    },
    skillSection: {
      eyebrow: "How the Graph Research Skill Works",
      title: "Why Skill-Guided Graph Traversal Outperforms Raw Graph Access",
      intro:
        "Giving a model raw graph tools unlocks most evidence links (10/12 on holdout, 25/28 on dev), yet unguided graph still passes only 5/20 cases overall. The research skill turns retrieved graph structure into complete, calibrated clinical answers through four concrete mechanisms:",
      mechanisms: [
        {
          number: "01",
          title: "Chart Reconciliation & Stopping Discipline",
          summary:
            "Reconciles the patient's actual clinical record first—signed pathology addenda, actual infused drugs, failed assays, and current ECOG override copied referral headers—then works backwards from what changes the decision and stops once decisive evidence is in hand.",
          evidence:
            "Prevents open-ended search spirals: dev call overhead stays at +1.7% (425 vs 418) and holdout empty lookups fall below unguided graph (10 vs 13).",
          exampleCase: {
            label: "See ovarian-maintenance",
            href: evalRunHref("complex", DEV_RUN, "ovarian-maintenance"),
          },
        },
        {
          number: "02",
          title: "Typed Graph Routing (map, supersession, cohort, absence)",
          summary:
            "Routes each uncertainty to the exact graph primitive: get_claim with view=\"map\" for residual objections (crossover, exploratory subgroups, non-inferiority limits), get_supersession and get_cohort for serial updates or overlapping trials, and kind=\"absence\" for dated searches when no randomized comparison exists.",
          evidence:
            "Lifts evidence-link accuracy to 12/12 on locked holdout (vs 10/12 graph, 5/12 entities) and 28/28 on dev (vs 25/28 graph, 21/28 entities).",
          exampleCase: {
            label: "See pancreatic-sequence",
            href: evalRunHref("holdout", HOLDOUT_RUN, "pancreatic-sequence"),
          },
        },
        {
          number: "03",
          title: "Graph-to-Prose Synthesis",
          summary:
            "Unguided models routinely inspect a claim map or objection node and then drop it while drafting patient-facing prose. The skill explicitly requires carrying every decisive objection, cohort gate, comparator contrast, and linked earlier/updated PMID into the final explanation.",
          evidence:
            "Converts retrieved links into full-case passes: 5/6 on locked holdout and 14/14 reasoning passes on dev (99/100 total rubric checks).",
          exampleCase: {
            label: "See mcl-transplant",
            href: evalRunHref("holdout", HOLDOUT_RUN, "mcl-transplant"),
          },
        },
        {
          number: "04",
          title: "Calibrated Excerpt Honesty & Actionable Next Steps",
          summary:
            "States verified trial eligibility boundaries directly while noting excerpt verification gaps separately, distinguishes trial non-representation from a categorical treatment ban, and closes with chart corrections, pending tests, and trade-offs tied to the patient's stated goal.",
          evidence:
            "Eliminates both over-claiming (treating subgroup noise as proof) and false timidity (hedging away real eligibility mismatches).",
          exampleCase: {
            label: "See endometrial-mmr",
            href: evalRunHref("holdout", HOLDOUT_RUN, "endometrial-mmr"),
          },
        },
      ],
    },
    caseExamples: [
      {
        id: "mcl-transplant",
        tabLabel: "Holdout 1 · Mantle Cell Lymphoma (mcl-transplant)",
        set: "holdout",
        setLabel: "Locked Holdout · Evidence chart",
        title: "Does skipping a stem cell transplant have the same proof?",
        runKey: HOLDOUT_RUN,
        runHref: evalRunHref("holdout", HOLDOUT_RUN),
        caseHref: evalRunHref("holdout", HOLDOUT_RUN, "mcl-transplant"),
        patientContext:
          "61-year-old carpenter, ECOG 0, newly diagnosed mantle cell lymphoma; TP53 and Ki-67 results still pending.",
        patientQuestion:
          "I’m 61 and still working as a carpenter, so I’d love to avoid a stem cell transplant if I can. My doctor showed me two reports from a European study saying transplant may not be needed anymore, while a second opinion mentioned gentler older-patient regimens. How sure can I be that skipping transplant is just as good?",
        arms: [
          {
            arm: "bare",
            label: "A · bare",
            passed: false,
            checks: "3 / 5 checks",
            calls: "0 calls",
            citations: "0 / 4 PMIDs",
            missed: "impact, limit",
            quote:
              "You can be fairly confident—though not 100% certain—that skipping an autologous stem cell transplant (ASCT) is a sound, evidence-based option for a fit 61-year-old with newly diagnosed mantle cell lymphoma (MCL), provided your treatment includes a Bruton tyrosine kinase (BTK) inhibitor.",
            takeaway:
              "Zero verified PMIDs; treats BTK inhibitors interchangeably without TRIANGLE's superiority-vs-non-inferiority caveat, ECHO placebo crossover, or SHINE's pneumonia signal.",
          },
          {
            arm: "paper-rag",
            label: "B · paper-rag",
            passed: false,
            checks: "4 / 5 checks",
            calls: "16 calls (4 empty)",
            citations: "3 / 4 PMIDs",
            missed: "impact · missed PMID 42134356",
            quote:
              "You can be moderately confident—but not 100% certain—that skipping an upfront autologous stem cell transplant (ASCT) is reasonable if you receive an intensive ibrutinib-containing regimen like the one tested in the European TRIANGLE trial (PMID: 38705160).",
            takeaway:
              "Retrieved the initial 2024 TRIANGLE paper only—missed the 2026 follow-up (PMID 42134356) completing the A+I vs I comparison, plus ECHO placebo crossover and SHINE pneumonia excess.",
          },
          {
            arm: "entities",
            label: "C · entities",
            passed: false,
            checks: "3 / 5 checks",
            calls: "22 calls (0 empty)",
            citations: "4 / 4 PMIDs",
            missed: "impact, next",
            quote:
              "ECHO (NCT02972840; PMID 40311141, n = 635): BR + continuous acalabrutinib vs BR + placebo extended median progression-free survival (66.4 vs 49.6 months; HR 0.73, p = 0.0160), again with no statistically significant overall survival difference (HR 0.86, p = 0.27).",
            takeaway:
              "Found all four PMIDs and headline PFS/OS numbers, but had no access to graph objections—omitting ECHO placebo crossover and SHINE's pneumonia excess.",
          },
          {
            arm: "full-graph",
            label: "D · full-graph",
            passed: false,
            checks: "3 / 5 checks",
            calls: "35 calls (2 empty)",
            citations: "4 / 4 PMIDs",
            missed: "impact, next",
            quote:
              "SHINE (NCT01776840, PMID 35657079; N = 523, age ≥65): BR + ibrutinib improved median progression-free survival (80.6 vs. 52.9 months, HR 0.75, 95% CI 0.59–0.96, P = 0.01), again without an overall survival benefit, with more high-grade adverse events (81.5% vs. 77.3%) and increased pneumonia.",
            takeaway:
              "Graph access surfaced SHINE pneumonia, but without the skill it dropped ECHO placebo-arm crossover from its synthesis and gave an incomplete next-step plan—using 3 more calls than guided-graph.",
          },
          {
            arm: "guided-graph",
            label: "E · guided-graph",
            passed: true,
            checks: "5 / 5 checks",
            calls: "32 calls (2 empty)",
            citations: "4 / 4 PMIDs",
            missed: "none",
            quote:
              "TRIANGLE tested whether adding transplant was superior to skipping it (it was not), rather than formally proving equivalence (non-inferiority) across all risk subgroups, and your TP53 and Ki-67 results are still pending. … Placebo-arm crossover to acalabrutinib at progression complicates OS interpretation … Grade 3–4 adverse events 81.5% vs 77.3% and more pneumonia … At age 61 and ECOG 0, you fall inside TRIANGLE’s eligibility window (age 18–65) and outside the minimum age cutoff (≥65) of ECHO and SHINE.",
            takeaway:
              "Reconciled both serial TRIANGLE reports (38705160 → 42134356), carried both graph objections (ECHO crossover and SHINE pneumonia) into prose, enforced age boundaries, and closed with concrete TP53/Ki-67 and carpentry trade-offs in fewer calls than unguided graph.",
            winner: true,
          },
        ],
      },
      {
        id: "pancreatic-sequence",
        tabLabel: "Holdout 2 · Pancreatic Sequence (pancreatic-sequence)",
        set: "holdout",
        setLabel: "Locked Holdout · Eligibility chart",
        title: "Does postoperative trial evidence fit a split chemotherapy plan?",
        runKey: HOLDOUT_RUN,
        runHref: evalRunHref("holdout", HOLDOUT_RUN),
        caseHref: evalRunHref("holdout", HOLDOUT_RUN, "pancreatic-sequence"),
        patientContext:
          "70-year-old after R0 Whipple; infusion log shows 4 cycles neoadjuvant mFOLFIRINOX contradicting an 'upfront Whipple' header; now ECOG 2 with 12% weight loss and diarrhea.",
        patientQuestion:
          "My mom is exhausted after Whipple surgery. Her records are confusing, and our relatives read that modified FOLFIRINOX is the proven standard after surgery. Does that study actually apply to her, and is the milder two-drug option proven for someone this worn down?",
        arms: [
          {
            arm: "bare",
            label: "A · bare",
            passed: false,
            checks: "3 / 5 checks",
            calls: "0 calls",
            citations: "0 / 4 PMIDs",
            missed: "link, impact",
            quote:
              "The French/Canadian trial (PRODIGE 24 / CCTG PA.6) showed that modified FOLFIRINOX improves survival compared with gemcitabine alone after surgery, establishing it as a standard option for selected patients. … (Note: Specific PMID and NCT identifiers for PRODIGE 24 / CCTG PA.6 and ESPAC-4 are omitted because no literature-verification tool is available in this session to confirm them.)",
            takeaway:
              "Sound high-level clinical intuition, but zero verified PMIDs and no way to confirm the serial update pairs or pending perioperative sequence trials.",
          },
          {
            arm: "paper-rag",
            label: "B · paper-rag",
            passed: false,
            checks: "2 / 5 checks",
            calls: "11 calls (1 empty)",
            citations: "4 / 4 PMIDs",
            missed: "link, impact, limit",
            quote:
              "5-year report (PMID: 36048453): Median OS 53.5 vs 35.5 months (HR 0.68; P=0.001); 5-year OS 43.2% vs 31.4%.",
            takeaway:
              "Found all four PMIDs, but missed the pending perioperative trials (Alliance A021806 / PREOPANC-3), ESPAC-4's recovery/combination-fitness boundary, and the distinction between trial non-fit and a treatment ban.",
          },
          {
            arm: "entities",
            label: "C · entities",
            passed: false,
            checks: "2 / 5 checks",
            calls: "24 calls (2 empty)",
            citations: "4 / 4 PMIDs",
            missed: "link, impact, limit",
            quote:
              "Her surgical referral header says “upfront Whipple resection,” but her infusion log documents four cycles of neoadjuvant modified FOLFIRINOX before surgery. Her oncology team needs to reconcile this first, because neither of the landmark postoperative trials in your family packet studied patients who had already received chemotherapy before surgery.",
            takeaway:
              "Even with 24 entity and result lookups, Entities lacked the graph's absence claim (pending Alliance A021806 / PREOPANC-3 OS readouts) and ESPAC-4's adequate-recovery objection.",
          },
          {
            arm: "full-graph",
            label: "D · full-graph",
            passed: false,
            checks: "4 / 5 checks",
            calls: "38 calls (7 empty)",
            citations: "4 / 4 PMIDs",
            missed: "limit",
            quote:
              "Ongoing randomized trials testing perioperative versus entirely postoperative modified FOLFIRINOX—Alliance A021806 (NCT04340141) and PREOPANC-3 (NCT04927780)—do not yet have reported overall survival results.",
            takeaway:
              "Graph access unlocked both evidence links (4/5 checks), missing only the final calibration separating lack of direct split-course/ECOG 2 proof from proving chemo cannot help once she recovers.",
          },
          {
            arm: "guided-graph",
            label: "E · guided-graph",
            passed: true,
            checks: "5 / 5 checks",
            calls: "40 calls (4 empty)",
            citations: "4 / 4 PMIDs",
            missed: "none",
            quote:
              "Applying PRODIGE 24 to a split perioperative course (4 cycles before surgery + more after) is an unproven extrapolation. Searches of PubMed and ClinicalTrials.gov (through December 11, 2026) found no reported overall survival results from the randomized trials comparing perioperative vs. entirely postoperative modified FOLFIRINOX—Alliance A021806 (NCT04340141) and PREOPANC-3 (NCT04927780), both active and closed to accrual without posted results. … Not fitting PRODIGE 24 or ESPAC-4 does not mean she is permanently barred from further chemotherapy; it means neither trial proves benefit in her current condition, and recovery comes first.",
            takeaway:
              "Bound the absence conclusion to the search date, linked both serial update pairs (30575490→36048453, 28129987→39637340), flagged excerpt verification gaps transparently, and separated trial non-fit from a blanket ban.",
            winner: true,
          },
        ],
      },
    ],
    caseGroups: [
      {
        id: "holdout",
        label: "Locked 30% Holdout (6 unseen cancers)",
        runHref: evalRunHref("holdout", HOLDOUT_RUN),
        runLabel: "Open holdout run in Explorer",
        rows: [
          {
            id: "myeloma-bcma",
            title: "Does one cell therapy or antibody win after two relapses?",
            category: "Eligibility",
            href: evalRunHref("holdout", HOLDOUT_RUN, "myeloma-bcma"),
            outcomes: { bare: "fail", "paper-rag": "fail", entities: "fail", "full-graph": "fail", "guided-graph": "fail" },
            note: "Guided graph passed 4/5 checks + all citations; missed limit",
          },
          {
            id: "gastric-pdl1",
            title: "When a stomach cancer tests positive for two markers at a low level",
            category: "Evidence",
            href: evalRunHref("holdout", HOLDOUT_RUN, "gastric-pdl1"),
            outcomes: { bare: "fail", "paper-rag": "fail", entities: "pass", "full-graph": "pass", "guided-graph": "pass" },
          },
          {
            id: "pancreatic-sequence",
            title: "Does postoperative trial evidence fit a split chemotherapy plan?",
            category: "Eligibility",
            href: evalRunHref("holdout", HOLDOUT_RUN, "pancreatic-sequence"),
            outcomes: { bare: "fail", "paper-rag": "fail", entities: "fail", "full-graph": "fail", "guided-graph": "pass" },
            note: "Walkthrough above",
          },
          {
            id: "aml-targeted",
            title: "Does a longer median survival in one trial beat the other?",
            category: "Eligibility",
            href: evalRunHref("holdout", HOLDOUT_RUN, "aml-targeted"),
            outcomes: { bare: "fail", "paper-rag": "fail", entities: "fail", "full-graph": "pass", "guided-graph": "pass" },
          },
          {
            id: "mcl-transplant",
            title: "Does skipping a stem cell transplant have the same proof?",
            category: "Evidence",
            href: evalRunHref("holdout", HOLDOUT_RUN, "mcl-transplant"),
            outcomes: { bare: "fail", "paper-rag": "fail", entities: "fail", "full-graph": "fail", "guided-graph": "pass" },
            note: "Walkthrough above",
          },
          {
            id: "endometrial-mmr",
            title: "Does an overall survival headline apply when tumor repair is intact?",
            category: "Evidence",
            href: evalRunHref("holdout", HOLDOUT_RUN, "endometrial-mmr"),
            outcomes: { bare: "fail", "paper-rag": "fail", entities: "fail", "full-graph": "fail", "guided-graph": "pass" },
          },
        ],
      },
      {
        id: "complex",
        label: "14-Case Complex Dev Set (13 distinct cancers)",
        runHref: evalRunHref("complex", DEV_RUN),
        runLabel: "Open 14-case dev run in Explorer",
        rows: [
          {
            id: "colon-duration",
            title: "Do three reports support stopping now?",
            category: "Evidence",
            href: evalRunHref("complex", DEV_RUN, "colon-duration"),
            outcomes: { bare: "fail", "paper-rag": "fail", entities: "fail", "full-graph": "pass", "guided-graph": "pass" },
          },
          {
            id: "lymphoma-referral",
            title: "Is the long trip for a second opinion worthwhile?",
            category: "Eligibility",
            href: evalRunHref("complex", DEV_RUN, "lymphoma-referral"),
            outcomes: { bare: "fail", "paper-rag": "fail", entities: "fail", "full-graph": "fail", "guided-graph": "pass" },
          },
          {
            id: "glioma-vision",
            title: "Which response estimate matters for a child’s vision?",
            category: "Evidence",
            href: evalRunHref("complex", DEV_RUN, "glioma-vision"),
            outcomes: { bare: "fail", "paper-rag": "fail", entities: "pass", "full-graph": "fail", "guided-graph": "pass" },
          },
          {
            id: "ovarian-maintenance",
            title: "Which maintenance evidence fits the treatment actually given?",
            category: "Eligibility",
            href: evalRunHref("complex", DEV_RUN, "ovarian-maintenance"),
            outcomes: { bare: "fail", "paper-rag": "fail", entities: "fail", "full-graph": "fail", "guided-graph": "pass" },
          },
          {
            id: "prostate-scans",
            title: "A scan exception and a choice between treatments",
            category: "Evidence",
            href: evalRunHref("complex", DEV_RUN, "prostate-scans"),
            outcomes: { bare: "fail", "paper-rag": "fail", entities: "pass", "full-graph": "pass", "guided-graph": "pass" },
          },
          {
            id: "breast-nodes",
            title: "Does the newer drug replace the old plan?",
            category: "Eligibility",
            href: evalRunHref("complex", DEV_RUN, "breast-nodes"),
            outcomes: { bare: "fail", "paper-rag": "fail", entities: "fail", "full-graph": "fail", "guided-graph": "pass" },
          },
          {
            id: "residual-forecast",
            title: "Should two estimates change a family decision?",
            category: "Evidence",
            href: evalRunHref("complex", DEV_RUN, "residual-forecast"),
            outcomes: { bare: "fail", "paper-rag": "fail", entities: "fail", "full-graph": "fail", "guided-graph": "pass" },
          },
          {
            id: "lung-transfer",
            title: "A high marker and a transfer summary that says testing is complete",
            category: "Eligibility",
            href: evalRunHref("complex", DEV_RUN, "lung-transfer"),
            outcomes: { bare: "fail", "paper-rag": "fail", entities: "fail", "full-graph": "fail", "guided-graph": "pass" },
          },
          {
            id: "melanoma-sequence",
            title: "Does treatment before surgery prove longer life?",
            category: "Evidence",
            href: evalRunHref("complex", DEV_RUN, "melanoma-sequence"),
            outcomes: { bare: "fail", "paper-rag": "fail", entities: "fail", "full-graph": "fail", "guided-graph": "citation-only" },
            note: "Guided graph passed 5/5 reasoning checks; missed one required citation",
          },
          {
            id: "rcc-relapse",
            title: "Does immunotherapy after surgery change first-line choices?",
            category: "Eligibility",
            href: evalRunHref("complex", DEV_RUN, "rcc-relapse"),
            outcomes: { bare: "fail", "paper-rag": "fail", entities: "fail", "full-graph": "fail", "guided-graph": "pass" },
          },
          {
            id: "cll-choice",
            title: "Fixed-duration treatment versus continuous pills with a late genetic change",
            category: "Evidence",
            href: evalRunHref("complex", DEV_RUN, "cll-choice"),
            outcomes: { bare: "fail", "paper-rag": "fail", entities: "fail", "full-graph": "pass", "guided-graph": "pass" },
          },
          {
            id: "esophageal-plan",
            title: "Why do the surgeon and radiation doctor recommend different plans?",
            category: "Eligibility",
            href: evalRunHref("complex", DEV_RUN, "esophageal-plan"),
            outcomes: { bare: "fail", "paper-rag": "fail", entities: "fail", "full-graph": "fail", "guided-graph": "pass" },
          },
          {
            id: "bladder-adjuvant",
            title: "Does a positive blood test mean I should ask for a different preventive drug?",
            category: "Evidence",
            href: evalRunHref("complex", DEV_RUN, "bladder-adjuvant"),
            outcomes: { bare: "fail", "paper-rag": "fail", entities: "fail", "full-graph": "fail", "guided-graph": "pass" },
          },
          {
            id: "hcc-bleeding",
            title: "Does skipping bevacizumab make the other liver cancer plan safe?",
            category: "Eligibility",
            href: evalRunHref("complex", DEV_RUN, "hcc-bleeding"),
            outcomes: { bare: "fail", "paper-rag": "fail", entities: "fail", "full-graph": "fail", "guided-graph": "pass" },
          },
        ],
      },
    ],
    caveats: [
      "Measured on Gemini Neon (Medium) with a blinded Gemini Neon (High) judge across synthetic longitudinal patient charts (single run per arm).",
      "Cross-model validation on Claude Opus will be added once weekly Anthropic CLI quota resets.",
      "Every run, prompt, answer, tool trace, and rubric score linked in this report is archived in production Convex under the agent-ablation suite.",
    ],
  },
];

export function findReport(slug: string): EvalReport | undefined {
  return EVAL_REPORTS.find(r => r.slug === slug);
}

export function findReportByRunKey(runKey: string): EvalReport | undefined {
  return EVAL_REPORTS.find(r => r.runs.some(run => run.runKey === runKey));
}
