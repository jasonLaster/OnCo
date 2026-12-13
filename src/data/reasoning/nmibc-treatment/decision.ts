import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms } from "./bindings";
import { nm } from "./cohorts";
import * as s from "./situations";

const reason = (id: string, summary: string) => ({ claim: nm(id), summary });

export const decisions: DecisionModelInput[] = [{
  id: "nmibc-treatment-decision", title: "Non-muscle-invasive bladder cancer by risk group and response to BCG",
  situation: s.all,
  options: [
    {
      id: nm("resection"), label: "Review tumour removal and follow-up after TURBT",
      appliesTo: [s.low, s.intermediate, s.high, s.adverse], intervention: arms.resection,
      argumentsFor: [
        reason("resection", "The surgeon removes visible tumour through the urethra. Ask what the tissue showed about grade and depth."),
        reason("restage", "For T1 disease or incomplete removal, ask about a second resection unless the plan is to remove the bladder directly."),
        reason("follow", "If you keep your bladder, agree on the date of the first follow-up examination with a camera."),
      ],
    },
    {
      id: nm("gem"), label: "One immediate dose of gemcitabine in the bladder",
      appliesTo: s.immediate, intervention: arms.gem,
      argumentsFor: [
        reason("gem", "Discuss the dose before surgery so it can be given soon after resection if the surgeon confirms it is safe."),
        reason("immediate", "In a trial of suspected low-grade tumours, fewer cancers came back with gemcitabine than with saline."),
      ],
    },
    {
      id: nm("mmc"), label: "One immediate dose of mitomycin C in the bladder",
      appliesTo: s.immediate, intervention: arms.mmc,
      argumentsFor: [reason("mmc", "Mitomycin is an alternative to gemcitabine for the single dose after surgery. Ask which drug the hospital offers.")],
    },
    {
      id: nm("course-gem"), label: "A course of gemcitabine in the bladder",
      appliesTo: s.intermediate, intervention: arms.gem,
      argumentsFor: [reason("course-gem", "After resection, ask about repeat doses and whether to continue treatment after the initial course.")],
    },
    {
      id: nm("course-mmc"), label: "A course of mitomycin C in the bladder",
      appliesTo: s.intermediate, intervention: arms.mmc,
      argumentsFor: [reason("course-mmc", "Discuss how often tumours have returned and how that affects the choice between bladder chemotherapy and BCG.")],
    },
    {
      id: nm("short"), label: "BCG induction and one year of maintenance",
      appliesTo: s.intermediate, intervention: arms.bcg,
      argumentsFor: [reason("short", "BCG is an alternative to bladder chemotherapy at intermediate risk. Ask about the initial weekly visits and later maintenance courses.")],
    },
    {
      id: nm("long"), label: "BCG induction and three years of maintenance",
      appliesTo: s.high, intervention: arms.bcg,
      argumentsFor: [
        reason("long", "Discuss the standard high-risk schedule and how side effects or local BCG supply might affect it."),
        reason("maintenance", "In a randomised study, people who were clear of disease after induction stayed free of recurrence longer with maintenance."),
        reason("duration", "In high-risk papillary tumours, longer full-dose maintenance reduced recurrences. The study found no difference in progression or survival."),
      ],
    },
    {
      id: nm("potomac"), label: "Durvalumab with BCG induction and maintenance",
      appliesTo: s.high, intervention: arms.durva,
      argumentsFor: [reason("potomac", "Adding durvalumab by infusion delayed high-risk recurrence or death compared with BCG alone. Both groups received maintenance.")],
      argumentsAgainst: [reason("toxicity", "Severe treatment-related side effects were more common with durvalumab. Ask which symptoms need an urgent call.")],
    },
    {
      id: nm("crest"), label: "Trial evidence for sasanlimab with BCG",
      appliesTo: s.high, intervention: arms.crest,
      argumentsFor: [reason("crest", "Adding sasanlimab to induction and maintenance BCG improved event-free survival. Ask about local availability and what the trial counted as an event.")],
      argumentsAgainst: [{ claim: "p64-crest-os-claim", summary: "Interim overall survival did not show a clear difference between sasanlimab plus maintenance BCG and maintenance BCG alone (HR 1.13, 95% CI 0.68 to 1.87)." }],
    },
    {
      id: nm("early"), label: "Discuss early radical cystectomy with a specialist",
      appliesTo: s.adverse, intervention: arms.surgery,
      argumentsFor: [reason("early", "High-grade T1 that persists after repeat resection, an aggressive variant or cancer in lymphatic or blood vessels can change the timing of bladder removal. Ask for a specialist pathology review and a discussion of surgical fitness.")],
    },
    {
      id: nm("standard"), label: "Review the role of radical cystectomy after BCG",
      appliesTo: s.unresponsive, intervention: arms.surgery,
      argumentsFor: [reason("standard", "If surgery is feasible, removing the bladder and pelvic lymph nodes is the standard treatment aimed at cure. If you keep your bladder, discuss the risk of progression and when to reconsider surgery.")],
    },
    {
      id: nm("pembro"), label: "Pembrolizumab by infusion",
      appliesTo: s.preserveCis, intervention: arms.pembro,
      argumentsFor: [reason("pembro", "Some people had no detectable cancer at the first assessment. The study had no surgical comparison group. Ask about side effects outside the bladder.")],
    },
    {
      id: nm("nado"), label: "Nadofaragene firadenovec gene therapy in the bladder",
      appliesTo: s.preserveCis, intervention: arms.nado,
      argumentsFor: [reason("nado", "Some complete responses lasted through later checks. Ask how the team would look for a return of the cancer before another dose.")],
    },
    {
      id: nm("quilt"), label: "Nogapendekin alfa inbakicept with BCG",
      appliesTo: s.preserveCis, intervention: arms.quilt,
      argumentsFor: [reason("quilt", "This combination still requires BCG. The published response estimate here comes from people with carcinoma in situ. Ask about the schedule and BCG supply.")],
    },
    {
      id: nm("device"), label: "Gemcitabine intravesical system (TAR-200)",
      appliesTo: s.preserveCis, intervention: arms.device,
      // Reuse the central review, cohort and open no-control objection already in the urothelial graph.
      argumentsFor: [{ claim: "p14-gu-sun-c2-cr-claim", summary: "A device releases gemcitabine inside the bladder over time. The study observed complete responses with the device alone. Ask about visits for removal and replacement." }],
    },
    {
      id: nm("bond"), label: "Investigational cretostimogene grenadenorepvec",
      appliesTo: s.preserveCis, intervention: arms.bond,
      argumentsFor: [reason("bond", "The trial counted complete responses at any time and allowed a repeat induction course. Ask about research access. A response does not establish that delaying surgery is safe.")],
    },
    {
      id: nm("sequential"), label: "Sequential gemcitabine and docetaxel in the bladder",
      appliesTo: s.preserve, intervention: arms.sequential,
      argumentsFor: [reason("sequential", "Evidence is low certainty. Researchers looked back at records without a control group. They measured time without high-grade recurrence, which differs from a complete response at a single visit.")],
    },
  ],
}];
