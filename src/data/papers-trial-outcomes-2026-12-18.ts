import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const registry = (id: string) => ({ label: "ClinicalTrials.gov", url: `https://clinicaltrials.gov/study/${id}` });
function article(pmid: string, pmcid: string, doi: string, trial: string, id: string, studyRole: PaperInput["studyRole"]) {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  return {
    kind: "paper" as const, asOf, year: 2026, pmid, doi, studyRole, trials: [trial],
    reading: { version: "published" as const, source: "PubMed Central", accessed: asOf, pmcid, url },
    registrations: [{ registry: "ClinicalTrials.gov", id, url: registry(id).url,
      relation: studyRole === "primary-report" ? "primary-study" as const : "parent-trial" as const }],
    links: [{ label: "Full text", url }, { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` },
      { label: "Journal article", url: `https://doi.org/${doi}` }, registry(id)],
  };
}

export const trialsPool479: TrialInput[] = [
  {
    kind: "trial", id: "maple-pd", name: "MAPLE-PD", asOf, nct: "NCT03317886", phase: "3",
    setting: "Pancreatic ductal adenocarcinoma suitable for pancreatoduodenectomy, including borderline resectable tumours involving the portal vein",
    status: "negative", enrolled: 360, enrolledBasis: "randomised", sponsor: "Wakayama Medical University",
    enrolledNote: "The registry estimates 354 participants. The report counts 360 randomised patients.",
    tldr: "Starting pancreatic surgery at the artery did not improve survival compared with the conventional operation.",
    summary: "Surgeons at 24 centres in Japan compared two ways of starting the operation. The mesenteric approach starts at the superior mesenteric artery. The conventional approach starts by freeing the head of the pancreas. The registry lists the recruitment status as unknown.",
    result: "The hazard ratio for death with the mesenteric approach was 1.02 (95% confidence interval 0.76 to 1.37).",
    links: [registry("NCT03317886"), { label: "Trial report", url: "https://pubmed.ncbi.nlm.nih.gov/40772617/" }],
    cancers: ["pancreatic"], keyPapers: ["paper-maple-pd-surgery"],
  },
  {
    kind: "trial", id: "kohdiak", name: "KOHDIAK", asOf, nct: "NCT04552327", phase: "3",
    setting: "Mild or moderate actinic keratosis in adults", status: "positive",
    sponsor: "Infectopharm Arzneimittel GmbH", enrolled: 630, enrolledBasis: "randomised",
    enrolledNote: "The registry and abstract give 631 enrolled. The Results section counts 630 enrolled and randomised.",
    tldr: "More people had all their sun-damaged patches clear with potassium hydroxide than with diclofenac or placebo by the end of treatment.",
    summary: "The study compared potassium hydroxide solution, diclofenac gel and placebo in people with up to five patches. The end of treatment fell at different times across the groups. Clearance rates with the two active treatments were closer after six months.",
    result: "All baseline lesions cleared in 45.2% with potassium hydroxide, 23.8% with diclofenac and 22.9% with placebo.",
    terms: ["actinic-keratosis"], keyPapers: ["paper-kohdiak-lesion-clearance"],
    links: [registry("NCT04552327"), { label: "Trial report", url: "https://pubmed.ncbi.nlm.nih.gov/40996107/" }],
  },
];

export const papersPool479: PaperInput[] = [
  {
    ...article("40772617", "PMC12978713", "10.1097/SLA.0000000000006900", "maple-pd", "NCT03317886", "primary-report"),
    id: "paper-maple-pd-surgery", name: "MAPLE-PD compared two ways to start pancreatic cancer surgery",
    authors: "Hirono S, Kitahata Y, Motobayashi H, et al.", journal: "Annals of Surgery", paperType: "rct",
    cancers: ["pancreatic"], analysisTiming: { medianFollowUpMonths: 39.3 },
    studyDesign: { allocation: { method: "randomized", ratio: "1:1", sites: 24, country: "Japan", stratifiedBy: ["Resectability", "Neoadjuvant treatment", "Centre"] } },
    sampleFlow: [{ stage: "Randomised", n: 360 }, { stage: "Per protocol", n: 315, excluded: [{ reason: "Exclusions after randomisation", n: 45 }] }],
    endpoints: [{ name: "Overall survival", role: "primary", clockStart: "Surgery" }, { name: "Recurrence-free survival", role: "secondary", clockStart: "Surgery", components: ["Recurrence", "Death"] }],
    tldr: "People who had the artery-first operation did not live longer than those who had conventional surgery.",
    summary: "MAPLE-PD included patients with resectable disease and some whose tumours involved the portal vein. The researchers measured survival from surgery. They also measured changes in circulating tumour cell DNA during surgery in a smaller group.",
    findings: ["Median survival was 39.3 months with the mesenteric approach and 41.7 months with the conventional approach. There were 177 deaths among 360 patients.", "Median operating time was 419 minutes with the mesenteric approach and 379 minutes with the conventional approach."],
    whatItMeans: "The change in tumour DNA during surgery did not translate into a clear survival benefit.",
    caveats: ["All centres were experienced Japanese surgical units. The survival interval allows both benefit and harm.", "The Discussion reports different tumour DNA changes from the Results, and the abstract reports a different measure of spread. The separate appendix could not be retrieved.", "Several printed P values differ from two-sided Fisher tests using the table headings as denominators."],
  },
  {
    ...article("40996107", "PMC13206550", "10.1111/jdv.70069", "kohdiak", "NCT04552327", "primary-report"),
    id: "paper-kohdiak-lesion-clearance", name: "Clearance of actinic keratoses in KOHDIAK",
    authors: "Reinhold U, Leitz N, Dominicus R, et al.", journal: "Journal of the European Academy of Dermatology and Venereology", paperType: "rct",
    terms: ["actinic-keratosis"],
    studyDesign: { allocation: { method: "randomized", ratio: "1:1:1", sites: 20, country: "Germany", assignmentNote: "Double blind for potassium hydroxide versus placebo. Investigators were blinded for the diclofenac comparison." } },
    sampleFlow: [{ stage: "Randomised in Results", n: 630 }, { stage: "Safety analysis", n: 630 }, { stage: "Full analysis", n: 614 }],
    endpoints: [{ name: "Complete clearance", role: "primary", definition: "All lesions present at baseline cleared by the end of treatment for that patient." }],
    tldr: "Potassium hydroxide cleared all the treated patches in more people by the end of treatment. Clearance rates were closer to those with diclofenac at six months.",
    summary: "Participants used potassium hydroxide or placebo for up to three cycles, or diclofenac for 60 days. The trial measured clearance of actinic keratoses. It did not test whether treatment prevented skin cancer.",
    findings: ["All lesions cleared in 90 of 199 people using potassium hydroxide, 50 of 210 using diclofenac and 47 of 205 using placebo.", "No serious adverse reactions were reported in any group."],
    whatItMeans: "The timing of assessment matters when comparing how quickly the patches cleared.",
    caveats: ["The abstract says 631 enrolled. The Results section says 630 enrolled and randomised. The primary analysis included 614.", "Visit counts in the appendix use different rules for missing observations. The article does not give the margin for the non-inferiority comparison.", "Withdrawal percentages in the safety table count reactions. A person could have several reactions."],
  },
  {
    ...article("40997297", "PMC12824648", "10.1182/blood.2025028848", "polarix", "NCT03274492", "secondary-analysis"),
    id: "paper-polarix-patient-symptoms", name: "How patients and clinicians reported symptoms in POLARIX",
    authors: "Thompson C, Trněný M, Morschhauser F, et al.", journal: "Blood", paperType: "rct",
    cancers: ["dlbcl"], drugs: ["polatuzumab-vedotin", "vincristine"], analysisTiming: { medianFollowUpMonths: 28.2 },
    sampleFlow: [{ stage: "Randomised", n: 879 }, { stage: "Evaluable for patient-reported outcomes", n: 874 }],
    endpoints: ["Physical function", "Fatigue", "Lymphoma symptoms"].map(name => ({ name, role: "secondary", endpointType: "patient-reported", definedBy: "prespecified" } as const)),
    tldr: "People receiving either first treatment for diffuse large B-cell lymphoma reported improvement in symptoms. Patients reported symptoms more often than clinicians recorded them.",
    summary: "POLARIX compared two chemotherapy combinations, one containing polatuzumab vedotin and the other vincristine. This secondary analysis examined quality of life and compared questionnaire responses with adverse events recorded by clinicians.",
    findings: ["Among 874 people evaluable for patient-reported outcomes, 82.3% on Pola-R-CHP and 81.3% on R-CHOP reported meaningful improvement in lymphoma symptoms."],
    whatItMeans: "Questionnaires can reveal symptoms that a review of clinical records might miss.",
    caveats: ["The two reporting methods used different time windows and severity scales.", "Questionnaires stopped after progression, death or study withdrawal. More patients left follow-up in the R-CHOP arm. The paper gives no exact arm denominators for each improvement rate."],
  },
  {
    ...article("41052406", "PMC12905609", "10.1182/bloodadvances.2025016444", "quantum-first", "NCT02668653", "biomarker-substudy"),
    id: "paper-quantum-first-residual-disease", name: "Residual leukaemia after induction in QuANTUM-First",
    authors: "Levis MJ, Erba HP, Montesinos P, et al.", journal: "Blood Advances", paperType: "translational",
    cancers: ["aml"], drugs: ["quizartinib"],
    sampleFlow: [{ stage: "Entered induction", n: 539 }, { stage: "Composite complete remission", n: 368 }, { stage: "Residual disease samples available", n: 321, excluded: [{ reason: "Missing samples or technical limitations", n: 47 }] }],
    tldr: "Among people in remission after treatment for acute myeloid leukaemia, those who received quizartinib had less detectable leukaemia DNA on average.",
    summary: "This post hoc analysis examined people with newly diagnosed acute myeloid leukaemia carrying an internal tandem duplication in FLT3. Investigators measured residual disease in remission. The trial had specified remission with undetectable residual disease as a secondary endpoint.",
    findings: ["Among 258 people in complete remission with induction samples, the median best variant allele frequency was 0.0084% with quizartinib and 0.0246% with placebo.", "Of 27 paired samples with a detectable clone in either blood or marrow, 18 showed it in both."],
    whatItMeans: "The amount of leukaemia DNA left after induction was associated with survival. The study cannot tell us whether changing treatment based on that measurement helps.",
    caveats: ["Remission and available samples determined who entered the analysis. Later sampling was optional. The statistical tests did not account for multiple comparisons.", "The survival analyses by residual disease do not state the time origin or the exact number in each model. The relapse hazard ratios in the text lack intervals and tests. The insertion length analysis omits one patient whose length was unknown."],
  },
];
