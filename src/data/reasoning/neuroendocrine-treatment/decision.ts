import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms } from "./bindings";
import { net } from "./cohorts";
import {
  cabinetExtrapancreatic, cabinetPancreatic, clarinet, lowerProliferationPromid, netter1, netter2Eligibility,
  neuroendocrine, oclurandom, radiant3, radiant4,
} from "./situations";

const reason = (id: string, summary: string) => ({ claim: net(id), summary });
const separateCabinet = net("no-initial-dotatate-vs-cabozantinib");
const separateEverolimus = net("no-initial-dotatate-vs-everolimus");

export const decisionId = "neuroendocrine-treatment-decision";

export const decisions: DecisionModelInput[] = [{
  id: decisionId,
  title: "Trial evidence for treatment of advanced well-differentiated neuroendocrine tumours",
  situation: neuroendocrine,
  options: [
    {
      id: net("lanreotide"), label: "Lanreotide for lower-proliferation nonfunctioning tumours",
      appliesTo: clarinet, intervention: arms.clarinet.intervention,
      argumentsFor: [reason("clarinet-pfs", "Lanreotide prolonged progression-free survival versus placebo.")],
      argumentsAgainst: [reason("clarinet-diarrhoea", "Treatment-related diarrhoea was more frequent.")],
    },
    {
      id: net("octreotide"), label: "Octreotide LAR as first treatment for a midgut tumour",
      appliesTo: lowerProliferationPromid, intervention: arms.promid.intervention,
      argumentsFor: [reason("promid-ttp", "Tumour growth was delayed compared with placebo.")],
      argumentsAgainst: [reason("promid-os", "Longer survival was not established. Most placebo recipients later received octreotide.")],
    },
    {
      id: net("first-line-dotatate"), label: "Lutetium dotatate with octreotide for higher-grade tumours",
      appliesTo: netter2Eligibility, intervention: arms.netter.intervention,
      conflictsWith: [net("first-line-high-dose-octreotide")],
      argumentsFor: [reason("netter2-pfs", "The combination delayed progression or death compared with high-dose octreotide.")],
      argumentsAgainst: [reason("netter2-high-grade", "Severe adverse events were more frequent with the combination."),
        reason("netter2-os", "Overall survival data were immature at the primary analysis.")],
    },
    {
      id: net("first-line-high-dose-octreotide"), label: "High-dose octreotide for higher-grade tumours, the trial control",
      appliesTo: netter2Eligibility, intervention: arms.netter.comparator,
      conflictsWith: [net("first-line-dotatate")],
      argumentsAgainst: [reason("netter2-pfs", "Progression-free survival was shorter with high-dose octreotide alone.")],
    },
    {
      id: net("midgut-dotatate"), label: "Lutetium dotatate with octreotide after progression on octreotide",
      appliesTo: netter1, intervention: arms.netter.intervention,
      argumentsFor: [reason("netter1-pfs", "The combination prolonged progression-free survival compared with high-dose octreotide."),
        reason("netter1-response", "Tumour responses were more frequent with the combination.")],
      argumentsAgainst: [reason("netter1-os", "The final survival analysis did not establish longer survival."),
        reason("netter1-lymphopenia", "Severe lymphopenia occurred."),
        reason("netter1-mds", "Long-term follow-up identified myelodysplastic syndrome.")],
    },
    {
      id: net("pancreatic-dotatate"), label: "Lutetium dotatate for a pretreated receptor-positive pancreatic tumour",
      appliesTo: oclurandom, intervention: arms.dotatate.intervention,
      uncertainties: [separateEverolimus, separateCabinet],
      argumentsFor: [reason("oclurandom-dotatate-pfs", "The trial documented disease control in the radioligand arm.")],
      argumentsAgainst: [reason("oclurandom-dotatate-high-grade", "Severe adverse events occurred during treatment.")],
    },
    {
      id: net("pancreatic-everolimus"), label: "Everolimus for a progressive pancreatic tumour",
      appliesTo: radiant3, intervention: arms.everolimus.intervention,
      uncertainties: [separateEverolimus],
      argumentsFor: [reason("radiant3-pfs", "Progression-free survival was longer with everolimus than with placebo.")],
      argumentsAgainst: [reason("radiant3-os", "Final survival follow-up did not establish longer survival."),
        reason("radiant3-stomatitis", "Severe mouth sores occurred."),
        reason("radiant3-pneumonitis", "Severe treatment-related lung inflammation occurred."),
        reason("radiant3-discontinuation", "More people stopped treatment because of side effects.")],
    },
    {
      id: net("gi-lung-everolimus"), label: "Everolimus for a progressive nonfunctioning gastrointestinal or lung tumour",
      appliesTo: radiant4, intervention: arms.everolimus.intervention,
      argumentsFor: [reason("radiant4-pfs", "Everolimus prolonged progression-free survival versus placebo across the pooled cohort.")],
      argumentsAgainst: [reason("radiant4-os", "The final analysis did not establish longer survival."),
        { claim: "report-net-radiant4-os-interim", summary: "An earlier interim analysis of RADIANT-4 also found an inconclusive overall survival estimate." },
        reason("radiant4-stomatitis", "Severe drug-related mouth sores occurred.")],
    },
    {
      id: net("pancreatic-cabozantinib"), label: "Cabozantinib for a previously treated pancreatic tumour",
      appliesTo: cabinetPancreatic, intervention: arms.cabozantinib.intervention,
      uncertainties: [separateCabinet],
      argumentsFor: [reason("cabinet-p-pfs", "Cabozantinib prolonged progression-free survival versus placebo in the pancreatic cohort.")],
      argumentsAgainst: [reason("cabinet-p-os", "A survival improvement was unproven at the published cutoff."),
        reason("cabinet-p-high-grade", "Severe treatment-related side effects were more frequent."),
        reason("cabinet-p-discontinue", "More patients stopped treatment because of adverse events.")],
    },
    {
      id: net("extrapancreatic-cabozantinib"), label: "Cabozantinib for a previously treated extrapancreatic tumour",
      appliesTo: cabinetExtrapancreatic, intervention: arms.cabozantinib.intervention,
      argumentsFor: [reason("cabinet-ep-pfs", "Cabozantinib prolonged progression-free survival versus placebo in the extrapancreatic cohort.")],
      argumentsAgainst: [reason("cabinet-ep-os", "A survival improvement was unproven at the published cutoff."),
        reason("cabinet-ep-high-grade", "Severe treatment-related side effects were more frequent."),
        reason("cabinet-ep-discontinue", "More patients stopped treatment because of adverse events.")],
    },
    {
      id: net("pancreatic-sunitinib"), label: "Sunitinib for a progressive pancreatic tumour",
      appliesTo: radiant3, intervention: arms.sunitinib.intervention,
      argumentsFor: [reason("sun-investigator-pfs", "Sunitinib delayed progression compared with placebo in a trial that stopped early.")],
      argumentsAgainst: [reason("sun-os", "The final randomised analysis did not establish longer survival.")],
    },
  ],
}];
