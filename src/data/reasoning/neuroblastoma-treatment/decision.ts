import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms } from "./bindings";
import { nbl } from "./cohorts";
import * as s from "./situations";

const reason = (id: string, summary: string) => ({ claim: nbl(id), summary });
const nerve = reason("nerve", "Ask how the team will manage severe nerve pain and watch for nerve damage and fluid leaking from small blood vessels (capillary leak). Tell them about any past severe reaction to dinutuximab.");

export const decisions: DecisionModelInput[] = [{
  id: "neuroblastoma-treatment-decision", title: "Childhood neuroblastoma by risk group and treatment phase",
  situation: s.all,
  options: [
    {
      id: nbl("observation"), label: "Close observation of a small adrenal mass", appliesTo: s.infant, intervention: arms.observation,
      argumentsFor: [
        reason("watch", "Ask when your baby needs ultrasound scans and urine tests, and what changes would prompt surgery."),
        reason("observation", "Most infants in this study avoided surgery. Families chose whether to start with observation."),
      ],
    },
    {
      id: nbl("surgery"), label: "Surgery for a localised low-risk tumour", appliesTo: s.local, intervention: arms.surgery,
      argumentsFor: [
        reason("resection", "Ask how much of the tumour the surgeon can safely remove and whether follow-up alone may be enough afterwards."),
        reason("surgery", "The survival figure in this study includes children who needed chemotherapy. Ask what symptoms or signs of growth would change the plan."),
      ],
    },
    {
      id: nbl("intermediate"), label: "Adjust chemotherapy to the tumour and its response", appliesTo: s.intermediate, intervention: arms.intermediate,
      argumentsFor: [
        reason("response", "For intermediate-risk disease, ask how tumour features and the next scan will guide the length of chemotherapy and whether surgery would help."),
        reason("intermediate", "ANBL0531 excluded tumours with many extra copies of the MYCN gene (amplification). Children received different amounts of treatment."),
      ],
    },
    {
      id: nbl("induction"), label: "Start high-risk treatment with chemotherapy", appliesTo: s.induction, intervention: arms.induction,
      argumentsFor: [reason("induction", "The team gives different combinations in separate cycles. Ask when they will collect stem cells for transplant, check the response and plan surgery. Ask how previous doses affect checks on the heart, kidneys, hearing and nerves.")],
    },
    {
      id: nbl("tandem"), label: "Discuss tandem transplant and radiotherapy", appliesTo: s.consolidation, intervention: arms.tandem,
      argumentsFor: [
        reason("consolidation", "A tandem transplant uses two rounds of high-dose chemotherapy. After each round, the team returns your child's own stem cells to help the bone marrow recover. Ask about recovery between rounds and the plan for radiotherapy."),
        reason("tandem", "In ANBL0532, more children were alive without relapse, progression or a second cancer after tandem transplant than after a single transplant."),
      ],
      argumentsAgainst: [reason("tandem-os", "The study did not establish that children lived longer overall. Ask whether your child has recovered enough to proceed.")],
    },
    {
      id: nbl("immunotherapy"), label: "Dinutuximab with GM-CSF and isotretinoin after transplant", appliesTo: s.immunotherapy, intervention: arms.current,
      argumentsFor: [
        reason("antibody", "After transplant, ANBL0032 found better event-free survival when the team added anti-GD2 immunotherapy to isotretinoin."),
        { claim: "ossafe-anbl0032-os-test", summary: "More children in the immunotherapy group were alive at two years. The trial stopped early and the survival test did not account for interim analyses." },
        reason("current", "The trial included interleukin-2. The Children's Oncology Group has since removed it from standard treatment. Ask which protocol your centre follows."),
      ],
      argumentsAgainst: [reason("pain", "Severe pain was common in the original study."), nerve,
        reason("pregnancy", "Isotretinoin must never be taken during pregnancy. Ask about pregnancy testing and prevention if relevant.")],
    },
    {
      id: nbl("dfmo"), label: "Eflornithine (DFMO) after anti-GD2 treatment", appliesTo: s.maintenance, intervention: arms.dfmo,
      argumentsFor: [
        reason("indication", "Ask whether your child's response after all phases of treatment meets the US criteria for oral eflornithine to reduce the risk of relapse."),
        reason("dfmo", "Children taking eflornithine had better event-free survival than a matched group from another study. Differences between the groups could explain some of the result."),
        { claim: "38917371-os-primary-claim", summary: "Overall survival was also better in the eflornithine group. The same comparison used children from another study as controls, so it cannot tell us how much of the difference was due to eflornithine." },
        { claim: "37883734-os-overall-hr-claim", summary: "In the unmatched external comparison from the primary report, overall survival also favoured eflornithine, though confounding between studies remains." },
      ],
      argumentsAgainst: [reason("monitor", "Eflornithine can worsen hearing and lower blood counts. Ask about hearing tests, blood counts and liver checks before and during treatment.")],
    },
    {
      id: nbl("relapse"), label: "Irinotecan and temozolomide with dinutuximab and GM-CSF", appliesTo: s.relapse, intervention: arms.relapse,
      argumentsFor: [reason("relapse", "At first relapse or when initial treatment did not work, some children responded in ANBL1221. The expanded study group cannot show whether this combination extends life.")],
      argumentsAgainst: [reason("relapse-pain", "The safety analysis included only children who received treatment. Ask what to do if fever or diarrhoea develops."), nerve],
    },
  ],
}];
