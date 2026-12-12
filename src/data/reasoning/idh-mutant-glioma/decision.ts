import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms, rt, rtPcv, rtTmz, surveillance, tmz } from "./bindings";
import { idhgId } from "./cohorts";
import * as s from "./situations";

export const idhGliomaDecisionId = "idh-mutant-glioma-decision";
const reason = (id: string, summary: string) => ({ claim: idhgId(id), summary });
type Option = DecisionModelInput["options"][number];

const grade2: Option[] = s.SUBTYPES.flatMap(({ key, cancer, name }): Option[] => [
  {
    id: idhgId(`vorasidenib-${key}`), label: `Vorasidenib for grade 2 ${name} when radiation and drug treatment can wait`,
    appliesTo: s.canWait(cancer), intervention: arms.indigo.intervention, conflictsWith: [idhgId(`surveillance-${key}`)],
    argumentsFor: [reason(`indigo-pfs-${key}`, "It delayed tumour growth compared with placebo."),
      reason(`indigo-ttni-${key}`, "It put off the next treatment.")],
    argumentsAgainst: [reason(`indigo-adverse-events-${key}`, "Serious side effects, mainly raised liver enzymes, were more frequent.")],
  },
  {
    id: idhgId(`surveillance-${key}`), label: `Active surveillance for grade 2 ${name} when radiation and drug treatment can wait`,
    appliesTo: s.canWait(cancer), intervention: [surveillance], conflictsWith: [idhgId(`vorasidenib-${key}`)],
    argumentsFor: [reason(`indigo-adverse-events-${key}`, "Serious side effects were less frequent without the drug.")],
    argumentsAgainst: [reason(`indigo-pfs-${key}`, "Tumours grew sooner on placebo with scans.")],
  },
  {
    id: idhgId(`rt-pcv-${key}`), label: `Radiotherapy then PCV (procarbazine, lomustine, vincristine) for high-risk grade 2 ${name}`,
    appliesTo: s.highRisk(cancer), intervention: rtPcv, conflictsWith: [idhgId(`rt-alone-${key}`), idhgId(`tmz-alone-${key}`)],
    argumentsFor: [reason(`r9802-os-${key}`, "People lived longer than with radiotherapy alone.")],
    argumentsAgainst: [],
  },
  {
    id: idhgId(`rt-alone-${key}`), label: `Radiotherapy alone for high-risk grade 2 ${name}`,
    appliesTo: s.highRisk(cancer), intervention: rt, conflictsWith: [idhgId(`rt-pcv-${key}`), idhgId(`tmz-alone-${key}`)],
    argumentsFor: key === "astrocytoma"
      ? [reason("e22033-pfs-astrocytoma", "Progression was later than with temozolomide alone.")] : [],
    argumentsAgainst: [reason(`r9802-os-${key}`, "People lived longer when PCV was added.")],
  },
  {
    id: idhgId(`tmz-alone-${key}`), label: `Temozolomide alone as first treatment for high-risk grade 2 ${name}`,
    appliesTo: s.highRisk(cancer), intervention: tmz, conflictsWith: [idhgId(`rt-pcv-${key}`), idhgId(`rt-alone-${key}`)],
    argumentsFor: [],
    argumentsAgainst: [reason(`e22033-pfs-${key}`, key === "astrocytoma"
      ? "Progression came sooner than with radiotherapy."
      : "It has not been shown to be as good as radiotherapy.")],
  },
]);

export const decisions: DecisionModelInput[] = [{
  id: idhGliomaDecisionId,
  title: "Trial evidence for IDH-mutant astrocytoma and oligodendroglioma by grade and need for treatment",
  // The common ancestor of the two tumour types that is not itself a tumour type they are distinct from.
  situation: { cancer: "brain-tumours" },
  options: [
    ...grade2,
    {
      id: idhgId("rt-adjuvant-tmz-grade3-astrocytoma"), label: "Radiotherapy then temozolomide for grade 3 IDH-mutant astrocytoma",
      appliesTo: s.grade3("idh-mutant-astrocytoma"), intervention: rtTmz, conflictsWith: [idhgId("rt-alone-grade3-astrocytoma")],
      argumentsFor: [reason("catnon-adjuvant-os", "Temozolomide after radiotherapy lengthened survival."),
        reason("catnon-adj-idh", "An exploratory analysis found that the benefit after radiotherapy varied with IDH status."),
        reason("catnon-concurrent-os", "The trial found no clear survival benefit from temozolomide during radiotherapy."),
        reason("catnon-concurrent-idh", "The trial did not establish that IDH status changed the effect of treatment during radiotherapy.")],
      argumentsAgainst: [reason("catnon-adjuvant-toxicity", "Low blood counts were the main serious side effect.")],
    },
    {
      id: idhgId("rt-alone-grade3-astrocytoma"), label: "Radiotherapy alone for grade 3 IDH-mutant astrocytoma",
      appliesTo: s.grade3("idh-mutant-astrocytoma"), intervention: rt, conflictsWith: [idhgId("rt-adjuvant-tmz-grade3-astrocytoma")],
      argumentsAgainst: [reason("catnon-adjuvant-os", "People lived longer when temozolomide followed radiotherapy.")],
    },
    {
      id: idhgId("rt-pcv-grade3-oligodendroglioma"), label: "Radiotherapy with PCV (procarbazine, lomustine, vincristine) for grade 3 oligodendroglioma",
      appliesTo: s.grade3("oligodendroglioma"), intervention: rtPcv,
      conflictsWith: [idhgId("rt-alone-grade3-oligodendroglioma"), idhgId("tmz-alone-grade3-oligodendroglioma")],
      argumentsFor: [reason("pcv-codeleted-os", "Two trials found longer survival than with radiotherapy alone.")],
    },
    {
      id: idhgId("rt-alone-grade3-oligodendroglioma"), label: "Radiotherapy alone for grade 3 oligodendroglioma",
      appliesTo: s.grade3("oligodendroglioma"), intervention: rt,
      conflictsWith: [idhgId("rt-pcv-grade3-oligodendroglioma"), idhgId("tmz-alone-grade3-oligodendroglioma")],
      argumentsAgainst: [reason("pcv-codeleted-os", "People lived longer when PCV was added.")],
    },
    {
      id: idhgId("tmz-alone-grade3-oligodendroglioma"), label: "Temozolomide alone, without radiotherapy, for grade 3 oligodendroglioma",
      appliesTo: s.grade3("oligodendroglioma"), intervention: tmz,
      conflictsWith: [idhgId("rt-pcv-grade3-oligodendroglioma"), idhgId("rt-alone-grade3-oligodendroglioma")],
      argumentsAgainst: [reason("codel-tmz-alone-pfs", "Progression came sooner than with treatment that included radiotherapy.")],
    },
  ],
}];
