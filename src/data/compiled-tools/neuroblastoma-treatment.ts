import type { CompileConfig, CompiledAnswer } from "@/lib/reasoning/decision-compiler";
import type { Situation } from "@/lib/reasoning/situation";
import { checkedOn, fda, isotretinoin, iwilfin, pdq, review, unituxin } from "@/data/reasoning/neuroblastoma-treatment/claims";
import { cancer } from "@/data/reasoning/neuroblastoma-treatment/situations";

const unknown: CompiledAnswer = { value: "unknown", label: "Not known yet or does not apply" };
const setting = (value: NonNullable<Situation["nblSetting"]>[number], label: string) => ({ value, label, set: { nblSetting: [value] } });
const phase = (value: NonNullable<Situation["nblPhase"]>[number], label: string) => ({ value, label, set: { nblPhase: [value] } });

export const neuroblastomaTreatmentConfig: CompileConfig = {
  cancerId: cancer, entityIds: [cancer, "neuroblastoma-low-risk", "neuroblastoma-intermediate-risk", "neuroblastoma-high-risk"],
  title: "Treatment for childhood neuroblastoma", short: "Neuroblastoma", icon: "layers",
  lede: "Some babies need only close checks. Other children need several phases of treatment. Start with the situation your child's cancer team has confirmed.",
  guideline: { label: "NCI, Neuroblastoma Treatment (PDQ)", url: pdq },
  questions: [
    { id: "setting", label: "Which situation is your child facing now?", icon: "layers",
      hint: "Use the team's risk group. Age, stage and tumour tests such as MYCN can all matter. If treatment has failed or the cancer has returned, choose that situation first.",
      options: [
        setting("infant", "Baby under 6 months with a small isolated adrenal mass the team says is suitable for observation"),
        setting("local", "New low-risk localised tumour (L1) suitable for surgery, outside the infant observation group"),
        setting("intermediate", "New intermediate-risk disease, with chemotherapy under consideration"),
        setting("high", "High-risk disease during the first course of treatment or planning what follows it"),
        setting("relapse", "First relapse or first finding of refractory disease, before treatment for it"),
        setting("other", "Another situation, including later relapses"), unknown,
      ] },
    { id: "phase", label: "For high-risk disease, which step is the team discussing?", icon: "bag",
      hint: "For other risk groups or relapse, choose the last answer. The steps here follow a North American treatment plan.",
      options: [
        phase("induction", "Starting treatment (induction)"),
        phase("consolidation", "After induction without progression, ready for transplant (consolidation)"),
        phase("immunotherapy", "After a response to induction, transplant and radiotherapy, ready for immunotherapy"),
        phase("after-antibody", "After completing treatment including anti-GD2 immunotherapy"),
        phase("other", "Another step, or the team says my child is not ready"), unknown,
      ] },
    { id: "response", label: "After anti-GD2 immunotherapy, what response did the team confirm?", icon: "flag",
      hint: "This question concerns eflornithine after high-risk treatment. Use the team's assessment, including scans and bone marrow findings.",
      options: [
        { value: "partial-or-better", label: "At least a partial response, with no subsequent progression", set: { nblPostAntibodyResponse: ["partial-or-better"] } },
        { value: "less", label: "Less than a partial response, or the cancer has since grown", set: { nblPostAntibodyResponse: ["less"] } }, unknown,
      ] },
  ],
  unasked: [],
  toolQuestions: [
    "What determined my child's risk group, and what would change the treatment plan?",
    "When will we know whether treatment is working?",
    "Which symptoms need an immediate call, and who can we reach overnight?",
  ],
  notes: [
    "Observation means regular checks with the specialist team. A growing mass or new symptoms need review.",
    "Event-free survival describes time alive without a study-defined event such as relapse. Overall survival counts time alive even if the cancer returns.",
    "The US dinutuximab label includes interleukin-2. Current Children's Oncology Group treatment after consolidation omits it. Dinutuximab can cause life-threatening infusion reactions. A previous anaphylactic reaction to it rules out another dose.",
    "The FDA approved eflornithine in 2023. The comparison used external controls from ANBL0032. The study required no evidence of disease in the bone marrow after immunotherapy.",
    "The relapse study tested chemotherapy with an antibody. Its results do not establish the same benefit after several relapses.",
  ],
  links: [
    { label: "Intermediate-risk treatment", href: "/trials/anbl0531/" },
    { label: "Tandem transplant", href: "/trials/anbl0532/" },
    { label: "Anti-GD2 immunotherapy", href: "/trials/anbl0032/" },
    { label: "Treatment at relapse", href: "/trials/anbl1221/" },
  ],
  sources: [
    { label: "NCI, Neuroblastoma Treatment (PDQ)", url: pdq },
    { label: "US dinutuximab label", url: unituxin },
    { label: "US isotretinoin label", url: isotretinoin },
    { label: "FDA approval of eflornithine", url: fda },
    { label: "US eflornithine label", url: iwilfin },
    { label: "FDA review of the external comparison", url: review },
  ],
  asOf: checkedOn,
};
