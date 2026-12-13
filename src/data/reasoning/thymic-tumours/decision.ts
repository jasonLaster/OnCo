import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms } from "./bindings";
import { tet } from "./cohorts";
import * as s from "./situations";

const reason = (id: string, summary: string) => ({ claim: tet(id), summary });
const neutropenia = reason("lemma-neutropenia", "The study reported very low levels of infection-fighting white cells across the two groups.");
const heart = reason("thomas-heart", "The study reported reduced heart pumping ability across the two groups.");
const lungs = reason("zucali-pneumonitis", "Three people died of lung inflammation during the study across both tumour types.");

export const decisions: DecisionModelInput[] = [{
  id: "thymic-tumours-decision", title: "Evidence for thymoma and thymic carcinoma by pathology and previous treatment",
  situation: s.thymic,
  options: [
    {
      id: tet("port"), label: "Radiotherapy after complete removal of stage II or III thymoma",
      appliesTo: s.resected, intervention: arms.port,
      argumentsFor: [reason("port-os", "Survival was higher in the group that had radiotherapy. The groups differed before treatment, so the registry cannot establish a benefit.")],
    },
    {
      id: tet("cap"), label: "CAP for advanced thymoma (cisplatin, doxorubicin and cyclophosphamide)",
      appliesTo: s.firstT, intervention: arms.cap,
      argumentsFor: [reason("cap-response", "Half responded in a small study with no comparison group, which included one person with carcinoma.")],
      argumentsAgainst: [reason("cap-toxicity", "Lowers blood counts. The study called this mild, and one person had a fever with low white cells.")],
    },
    {
      id: tet("adoc"), label: "ADOC for invasive thymoma (cisplatin, doxorubicin, vincristine and cyclophosphamide)",
      appliesTo: s.firstT, intervention: arms.adoc,
      argumentsFor: [reason("adoc-response", "An older series with no comparison group reported frequent responses. It cannot tell us whether vincristine added benefit.")],
    },
    {
      id: tet("doublet-t"), label: "Carboplatin and paclitaxel for thymoma",
      appliesTo: s.firstT, intervention: arms.doublet,
      argumentsFor: [reason("lemma-t-response", "Some tumours shrank in a study with no comparison group. The researchers excluded B3 thymoma from this group.")],
      argumentsAgainst: [neutropenia],
    },
    {
      id: tet("doublet-c"), label: "Carboplatin and paclitaxel for thymic carcinoma",
      appliesTo: s.firstC, intervention: arms.doublet,
      argumentsFor: [reason("lemma-c-response", "Some tumours shrank in a study with no comparison group. It counted B3 thymoma with carcinoma, so this does not describe carcinoma alone.")],
      argumentsAgainst: [neutropenia],
    },
    {
      id: tet("lenvatinib"), label: "Lenvatinib for thymic carcinoma after platinum",
      appliesTo: s.laterC, intervention: arms.lenvatinib,
      argumentsFor: [reason("remora-response", "REMORA reported partial responses without a comparison group.")],
      argumentsAgainst: [reason("remora-hypertension", "Severe high blood pressure was common.")],
    },
    {
      id: tet("sunitinib-c"), label: "Sunitinib for thymic carcinoma after platinum",
      appliesTo: s.laterC, intervention: arms.sunitinib,
      argumentsFor: [reason("thomas-c-response", "About a quarter of those assessed had a partial response. There was no comparison group.")],
      argumentsAgainst: [heart],
    },
    {
      id: tet("sunitinib-t"), label: "Limited activity of sunitinib in thymoma",
      appliesTo: s.laterT, intervention: arms.sunitinib,
      argumentsAgainst: [reason("thomas-t-response", "Only one person responded in a study with no comparison group. The researchers closed this group early."), heart],
    },
    {
      id: tet("everolimus-t"), label: "Everolimus for thymoma after cisplatin",
      appliesTo: s.cisplatinT, intervention: arms.everolimus,
      argumentsFor: [reason("zucali-t-pfs", "The study measured time without growth in thymoma. It had no comparison group.")],
      argumentsAgainst: [lungs],
    },
    {
      id: tet("everolimus-c"), label: "Everolimus for thymic carcinoma after cisplatin",
      appliesTo: s.cisplatinC, intervention: arms.everolimus,
      argumentsFor: [reason("zucali-c-pfs", "The study measured time without growth in carcinoma. It had no comparison group.")],
      argumentsAgainst: [lungs],
    },
    {
      id: tet("octreotide"), label: "Octreotide with possible addition of prednisone for scan-positive thymoma",
      appliesTo: s.scanPositive, intervention: arms.octreotide,
      argumentsFor: [reason("octreotide-cr", "Only people with pure thymoma responded. There was no comparison group, so the part played by prednisone is unclear.")],
      argumentsAgainst: [reason("octreotide-toxicity", "Adding prednisone came with more side effects.")],
    },
    {
      id: tet("pembrolizumab"), label: "Pembrolizumab for thymic carcinoma after platinum",
      appliesTo: { ...s.laterC, thymicCheckpointHistory: ["neither"] }, intervention: arms.pembrolizumab,
      argumentsFor: [
        reason("giaccone-response", "Some carcinomas shrank in a trial with no comparison group that excluded people with autoimmune disease."),
        reason("cho-c-response", "A separate study, also with no comparison group, found partial responses."),
      ],
      argumentsAgainst: [
        reason("giaccone-immune", "Severe autoimmune reactions occurred even with these exclusions."),
        reason("giaccone-heart", "Two people with myocarditis and muscle inflammation needed pacemakers."),
        reason("cho-c-immune", "Cho and colleagues also reported severe immune reactions in carcinoma."),
      ],
    },
    {
      // A warning only. It must remain visible even when autoimmune disease rules out checkpoint treatment.
      id: tet("checkpoint-warning"), label: "Why pembrolizumab is hazardous in thymoma",
      appliesTo: s.laterT, intervention: [{ kind: "strategy", id: "checkpoint-risk-review" }],
      argumentsAgainst: [
        reason("cho-t-immune", "Five of seven people with thymoma had severe immune reactions on pembrolizumab."),
        reason("immune-overlap", "Heart inflammation (myocarditis), muscle inflammation (myositis) and myasthenia gravis can occur together and can be fatal."),
      ],
    },
  ],
}];
