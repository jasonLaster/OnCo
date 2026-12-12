import type { ClaimInput } from "@/lib/reasoning/argument";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import { fit, fitFlt3Itd, relapsedFlt3, relapsedNpm1, unfitIdh1 } from "./situations";

const on = "2026-12-11";
const randomizedPubmed = " AND randomized controlled trial[pt]";
const amlTerms = '("acute myeloid leukemia"[tiab] OR "acute myeloid leukaemia"[tiab] OR AML[tiab])';
function pubmed(terms: string, found: number, reading: string, suffix = randomizedPubmed) {
  const query = terms + suffix;
  return { registry: "pubmed" as const, on, query, found, reading, url: "https://pubmed.ncbi.nlm.nih.gov/?term=" + encodeURIComponent(query) };
}
function registry(params: Record<string, string>, found: number, reading: string, ongoingTrials?: string[]) {
  const paramsString = new URLSearchParams({
    "query.cond": "acute myeloid leukemia", ...params, "filter.advanced": "AREA[DesignAllocation]RANDOMIZED",
    countTotal: "true", pageSize: "100",
  }).toString();
  return {
    registry: "clinicaltrials.gov" as const, on, query: decodeURIComponent(paramsString.replaceAll("+", " ")),
    url: "https://clinicaltrials.gov/api/v2/studies?" + paramsString, found, reading, ongoingTrials,
  };
}

const inductionChemotherapy: InterventionItem = { kind: "strategy", id: "induction-chemotherapy" };

