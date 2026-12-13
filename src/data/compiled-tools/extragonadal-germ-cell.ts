import type { CompileConfig, CompiledAnswer } from "@/lib/reasoning/decision-compiler";
import type { Situation } from "@/lib/reasoning/situation";
import { checkedOn, guideline, pdq, tiger } from "@/data/reasoning/extragonadal-germ-cell/claims";
import { abdomen, cancer, chest } from "@/data/reasoning/extragonadal-germ-cell/situations";

const unknown: CompiledAnswer = { value: "unknown", label: "Not known yet or does not apply" };
const course = (value: NonNullable<Situation["egctCourse"]>[number], label: string) => ({ value, label, set: { egctCourse: [value] } });
const risk = (value: NonNullable<Situation["egctRisk"]>[number], label: string) => ({ value, label, set: { egctRisk: [value] } });

export const extragonadalGermCellConfig: CompileConfig = {
  cancerId: cancer, entityIds: [cancer, chest, abdomen],
  title: "Treatment for extragonadal germ cell tumours", short: "Extragonadal germ cell tumours", icon: "layers",
  lede: "For adults with a germ cell tumour in the chest or at the back of the abdomen. Start with what your team has confirmed about where it began and which type it is.",
  guideline: { label: "SEOM-GG clinical guidelines for germ cell tumours", url: guideline },
  questions: [
    { id: "course", label: "What are you discussing with the team?", icon: "layers",
      hint: "Choose the first answer if the team is still checking for a testicular primary. A rising marker or growing mass needs prompt specialist review.",
      options: [
        course("workup", "Finding out where the tumour began and what type it is"),
        course("first", "First treatment after the team has ruled out a testicular primary"),
        course("residual", "A remaining mass after first chemotherapy, with normal markers and no progression"),
        course("salvage", "First salvage treatment after cisplatin failed or the tumour returned"),
        course("other", "Another situation, including a known testicular primary, childhood disease or a brain tumour"), unknown,
      ] },
    { id: "site", label: "Where did the tumour start?", icon: "flag",
      hint: "Use the original site, even if the cancer has spread elsewhere.",
      options: [
        { value: "chest", label: "Between the lungs (mediastinum)", cancer: chest },
        { value: "abdomen", label: "At the back of the abdomen (retroperitoneum)", cancer: abdomen }, unknown,
      ] },
    { id: "type", label: "Which type has the team confirmed?", icon: "layers",
      hint: "An unexplained rise in AFP needs review before choosing pure seminoma.",
      options: [
        { value: "seminoma", label: "Pure seminoma with normal AFP", set: { egctHistology: ["seminoma"] } },
        { value: "nonseminoma", label: "Malignant non-seminoma, including mixed germ cell cancer", set: { egctHistology: ["nonseminoma"] } },
        { value: "other", label: "Another diagnosis, including a pure mature teratoma", set: { egctHistology: ["other"] } }, unknown,
      ] },
    { id: "risk", label: "For first treatment, which IGCCCG risk group did the team give?", icon: "flag",
      hint: "Primary mediastinal non-seminoma always counts as poor risk. Seminoma can be good or intermediate risk. The team uses the primary site, blood markers and where the cancer has spread.",
      options: [
        risk("good-local", "Good risk and a small localised retroperitoneal seminoma"),
        risk("good", "Good risk in other situations"),
        risk("intermediate", "Intermediate risk"), risk("poor", "Poor risk"), unknown,
      ] },
    { id: "bleomycin", label: "For first treatment, what is the plan for bleomycin?", icon: "bag",
      hint: "Bleomycin can damage the lungs. Discuss age, lung health and the likely extent of surgery before the first cycle.",
      options: [
        { value: "avoid", label: "Major chest surgery expected, or the team advises avoiding bleomycin", set: { egctBleomycin: ["avoid"] } },
        { value: "suitable", label: "The team considers bleomycin suitable and does not expect major chest surgery", set: { egctBleomycin: ["suitable"] } }, unknown,
      ] },
  ],
  unasked: [],
  toolQuestions: [
    "Could the mass have come from a testicular tumour that has left a scar?",
    "How will you monitor my lungs, kidneys, hearing and blood counts?",
    "Should I meet a specialist surgeon or transplant team before starting treatment?",
  ],
  notes: [
    "Use the risk group your team gives you. For seminoma, spread to organs such as the liver, bones or brain makes the risk intermediate. Spread to the lungs alone does not.",
    "For non-seminoma behind the abdomen, the team uses AFP, beta-hCG and LDH before chemotherapy and checks for spread to organs beyond the lungs. Ask about surgery for any remaining mass once markers return to normal.",
    "Poor risk describes a group of people. Treatment can still aim for cure. Primary mediastinal non-seminoma also carries a distinct risk of blood cancers.",
    "Salvage means treatment after the cancer resists treatment or returns. TIGER compares TIP with high-dose TI-CE and stem cell support. Its registry had no posted results when checked. Discuss a late or isolated recurrence with a surgeon as well.",
  ],
  links: [
    { label: "IGCCCG risk classification", href: "/key-papers/paper-igcccg-classification-jco-1997/" },
    { label: "Treatment for testicular germ cell tumours", href: "/tools/testicular-gct-decision/" },
    { label: "TIGER salvage trial", href: "/trials/tiger-trial/" },
  ],
  sources: [
    { label: "NCI, Extragonadal Germ Cell Tumors Treatment (PDQ)", url: pdq },
    { label: "IGCCCG risk classification", url: "https://pubmed.ncbi.nlm.nih.gov/9053482/" },
    { label: "TIGER trial registry", url: tiger },
  ],
  asOf: checkedOn,
};
