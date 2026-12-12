import type { ClaimInput } from "@/lib/reasoning/argument";
import * as s from "./situations";

// Keep authorisation and local access separate from the trial comparisons.
export const regulatoryClaims: ClaimInput[] = [
  {
    id: "sclc-us-label-durvalumab", kind: "practice", situation: s.consolidation, intervention: ["durvalumab"],
    statement: "The US indication requires limited-stage disease without progression after concurrent platinum-based chemotherapy and radiotherapy in adults.",
    evidence: [{ direction: "supports", inference: "regulatory",
      quote: { label: "FDA, Imfinzi label (DailyMed)", checkedOn: "2026-12-11", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8baba4ea-2855-42fa-9bd9-5a7548d4cec3",
        text: "IMFINZI, as a single agent, is indicated for the treatment of adult patients with limited-stage small cell lung cancer (LS-SCLC) whose disease has not progressed following concurrent platinum-based chemotherapy and radiation therapy (cCRT)." } }],
  },
  {
    id: "sclc-us-label-tarlatamab", kind: "practice", situation: { ...s.relapsed, cancer: "extensive-stage-sclc" }, intervention: ["tarlatamab"],
    statement: "The US indication covers adults with extensive-stage disease progressing on or after platinum chemotherapy.",
    evidence: [{ direction: "supports", inference: "regulatory",
      quote: { label: "FDA, Imdelltra label (DailyMed)", checkedOn: "2026-12-11", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=1e7b6163-5d83-42ea-82c9-cf7620cdc782",
        text: "IMDELLTRA is indicated for the treatment of adult patients with extensive stage small cell lung cancer (ES-SCLC) with disease progression on or after platinum-based chemotherapy." } }],
  },
  {
    id: "sclc-us-label-maintenance", kind: "practice", situation: s.maintenance, intervention: ["lurbinectedin", "atezolizumab"],
    statement: "The US label retains maintenance with atezolizumab for adults with extensive-stage disease without progression after induction with atezolizumab, carboplatin and etoposide.",
    evidence: [{ direction: "supports", inference: "regulatory",
      quote: { label: "FDA, Zepzelca label (DailyMed)", checkedOn: "2026-12-11", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=632bb50c-3bcb-4c85-9056-fc33410550ae",
        text: "ZEPZELCA, in combination with atezolizumab or atezolizumab and hyaluronidase-tqjs, is indicated for the maintenance treatment of adult patients with extensive-stage small cell lung cancer (ES-SCLC) whose disease has not progressed after first-line induction therapy with atezolizumab or atezolizumab and hyaluronidase-tqjs, carboplatin and etoposide." } }],
  },
  {
    id: "sclc-us-relapse-withdrawn", kind: "practice", situation: s.relapsed, intervention: ["lurbinectedin"],
    statement: "The FDA withdrew the accelerated approval of single-agent lurbinectedin for metastatic small-cell lung cancer progressing on or after platinum chemotherapy.",
    evidence: [{ direction: "supports", inference: "regulatory",
      quote: { label: "FDA, withdrawn cancer accelerated approvals, Zepzelca", checkedOn: "2026-12-11", url: "https://www.fda.gov/drugs/cancer-approvals/withdrawn-cancer-accelerated-approvals",
        text: "Zepzelca (lurbinectedin) Treatment of adult patients with metastatic small cell lung cancer (SCLC) with disease progression on or after prior platinum-based chemotherapy. 6/15/2020 9/30/2026" } }],
  },
  {
    id: "sclc-eu-label-durvalumab", kind: "practice", situation: s.consolidation, intervention: ["durvalumab"],
    statement: "The EMA overview includes limited-stage disease without progression following platinum-based chemoradiotherapy.",
    evidence: [{ direction: "supports", inference: "regulatory",
      quote: { label: "EMA, Imfinzi EPAR, overview", checkedOn: "2026-12-11", url: "https://www.ema.europa.eu/en/medicines/human/EPAR/imfinzi",
        text: "affects one lung, tissues between the lungs and nearby lymph nodes (limited-stage SCLC) and has not worsened after platinum-based chemoradiation therapy (therapy that combines chemotherapy with radiation therapy)." } }],
  },
  {
    id: "sclc-eu-label-tarlatamab", kind: "practice", situation: { ...s.relapsed, cancer: "extensive-stage-sclc" }, intervention: ["tarlatamab"],
    statement: "The EU indication covers adults needing systemic treatment for extensive-stage disease after progression on or after first-line platinum chemotherapy.",
    evidence: [{ direction: "supports", inference: "regulatory",
      quote: { label: "EMA, Imdylltra EPAR, therapeutic indication", checkedOn: "2026-12-11", url: "https://www.ema.europa.eu/en/medicines/human/EPAR/imdylltra",
        text: "Imdylltra is indicated as monotherapy for the treatment of adult patients with extensive-stage small cell lung cancer (ES-SCLC), who require systemic therapy following disease progression on or after first-line treatment with platinum-based chemotherapy." } }],
  },
  {
    id: "sclc-eu-label-maintenance", kind: "practice", situation: s.maintenance, intervention: ["lurbinectedin", "atezolizumab"],
    statement: "EU labelling covers maintenance with atezolizumab in adults without progression after first-line atezolizumab, carboplatin and etoposide for extensive-stage disease.",
    evidence: [{ direction: "supports", inference: "regulatory",
      quote: { label: "EMA, Zepzelca EPAR, therapeutic indication", checkedOn: "2026-12-11", url: "https://www.ema.europa.eu/en/medicines/human/EPAR/zepzelca",
        text: "Zepzelca, in combination with atezolizumab, is indicated for the maintenance treatment of adult patients with extensive-stage small cell lung cancer (ES-SCLC) whose disease has not progressed after first-line induction therapy with atezolizumab, carboplatin and etoposide." } }],
  },
  {
    id: "sclc-nice-ta1099", kind: "practice", situation: s.consolidation, intervention: ["durvalumab"],
    statement: "NICE allows durvalumab under the commercial arrangement for adults with limited-stage disease without progression after platinum-based chemoradiotherapy.",
    evidence: [{ direction: "supports", inference: "guideline",
      quote: { label: "NICE TA1099, recommendations", checkedOn: "2026-12-11", url: "https://www.nice.org.uk/guidance/ta1099/chapter/1-Recommendations",
        text: "Durvalumab can be used, within its marketing authorisation, as an option to treat limited-stage small-cell lung cancer that has not progressed after platinum-based chemoradiotherapy in adults. Durvalumab can only be used if the company provides it according to the commercial arrangement ." } }],
  },
  {
    id: "sclc-nice-ta1091", kind: "practice", situation: { ...s.later, cancer: "extensive-stage-sclc" }, intervention: ["tarlatamab"],
    statement: "NICE advises against starting tarlatamab for extensive-stage disease progressing after at least two lines including platinum chemotherapy.",
    evidence: [{ direction: "supports", inference: "guideline",
      quote: { label: "NICE TA1091, recommendations", checkedOn: "2026-12-11", url: "https://www.nice.org.uk/guidance/ta1091/chapter/1-Recommendations",
        text: "Tarlatamab should not be used to treat extensive-stage small-cell lung cancer in adults whose cancer has progressed after 2 or more lines of treatment, including platinum-based chemotherapy." } }],
  },
];
