import type { ClaimInput } from "@/lib/reasoning/argument";
import { bindings } from "./bindings";
import { salvageGap, stageTwoGap, surveillanceGap } from "./claims-absence";
import { tgctId } from "./cohorts";
import * as s from "./situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Notes = Record<string, string>;

const shared = "Both results describe the same patients, so together they count once.";

function claim(kind: NonNullable<ClaimInput["kind"]>, inference: Line["inference"], id: string, statement: string,
  applicability: Notes = {}, companions: [id: string, applicability?: Notes][] = []): ClaimInput {
  const result = tgctId(id);
  const binding = bindings.find(b => b.result === result);
  if (!binding) throw new Error("Missing testicular germ cell tumour binding for " + result);
  const { intervention, comparator, endpoint, population } = binding;
  const evidence: Line[] = [{ result, direction: "supports", inference, applicability }];
  for (const [companion, notes] of companions) {
    evidence.push({ result: tgctId(companion), direction: "supports", inference, applicability: notes ?? {}, overlapNote: shared });
  }
  const regimen = "regimen" in binding ? binding.regimen as string : undefined;
  return { id: result, kind, situation: population, intervention, comparator, ...(regimen && { regimen }), outcome: { endpoint }, statement, evidence };
}

const effect = (id: string, statement: string, notes?: Notes, companions?: [string, Notes?][]) =>
  claim("effect", "randomized-comparison", id, statement, notes, companions);
const safety = (id: string, statement: string) => claim("safety", "rate-description", id, statement);
const single = (id: string, statement: string) => claim("rate", "single-arm", id, statement);
const series = (id: string, statement: string) => claim("rate", "observational-rate", id, statement);

const pubmed = (pmid: string) => `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`;
const quoted = (label: string, pmid: string, text: string): Line =>
  ({ quote: { label, url: pubmed(pmid), text, checkedOn: "2026-12-12" }, direction: "supports", inference: "rate-description" });

/** A benchmark: how long people with this risk group lived in the pooled modern series, and how long free of progression. */
function benchmark(key: string, statement: string): ClaimInput {
  return claim("prognosis", "observational-rate", `${key}-os`, statement, {},
    [[`${key}-pfs`, { endpoint: "This line reports progression-free survival, a separate figure from survival." }]]);
}

