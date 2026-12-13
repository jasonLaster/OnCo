import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms } from "./bindings";
import { sg } from "./cohorts";
import * as s from "./situations";

const reason = (id: string, summary: string) => ({ claim: sg(id), summary });
const chemo = reason("chemo", "Ask about radiation alone. The trial adding cisplatin has closed to recruitment and has no results posted on its registry.");
const axi = reason("axi", "In a small study without a control group, a few tumours shrank enough to count as confirmed responses. Ask about high blood pressure, mouth pain and fatigue.");

export const decisions: DecisionModelInput[] = [{
  id: "salivary-gland-decision", title: "Salivary gland carcinoma by site, pathology and tumour tests",
  situation: { cancer: s.cancer },
  options: [
    {
      id: sg("surgery"), label: "Surgery to remove the cancer completely",
      appliesTo: s.resectable, intervention: arms.surgery,
      argumentsFor: [
        reason("resection", "For a parotid tumour, ask how much of the gland the surgeon needs to remove to leave a clear edge."),
        reason("nerve", "During parotidectomy, the surgeon aims to preserve the facial nerve if the cancer leaves it clear."),
        reason("submandibular", "For a tumour in the gland under the jaw, discuss removal of the submandibular gland and nearby lymph nodes."),
      ],
    },
    {
      id: sg("port"), label: "Radiotherapy after surgery for high-risk disease",
      appliesTo: s.high, intervention: arms.port, uncertainties: [sg("rtog")],
      argumentsFor: [reason("port", "Ask about radiation to the area where the tumour was removed if it was high grade, locally advanced, reached the cut edge or grew along nerves."),
        reason("nodes", "If cancer reached nearby lymph nodes, ask which parts of the neck need radiation."),
        reason("local", "A Dutch study found better local control with radiation in locally advanced tumours. The groups differed before treatment, so the size of the benefit is uncertain."), chemo],
    },
    {
      id: sg("close"), label: "Weigh radiotherapy for a close margin or intermediate grade alone",
      appliesTo: s.close, intervention: arms.port, uncertainties: [sg("rtog")],
      argumentsFor: [reason("close", "A close margin means cancer was near the cut edge. Ask how much extra protection radiation might offer in your case."), chemo],
    },
    {
      id: sg("acc-port"), label: "Radiotherapy after surgery for adenoid cystic carcinoma",
      appliesTo: s.resectedAcc, intervention: arms.port, uncertainties: [sg("rtog")],
      argumentsFor: [reason("acc-port", "Discuss radiation even if the surgeon removed the tumour with clear margins."), chemo],
    },
    {
      id: sg("testing"), label: "Review the pathology and molecular tests",
      appliesTo: s.nonAcc, intervention: arms.testing,
      argumentsFor: [reason("profile", "Ask which changes a broader tumour test could find and whether any would open a trial."),
        reason("markers", "For metastatic duct cancer or adenocarcinoma of unspecified type, check both androgen receptor and HER2 results."),
        reason("fusion", "For suspected secretory carcinoma, ask for a test that can confirm an NTRK gene fusion.")],
    },
    {
      id: sg("cab"), label: "Combined androgen blockade with leuprorelin and bicalutamide",
      appliesTo: s.ar, intervention: arms.cab,
      argumentsFor: [reason("cab", "Some tumours shrank on this combination. Most participants had duct cancer. A separate randomised study used triptorelin with bicalutamide and did not show an advantage over chemotherapy.")],
    },
    {
      id: sg("enza"), label: "Enzalutamide alone has limited evidence",
      appliesTo: s.ar, intervention: arms.enza,
      argumentsFor: [reason("enza", "Few responses were confirmed and the trial missed its goal. Ask how this differs from combined androgen blockade.")],
    },
    {
      id: sg("doc"), label: "Trastuzumab with docetaxel for HER2-positive duct cancer",
      appliesTo: s.her2, intervention: arms.doc,
      argumentsFor: [reason("doc", "Tumours often shrank in a study without a control group. Ask about the risk of fever with a low white cell count.")],
    },
    {
      id: sg("tdm"), label: "Trastuzumab emtansine (T-DM1) for gene amplification",
      appliesTo: s.amplified, intervention: arms.tdm,
      argumentsFor: [reason("tdm", "A small study across cancer types reported responses in the salivary group. Ask how prior treatment and trial access affect this choice.")],
    },
    {
      id: sg("dxd"), label: "Trastuzumab deruxtecan (T-DXd) after prior treatment",
      appliesTo: s.deruxtecan, intervention: arms.dxd,
      argumentsFor: [reason("dxd", "The salivary group came from early studies. Most participants had already received treatment targeting HER2. Check the exact staining score and alternatives with your team.")],
      argumentsAgainst: [reason("lung", "This drug can cause serious lung inflammation. Discuss how to report new cough or breathlessness immediately.")],
    },
    {
      id: sg("laro"), label: "Larotrectinib for an NTRK fusion",
      appliesTo: s.fusion, intervention: arms.laro,
      argumentsFor: [reason("laro", "Responses occurred across several types of salivary cancer. Everyone in this analysis had the same fusion.")],
    },
    {
      id: sg("entre"), label: "Entrectinib for fusion-positive secretory carcinoma",
      appliesTo: s.secretory, intervention: arms.entre,
      argumentsFor: [reason("entre", "Independent reviewers saw responses in 20 of 24 people with secretory carcinoma who had never received a TRK inhibitor. The study cannot compare the drugs directly.")],
    },
    {
      id: sg("watch"), label: "Active surveillance for slow lung-only spread",
      appliesTo: s.indolent, intervention: arms.surveillance,
      argumentsFor: [reason("watch", "Agree on a scan schedule and what changes would prompt treatment. New symptoms or faster growth warrant another discussion.")],
    },
    {
      id: sg("len"), label: "Lenvatinib for progressive adenoid cystic carcinoma",
      appliesTo: s.active, intervention: arms.len,
      argumentsFor: [reason("len", "Some tumours shrank. Many people stopped because of side effects. Ask about blood pressure checks, mouth pain and dose changes.")],
    },
    {
      id: sg("axi"), label: "Axitinib for progressing or symptomatic disease",
      appliesTo: s.active, intervention: arms.axi, argumentsFor: [axi],
    },
    {
      id: sg("comparison"), label: "Axitinib compared with observation after recent progression",
      appliesTo: s.progressive, intervention: arms.axi,
      argumentsFor: [reason("kang", "In the randomised trial, more people on axitinib were free of progression at the study checkpoint. Everyone had recent growth, so this cannot settle when to treat slow, stable lung deposits.")],
    },
  ],
}];
