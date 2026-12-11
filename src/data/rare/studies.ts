/** The open studies shown on each rare-disease page: which, and one plain line. Registry facts are in studies.json. */
type Line = { disease: "tuberous-sclerosis-complex" | "cloves-syndrome"; kind: "Medicine" | "Support" | "Registry or research"; line: string };
const T = "tuberous-sclerosis-complex" as const, C = "cloves-syndrome" as const;

export const STUDY_LINES: Record<string, Line> = {
  NCT05104983: { disease: T, kind: "Medicine", line: "STOP2B: can sirolimus in babies prevent or delay epilepsy? Compared with placebo." },
  NCT04987463: { disease: T, kind: "Medicine", line: "ViRap: rapamycin (sirolimus) or vigabatrin to prevent symptoms in babies." },
  NCT05534672: { disease: T, kind: "Medicine", line: "RaRE-TS: rapamycin (sirolimus) for seizures that other medicines have not stopped." },
  NCT07680322: { disease: T, kind: "Medicine", line: "RESTOR-1: AV078, a medicine designed to block only part of the mTOR signal, for seizures." },
  NCT07287202: { disease: T, kind: "Medicine", line: "First safety study of SVG103 (paxalisib) in TSC and a related brain condition." },
  NCT06392009: { disease: T, kind: "Medicine", line: "Astroscape: radiprodil for seizures and behaviour." },
  NCT07403266: { disease: T, kind: "Medicine", line: "A cannabis extract for hard-to-treat seizures, compared with placebo." },
  NCT02962414: { disease: T, kind: "Medicine", line: "Long-term safety of everolimus in people from an earlier seizure trial." },
  NCT06105736: { disease: T, kind: "Support", line: "Regulating Together: a group programme for children and teenagers on managing emotions." },
  NCT06879665: { disease: T, kind: "Support", line: "TANDem-2: testing a wellbeing programme for carers." },
  NCT03836300: { disease: T, kind: "Support", line: "PIXI: early support for babies with genetic conditions and their parents." },
  NCT05676099: { disease: T, kind: "Registry or research", line: "The TSC Alliance's long-running database and sample store." },
  NCT06160310: { disease: T, kind: "Registry or research", line: "A pregnancy registry for people with TSC or LAM." },
  NCT00001975: { disease: T, kind: "Registry or research", line: "US National Institutes of Health study of TSC skin growths." },
  NCT00001465: { disease: T, kind: "Registry or research", line: "US National Institutes of Health study of LAM, the lung condition." },
  NCT06065852: { disease: T, kind: "Registry or research", line: "RaDaR: the UK registry of rare kidney diseases." },
  NCT06997588: { disease: C, kind: "Medicine", line: "EPIK-P4: alpelisib for PIK3CA-related overgrowth." },
  NCT06789913: { disease: C, kind: "Medicine", line: "ReInspire: zovegalisib, aimed at the altered protein." },
  NCT07285005: { disease: C, kind: "Medicine", line: "S-KY: KP-001 compared with placebo, including people with CLOVES." },
  NCT06975618: { disease: C, kind: "Medicine", line: "CYH33 (risovalisib) for overgrowth and vessel malformations." },
  NCT07978932: { disease: C, kind: "Medicine", line: "CYH33 (risovalisib) in children aged 2 to 11." },
  NCT05983159: { disease: C, kind: "Medicine", line: "TARGET-VM: a medicine matched to the gene change." },
  NCT05948943: { disease: C, kind: "Medicine", line: "Alpelisib for lymphatic malformations with a PIK3CA change." },
  NCT04085653: { disease: C, kind: "Medicine", line: "Novartis managed access: alpelisib outside a trial, where rules allow." },
  NCT00001403: { disease: C, kind: "Registry or research", line: "US National Institutes of Health study of Proteus syndrome and related overgrowth." },
  NCT02399527: { disease: C, kind: "Registry or research", line: "Registry of lymphatic anomalies, run from Boston." },
  NCT05731141: { disease: C, kind: "Registry or research", line: "Following lymphatic anomalies over time." },
  NCT03001180: { disease: C, kind: "Registry or research", line: "Looking for blood markers in vascular anomalies." },
};
