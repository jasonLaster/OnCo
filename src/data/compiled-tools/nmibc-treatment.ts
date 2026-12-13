import type { CompileConfig, CompiledAnswer } from "@/lib/reasoning/decision-compiler";
import { checkedOn, guideline } from "@/data/reasoning/nmibc-treatment/claims";
import { cancer } from "@/data/reasoning/nmibc-treatment/situations";

const unknown: CompiledAnswer = { value: "unknown", label: "Not known yet or does not apply" };

export const nmibcTreatmentConfig: CompileConfig = {
  cancerId: cancer, entityIds: [cancer, "urothelial"],
  title: "Treatment for non-muscle-invasive bladder cancer",
  short: "Bladder cancer before muscle invasion",
  lede: "Start with the risk group your urologist confirmed. The choices depend on what the surgeon found, whether you have had BCG in the bladder and how the cancer responded.",
  icon: "layers",
  guideline: { label: "OnCo decision model for non-muscle-invasive bladder cancer",
    url: "https://github.com/judegomila/OnCo/blob/main/src/data/reasoning/nmibc-treatment/decision.ts" },
  questions: [
    { id: "risk", label: "Which risk group has your team confirmed?", icon: "layers",
      hint: "Use the very-high-risk choice for high-grade T1 with adverse features, including persistent T1 on repeat resection, aggressive variant histology or lymphovascular invasion. CIS means carcinoma in situ.",
      options: [
        { value: "low", label: "Low risk", set: { nmibcRisk: ["low"] } },
        { value: "intermediate", label: "Intermediate risk", set: { nmibcRisk: ["intermediate"] } },
        { value: "high", label: "High risk, including CIS, high-grade Ta or high-grade T1 without the features above", set: { nmibcRisk: ["high"] } },
        { value: "very-high", label: "Very high risk or high-grade T1 with adverse features", set: { nmibcRisk: ["very-high"] } },
        { value: "other", label: "Another situation, including muscle invasion", set: { nmibcRisk: ["other"] } }, unknown,
      ] },
    { id: "bcg", label: "How does your team describe prior BCG treatment?", icon: "bag",
      hint: "Ask your team to check the doses, dates, grade and timing of recurrence. A tumour returning after BCG does not by itself establish BCG-unresponsive disease.",
      options: [
        { value: "naive", label: "No previous BCG", set: { nmibcBcgStatus: ["naive"] } },
        { value: "cis", label: "BCG-unresponsive disease with CIS, with or without papillary tumours", set: { nmibcBcgStatus: ["unresponsive-cis"] } },
        { value: "papillary", label: "BCG-unresponsive papillary disease without CIS", set: { nmibcBcgStatus: ["unresponsive-papillary"] } },
        { value: "other", label: "Other prior BCG, including stopping because of side effects", set: { nmibcBcgStatus: ["other"] } }, unknown,
      ] },
    { id: "immediate", label: "For low risk, can chemotherapy be given immediately after tumour removal?", icon: "flag",
      hint: "TURBT means removal through the urethra. The surgeon checks for extensive resection or a possible hole in the bladder before giving a dose within 24 hours.",
      options: [
        { value: "safe", label: "The surgeon confirms an immediate dose is safe and still timely", set: { nmibcInstillation: ["safe"] } },
        { value: "avoid", label: "Extensive resection, suspected perforation or the window has passed", set: { nmibcInstillation: ["avoid"] } }, unknown,
      ] },
    { id: "surgery", label: "For BCG-unresponsive disease, where does the discussion of bladder removal stand?", icon: "flag",
      options: [
        { value: "considering", label: "Considering or planning radical cystectomy", set: { nmibcSurgery: ["considering"] } },
        { value: "declined", label: "Declined after discussion with the team", set: { nmibcSurgery: ["declined"] } },
        { value: "unfit", label: "The team considers surgery unsuitable", set: { nmibcSurgery: ["unfit"] } }, unknown,
      ] },
  ],
  unasked: [],
  toolQuestions: [
    "Was the tumour completely removed, and do I need another resection to confirm the stage?",
    "What are my risks of recurrence and of growth into the muscle?",
    "If I keep my bladder, when will we check it and what would change the plan?",
  ],
  notes: [
    "In the US, durvalumab with BCG is approved for adults with high-risk disease who have never received BCG. The sasanlimab card describes trial evidence. Ask about immune side effects and local access.",
    "For BCG-unresponsive CIS, US options include pembrolizumab if surgery is unsuitable or declined, nadofaragene firadenovec, nogapendekin alfa inbakicept with BCG and the gemcitabine system. The US indication for nogapendekin with BCG also includes BCG-unresponsive disease without CIS.",
    "Ask your team to check when the cancer returned after adequate BCG. The guideline uses a 12-month window for recurrent CIS and a 6-month window for recurrent high-grade Ta or T1. High-grade T1 at the first assessment after induction also warrants review.",
    "The bladder-preserving studies assessed different groups at different times. Their response rates cannot tell you which treatment works best or whether it is as effective as surgery.",
  ],
  links: [{ label: "Non-muscle-invasive bladder cancer", href: "/cancers/non-muscle-invasive-bladder-cancer/" },
    { label: "BCG-unresponsive disease", href: "/terms/bcg-unresponsive/" }],
  sources: [
    { label: "Canadian Urological Association guideline", url: guideline },
    { label: "US durvalumab and BCG indication", url: "https://www.fda.gov/drugs/cancer-approvals/fda-approves-durvalumab-combination-bacillus-calmette-guerin-high-risk-non-muscle-invasive-bladder" },
    { label: "US pembrolizumab label", url: "https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/125514s194lbl.pdf" },
    { label: "US nadofaragene label", url: "https://www.fda.gov/media/164029/download" },
    { label: "US nogapendekin and BCG indication", url: "https://www.fda.gov/drugs/cancer-approvals/fda-approves-expanded-indication-nogapendekin-alfa-inbakicept-pmln-bcg-unresponsive-non-muscle" },
    { label: "FDA review of the carcinoma in situ cohort", url: "https://pubmed.ncbi.nlm.nih.gov/40824697/" },
    { label: "US gemcitabine system indication", url: "https://www.fda.gov/drugs/cancer-approvals/fda-approves-gemcitabine-intravesical-system-non-muscle-invasive-bladder-cancer" },
    { label: "Cretostimogene study registry", url: "https://clinicaltrials.gov/study/NCT04452591" },
    { label: "Sponsor update on the cretostimogene application", url: "https://ir.cgoncology.com/news-releases/news-release-details/cg-oncology-reports-third-quarter-2026-financial-results-and" },
  ],
  asOf: checkedOn,
};
