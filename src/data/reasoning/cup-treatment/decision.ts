import type { DecisionModelInput, DecisionOptionInput } from "@/lib/reasoning/decision";
import type { Situation } from "@/lib/reasoning/situation";
import { arms } from "./bindings";
import { cup } from "./cohorts";
import * as s from "./situations";

const reason = (id: string, summary: string) => ({ claim: cup(id), summary });
function option(id: string, label: string, appliesTo: Situation, arm: keyof typeof arms, summary: string): DecisionOptionInput {
  return { id: cup(id), label, appliesTo, intervention: arms[arm], argumentsFor: [reason(id, summary)] };
}

export const decisions: DecisionModelInput[] = [{
  id: "cup-treatment-decision", title: "Cancer of unknown primary by clinical pattern, treatment history and tumour testing",
  situation: s.all,
  options: [
    option("workup", "Review the diagnosis with the CUP team", s.workup, "workup",
      "Ask what the biopsy, special stains and CT scans of the chest, abdomen and pelvis showed. Which further tests could change treatment?"),
    option("breast", "Review isolated armpit nodes with the breast team", s.breast, "breast",
      "Adenocarcinoma confined to lymph nodes in the armpit can follow a breast cancer pathway even when the primary remains hidden."),
    option("ovary", "Discuss ovarian cancer treatment", s.ovary, "ovary",
      "Ask a gynaecological cancer team whether the pattern on the abdominal lining and the biopsy fit an ovarian cancer pathway."),
    option("neck", "See a head and neck cancer team", s.neck, "neck",
      "Squamous cancer in the upper or middle neck nodes calls for a specialist search for the primary and a head and neck treatment plan."),
    option("colon", "Review the evidence for colorectal treatment", s.colon, "colon",
      "Ask how the special stains fit with the scans and other findings. Stains alone cannot confirm where the cancer started."),
    option("local", "Consider treatment directed at a single site", s.local, "local",
      "Ask whether surgery can remove the whole tumour and whether radiotherapy could help if surgery is unsuitable."),
    option("midline", "Check for a germ cell tumour", s.midline, "midline",
      "A mass in the middle of the chest or behind the abdominal organs in a young man warrants review for a germ cell tumour, including one outside the testicle. Ask about AFP and hCG blood tests and testicular ultrasound."),
    option("nec", "Carboplatin and etoposide for neuroendocrine carcinoma", s.nec, "nec",
      "For advanced poorly differentiated carcinoma, a neuroendocrine team can discuss this combination or cisplatin with etoposide as initial treatment."),
    option("net", "Specialist review for a well-differentiated neuroendocrine tumour", s.net, "net",
      "Ask the team to confirm differentiation separately from grade. The platinum and etoposide approach for poorly differentiated carcinoma does not carry over."),
    option("support", "Plan care focused on comfort and function", s.support, "support",
      "If you are too unwell for cancer drugs, ask what can help your symptoms now and whom to call if they change."),
    option("profiling", "Ask about genomic testing at diagnosis", s.first, "profiling",
      "Ask whether there is enough tissue left after diagnostic tests to look for changes that treatment could target. Can testing proceed while chemotherapy starts?"),
    {
      id: cup("pc"), label: "Carboplatin with paclitaxel", appliesTo: s.first, intervention: arms.pc,
      argumentsFor: [
        reason("pc", "When the starting site remains unknown, this is one platinum combination to discuss."),
        reason("huebner", "A small trial compared it with gemcitabine and vinorelbine. The trial focused on treatment delivery and survival together, so it cannot establish which combination extends life."),
      ],
    },
    option("gc", "Cisplatin with gemcitabine", s.first, "gc",
      "This is another platinum combination. Ask how side effects and the schedule affect the choice between regimens."),
    {
      id: cup("classifier"), label: "Would predicting the primary site change treatment?", appliesTo: s.first, intervention: arms.classifier,
      argumentsFor: [reason("fudan", "At one centre, the Fudan trial found longer time without progression when a gene expression test guided treatment for the predicted site.")],
      argumentsAgainst: [
        reason("hayashi", "The Hayashi trial found no improvement in one-year survival over carboplatin and paclitaxel."),
        reason("gefcapi", "The GEFCAPI trial found no improvement in time without progression over cisplatin and gemcitabine. Ask which test and treatment the team has in mind."),
      ],
    },
    {
      id: cup("guided"), label: "Molecularly guided treatment after initial disease control", appliesTo: s.controlled, intervention: arms.guided,
      argumentsFor: [
        reason("primary", "In CUPISCO, people lived longer without progression with a plan guided by genomic testing than with continued platinum chemotherapy."),
        reason("updated", "Longer follow-up confirmed that finding. People without a matching target in the guided group received chemotherapy with immunotherapy."),
      ],
      argumentsAgainst: [
        reason("survival", "The trial did not establish whether people lived longer overall."),
        reason("toxicity", "Severe treatment-related side effects affected a larger share of the guided group, who also spent longer on treatment."),
      ],
    },
    option("protocol", "Review a possible CUPISCO research match", s.protocol, "protocol",
      "The study protocol paired selected FGFR changes with pemigatinib, ALK rearrangements with alectinib and ROS1 rearrangements with entrectinib. Ask a molecular tumour board about the exact change and trial access. These pairings alone do not establish benefit or approval."),
    // The same abstract sentence reports response and both survival medians. Print it once.
    option("nivo", "Nivolumab study after chemotherapy", s.progressed, "nivo",
      "Some previously treated people had tumour shrinkage in NivoCUP. The study had no control group to show whether people lived longer. Ask about immune side effects and local access."),
    option("msi", "Pembrolizumab for MSI-H or dMMR", s.msi, "pembro",
      "Ask whether a validated test shows high microsatellite instability or deficient mismatch repair. The US indication requires progression after treatment and no satisfactory alternative."),
    option("tmb", "Pembrolizumab for high tumour mutational burden", s.tmb, "pembro",
      "Ask whether the test meets the current US threshold and whether the cancer has progressed after treatment with no satisfactory alternative."),
    option("laro", "Larotrectinib for an NTRK fusion", s.ntrk, "laro",
      "Check the fusion and any acquired resistance with your team. Discuss this drug after progression or when there is no satisfactory alternative."),
    option("entre", "Entrectinib for an NTRK fusion", s.ntrk, "entre",
      "This is another option for an eligible fusion after progression or when there is no satisfactory alternative. Ask how the team would choose between the drugs."),
    option("ret", "Selpercatinib for a RET fusion", s.ret, "ret",
      "Confirm that the report describes a fusion. The US indication allows progression after systemic treatment or a lack of satisfactory alternatives."),
    option("braf", "Dabrafenib with trametinib for BRAF V600E", s.braf, "braf",
      "The US solid tumour indication excludes colorectal cancer. Ask whether the pathology suggests a colorectal origin before considering this combination."),
    {
      ...option("her2", "Trastuzumab deruxtecan for HER2 IHC 3+", s.her2, "her2",
        "The study pooled several cancers. The US indication requires strong protein staining, prior systemic treatment and no satisfactory alternative. A gene change alone does not establish the staining result."),
      argumentsAgainst: [reason("lung", "Lung inflammation can be serious. Report new cough, fever or breathlessness to your team immediately.")],
    },
  ],
}];
