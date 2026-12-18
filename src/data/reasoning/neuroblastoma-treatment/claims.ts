import type { ClaimInput, EvidenceLine, SourceQuote } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { arms, bindings } from "./bindings";
import { nbl } from "./cohorts";
import * as s from "./situations";

export const checkedOn = "2026-12-12";
export const pdq = "https://www.cancer.gov/types/neuroblastoma/hp/neuroblastoma-treatment-pdq";
export const fda = "https://www.fda.gov/drugs/cancer-approvals/fda-approves-eflornithine-adult-and-pediatric-patients-high-risk-neuroblastoma";
const label = (set: string) => "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=" + set;
export const unituxin = label("d66bdf0d-9d65-45de-ae5b-a58617c27492");
export const isotretinoin = label("189c014a-1d66-4ba9-ae47-9ed6138ca82b");
export const iwilfin = label("6716d8cc-66e6-4cee-935c-ccb85ed984f5");

const source = (label: string, url: string) => (text: string): SourceQuote => ({ label, url, checkedOn, text });
const nci = source("NCI, Neuroblastoma Treatment (PDQ)", pdq);
export const dinutuximabInfo = "https://medlineplus.gov/druginfo/meds/a615022.html";
export const review = "https://pmc.ncbi.nlm.nih.gov/articles/PMC11365752/";
const din = source("MedlinePlus, dinutuximab", dinutuximabInfo);
const dfmo = source("FDA review of eflornithine in the Journal of Clinical Oncology", review);

function practice(id: string, situation: Situation, arm: keyof typeof arms, statement: string, ...quotes: SourceQuote[]): ClaimInput {
  return { id: nbl(id), kind: "practice", situation, intervention: arms[arm], statement,
    evidence: quotes.map(quote => ({ quote, direction: "supports", inference: quote.url === review ? "regulatory" : "guideline" })) };
}

function measured(id: string, statement: string, inference: EvidenceLine["inference"], applicability?: Record<string, string>): ClaimInput {
  const result = nbl(id);
  const binding = bindings.find(b => b.result === result);
  if (!binding) throw new Error("Missing neuroblastoma binding for " + result);
  const { population, intervention, comparator, endpoint } = binding;
  return { id: result, situation: population, intervention, comparator, outcome: { endpoint }, statement,
    kind: endpoint === "adverse-event" ? "safety" : inference.endsWith("-comparison") ? "effect" : "rate",
    evidence: [{ result, direction: "supports", inference, applicability }] };
}

