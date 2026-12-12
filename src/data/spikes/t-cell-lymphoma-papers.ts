import type { PaperInput, TrialInput } from "@/lib/schema";
import type { Spike } from "./index";

// Abstracts checked against PubMed, trial identities against ClinicalTrials.gov v2.
// Use the published analysis populations, not projected registry enrolment.
const asOf = "2026-12-12";
const ptcl = "peripheral-t-cell-lymphoma";
const ctcl = "cutaneous-t-cell-lymphoma";
const mf = "mycosis-fungoides";
const ss = "sezary-syndrome";
const skinAlcl = "primary-cutaneous-anaplastic-large-cell-lymphoma";
const chop = ["cyclophosphamide", "doxorubicin", "vincristine", "prednisone"];
const registry = (nct: string) => ({ label: "ClinicalTrials.gov " + nct, url: "https://clinicaltrials.gov/study/" + nct });
const jco = "Journal of Clinical Oncology";

type Report = Pick<PaperInput, "id" | "name" | "journal" | "year" | "authors" | "participants" | "cancers" | "drugs"
  | "tldr" | "summary" | "whatItMeans" | "caveats"> & { pmid: string; doi: string };
type Study = Pick<TrialInput, "enrolledBasis" | "enrolledNote" | "id" | "name" | "sponsor" | "setting" | "result"> & { nct: string; phase: "2" | "3"; japan?: string };

// These primary reports describe one study each. The randomised studies here all missed their primary endpoint.
function study({ nct, phase, japan, ...trial }: Study, paper: Report): [TrialInput, PaperInput] {
  const links = [
    registry(nct), ...(japan ? [registry(japan)] : []),
    { label: paper.journal, url: "https://doi.org/" + paper.doi },
    { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + paper.pmid + "/" },
  ];
  return [
    { ...trial, kind: "trial", asOf, nct, phase, status: phase === "3" ? "negative" : "completed",
      allocation: phase === "3" ? { method: "randomized", designType: "parallel" } : { method: "non-randomized", designType: "single-arm" },
      enrolled: paper.participants, yearReported: paper.year, tldr: paper.tldr, summary: paper.summary,
      drugs: paper.drugs, cancers: paper.cancers, keyPapers: [paper.id], links },
    { ...paper, kind: "paper", asOf, paperType: phase === "3" ? "rct" : "nonrandomized-trial",
      studyRole: "primary-report", trials: [trial.id], links },
  ];
}

