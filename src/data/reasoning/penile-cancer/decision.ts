import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms } from "./bindings";
import { pscc } from "./cohorts";
import * as s from "./situations";

const reason = (id: string, summary: string) => ({ claim: pscc(id), summary });
const recurrence = reason("local", "In records from specialist centres the cancer came back locally more often after preservation. Differences between the groups may explain some of that gap.");
const functionLoss = reason("function", "Either operation can affect sex. People who had part or all of the penis removed reported more concerns about appearance.");

export const decisions: DecisionModelInput[] = [{
  id: "penile-cancer-decision", title: "Evidence for penile squamous cell cancer by site, extent and previous treatment",
  situation: { cancer: "penile" },
  options: [
    {
      id: pscc("local-therapy"), label: "Local treatment that keeps the penis",
      appliesTo: s.superficial, intervention: arms.preserve,
      argumentsFor: [
        reason("preserve", "Ask about removing just the lesion or resurfacing the glans. The team needs to check how deep it goes and plan close follow-up."),
        functionLoss,
      ],
      argumentsAgainst: [recurrence],
    },
    {
      id: pscc("glansectomy"), label: "Removal of part or all of the glans, with reconstruction",
      appliesTo: s.glans, intervention: arms.preserve,
      argumentsFor: [reason("glans", "If a local excision cannot clear the tumour, a glansectomy can sometimes keep the shaft. Ask how the surgeon will check the edges."), functionLoss],
      argumentsAgainst: [recurrence],
    },
    {
      id: pscc("penectomy"), label: "Removal of part or all of the penis",
      appliesTo: s.extensive, intervention: arms.penectomy,
      argumentsFor: [
        reason("partial", "With invasion of the main erectile bodies, partial removal may still be possible."),
        reason("total", "For a larger tumour that cannot be cleared this way, discuss total removal and a new opening for urine between the legs."),
      ],
      argumentsAgainst: [functionLoss],
    },
    {
      id: pscc("surveillance"), label: "Regular checks of clinically clear groins",
      appliesTo: s.low, intervention: arms.watch,
      argumentsFor: [reason("observe", "When the risk of hidden spread is low, follow-up can avoid unnecessary groin surgery.")],
    },
    {
      id: pscc("discuss-surveillance"), label: "Close groin surveillance at intermediate risk",
      appliesTo: s.intermediate, intervention: arms.watch,
      argumentsFor: [reason("intermediate", "Especially if frail, discuss whether reliable follow-up is preferable to surgical staging.")],
    },
    {
      id: pscc("dsnb"), label: "Dynamic sentinel node biopsy to check for hidden spread",
      appliesTo: s.staging, intervention: arms.sentinel,
      argumentsFor: [
        reason("high-risk", "At high risk the guideline recommends surgical staging. At intermediate risk weigh the trade-off."),
        reason("stage", "A specialist can check the first nodes that drain the tumour."),
      ],
      argumentsAgainst: [
        reason("missed", "The biopsy can miss cancer. Ask about follow-up and what further surgery a positive result would mean."),
        reason("complications", "The study counted complications by groin, so it cannot give an individual risk for surgery on both sides."),
      ],
    },
    {
      id: pscc("modified-ilnd"), label: "Modified inguinal node dissection for staging",
      appliesTo: s.staging, intervention: arms.modified,
      argumentsFor: [reason("fallback", "If staging is needed and specialist biopsy and referral are unavailable, or you prefer dissection, this removes more nodes. Complications are more common.")],
    },
    {
      id: pscc("ilnd"), label: "Surgery for confirmed cancer in mobile groin nodes",
      appliesTo: s.mobile, intervention: arms.dissection,
      argumentsFor: [reason("mobile", "After biopsy and scans, discuss removal of the involved groin nodes. With bulky mobile or bilateral disease, drug treatment first is also an option for selected people.")],
    },
    {
      id: pscc("neoadjuvant-tip"), label: "TIP before possible surgery for bulky groin or pelvic nodes",
      appliesTo: s.bulky, intervention: arms.tip,
      argumentsFor: [
        reason("bulky-mobile", "For bulky mobile or bilateral nodes, the team may offer chemotherapy before surgery."),
        reason("fixed", "For fixed or pelvic nodes the guideline favours this sequence if you are fit enough."),
        reason("tip-response", "Half the people in the study responded to paclitaxel, ifosfamide and cisplatin. None had distant spread."),
        reason("consolidate", "After a response, ask whether surgery can remove the remaining disease."),
        reason("tip-pcr", "Some had no cancer left under the microscope at surgery."),
        reason("tip-os", "The trial measured how long people lived but had no surgery-first group."),
      ],
      argumentsAgainst: [reason("tip-toxicity", "The table records a severe fall in white blood cells during the last course. It counts events by course, so it cannot give a personal risk.")],
    },
    {
      id: pscc("metastatic-tip"), label: "Paclitaxel, ifosfamide and cisplatin (TIP) for distant spread",
      appliesTo: s.distantFirst, intervention: arms.tip,
      argumentsFor: [reason("palliative-tip", "A first treatment to help control symptoms. Evidence in distant spread is limited. Kidney problems or nerve damage can make this combination unsuitable.")],
    },
    {
      id: pscc("pf"), label: "Cisplatin and fluorouracil (PF) for distant spread",
      appliesTo: s.distantFirst, intervention: arms.pf,
      argumentsFor: [reason("pf-response", "A review of records found partial responses. There was no comparison group.")],
      argumentsAgainst: [reason("pf-toxicity", "Low white blood cell counts can raise the risk of serious infection.")],
    },
    {
      id: pscc("hercules"), label: "Pembrolizumab with fluorouracil and a platinum drug in HERCULES",
      appliesTo: s.first, intervention: arms.hercules,
      coAdministered: [["cisplatin"], ["carboplatin"]], // Cotait Maluf et al., Methods, PMC12447286
      argumentsFor: [
        reason("hercules-response", "The study used cisplatin or carboplatin. Some tumours shrank, but the trial cannot show what pembrolizumab added."),
        reason("hercules-pfs", "The median time until the cancer grew or the person died was 5.4 months."),
        reason("hercules-os", "Median overall survival was 9.6 months. There was no chemotherapy-only group."),
      ],
      argumentsAgainst: [reason("hercules-toxicity", "About half of those treated had severe side effects.")],
    },
    {
      id: pscc("orpheus"), label: "Retifanlimab research in ORPHEUS",
      appliesTo: s.checkpointNaive, intervention: arms.orpheus,
      argumentsFor: [reason("orpheus-response", "A few tumours shrank in a small study without a comparison group. Participants had no previous checkpoint treatment.")],
    },
    {
      id: pscc("pericles"), label: "Atezolizumab with or without radiotherapy in PERICLES",
      appliesTo: s.checkpointNaive, intervention: arms.pericles,
      argumentsFor: [reason("pericles-response", "Some tumours shrank. The team chose who also had radiotherapy, so its contribution is unclear.")],
      argumentsAgainst: [reason("pericles-pfs", "The trial missed its main goal for keeping cancer from progressing.")],
    },
    {
      id: pscc("research"), label: "Clinical trials when cancer grows on platinum treatment",
      appliesTo: s.afterPlatinum, intervention: arms.trial,
      argumentsFor: [reason("trial", "Ask a specialist about studies open to people with your previous treatments. A basket trial can include several cancer types.")],
    },
    {
      id: pscc("pembro-msi"), label: "Pembrolizumab alone for MSI-H or mismatch repair deficient disease",
      appliesTo: s.msi, intervention: arms.pembrolizumab,
      argumentsFor: [
        reason("msi", "The evidence for this use comes from several tumour types. Ask whether your test result meets the local criteria."),
        reason("basket", "One person with high microsatellite instability had a response and then surgery. A case report cannot predict your chance of response."),
      ],
    },
    {
      id: pscc("pembro-tmb"), label: "Pembrolizumab alone for high tumour mutational burden",
      appliesTo: s.tmb, intervention: arms.pembrolizumab,
      argumentsFor: [reason("tmb", "Ask about a clinical trial and local access to pembrolizumab. Evidence across tumour types cannot give a penile cancer response rate.")],
    },
  ],
}];
