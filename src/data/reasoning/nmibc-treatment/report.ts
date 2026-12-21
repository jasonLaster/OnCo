import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Non-Muscle-Invasive Bladder Cancer (NMIBC).
 * Spans TURBT and low-risk single instillation, intermediate-risk intravesical courses, high-risk BCG and PD-(L)1 additions (POTOMAC, CREST), and BCG-unresponsive cystectomy vs bladder-sparing single-arm cohorts.
 */
export const report: DecisionReportNarrative = {
  decisionId: "nmibc-treatment-decision",
  questionTitle: "Which intravesical, systemic, or surgical path fits non-muscle-invasive bladder cancer?",
  lede: {
    text: "Non-muscle-invasive bladder cancer care hinges on risk group and prior BCG response: immediate post-TURBT gemcitabine lowers low-risk recurrence, BCG maintenance anchors high-risk disease (now alongside POTOMAC and CREST immunotherapy trials), and radical cystectomy remains the curative standard for BCG-unresponsive disease when fit, with single-arm bladder-sparing options if surgery is declined or unsuitable.",
    claims: [
      "nmibc-immediate",
      "nmibc-maintenance",
      "nmibc-potomac",
      "nmibc-crest",
      "nmibc-standard",
    ],
  },
  optionGroups: [
    {
      id: "initial-turbt-and-low-risk",
      label: "Initial resection & low-risk single instillation",
      summary: "TURBT staging, repeat resection for T1 or incomplete removal, and immediate postoperative gemcitabine or mitomycin C.",
      options: ["nmibc-resection", "nmibc-gem", "nmibc-mmc"],
    },
    {
      id: "intermediate-risk",
      label: "Intermediate-risk intravesical courses",
      summary: "Induction and maintenance bladder chemotherapy (gemcitabine or mitomycin C) or one-year BCG maintenance.",
      options: ["nmibc-course-gem", "nmibc-course-mmc", "nmibc-short"],
    },
    {
      id: "high-risk-bcg-naive",
      label: "High- & very-high-risk BCG-naive options",
      summary: "Standard three-year BCG maintenance, randomized PD-(L)1 plus BCG trials (POTOMAC, CREST), and early cystectomy for very-high-risk features.",
      options: ["nmibc-long", "nmibc-potomac", "nmibc-crest", "nmibc-early"],
    },
    {
      id: "bcg-unresponsive-surgery",
      label: "BCG-unresponsive standard surgery",
      summary: "Radical cystectomy with pelvic lymph node dissection as the curative standard when feasible.",
      options: ["nmibc-standard"],
    },
    {
      id: "bcg-unresponsive-bladder-sparing",
      label: "BCG-unresponsive bladder-sparing single-arm options",
      summary: "Systemic pembrolizumab, intravesical gene/immunotherapy, TAR-200 device, cretostimogene, and retrospective sequential chemotherapy without surgical control arms.",
      options: [
        "nmibc-pembro",
        "nmibc-nado",
        "nmibc-quilt",
        "nmibc-device",
        "nmibc-bond",
        "nmibc-sequential",
      ],
    },
  ],
  comparabilityHeadline: "Direct randomized trials compare adding durvalumab (POTOMAC) or sasanlimab (CREST) to BCG in high-risk disease; BCG-unresponsive bladder-sparing drugs have no head-to-head trials.",
  comparabilityNarrative: {
    text: "In BCG-naive high-risk disease, POTOMAC (durvalumab plus BCG vs BCG alone, hazard ratio 0.68 for disease-free survival) and CREST (sasanlimab plus BCG vs BCG alone, 36-month EFS 82.1% vs 74.8%; interim OS hazard ratio 1.13) directly tested checkpoint blockade against maintenance BCG, without comparing the two antibodies directly. After BCG failure, bladder-sparing options come from separate single-arm cohorts or retrospective records with no surgical comparator.",
    claims: [
      "nmibc-potomac",
      "nmibc-crest",
      "p64-crest-os-claim",
      "nmibc-pembro",
      "nmibc-nado",
      "nmibc-sequential",
    ],
  },
  options: {
    "nmibc-resection": {
      shortName: "TURBT review, repeat resection & cystoscopy",
      studyLabel: "CUA guideline",
      comparisonLabel: "Required staging & follow-up",
      cardSummary: {
        text: "Establishes stage and grade, prompts repeat resection for T1 or incomplete removal, and sets a first follow-up cystoscopy at three months.",
        claims: ["nmibc-resection", "nmibc-restage", "nmibc-follow"],
      },
      detailNarrative: {
        text: "Transurethral resection removes visible tumour and defines stage and grade. Guidelines advise discussing repeat resection for T1 disease or incomplete initial removal unless moving straight to cystectomy, with first follow-up bladder examination at three months if preserving the bladder.",
        claims: ["nmibc-resection", "nmibc-restage", "nmibc-follow"],
      },
    },
    "nmibc-gem": {
      shortName: "Single immediate intravesical gemcitabine",
      studyLabel: "SWOG S0337",
      comparisonLabel: "vs Saline instillation",
      cardSummary: {
        text: "Reduced estimated 4-year recurrence in suspected low-grade NMIBC compared with saline (35% vs 47%, HR 0.66) when safe immediately after TURBT.",
        claims: ["nmibc-gem", "nmibc-immediate"],
      },
      detailNarrative: {
        text: "In SWOG S0337 for presumed low-grade non-muscle-invasive bladder cancer, a single immediate postoperative dose of intravesical gemcitabine lowered 4-year recurrence from 47% (91 of 205) with saline to 35% (67 of 201; HR 0.66).",
        claims: ["nmibc-gem", "nmibc-immediate"],
      },
    },
    "nmibc-mmc": {
      shortName: "Single immediate intravesical mitomycin C",
      studyLabel: "CUA guideline",
      comparisonLabel: "Guideline alternative to gemcitabine",
      cardSummary: {
        text: "Guideline alternative to gemcitabine for a single immediate postoperative instillation after presumed low-risk resection.",
        claims: ["nmibc-mmc"],
      },
      detailNarrative: {
        text: "Mitomycin C is an established guideline option for a single immediate bladder instillation after low-risk resection when no contraindication to instillation exists.",
        claims: ["nmibc-mmc"],
      },
    },
    "nmibc-course-gem": {
      shortName: "Intravesical gemcitabine course (intermediate risk)",
      studyLabel: "CUA guideline",
      comparisonLabel: "Guideline intermediate-risk option",
      cardSummary: {
        text: "Induction bladder chemotherapy with possible maintenance as an option for intermediate-risk disease.",
        claims: ["nmibc-course-gem"],
      },
      detailNarrative: {
        text: "For intermediate-risk NMIBC, guidelines recommend discussing an induction course of intravesical gemcitabine and whether maintenance doses should follow.",
        claims: ["nmibc-course-gem"],
      },
    },
    "nmibc-course-mmc": {
      shortName: "Intravesical mitomycin C course (intermediate risk)",
      studyLabel: "CUA guideline",
      comparisonLabel: "Guideline intermediate-risk option",
      cardSummary: {
        text: "Induction bladder mitomycin C with discussion of maintenance for intermediate-risk NMIBC.",
        claims: ["nmibc-course-mmc"],
      },
      detailNarrative: {
        text: "For intermediate-risk disease, intravesical mitomycin C induction and optional continuation offer an alternative to BCG.",
        claims: ["nmibc-course-mmc"],
      },
    },
    "nmibc-short": {
      shortName: "BCG induction + 1-year maintenance (intermediate)",
      studyLabel: "CUA guideline",
      comparisonLabel: "Guideline intermediate-risk BCG",
      cardSummary: {
        text: "BCG induction followed by one year of maintenance as an alternative to bladder chemotherapy in intermediate-risk disease.",
        claims: ["nmibc-short"],
      },
      detailNarrative: {
        text: "In intermediate-risk NMIBC, guidelines include BCG induction followed by one year of maintenance as an alternative to intravesical chemotherapy.",
        claims: ["nmibc-short"],
      },
    },
    "nmibc-long": {
      shortName: "BCG induction + 3-year maintenance (high risk)",
      studyLabel: "SWOG / EORTC 30962 / POTOMAC",
      comparisonLabel: "High-risk standard (vs +PD-1/PD-L1)",
      cardSummary: {
        text: "Maintenance BCG extended median recurrence-free survival (76.8 vs 35.7 months), and 3 years reduced high-risk papillary recurrence vs one year (HR 1.61) without altering survival.",
        claims: ["nmibc-long", "nmibc-maintenance", "nmibc-duration"],
      },
      detailNarrative: {
        text: "Standard high-risk BCG consists of six-week induction plus three years of maintenance. Maintenance more than doubled median recurrence-free survival in Lamm et al. (76.8 vs 35.7 months), and EORTC 30962 showed 3 years outperformed one year on recurrence in high-risk papillary disease (HR 1.61) with no progression or survival difference.",
        claims: ["nmibc-long", "nmibc-maintenance", "nmibc-duration"],
      },
    },
    "nmibc-potomac": {
      shortName: "Durvalumab + BCG induction & maintenance",
      studyLabel: "POTOMAC",
      comparisonLabel: "Head-to-head vs BCG alone",
      cardSummary: {
        text: "Improved disease-free survival over BCG alone in high-risk BCG-naive disease (hazard ratio 0.68), while raising grade 3–4 treatment-related adverse events (71 of 336 vs 13 of 339).",
        claims: ["nmibc-potomac", "nmibc-toxicity"],
      },
      detailNarrative: {
        text: "In POTOMAC, adding intravenous durvalumab to BCG induction and maintenance reduced high-risk recurrence or death compared with BCG alone (hazard ratio 0.68).",
        claims: ["nmibc-potomac", "nmibc-toxicity"],
      },
      watchFor: {
        text: "Grade 3 or 4 treatment-related adverse events rose sharply with durvalumab plus BCG (71 of 336 vs 13 of 339 with BCG alone).",
        claims: ["nmibc-toxicity"],
      },
    },
    "nmibc-crest": {
      shortName: "Sasanlimab + BCG induction & maintenance",
      studyLabel: "CREST",
      comparisonLabel: "Head-to-head vs BCG alone",
      cardSummary: {
        text: "Improved 36-month event-free survival over maintenance BCG alone (82.1% vs 74.8%), while interim overall survival showed no clear difference (hazard ratio 1.13).",
        claims: ["nmibc-crest", "p64-crest-os-claim"],
      },
      detailNarrative: {
        text: "In CREST for BCG-naive high-risk disease, adding sasanlimab to induction and maintenance BCG increased estimated 36-month event-free survival to 82.1% versus 74.8% with BCG alone, with no established interim survival advantage (hazard ratio 1.13).",
        claims: ["nmibc-crest", "p64-crest-os-claim"],
      },
      watchFor: {
        text: "Interim overall survival did not show a survival advantage (hazard ratio 1.13); confirm local regulatory availability and event definitions.",
        claims: ["p64-crest-os-claim"],
      },
    },
    "nmibc-early": {
      shortName: "Early radical cystectomy (very-high risk)",
      studyLabel: "CUA guideline",
      comparisonLabel: "Very-high-risk surgical pathway",
      cardSummary: {
        text: "High-grade T1 with adverse features or persistent high-grade T1 on repeat resection warrants an early specialist discussion of bladder removal.",
        claims: ["nmibc-early"],
      },
      detailNarrative: {
        text: "For very-high-risk NMIBC—such as persistent high-grade T1 at repeat resection or adverse pathologic features—guidelines recommend early discussion of radical cystectomy.",
        claims: ["nmibc-early"],
      },
    },
    "nmibc-standard": {
      shortName: "Radical cystectomy (BCG-unresponsive)",
      studyLabel: "CUA guideline",
      comparisonLabel: "Curative standard after BCG",
      cardSummary: {
        text: "Radical cystectomy with pelvic lymph node removal is the standard curative treatment for BCG-unresponsive disease when surgery is feasible.",
        claims: ["nmibc-standard"],
      },
      detailNarrative: {
        text: "When high-risk NMIBC does not respond to BCG, removing the bladder and pelvic lymph nodes remains the guideline standard aimed at cure if the patient is fit for surgery.",
        claims: ["nmibc-standard"],
      },
    },
    "nmibc-pembro": {
      shortName: "Pembrolizumab infusion (BCG-unresponsive CIS)",
      studyLabel: "KEYNOTE-057",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "Complete response at 3 months in 39 of 96 patients with BCG-unresponsive carcinoma in situ without a surgical comparator.",
        claims: ["nmibc-pembro"],
      },
      detailNarrative: {
        text: "In the single-arm KEYNOTE-057 study for BCG-unresponsive CIS when cystectomy is declined or unsuitable, 39 of 96 patients achieved a complete response at 3 months.",
        claims: ["nmibc-pembro"],
      },
    },
    "nmibc-nado": {
      shortName: "Nadofaragene firadenovec (BCG-unresponsive CIS)",
      studyLabel: "CS-003",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "Intravesical gene therapy achieving complete response within 3 months in 55 of 103 patients with BCG-unresponsive CIS in a single-arm trial.",
        claims: ["nmibc-nado"],
      },
      detailNarrative: {
        text: "In the single-arm CS-003 trial, intravesical nadofaragene firadenovec produced a complete response within 3 months in 55 of 103 patients with BCG-unresponsive carcinoma in situ.",
        claims: ["nmibc-nado"],
      },
    },
    "nmibc-quilt": {
      shortName: "Nogapendekin alfa inbakicept + BCG (CIS)",
      studyLabel: "QUILT-3.032",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "Complete responses occurred in 58 of 82 patients with BCG-unresponsive CIS in the single-arm cohort; still requires ongoing BCG supply.",
        claims: ["nmibc-quilt"],
      },
      detailNarrative: {
        text: "In the single-arm QUILT-3.032 CIS cohort, combining nogapendekin alfa inbakicept with BCG achieved complete responses in 58 of 82 patients without a control arm.",
        claims: ["nmibc-quilt"],
      },
    },
    "nmibc-device": {
      shortName: "Gemcitabine intravesical system / TAR-200 (CIS)",
      studyLabel: "SunRISe-1",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "Central review confirmed complete responses in 70 of 85 patients with BCG-unresponsive CIS treated with TAR-200 alone in a single-arm cohort.",
        claims: ["p14-gu-sun-c2-cr-claim"],
      },
      detailNarrative: {
        text: "In SunRISe-1, the sustained-release gemcitabine intravesical system (TAR-200) alone achieved centrally confirmed complete responses in 70 of 85 patients with BCG-unresponsive carcinoma in situ without a surgical comparator.",
        claims: ["p14-gu-sun-c2-cr-claim"],
      },
    },
    "nmibc-bond": {
      shortName: "Cretostimogene grenadenorepvec (investigational)",
      studyLabel: "BOND-003",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "Complete response at any time occurred in 83 of 110 evaluable BCG-unresponsive CIS patients in a single-arm study; does not prove delaying cystectomy is safe.",
        claims: ["nmibc-bond"],
      },
      detailNarrative: {
        text: "In the single-arm BOND-003 study for BCG-unresponsive carcinoma in situ, 83 of 110 evaluable patients achieved a complete response at some point.",
        claims: ["nmibc-bond"],
      },
    },
    "nmibc-sequential": {
      shortName: "Sequential intravesical gemcitabine + docetaxel",
      studyLabel: "Retrospective cohort (Yim et al.)",
      comparisonLabel: "Retrospective (no control)",
      cardSummary: {
        text: "Very-low-certainty retrospective cohort after BCG estimating freedom from high-grade recurrence of 78% at 6 months, 65% at 12 months, and 49% at 24 months.",
        claims: ["nmibc-sequential"],
      },
      detailNarrative: {
        text: "In the retrospective Yim et al. series after BCG, estimated freedom from high-grade recurrence with sequential gemcitabine and docetaxel was 65% at 12 months (78% at 6 months, 49% at 24 months) without a control group.",
        claims: ["nmibc-sequential"],
      },
    },
  },
  visitPrompt: "“What is my exact NMIBC risk group and BCG status, do I need a repeat resection, and how do we weigh bladder-sparing options against radical cystectomy or adding immunotherapy to BCG?”",
  reviewedOn: "2026-12-20",
};
