import type { ClaimInput } from "@/lib/reasoning/argument";
import { edpMitotane, surveillance } from "./bindings";
import { accId } from "./cohorts";
import * as s from "./situations";

export const checkedOn = "2026-12-12";

const fields = "NCTId,BriefTitle,InterventionName,ArmGroupLabel,DesignAllocation,StudyType,Phase,OverallStatus";
type Search = NonNullable<ClaimInput["searches"]>[number];

function registry(condition: string, interventions: string, found: number, reading: string, ongoingTrials?: string[]): Search {
  const query = `query.cond=${condition}&query.intr=${interventions}`;
  return {
    registry: "clinicaltrials.gov", on: checkedOn, query, found, reading, ...(ongoingTrials && { ongoingTrials }),
    url: "https://clinicaltrials.gov/api/v2/studies?" + query.replaceAll(" ", "+") + "&countTotal=true&pageSize=1000&fields=" + encodeURIComponent(fields),
  };
}

function pubmed(query: string, found: number, reading: string): Search {
  return { registry: "pubmed", on: checkedOn, query, found, reading, url: "https://pubmed.ncbi.nlm.nih.gov/?term=" + encodeURIComponent(query) };
}

export const highRiskGap: ClaimInput = {
  id: accId("no-high-risk-adjuvant-rct"), kind: "absence", situation: s.highKi67,
  intervention: ["mitotane"], comparator: [surveillance],
  statement: "The dated searches found no randomised comparison of mitotane with no extra treatment after surgery when the risk of return is high. The published randomised trial of mitotane after surgery, ADIUVO, studied people at low to intermediate risk.",
  searches: [
    pubmed("(adrenocortical carcinoma[Title/Abstract]) AND mitotane AND adjuvant AND randomized controlled trial[Publication Type]", 1,
      "The one record is ADIUVO, in people at low to intermediate risk."),
    registry("adrenocortical carcinoma", "mitotane", 20,
      "Among the randomised records, the two in high-risk resected disease add or compare chemotherapy. Neither assigns mitotane against no treatment alone.",
      ["NCT03583710"]),
  ],
};

export const mitotaneAloneGap: ClaimInput = {
  id: accId("no-mitotane-alone-comparison"), kind: "absence", situation: s.advanced,
  intervention: ["mitotane"], comparator: edpMitotane,
  statement: "The dated searches found no randomised comparison of mitotane on its own with EDP-mitotane for advanced disease.",
  searches: [
    pubmed("(adrenocortical carcinoma[Title/Abstract]) AND mitotane AND (monotherapy OR alone) AND randomized controlled trial[Publication Type]", 1,
      "The one record is ADIUVO, a trial after surgery and not in advanced disease."),
    registry("adrenocortical carcinoma", "mitotane", 20, "No randomised record compares mitotane on its own with EDP-mitotane."),
  ],
};

export const salvageGap: ClaimInput = {
  id: accId("no-salvage-comparison"), kind: "absence", situation: s.treated,
  intervention: ["cabozantinib"], comparator: ["pembrolizumab"],
  statement: "The dated searches found no published randomised trial of cabozantinib, pembrolizumab, nivolumab, avelumab or gemcitabine for adrenocortical carcinoma, so these later treatments have not been compared with each other. A trial of cabozantinib with and without an immune drug is open.",
  searches: [
    pubmed("(adrenocortical carcinoma[Title/Abstract]) AND (cabozantinib OR pembrolizumab OR nivolumab OR avelumab OR gemcitabine) AND randomized controlled trial[Publication Type]", 0,
      "No record was returned."),
    registry("adrenocortical carcinoma", "cabozantinib OR pembrolizumab OR nivolumab OR avelumab OR gemcitabine", 19,
      "Among the randomised records, one is recruiting for cabozantinib with or without cemiplimab. None has published a comparison of these treatments.",
      ["NCT06900595"]),
  ],
};
