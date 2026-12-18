import type { ClaimInput, EvidenceLine } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { arms, bindings } from "./bindings";
import { sg } from "./cohorts";
import * as s from "./situations";

export const checkedOn = "2026-12-12";
export const esmo = "https://pmc.ncbi.nlm.nih.gov/articles/PMC9808465/";
export const asco = "https://ascopubs.org/doi/full/10.1200/JCO.21.00449";

function measured(id: string, statement: string, inference: EvidenceLine["inference"] = "single-arm"): ClaimInput {
  const result = sg(id);
  const binding = bindings.find(b => b.result === result);
  if (!binding) throw new Error("Missing salivary result binding for " + result);
  const { population, intervention, comparator, endpoint } = binding;
  return {
    id: result, kind: id === "lung" ? "safety" : id === "local" ? "effect" : "rate",
    situation: population, intervention, comparator, statement, outcome: { endpoint },
    evidence: [{ result, direction: "supports", inference,
      ...(id === "local" && { applicability: { confounded: "Adverse features were more common in the radiotherapy group." } }) }],
  };
}

function practice(id: string, situation: Situation, arm: keyof typeof arms, statement: string, text: string, url = esmo): ClaimInput {
  return {
    id: sg(id), kind: "practice", situation, intervention: arms[arm], statement,
    evidence: [{ direction: "supports", inference: "guideline",
      quote: { checkedOn, url, text, label: url === asco ? "ASCO salivary gland guideline" : "ESMO–EURACAN salivary gland guideline" } }],
  };
}

export const claims: ClaimInput[] = [
  practice("resection", s.resectable, "surgery", "The aim of parotid surgery is complete removal with clear margins.",
    "The treatment of parotid gland cancer is based on complete surgical excision with free margins."),
  practice("nerve", s.resectable, "surgery", "Preserve the facial nerve when the tumour does not invade or surround it.",
    "If the nVII is not infiltrated or grossly encased by tumour, the nerve should be preserved [IV, A]."),
  practice("submandibular", s.resectable, "surgery", "For a tumour confined to the submandibular gland, surgery includes nearby lymph nodes.",
    "Malignant tumours confined within the submandibular gland require at least resection of the gland and the surrounding level Ib lymph nodes [IV, A]."),
  practice("port", s.high, "port", "High grade, advanced local stage, positive margins or spread along nerves favour radiation after surgery.",
    "post-operative RT at the primary tumour region is recommended in case of T3-T4 disease, high/intermediate-grade disease, close or incomplete resection margins and/or perineural growth."),
  practice("nodes", s.high, "port", "Involved lymph nodes also favour radiation to the neck.",
    "Post-operative RT is indicated for all cases of pN+ neck."),
  practice("close", s.close, "port", "ASCO treats radiation as a choice when the only concern is a close margin or intermediate grade.",
    "Postoperative RT may be offered to patients with tumors with close margins or intermediate-grade tumors", asco),
  practice("acc-port", s.resectedAcc, "port", "ASCO advises offering radiotherapy after removal of adenoid cystic carcinoma.",
    "Postoperative RT should be offered to all patients with resected ACC", asco),
  measured("local", "In the Dutch T3–4 subgroup, local control at 10 years was 84% after surgery with radiotherapy and 18% after surgery alone.", "observational-comparison"),
  practice("chemo", s.postoperative, "port", "Adding chemotherapy to postoperative radiation has no established benefit here.",
    "There is no proof of a beneficial effect of adding ChT to post-operative RT of the primary tumour and neck [IV, C]."),
  {
    id: sg("rtog"), kind: "absence", situation: s.postoperative, intervention: [...arms.port, "cisplatin"], comparator: arms.port,
    statement: "The registry had no posted results for the trial of adding cisplatin to postoperative radiation.",
    searches: [{ registry: "clinicaltrials.gov", query: "NCT01220583", on: checkedOn, found: 1,
      url: "https://clinicaltrials.gov/api/v2/studies/NCT01220583", ongoingTrials: ["NCT01220583"],
      reading: "RTOG 1008 was active, no longer recruiting, with no results posted. Both groups received postoperative radiation." }],
  },
  practice("profile", s.nonAcc, "testing", "Discuss tumour sequencing when cancer comes back or spreads.",
    "In case of R/M disease, consider sequencing (NGS) of the tumour [V, C]."),
  practice("markers", s.nonAcc, "testing", "Check androgen receptor and HER2 in metastatic duct carcinoma and adenocarcinoma of unspecified type.",
    "Confirmation of androgen receptor and human epidermal growth factor receptor 2 (HER2) status is mandatory in salivary duct carcinoma and adenocarcinoma not otherwise specified (NOS) with distant metastases [III, A; ESCAT score: II-B]."),
  practice("fusion", s.nonAcc, "testing", "A fusion test helps distinguish secretory carcinoma from acinic cell carcinoma.",
    "Analysis for NTRK fusion with NGS or whole genome sequencing is mandatory for differential diagnosis of secretory carcinoma and AcCC [III, A; ESCAT score: I-C]."),
  measured("cab", "With leuprorelin and bicalutamide, 41.7% had a response in the Fushimi study."),
  measured("enza", "With enzalutamide alone, 4.3% had a response confirmed under the Alliance protocol."),
  measured("doc", "In HER2-positive duct carcinoma, 70.2% responded to trastuzumab with docetaxel."),
  measured("tdm", "In the Li basket trial, 9 of 10 people with HER2-amplified salivary cancer responded to trastuzumab emtansine."),
  measured("dxd", "In pooled early studies of HER2-expressing salivary cancers, 58.8% had a confirmed response to trastuzumab deruxtecan."),
  measured("lung", "In the pooled phase 1 analysis of trastuzumab deruxtecan by Takahashi and colleagues, 5 of 17 people (29.4%) developed adjudicated drug-related interstitial lung disease (3 grade 1, 1 grade 2 and 1 grade 3)."),
  measured("laro", "In the pooled salivary group with a confirmed fusion, 92% responded to larotrectinib."),
  measured("entre", "In the STARTRK-1 integrated analysis by Demetri and colleagues, 20 of 24 people (83.3%) with NTRK fusion-positive salivary secretory carcinoma responded to entrectinib on blinded independent central review."),
  practice("watch", s.indolent, "surveillance", "With slow lung-only spread and no symptoms or local recurrence, monitoring can be appropriate.",
    "In case of only lung metastases without local recurrence, a watch-and-wait strategy is recommended until complaints or rapid growth (local treatment of lung metastases could be considered in selected cases) [III, B]."),
  measured("len", "With lenvatinib, 15.6% of evaluable participants had a confirmed partial response."),
  measured("axi", "In the Ho study of axitinib, 9.1% had a confirmed partial response."),
  measured("kang", "In the randomised phase 2 study by Kang and colleagues (median follow-up 25.4 months), 6-month progression-free survival after recent progression of adenoid cystic carcinoma was 73.0% on axitinib versus 23.0% with observation.", "randomized-comparison"),
];
