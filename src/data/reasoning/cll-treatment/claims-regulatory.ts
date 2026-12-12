import type { ClaimInput } from "@/lib/reasoning/argument";
import { cll, first } from "./situations";

// Labels and appraisals quoted as the regulators print them, read on 2026-12-11. The US label, the EU authorisation and
// NICE differ for the fixed-duration combinations, so each is its own claim.
export const regulatoryClaims: ClaimInput[] = [
  {
    id: "cll-us-label-venetoclax-obinutuzumab", kind: "practice", situation: first,
    statement: "The US venetoclax label indicates venetoclax for adult chronic lymphocytic leukaemia or small lymphocytic lymphoma, and describes venetoclax with obinutuzumab in previously untreated disease from the CLL14 trial.",
    intervention: ["venetoclax", "obinutuzumab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "FDA, Venclexta label (DailyMed)", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b118a40d-6b56-cee3-10f6-ded821a97018", checkedOn: "2026-12-11", text: "VENCLEXTA is indicated for the treatment of adult patients with chronic lymphocytic leukemia (CLL) or small lymphocytic lymphoma (SLL)." } },
      { direction: "supports", inference: "regulatory", quote: { label: "FDA, Venclexta label (DailyMed)", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b118a40d-6b56-cee3-10f6-ded821a97018", checkedOn: "2026-12-11", text: "CLL14 (BO25323) was a randomized (1:1), multicenter, open-label, actively controlled trial (NCT02242942) that evaluated the efficacy and safety of VENCLEXTA in combination with obinutuzumab (VEN+G) versus obinutuzumab in combination with chlorambucil (GClb) for patients with previously untreated CLL with coexisting medical conditions (total Cumulative Illness Rating Scale [CIRS] score >6 or CLcr <70 mL/min)." } },
    ],
  },
  {
    id: "cll-eu-label-venetoclax-first-line", kind: "practice", situation: first,
    statement: "The EU authorisation allows venetoclax for previously untreated chronic lymphocytic leukaemia with obinutuzumab, with ibrutinib, or with acalabrutinib with or without obinutuzumab.",
    intervention: ["venetoclax"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "EMA, Venclyxto EPAR, therapeutic indication", url: "https://www.ema.europa.eu/en/medicines/human/EPAR/venclyxto", checkedOn: "2026-12-11", text: "Venclyxto is indicated for the treatment of adult patients with previously untreated chronic lymphocytic leukaemia (CLL): in combination with acalabrutinib with or without obinutuzumab in combination with obinutuzumab in combination with ibrutinib" } },
    ],
  },
  {
    id: "cll-nice-ta1119", kind: "practice", situation: first,
    statement: "NICE says venetoclax with obinutuzumab can be used for untreated chronic lymphocytic leukaemia in adults, within its marketing authorisation and only if the companies provide it on the commercial arrangements.",
    intervention: ["venetoclax", "obinutuzumab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "NICE TA1119, 1 Recommendation", url: "https://www.nice.org.uk/guidance/ta1119/chapter/1-Recommendations", checkedOn: "2026-12-11", text: "Venetoclax plus obinutuzumab can be used, within its marketing authorisation, as an option for untreated chronic lymphocytic leukaemia (CLL) in adults. It can only be used if the companies provide the technologies according to the commercial arrangements ." } },
    ],
  },
  {
    id: "cll-us-label-acalabrutinib", kind: "practice", situation: first,
    statement: "The US label indicates acalabrutinib for adult chronic lymphocytic leukaemia or small lymphocytic lymphoma, and describes acalabrutinib alone and with obinutuzumab in previously untreated disease from the ELEVATE-TN trial.",
    intervention: ["acalabrutinib"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "FDA, Calquence label (DailyMed)", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b1409184-3267-4d8c-8f17-4e01f69828b1", checkedOn: "2026-12-11", text: "CALQUENCE is indicated for the treatment of adult patients with chronic lymphocytic leukemia (CLL) or small lymphocytic lymphoma (SLL)." } },
      { direction: "supports", inference: "regulatory", quote: { label: "FDA, Calquence label (DailyMed)", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b1409184-3267-4d8c-8f17-4e01f69828b1", checkedOn: "2026-12-11", text: "The safety of CALQUENCE plus obinutuzumab (CALQUENCE+G), CALQUENCE monotherapy, and obinutuzumab plus chlorambucil (GClb) was evaluated in a randomized, multicenter, open-label, actively controlled trial in 526 patients with previously untreated CLL" } },
    ],
  },
  {
    id: "cll-eu-label-acalabrutinib", kind: "practice", situation: first,
    statement: "The EU authorisation allows acalabrutinib alone or with obinutuzumab for previously untreated chronic lymphocytic leukaemia.",
    intervention: ["acalabrutinib"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "EMA, Calquence EPAR, therapeutic indications", url: "https://www.ema.europa.eu/en/medicines/human/EPAR/calquence", checkedOn: "2026-12-11", text: "Calquence as monotherapy or in combination with obinutuzumab is indicated for the treatment of adult patients with previously untreated chronic lymphocytic leukaemia (CLL)." } },
    ],
  },
  {
    id: "cll-nice-ta689-monotherapy", kind: "practice", situation: first,
    statement: "NICE recommends acalabrutinib alone for untreated chronic lymphocytic leukaemia only with a 17p deletion or TP53 mutation, or when fludarabine with cyclophosphamide and rituximab, or bendamustine with rituximab, is unsuitable, and only on the commercial arrangement.",
    intervention: ["acalabrutinib"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "NICE TA689, 1 Recommendations", url: "https://www.nice.org.uk/guidance/ta689/chapter/1-Recommendations", checkedOn: "2026-12-11", text: "Acalabrutinib as monotherapy is recommended as an option for untreated chronic lymphocytic leukaemia (CLL) in adults, only if: there is a 17p deletion or TP53 mutation, or there is no 17p deletion or TP53 mutation, and fludarabine plus cyclophosphamide and rituximab (FCR), or bendamustine plus rituximab (BR) is unsuitable, and the company provides the drug according to the commercial arrangement ." } },
    ],
  },
  {
    id: "cll-nice-ta689-obinutuzumab", kind: "practice", situation: first,
    statement: "NICE made no recommendation on acalabrutinib with obinutuzumab in its appraisal of acalabrutinib alone, because the company did not submit data for the combination.",
    intervention: ["acalabrutinib", "obinutuzumab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "NICE TA689, 1 Recommendations (why the committee made them)", url: "https://www.nice.org.uk/guidance/ta689/chapter/1-Recommendations", checkedOn: "2026-12-11", text: "NICE has not made recommendations on the use of acalabrutinib with obinutuzumab because the company did not submit any data for this combination." } },
    ],
  },
  {
    id: "cll-us-label-zanubrutinib", kind: "practice", situation: cll,
    statement: "The US label indicates zanubrutinib for adult chronic lymphocytic leukaemia or small lymphocytic lymphoma.",
    intervention: ["zanubrutinib"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "FDA, Brukinsa label (DailyMed)", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=3e08fe23-d70e-424c-bc51-1222e320f902", checkedOn: "2026-12-11", text: "BRUKINSA is indicated for the treatment of adult patients with chronic lymphocytic leukemia (CLL) or small lymphocytic lymphoma (SLL)" } },
    ],
  },
  {
    id: "cll-eu-label-zanubrutinib", kind: "practice", situation: cll,
    statement: "The EU authorisation allows zanubrutinib alone for adult chronic lymphocytic leukaemia.",
    intervention: ["zanubrutinib"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "EMA, Brukinsa EPAR, therapeutic indication", url: "https://www.ema.europa.eu/en/medicines/human/EPAR/brukinsa", checkedOn: "2026-12-11", text: "Brukinsa as monotherapy is indicated for the treatment of adult patients with chronic lymphocytic leukemia (CLL)." } },
    ],
  },
  {
    id: "cll-nice-ta931", kind: "practice", situation: cll,
    statement: "NICE recommends zanubrutinib for untreated chronic lymphocytic leukaemia with a 17p deletion or TP53 mutation, or when fludarabine with cyclophosphamide and rituximab, or bendamustine with rituximab, is unsuitable, and for relapsed or refractory disease, only on the commercial arrangement.",
    intervention: ["zanubrutinib"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "NICE TA931, 1 Recommendations", url: "https://www.nice.org.uk/guidance/ta931/chapter/1-Recommendations", checkedOn: "2026-12-11", text: "Zanubrutinib is recommended as an option for treating chronic lymphocytic leukaemia (CLL) in adults. It is only recommended if the CLL is: untreated and there is a 17p deletion or tumour protein 53 (TP53) mutation or there is no 17p deletion or TP53 mutation, and fludarabine plus cyclophosphamide and rituximab (FCR), or bendamustine plus rituximab (BR) is unsuitable, or relapsed or refractory. Zanubrutinib is recommended only if the company provides it according to the commercial arrangement ." } },
    ],
  },
  {
    id: "cll-us-label-ibrutinib", kind: "practice", situation: first,
    statement: "The US ibrutinib label states its indication for chronic lymphocytic leukaemia or small lymphocytic lymphoma, and for the form with 17p deletion, without naming a combination with venetoclax.",
    intervention: ["ibrutinib"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "FDA, Imbruvica label (DailyMed)", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=0dfd0279-ff17-4ea9-89be-9803c71bab44", checkedOn: "2026-12-11", text: "IMBRUVICA is indicated for the treatment of adult patients with chronic lymphocytic leukemia (CLL)/small lymphocytic lymphoma (SLL)." } },
      { direction: "supports", inference: "regulatory", quote: { label: "FDA, Imbruvica label (DailyMed)", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=0dfd0279-ff17-4ea9-89be-9803c71bab44", checkedOn: "2026-12-11", text: "IMBRUVICA is indicated for the treatment of adult patients with chronic lymphocytic leukemia (CLL)/small lymphocytic lymphoma (SLL) with 17p deletion." } },
    ],
  },
  {
    id: "cll-eu-label-ibrutinib-venetoclax", kind: "practice", situation: first,
    statement: "The EU authorisation allows ibrutinib alone or with rituximab, obinutuzumab or venetoclax for previously untreated chronic lymphocytic leukaemia.",
    intervention: ["ibrutinib", "venetoclax"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "EMA, Imbruvica EPAR, therapeutic indication", url: "https://www.ema.europa.eu/en/medicines/human/EPAR/imbruvica", checkedOn: "2026-12-11", text: "Imbruvica as a single agent or in combination with rituximab or obinutuzumab or venetoclax is indicated for the treatment of adult patients with previously untreated chronic lymphocytic leukaemia (CLL) (see section 5.1)." } },
    ],
  },
  {
    id: "cll-nice-ta891", kind: "practice", situation: first,
    statement: "NICE recommends ibrutinib with venetoclax for untreated chronic lymphocytic leukaemia in adults, within its marketing authorisation and only if the companies provide both drugs on the commercial arrangements.",
    intervention: ["ibrutinib", "venetoclax"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "NICE TA891, 1 Recommendations", url: "https://www.nice.org.uk/guidance/ta891/chapter/1-Recommendations", checkedOn: "2026-12-11", text: "Ibrutinib plus venetoclax is recommended, within its marketing authorisation, as an option for untreated chronic lymphocytic leukaemia (CLL) in adults. This is only if the companies provide both drugs according to the commercial arrangements ." } },
    ],
  },
];