export const claims: ClaimInput[] = [
  effect("te19-rfr-hr", "For stage I seminoma, one dose of carboplatin was non-inferior to radiotherapy for relapse: at five years 94.7% and 96.0% of people were relapse-free.",
    {}, [["te19-rfr-5y"]]),
  effect("te19-contralateral-hr", "In MRC TE19 (EORTC 30982) for stage I seminoma (573 carboplatin versus 904 radiotherapy), fewer contralateral germ cell tumours occurred after single-dose carboplatin than after radiotherapy (2 versus 15 events; hazard ratio 0.22, 95% CI 0.05 to 0.95, P = 0.03)."),
  {
    id: tgctId("te19-wellbeing"), kind: "safety", situation: s.stageOneSeminoma, intervention: ["carboplatin"],
    comparator: [{ kind: "radiotherapy", id: "para-aortic-radiotherapy" }],
    statement: "People given carboplatin were less lethargic and less likely to take time off work than people given radiotherapy.",
    evidence: [quoted("MRC TE19 first report", "16039331", "Patients given carboplatin were less lethargic and less likely to take time off work than those given radiotherapy.")],
  },

  series("surv-seminoma-relapse", "In the pooled retrospective series by Kollmannsberger and colleagues (1,344 stage I seminoma patients on active surveillance), 13% (173 patients) relapsed."),
  series("surv-nsgct-relapse", "In the pooled retrospective series by Kollmannsberger and colleagues (1,139 stage I non-seminoma patients on active surveillance), 19% (221 patients) relapsed."),
  series("surv-dss-5y", "Across stage I seminoma and non-seminoma managed by active surveillance, five-year disease-specific survival was 99.7%."),

  single("111-recurrence-2y", "In the single-arm trial by Cullen and colleagues at 49 months median follow-up after one cycle of BEP for high-risk stage I non-seminoma, the 2-year malignant recurrence rate was 1.3% (95% CI 0.3 to 3.7)."),
  safety("111-febrile-neutropenia", "In the single-arm trial by Cullen and colleagues for high-risk stage I non-seminoma, grade 3 or 4 febrile neutropenia occurred in 6.8% (16 of 233) after 1 cycle of BEP."),

  single("sems-rfs-2y", "In SEMS (Daneshmand and colleagues) at 33 months median follow-up after primary retroperitoneal lymph node dissection for early metastatic seminoma, 2-year recurrence-free survival was 81% (12 recurrences, 22%)."),
  safety("sems-short-complications", "In SEMS (Daneshmand and colleagues), short-term surgical complications occurred in 7% (4 patients) after primary retroperitoneal lymph node dissection."),
  single("sakk-pfs-3y", "With one dose of carboplatin then involved-node radiotherapy for stage IIA or IIB seminoma, three-year progression-free survival was 93.7%."),
  safety("sakk-neutropenia", "In the phase 2 trial by Papachristofilou and colleagues (116 patients with stage IIA or IIB seminoma given carboplatin then involved-node radiotherapy), grade 3 or 4 neutropenia occurred in 5 of 116 patients (4%)."),

  effect("dewit-pfs-2y", "In the EORTC/MRC trial by de Wit and colleagues (812 patients with good-prognosis germ cell cancer), 2-year progression-free survival was 90.4% with 3 cycles of BEP versus 89.4% with 4 cycles (difference -1.0%, 80% CI -3.8% to 1.8%)."),
  {
    id: tgctId("dewit-quality-of-life"), kind: "safety", situation: s.good, intervention: ["bleomycin", "etoposide", "cisplatin"],
    comparator: ["bleomycin", "etoposide", "cisplatin"], regimen: "3-cycles-vs-4-cycles",
    statement: "Quality of life was maintained better with three cycles of BEP than with four.",
    evidence: [quoted("EORTC and MRC BEP cycles trial", "11250991", "Quality of life was maintained better in patients receiving three cycles; no differences were detected between 3 and 5 days of treatment.")],
  },
  effect("culine-efs-4y", "In GETUG T93BP (Culine and colleagues) at 53 months median follow-up in good-risk metastatic non-seminoma, 4-year event-free survival was 91% with 3 cycles of BEP versus 86% with 4 cycles of EP (P = 0.135)."),
  effect("culine-os", "In GETUG T93BP (Culine and colleagues) for good-risk metastatic non-seminoma, 4-year overall survival did not differ significantly between 3 cycles of BEP and 4 cycles of EP (5 versus 12 deaths, P = 0.096)."),
  {
    id: tgctId("bleomycin-lung"), kind: "safety", situation: s.tgct, intervention: ["bleomycin"],
    statement: "In a series of 835 patients given bleomycin for germ cell tumours, 6.8% had lung toxicity and eight died of it. Risk was higher with poorer kidney function, age over 40, stage IV disease and a total dose above 300,000 IU.",
    evidence: [
      quoted("Royal Marsden series, patients", "12488299", "From our prospectively collected testicular cancer research database, we reviewed 835 patients treated at the Royal Marsden NHS Trust (Sutton, UK) with bleomycin-containing regimens for germ-cell tumours between January 1982 and December 1999, to identify those with BPT."),
      quoted("Royal Marsden series, rate", "12488299", "Fifty-seven (6.8%) patients had BPT, ranging from X-ray/CT (computed tomography) changes to dyspnoea. There were eight deaths (1% of patients treated) directly attributed to BPT."),
      quoted("Royal Marsden series, risk factors", "12488299", "On multivariate analysis, the factors independently predicting for increased risk of BPT were GFR <80 ml/min [hazard ratio (HR) 3.3], age >40 years (HR 2.3), stage IV disease at presentation (HR 2.6) and cumulative dose of bleomycin >300,000 IU (HR 3.5)."),
    ],
  },

  effect("getug13-pfs-5y-hr", "In poor-prognosis non-seminoma with slowly falling markers, dose-dense chemotherapy delayed progression: five-year progression-free survival was 58.9% against 46.7% with BEP.",
    {}, [["getug13-pfs-5y"]]),
  effect("getug13-os-hr", "Five-year survival was 70.9% with dose-dense chemotherapy and 61.3% with BEP, a difference that could be chance.",
    { imprecise: "The confidence interval includes no difference." }, [["getug13-os-5y"]]),
  effect("getug13-salvage-hdct", "High-dose chemotherapy with stem cell support was later needed in 8% after dose-dense chemotherapy and 17% after BEP."),
  safety("getug13-neurotoxicity", "Grade 3 or 4 nerve toxicity occurred in 7% with dose-dense chemotherapy and 1% with BEP."),

  benchmark("igcccg-ns-good", "In a pooled modern series, five-year survival for good-prognosis metastatic non-seminoma was 96%, and 90% were free of progression."),
  benchmark("igcccg-ns-int", "In the IGCCCG Update Consortium series by Gillessen and colleagues (9,728 men with metastatic non-seminoma), 5-year overall survival for intermediate-prognosis disease was 89% (CI 88% to 91%) and 5-year progression-free survival was 78% (CI 76% to 80%)."),
  benchmark("igcccg-ns-poor", "In the IGCCCG Update Consortium series by Gillessen and colleagues (9,728 men with metastatic non-seminoma), 5-year overall survival for poor-prognosis disease was 67% (95% CI 65% to 69%) and 5-year progression-free survival was 54% (95% CI 52% to 56%)."),
  benchmark("igcccg-sem-good", "For good-prognosis metastatic seminoma in the pooled modern series, five-year survival was 95%, and 89% were free of progression."),
  benchmark("igcccg-sem-int", "In the IGCCCG Update Consortium series by Beyer and colleagues (2,451 men with metastatic seminoma), 5-year overall survival for intermediate-prognosis disease was 88% (95% CI 80% to 93%) and 5-year progression-free survival was 79% (95% CI 70% to 85%)."),

  single("tip-cr", "Second-line paclitaxel, ifosfamide and cisplatin cleared all signs of cancer in 32 of 46 selected patients."),
  single("tip-pfs-2y", "Two-year progression-free survival in that selected group was 65%."),

  surveillanceGap,
  stageTwoGap,
  salvageGap,
];
