import type { Defeater } from "@/lib/reasoning/argument";
import { idhgId } from "./cohorts";
import { SUBTYPES } from "./situations";

const checkedOn = "2026-12-12";
const quote = (label: string, pmid: string, text: string) =>
  ({ quote: { label, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`, text, checkedOn } });

function limit(id: string, claim: string, basis: Defeater["basis"], statement: string,
  kind: Defeater["kind"] = "undercutting"): Defeater {
  return { id: idhgId(id), kind, status: "residual", target: { claim: idhgId(claim) }, statement, basis };
}

const indigoEndpoints = quote("INDIGO endpoints", "37272516",
  "The primary end point was imaging-based progression-free survival according to blinded assessment by an independent review committee. The key secondary end point was the time to the next anticancer intervention.");
const indigoCrossover = quote("INDIGO crossover", "37272516",
  "Crossover to vorasidenib from placebo was permitted on confirmation of imaging-based disease progression.");
const bellDesign = quote("RTOG 9802 molecular analysis", "32706640",
  "Of the eligible patients successfully profiled for the WHO-defined molecular groups (n = 106/251), 26 (24%) were IDH-wild type, 43 (41%) were IDH-mutant/non-codeleted, and 37(35%) were IDH-mutant/codeleted.");

export const defeaters: Defeater[] = [
  ...SUBTYPES.flatMap(({ key }) => [
    limit(`indigo-pfs-no-survival-${key}`, `indigo-pfs-${key}`, indigoEndpoints,
      "Overall survival is not reported: neither INDIGO abstract shows that vorasidenib lengthens life."),
    limit(`indigo-ttni-no-survival-${key}`, `indigo-ttni-${key}`, indigoCrossover,
      "Overall survival is not reported, and people on placebo could switch to vorasidenib at progression, which will affect any later survival comparison."),
  ]),
  ...SUBTYPES.map(({ key }) => limit(`r9802-post-hoc-${key}`, `r9802-os-${key}`, bellDesign,
    "The result for this tumour type comes from a later analysis of the fewer than half of patients whose tumours could be profiled.", "undermining")),

  limit("e22033-no-survival-astrocytoma", "e22033-pfs-astrocytoma", quote("EORTC 22033 survival", "27686946",
    "Median overall survival has not been reached."),
  "Survival had not matured, so a longer time to progression has not been shown to mean a longer life."),
  limit("e22033-no-survival-oligodendroglioma", "e22033-pfs-oligodendroglioma", quote("EORTC 22033 survival", "27686946",
    "Further data maturation is needed for overall survival analyses and evaluation of the full predictive effects of different molecular subtypes for future individualised treatment choices."),
  "Survival had not matured, so neither treatment can be said to keep people alive as long as the other."),

  limit("catnon-interim-erratum", "catnon-adjuvant-os", quote("CATNON correction, PubMed ErratumFor reference", "29131794",
    "Lancet. 2017 Oct 7;390(10103):1645-1653. doi: 10.1016/S0140-6736(17)31442-3."),
  "The journal corrected the first CATNON interim report in 2017. The PubMed notice does not specify what changed. The 2021 analysis is a separate report."),
  limit("catnon-adjuvant-mixed-idh", "catnon-adjuvant-os", quote("CATNON and IDH status", "34000245",
    "Clinical benefit was dependent on IDH1 and IDH2 mutational status."),
  "The survival figures cover every tumour without the chromosome codeletion, including IDH wild type. The abstract gives no figure for IDH-mutant tumours alone."),
  limit("catnon-concurrent-mixed-idh", "catnon-concurrent-os", quote("CATNON and IDH status", "34000245",
    "The benefit of concurrent temozolomide chemotherapy and relevance of mutations in the IDH1 and IDH2 genes remain unclear."),
  "The result covers every tumour without the chromosome codeletion, and the abstract gives no figure for IDH-mutant tumours alone."),

  limit("pcv-codel-unplanned", "pcv-codeleted-os", quote("RTOG 9402 codeletion analysis", "23071247",
    "For the subset of patients with 1p/19q codeleted AO/AOA, PCV plus RT may be an especially effective treatment, although this observation was derived from an unplanned analysis."),
  "The benefit in codeleted tumours was not the question the trials were designed to answer.", "undermining"),
  limit("pcv-codel-no-idh", "pcv-codeleted-os", quote("EORTC 26951 molecular analysis", "23071237",
    "Retrospectively, the methylation status of the methyl-guanine methyl transferase gene promoter and the mutational status of the isocitrate dehydrogenase (IDH) gene were determined."),
  "IDH mutation was tested afterwards and did not decide who joined, so the codeleted groups are an approximation of today's oligodendroglioma."),

  limit("codel-small", "codel-tmz-alone-pfs", quote("CODEL initial design size", "32678879",
    "Thirty-six patients were randomized equally."),
  "Only thirty-six people took part, a third of them given temozolomide alone, and survival could not be compared.", "undermining"),
  limit("codel-not-pcv", "codel-tmz-alone-pfs", quote("CODEL redesign", "32678879",
    "The ongoing CODEL trial has been redesigned to compare RT + PCV versus RT + TMZ."),
  "Temozolomide alone was compared with radiotherapy, with or without temozolomide, and not with radiotherapy plus PCV."),
];