export const absenceClaims: ClaimInput[] = [
  {
    id: "aml-no-gilteritinib-vs-revumenib", kind: "absence", situation: { ...relapsedFlt3, ...relapsedNpm1 },
    intervention: ["gilteritinib"], comparator: ["revumenib"],
    statement: "These searches found no randomised comparison of gilteritinib with revumenib in relapsed or refractory AML carrying both FLT3 and NPM1 mutations.",
    searches: [
      registry({ "query.intr": "gilteritinib AND revumenib" }, 0, "No randomised AML study listing both drugs as interventions."),
      pubmed("(gilteritinib[tiab] AND revumenib[tiab]) AND " + amlTerms, 0, "No randomised trial report indexed with both drugs in the title or abstract."),
    ],
  },
  {
    id: "aml-no-phase-iii-venetoclax-azacitidine-vs-induction", kind: "absence", situation: fit,
    intervention: ["venetoclax", "azacitidine"], comparator: [inductionChemotherapy], premises: ["aml-paradigm-efs"],
    statement: "These searches found no published phase III randomised comparison of azacitidine with venetoclax against intensive induction chemotherapy in adults fit for induction. The one published randomised comparison, PARADIGM, is a phase II trial whose primary endpoint was event-free survival and which excluded FLT3 mutations, so it does not settle the question for FLT3-mutated disease.",
    searches: [
      pubmed('(venetoclax[tiab] AND azacitidine[tiab]) AND (intensive[tiab] OR "7+3"[tiab] OR "7 + 3"[tiab] OR induction[tiab]) AND ' + amlTerms, 12,
        "Read by title and, for the unclear ones, abstract. PARADIGM (42685316) is the one record that randomises azacitidine with venetoclax against induction chemotherapy in people eligible for it. The others are the VIALE-A reports, a phase III trial of decitabine and venetoclax with or without all-trans retinoic acid in people ineligible for induction (DECIDER-2), a trial of 28 against 14 days of venetoclax (OPTI-AML), magrolimab and cusatuzumab add-on trials, a phase III trial of azacitidine against fludarabine with cytarabine, a Japanese study and a long-term follow-up of an earlier phase study."),
      registry({ "query.intr": "venetoclax AND azacitidine AND (cytarabine OR daunorubicin OR idarubicin)" }, 44,
        "The records include PARADIGM (NCT04801797, active, not recruiting) and a set of randomised comparisons of venetoclax-based treatment against intensive induction that are recruiting or not yet recruiting, listed here as ongoing. A trial of venetoclax with decitabine against induction chemotherapy in younger adults (NCT05177731) has an unknown status. A trial of liposomal daunorubicin-cytarabine against azacitidine with venetoclax (NCT06770257) was withdrawn.",
        ["NCT05904106", "NCT05939180", "NCT07132684", "NCT06810791", "NCT05554393", "NCT07664839"]),
    ],
  },
  {
    id: "aml-no-midostaurin-vs-quizartinib", kind: "absence", situation: fitFlt3Itd,
    intervention: ["midostaurin", "cytarabine-7-3"], comparator: ["quizartinib", "cytarabine-7-3"],
    statement: "These searches found no randomised comparison of midostaurin against quizartinib, each given with induction chemotherapy, in newly diagnosed FLT3-mutated AML. Each drug was tested against placebo in its own trial.",
    searches: [
      pubmed("(midostaurin[tiab] AND quizartinib[tiab]) AND " + amlTerms, 1,
        "The one record is the protocol of Q-HAM, a trial in relapsed or refractory FLT3-ITD disease in which every patient receives quizartinib with high-dose cytarabine and mitoxantrone and efficacy is compared with historical controls. It does not assign patients between midostaurin and quizartinib."),
      pubmed("(midostaurin[tiab] AND quizartinib[tiab]) AND " + amlTerms, 15,
        "The records are reviews, network meta-analyses and indirect comparisons, the Q-HAM protocol, a randomised trial of midostaurin with low-dose cytarabine and venetoclax in older adults, and a 2026 cohort of overall survival in people started on quizartinib or on midostaurin with chemotherapy. The cohort is not randomised, none of the titled records randomises one drug against the other, and one record has no title in PubMed and was not read.",
        " AND (randomized[tiab] OR randomised[tiab])"),
      registry({ "query.intr": "midostaurin AND quizartinib" }, 3,
        "One record, the BIG-2 umbrella trial of the French acute leukaemia intergroup (NCT07948122, phase III, not yet recruiting), lists a quizartinib arm and a midostaurin arm, each adding the drug to induction chemotherapy in FLT3-ITD disease; the registry text read here does not say that patients are randomised between them. One is a trial of gilteritinib with azacitidine and venetoclax against standard care (NCT07425808). One is a withdrawn trial of quizartinib against physician's choice (NCT04676243).",
        ["NCT07948122"]),
    ],
  },
  {
    id: "aml-no-ivosidenib-azacitidine-vs-venetoclax-azacitidine", kind: "absence", situation: unfitIdh1,
    intervention: ["ivosidenib", "azacitidine"], comparator: ["venetoclax", "azacitidine"],
    statement: "These searches found no published randomised comparison of ivosidenib with azacitidine against venetoclax with azacitidine in IDH1-mutated AML. AGILE and VIALE-A each used placebo with azacitidine as the control, so the two regimens are compared only across separate trials.",
    searches: [
      pubmed("(ivosidenib[tiab] AND venetoclax[tiab]) AND " + amlTerms, 0, "No record."),
      pubmed("(ivosidenib[tiab] AND venetoclax[tiab]) AND " + amlTerms, 5,
        "The records are an indirect treatment comparison, two reviews, a systematic review of antifungal prophylaxis and a commentary on drug approvals. None reports assigning patients between ivosidenib and venetoclax.",
        " AND (randomized[tiab] OR randomised[tiab])"),
      registry({ "query.intr": "ivosidenib AND venetoclax" }, 7,
        "Two records bear on the question and neither has reported. I-DATA (NCT05401097, phase II, recruiting) randomises the order in which IDH inhibitor with azacitidine and venetoclax with azacitidine are given, in IDH-mutated disease ineligible for intensive therapy. NCT07075016 (phase III, recruiting) randomises ivosidenib with azacitidine to venetoclax or placebo, so it tests adding venetoclax, not choosing between the two.",
        ["NCT05401097", "NCT07075016"]),
    ],
  },
];