const followUp: PaperInput[] = [
  {
    id: "paper-echelon-2-five-year-2022", kind: "paper", asOf, name: "ECHELON-2 at five years in CD30-positive peripheral T-cell lymphoma",
    journal: "Annals of Oncology", year: 2022, pmid: "34921960", doi: "10.1016/j.annonc.2021.12.002",
    authors: "Horwitz S, O'Connor OA, Pro B, et al.", participants: 452, paperType: "rct", studyRole: "updated-analysis",
    cancers: [ptcl], drugs: ["brentuximab-vedotin", ...chop], trials: ["echelon-2"],
    tldr: "More people were alive at five years when brentuximab vedotin replaced vincristine in the first treatment.",
    summary: "In this exploratory update, estimated five-year overall survival was 70.1% with brentuximab vedotin plus CHP and 61.0% with CHOP. The hazard ratio for death was 0.72 (95% confidence interval 0.53 to 0.99).",
    whatItMeans: "The difference persisted on follow-up of the original trial.",
    caveats: ["The estimates combine several types of CD30-positive peripheral T-cell lymphoma."],
    links: [registry("NCT01777152"), { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/34921960/" },
      { label: "Annals of Oncology", url: "https://doi.org/10.1016/j.annonc.2021.12.002" }],
  },
  // The accession indexed by PubMed resolves to a phase 1/2 acute leukaemia study.
  // Keep AATT at publication level with its verified European registration.
  {
    id: "paper-aatt-long-term-2024", kind: "paper", asOf, name: "AATT long-term follow-up of donor versus own stem cells in peripheral T-cell lymphoma",
    journal: jco, year: 2024, pmid: "39270145", doi: "10.1200/JCO.24.00554",
    authors: "Tournilhac O, Altmann B, Friedrichs B, et al.", paperType: "rct", studyRole: "updated-analysis",
    cancers: [ptcl], technologies: ["allogeneic-hsct", "autologous-stem-cell-transplant"],
    tldr: "A donor transplant did not show a survival advantage over using the person's own stem cells after initial treatment.",
    summary: "In this phase 3 trial in younger adults, seven-year survival was 55% in the group assigned donor cells and 61% in the group assigned their own cells. Among people who received a transplant, death without relapse was more frequent with donor cells (31% versus 3%).",
    whatItMeans: "Fewer relapses among donor transplant recipients came with more deaths from other causes.",
    caveats: ["The transplant recipients are a subset of those randomised.", "The ClinicalTrials.gov identifier indexed with this paper describes another study. The European register identifies AATT."],
    links: [{ label: "EudraCT 2007-001052-39", url: "https://www.clinicaltrialsregister.eu/ctr-search/trial/2007-001052-39/results" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/39270145/" }, { label: jco, url: "https://doi.org/10.1200/JCO.24.00554" }],
  },
];

const spike: Spike = {
  cancerId: ptcl, patch: {},
  entities: [
    ...followUp,
    ...study({
      id: "ro-chop", name: "Ro-CHOP", phase: "3", nct: "NCT01796002", sponsor: "The Lymphoma Academic Research Organisation",
      setting: "Romidepsin with CHOP versus CHOP for untreated peripheral T-cell lymphoma",
      result: "Median time without progression was 12.0 versus 10.2 months (P = 0.096). Severe side effects were more frequent with romidepsin.",
    }, {
      id: "paper-ro-chop-2022", name: "Romidepsin added to CHOP in untreated peripheral T-cell lymphoma",
      journal: jco, year: 2022, pmid: "34843406", doi: "10.1200/JCO.21.01815", authors: "Bachy E, Camus V, Thieblemont C, et al.",
      participants: 421, cancers: [ptcl], drugs: ["romidepsin", ...chop],
      tldr: "Adding romidepsin led to more severe side effects without a clear delay in the lymphoma getting worse.",
      summary: "Median progression-free survival was 12.0 months with romidepsin plus CHOP and 10.2 months with CHOP alone. Severe falls in platelet counts occurred in 50% and 10%, respectively.",
      whatItMeans: "The trial did not establish a benefit from adding romidepsin to first treatment.",
      caveats: ["The trial tested the combination in untreated disease."],
    }),
    ...study({
      id: "act-2", name: "ACT-2", phase: "3", nct: "NCT00725231", sponsor: "University of Göttingen",
      enrolledBasis: "randomised", enrolledNote: "The registry estimated 274 participants. The published comparison included 116.",
      setting: "Alemtuzumab with CHOP versus CHOP in peripheral T-cell lymphoma at ages 61 to 80",
      result: "Three-year event-free survival was 27% versus 24%. Severe infections occurred in 40% versus 21%.",
    }, {
      id: "paper-act-2-2021", name: "Alemtuzumab added to CHOP in older adults with peripheral T-cell lymphoma",
      journal: "Leukemia", year: 2021, pmid: "32382083", doi: "10.1038/s41375-020-0838-5", authors: "Wulf GG, Altmann B, Ziepert M, et al.",
      participants: 116, cancers: [ptcl], drugs: ["alemtuzumab", ...chop],
      tldr: "Adding alemtuzumab caused more severe infections and did not help people live longer.",
      summary: "In people aged 61 to 80, three-year overall survival was 37% with alemtuzumab plus CHOP and 56% with CHOP alone. The difference was uncertain. Four people died of infection with the combination and one with CHOP alone.",
      whatItMeans: "The higher response rate came with more harm.", caveats: ["The dose of alemtuzumab changed during the study."],
    }),
    ...study({
      id: "nlg-t-01", name: "NLG-T-01", phase: "2", nct: "NCT00791947", sponsor: "University of Aarhus",
      setting: "Initial treatment followed by an autologous transplant in responders with peripheral T-cell lymphoma",
      result: "Five-year overall survival was 51%. Of 166 enrolled, 115 received a transplant.",
    }, {
      id: "paper-nlg-t-01-2012", name: "NLG-T-01 initial treatment and autologous transplant in peripheral T-cell lymphoma",
      journal: jco, year: 2012, pmid: "22851556", doi: "10.1200/JCO.2011.40.2719", authors: "d'Amore F, Relander T, Lauritzsen GF, et al.",
      participants: 166, cancers: [ptcl], drugs: [...chop, "etoposide"],
      tldr: "About half were alive at five years in a study that offered a transplant to people whose lymphoma responded.",
      summary: "Of 166 people enrolled, 160 had confirmed disease. People aged 60 or younger received CHOEP and older people received it without etoposide. Only 115 went on to high-dose treatment and a transplant using their own stem cells.",
      whatItMeans: "There was no group to show what the transplant added.", caveats: ["Ages 18 to 67. ALK-positive anaplastic large cell lymphoma was excluded."],
    }),
    ...study({
      id: "lumiere", name: "LUMIERE", phase: "3", nct: "NCT01482962", sponsor: "Millennium Pharmaceuticals, Inc.",
      setting: "Alisertib versus a single drug chosen by the investigator in previously treated peripheral T-cell lymphoma",
      result: "Response rates were 33% versus 45%. The study stopped enrolment early because superiority was unlikely.",
    }, {
      id: "paper-lumiere-2019", name: "Alisertib versus investigator's choice in relapsed or refractory peripheral T-cell lymphoma",
      journal: jco, year: 2019, pmid: "30707661", doi: "10.1200/JCO.18.00899", authors: "O'Connor OA, Özcan M, Jacobsen ED, et al.",
      participants: 271, cancers: [ptcl], drugs: ["alisertib", "pralatrexate", "gemcitabine", "romidepsin"],
      tldr: "Alisertib did not outperform the doctor's choice of one of three other drugs.",
      summary: "Response rates were 33% with alisertib and 45% with pralatrexate, gemcitabine or romidepsin. Median progression-free survival was 115 and 104 days, respectively.",
      whatItMeans: "The trial found no clear advantage for alisertib.", caveats: ["Enrolment stopped early."],
    }),
    ...study({
      id: "oracle-tfhl", name: "ORACLE", phase: "3", nct: "NCT03593018", japan: "NCT03703375", sponsor: "The Lymphoma Academic Research Organisation",
      setting: "Oral azacitidine versus investigator's choice in relapsed or refractory follicular helper T-cell lymphoma",
      result: "Median progression-free survival was 5.6 versus 2.8 months. The trial missed its prespecified primary endpoint.",
    }, {
      id: "paper-oracle-tfhl-2024", name: "Oral azacitidine in relapsed or refractory follicular helper T-cell lymphoma",
      journal: "The Lancet Haematology", year: 2024, pmid: "38796193", doi: "10.1016/S2352-3026(24)00102-9", authors: "Dupuis J, Bachy E, Morschhauser F, et al.",
      participants: 86, cancers: [ptcl, "angioimmunoblastic-t-cell-lymphoma"], drugs: ["azacitidine", "gemcitabine", "bendamustine", "romidepsin"],
      tldr: "The apparent delay in progression with oral azacitidine fell short of the trial's planned test.",
      summary: "Median progression-free survival was 5.6 months with oral azacitidine and 2.8 months with gemcitabine, bendamustine or romidepsin. The hazard ratio was 0.63 (95% confidence interval 0.38 to 1.07).",
      whatItMeans: "The interval includes no difference.", caveats: ["Investigators knew the treatment when assessing progression."],
    }),
    ...study({
      id: "propel-pralatrexate", name: "PROPEL (pralatrexate)", phase: "2", nct: "NCT00364923", sponsor: "Acrotech Biopharma Inc.",
      setting: "Pralatrexate for relapsed or refractory peripheral T-cell lymphoma", result: "32 of 109 evaluable people responded (29%).",
    }, {
      id: "paper-propel-pralatrexate-2011", name: "PROPEL study of pralatrexate in previously treated peripheral T-cell lymphoma",
      journal: jco, year: 2011, pmid: "21245435", doi: "10.1200/JCO.2010.29.9024", authors: "O'Connor OA, Pro B, Pinter-Brown L, et al.",
      participants: 115, cancers: [ptcl], drugs: ["pralatrexate"],
      tldr: "Just under a third of people assessed responded to pralatrexate.",
      summary: "Of 115 people enrolled, 111 received pralatrexate and 109 could be assessed. Of these, 32 responded, including 12 complete responses.",
      whatItMeans: "Responses lasted a median of 10.1 months among those who responded.", caveats: ["There was no comparison group."],
    }),
    ...study({
      id: "romidepsin-ptcl", name: "Romidepsin phase 2 in peripheral T-cell lymphoma", phase: "2", nct: "NCT00426764", sponsor: "Celgene",
      setting: "Romidepsin alone after earlier systemic treatment for peripheral T-cell lymphoma", result: "33 of 130 people with confirmed disease responded (25%).",
    }, {
      id: "paper-romidepsin-ptcl-2012", name: "Pivotal study of romidepsin alone in relapsed or refractory peripheral T-cell lymphoma",
      journal: jco, year: 2012, pmid: "22271479", doi: "10.1200/JCO.2011.37.4223", authors: "Coiffier B, Pro B, Prince HM, et al.",
      participants: 131, cancers: [ptcl], drugs: ["romidepsin"],
      tldr: "A quarter of people with confirmed lymphoma responded in this early study of romidepsin alone.",
      summary: "Of 131 enrolled, 130 had confirmed disease. Of those, 33 responded and 19 had a complete or unconfirmed complete response.",
      whatItMeans: "This study describes responses to romidepsin after earlier treatment failed.", caveats: ["There was no comparison group."],
    }),
    ...study({
      id: "belief", name: "BELIEF", phase: "2", nct: "NCT00865969", sponsor: "Spectrum Pharmaceuticals, Inc",
      setting: "Belinostat for relapsed or refractory peripheral T-cell lymphoma", result: "31 of 120 evaluable people responded (25.8%).",
    }, {
      id: "paper-belief-2015", name: "BELIEF study of belinostat in relapsed or refractory peripheral T-cell lymphoma",
      journal: jco, year: 2015, pmid: "26101246", doi: "10.1200/JCO.2014.59.2782", authors: "O'Connor OA, Horwitz S, Masszi T, et al.",
      participants: 129, cancers: [ptcl], drugs: ["belinostat"],
      tldr: "About a quarter of those assessed responded to belinostat.",
      summary: "Of 129 people enrolled, 120 could be assessed. There were 13 complete responses and 18 partial responses.",
      whatItMeans: "Responses lasted a median of 13.6 months in those who responded.", caveats: ["There was no comparison group."],
    }),
    ...study({
      id: "vorinostat-ctcl", name: "Vorinostat phase 2b in cutaneous T-cell lymphoma", phase: "2", nct: "NCT00091559", sponsor: "Merck Sharp & Dohme LLC",
      setting: "Vorinostat in mycosis fungoides or Sézary syndrome after at least two systemic treatments", result: "The overall response rate was 29.7%.",
    }, {
      id: "paper-vorinostat-ctcl-2007", name: "Vorinostat in persistent, progressive or refractory cutaneous T-cell lymphoma",
      journal: jco, year: 2007, pmid: "17577020", doi: "10.1200/JCO.2006.10.2434", authors: "Olsen EA, Kim YH, Kuzel TM, et al.",
      participants: 74, cancers: [ctcl, mf, ss], drugs: ["vorinostat"],
      tldr: "Skin disease responded in about three in ten people who took vorinostat after earlier treatment.",
      summary: "In 74 people with stage IB to IVA mycosis fungoides or Sézary syndrome, the response rate was 29.7%. All had received at least two systemic treatments, including bexarotene unless they could not tolerate it.",
      whatItMeans: "The study measured skin response without a comparison group.", caveats: ["Nine people stopped because of side effects."],
    }),
  ],
  supplements: [
    { id: "paper-horwitz-lancet", cancers: [ptcl], trials: ["echelon-2"], drugs: ["brentuximab-vedotin", ...chop] },
    { id: "echelon-2", keyPapers: ["paper-horwitz-lancet", "paper-echelon-2-five-year-2022"] },
    { id: "paper-alcanza-brentuximab-vedotin-lancet-2017", cancers: [mf, skinAlcl], drugs: ["methotrexate", "bexarotene"] },
    { id: "alcanza", cancers: [mf, skinAlcl], keyPapers: ["paper-alcanza-brentuximab-vedotin-lancet-2017"] },
    { id: "paper-mavoric-mogamulizumab-lancet-oncol-2018", cancers: [mf, ss] },
    { id: "mavoric", cancers: [mf, ss], keyPapers: ["paper-mavoric-mogamulizumab-lancet-oncol-2018"] },
    { id: ptcl, trials: ["ro-chop", "act-2", "nlg-t-01", "lumiere", "oracle-tfhl", "propel-pralatrexate", "romidepsin-ptcl", "belief"],
      keyPapers: ["paper-echelon-2-five-year-2022", "paper-aatt-long-term-2024"] },
    { id: ctcl, trials: ["vorinostat-ctcl"], keyPapers: ["paper-vorinostat-ctcl-2007"] },
  ],
};

export default spike;