export const claims: ClaimInput[] = [
  practice("watch", s.infant, "observation", "Selected infants with a small isolated adrenal mass may have close follow-up without immediate surgery.",
    nci("A COG study determined that selected small INSS stage 1 or stage 2 adrenal masses, presumed to be neuroblastoma, detected in infants younger than 6 months by screening or incidental ultrasonography, may safely be observed without obtaining a definitive histological diagnosis and without surgical intervention."),
    nci("Patients are observed frequently to detect any tumor growth or spread, indicating a need for intervention.")),
  measured("observation", "In COG ANBL00P2 among 83 young infants with small isolated adrenal neuroblastoma whose families chose expectant observation, 16 ultimately had surgery.", "observational-rate"),
  practice("resection", s.local, "surgery", "Discuss surgery with an experienced surgeon for a localised low-risk tumour outside the infant observation group.",
    nci("Surgery, by an experienced surgeon, is the treatment of choice for patients with low-risk, INRG stage L1 tumors.")),
  measured("surgery", "Across the low-risk study, including children who needed chemotherapy, five-year overall survival was 97%.", "single-arm"),
  practice("response", s.intermediate, "intermediate", "Tumour biology and response guide the duration of intermediate-risk chemotherapy.",
    nci("The chemotherapy regimen consists of carboplatin, cyclophosphamide, doxorubicin, and etoposide."),
    nci("Treatment duration (two, four, or eight cycles of moderate-dose neoadjuvant chemotherapy) was assigned according to clinical features and a tumor biology (including allelic status of 1p36 and 11q23) and response-based algorithm.")),
  measured("intermediate", "In single-arm ANBL0531 for intermediate-risk neuroblastoma without MYCN amplification, 3-year overall survival was 94.9% (95% CI 92.7% to 97.2%).", "single-arm"),
  practice("induction", s.induction, "induction", "High-risk induction uses alternating chemotherapy combinations, with surgery after a response.",
    nci("The backbone of the most commonly used induction therapy includes dose-intensive cycles of cisplatin and etoposide alternating with vincristine, cyclophosphamide, and doxorubicin.[6] Topotecan and cyclophosphamide were added to this regimen based on the antineuroblastoma activity seen in patients with relapsed disease.[7]"),
    nci("After a response to induction chemotherapy, resection of the primary tumor is recommended by most treatment protocols.")),
  practice("consolidation", s.consolidation, "tandem", "North American protocols commonly include tandem transplant and radiotherapy in consolidation.",
    nci("Consolidation (tandem cycles of myeloablative therapy and HSCT and radiation therapy to the site of the primary tumor and residual metastatic sites).")),
  measured("tandem", "In COG ANBL0532 (355 randomised children with high-risk neuroblastoma), 3-year event-free survival from randomisation was 61.6% (95% CI 54.3% to 68.9%) with tandem autologous transplant versus 48.4% (95% CI 41.0% to 55.7%) with single transplant (one-sided log-rank P = 0.006).", "randomized-comparison"),
  measured("tandem-os", "In COG ANBL0532 (355 randomised children with high-risk neuroblastoma), 3-year overall survival did not differ significantly between tandem transplant (74.1%, 95% CI 67.5% to 80.7%) and single transplant (69.1%, 95% CI 62.3% to 75.9%; P = 0.25).",
    "randomized-comparison", { analysis: "The investigators compared overall survival in a post hoc analysis." }),
  practice("current", s.immunotherapy, "current", "The Children's Oncology Group uses dinutuximab with GM-CSF and isotretinoin after consolidation.",
    nci("Based on the SIOPEN data, the COG removed IL-2 from standard postconsolidation immunotherapy."),
    nci("For high-risk patients in remission after HSCT, dinutuximab combined with GM-CSF given together with isotretinoin demonstrated improved EFS.[48,49]")),
  measured("antibody", "In COG ANBL0032 for high-risk neuroblastoma responders after consolidation, 2-year event-free survival was 66% with anti-GD2 antibody, cytokines and isotretinoin versus 46% with isotretinoin alone (P = 0.01).", "randomized-comparison"),
  measured("pain", "In the original immunotherapy safety group, 52% experienced grade 3 or 4 pain.", "single-arm"),
  practice("pregnancy", s.immunotherapy, "current", "Isotretinoin is contraindicated during pregnancy.",
    source("MedlinePlus, isotretinoin", "https://medlineplus.gov/druginfo/meds/a681043.html")("Isotretinoin must not be taken by patients who are pregnant or who may become pregnant.")),
  practice("indication", s.maintenance, "dfmo", "US approval for relapse prevention requires at least a partial response to prior multimodal treatment including anti-GD2 immunotherapy.",
    dfmo("On December 13, 2023, the U.S. Food and Drug Administration (FDA) approved eflornithine (IWILFIN, US WorldMeds) to reduce the risk of relapse in adult and pediatric patients with high-risk neuroblastoma who have demonstrated at least a partial response to prior multiagent, multimodality therapy including anti-GD2 immunotherapy.")),
  measured("dfmo", "The event-free survival hazard ratio was 0.48 for eflornithine compared with matched external controls.",
    "observational-comparison", { confounded: "Matching on recorded characteristics cannot remove all differences between studies." }),
  practice("monitor", s.maintenance, "dfmo", "Check hearing, liver function and blood counts before and during eflornithine.",
    dfmo("In this pooled safety population, the most common (≥ 5%) adverse reactions were hearing loss, otitis media, pyrexia, pneumonia, and diarrhea. The most common (≥ 2%) Grade 3 or 4 laboratory abnormalities were increased ALT, increased AST, decreased neutrophil count, and decreased hemoglobin."),
    source("MedlinePlus, eflornithine", "https://medlineplus.gov/druginfo/meds/a624008.html")("Your doctor will order certain lab tests before and during your treatment to check your body's response to eflornithine.")),
  measured("relapse", "In the combined dinutuximab groups, 22 of 53 children had a complete or partial response.", "single-arm"),
  measured("relapse-pain", "In ANBL1221 for relapsed or refractory neuroblastoma receiving irinotecan, temozolomide, dinutuximab and GM-CSF, grade 3 or higher pain occurred in 29.4% (15 of 51 treated children).", "single-arm"),
  practice("nerve", s.all, "dinutuximab", "Dinutuximab can cause severe nerve pain, peripheral neuropathy and capillary leak.",
    din("Dinutuximab injection can cause damage to nerves that may result in pain or other symptoms."),
    source("ANBL0032, toxic effects", "https://pmc.ncbi.nlm.nih.gov/articles/PMC3086629/")("The capillary leak syndrome was reported in a total of 23% of patients, during 8% of immunotherapy cycles.")),
];
