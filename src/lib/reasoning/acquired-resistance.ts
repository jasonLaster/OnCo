import { DRUG_CLASSES, lineInClass, type PriorLine } from "./intervention";
import { DIMENSIONS, cancerAncestors, type Dimension, type Situation } from "./situation";

/**
 * ACQUIRED RESISTANCE AFTER A KINASE INHIBITOR: WHAT TO TEST BEFORE THE NEXT LINE.
 *
 * A cancer driven by EGFR or ALK in the lung, or by KIT in a gastrointestinal stromal tumour, that grows while on an
 * inhibitor of that kinase has acquired resistance, and the mechanism decides what can work next: a second mutation in
 * the kinase itself, or a bypass such as MET amplification. The decision models are written on the driver found at
 * diagnosis, and none of them reads the mechanism of resistance (except `gistResistance`, for GIST). So a board that
 * sees progression on one of these inhibitors says, on every option and whatever its eligibility, that the tumour
 * should be re-tested before the next treatment is chosen. It changes no verdict, ranking or pending test.
 *
 * Only a stated progression counts (`PriorLine.outcome` "progressed"): a course stopped for side effects, completed,
 * or of unknown outcome is not resistance. Each rule is kept to its cancer, since one drug can serve two (imatinib
 * also inhibits BCR-ABL, and resistance in chronic myeloid leukaemia is a different test). The bases quote the papers'
 * abstracts as PubMed gives them, read on 2026-12-12.
 *
 * A drug can serve two drivers in one cancer too: crizotinib and lorlatinib are also given for ROS1 fusions, and
 * crizotinib for MET exon 14 skipping. So each lung rule is silent when the stated driver rules its gene out
 * (`notThisGene`): an ALK note is not raised for a ROS1 or MET-driven tumour, nor an EGFR note for an ALK-driven one.
 */

export type ResistanceGene = "EGFR" | "ALK" | "KIT";

type ResistanceRule = {
  gene: ResistanceGene;
  /** `DRUG_CLASSES` key: a progressed line naming a drug of this class, or the class itself. */
  drugClass: string;
  /** What the class is, in words. */
  className: string;
  /** Cancers (with their descendants) the rule applies to. */
  cancers: readonly string[];
  /** The dimension the caveat is filed under. */
  dimension: Dimension;
  /** A stated value of `dimension` that records the re-test as done: the caveat is then not raised. */
  answeredBy?: Dimension;
  /** A stated value that rules the gene out as the driver: no caveat. */
  notThisGene?: { dimension: Dimension; values: readonly string[] };
  /**
   * Drugs against the gene that the `DRUG_CLASSES` entry does not list, each with what it is in words: a progressed line
   * naming one counts as the class does.
   */
  otherDrugs?: Readonly<Record<string, string>>;
  /** What to test for, after "Re-test" and before the reason. */
  test: (drugs: readonly string[]) => string;
  basis: string;
};

/** Every stated driver of lung cancer other than the gene's own: each rules that gene out as the driver. */
const driversOtherThan = (own: (v: string) => boolean): readonly string[] => DIMENSIONS.driverAlteration.filter(v => !own(v));

const FRAME = "A caveat changes no verdict and no ranking; the options are written on the driver found at diagnosis, not on the mechanism of resistance.";

export const ACQUIRED_RESISTANCE_RULES: readonly ResistanceRule[] = [
  {
    gene: "EGFR", drugClass: "egfr-tki", className: "an EGFR tyrosine kinase inhibitor", cancers: ["lung-cancer", "nsclc"], dimension: "driverAlteration",
    notThisGene: { dimension: "driverAlteration", values: driversOtherThan(v => v.startsWith("egfr-")) },
    otherDrugs: { lazertinib: "an EGFR tyrosine kinase inhibitor", dacomitinib: "an EGFR tyrosine kinase inhibitor", amivantamab: "a bispecific antibody against EGFR and MET" },
    test: () => "by re-biopsy of a progressing site or by plasma ctDNA sequencing, for secondary EGFR mutations and other acquired resistance mechanisms such as MET amplification",
    basis: "In FLAURA, next-generation sequencing of plasma ctDNA at progression on first-line osimertinib found no T790M-mediated resistance, and the \"most frequent resistance mechanisms are MET amplification (n = 17; 16%) and EGFR C797S mutations (n = 7; 6%)\" (Chmielecki and colleagues, Nature Communications 2023, PMID 36849494). " + FRAME,
  },
  {
    gene: "ALK", drugClass: "alk-tki", className: "an ALK tyrosine kinase inhibitor", cancers: ["lung-cancer", "nsclc"], dimension: "driverAlteration",
    notThisGene: { dimension: "driverAlteration", values: driversOtherThan(v => v === "alk-rearranged") },
    test: () => "by re-biopsy and genotyping, or plasma ctDNA sequencing, for secondary ALK resistance mutations and other acquired resistance mechanisms",
    basis: "In 103 repeat biopsies at progression on ALK inhibitors, \"each ALK inhibitor is associated with a distinct spectrum of ALK resistance mutations\", and the authors write that \"These findings highlight the importance of repeat biopsies and genotyping following disease progression on targeted therapies, particularly second-generation ALK inhibitors\" (Gainor and colleagues, Cancer Discovery 2016, PMID 27432227). \"In patients who have failed 1 or more second-generation ALK TKIs, lorlatinib shows greater efficacy in patients with ALK mutations compared with patients without ALK mutations\" (Shaw and colleagues, Journal of Clinical Oncology 2019, PMID 30892989). " + FRAME,
  },
  {
    gene: "KIT", drugClass: "kit-tki", className: "a KIT tyrosine kinase inhibitor", cancers: ["gist"], dimension: "gistResistance", answeredBy: "gistResistance",
    notThisGene: { dimension: "gistGenotype", values: ["pdgfra-d842v", "kit-pdgfra-wild-type"] },
    test: drugs => "by plasma ctDNA or tissue sequencing, for secondary KIT resistance mutations"
      + (drugs.includes("imatinib") ? "; after imatinib they were found in the ATP-binding pocket (exons 13 and 14) or the activation loop (exons 17 and 18), and the next inhibitor's effect differed between the two" : ""),
    basis: "In INTRIGUE (ripretinib against sunitinib after imatinib), \"Imatinib-resistant mutations were found in the KIT ATP-binding pocket (exons 13/14) and activation loop (exons 17/18)\"; in this exploratory analysis, patients with only KIT exon 11 + 13/14 mutations had longer progression-free survival with sunitinib (median 15.0 versus 4.0 months) and those with only KIT exon 11 + 17/18 mutations with ripretinib (median 14.2 versus 1.5 months) (Heinrich and colleagues, Nature Medicine 2024, PMID 38182785). " + FRAME,
  },
];

export type AcquiredResistanceFinding = {
  gene: ResistanceGene;
  drugClass: string;
  /** The drugs the disease progressed on, or the class when a line names only the class. */
  drugs: string[];
  dimension: Dimension;
  values: readonly string[];
  detail: string;
  basis: string;
};

const stated = (s: Situation, d: Dimension) => s[d] as readonly string[] | undefined;
const drugName = (d: string) => d.replace(/-/g, " ");

/**
 * The acquired-resistance prompts for a patient: one per gene whose inhibitor the disease progressed on, in a cancer
 * that gene's rule covers. Empty without prior lines, and for a stated re-test result or a driver that rules the gene
 * out.
 */
export function acquiredResistanceFindings(
  patient: Situation, priorLines: readonly PriorLine[] | undefined, cancerParents?: ReadonlyMap<string, string>,
): AcquiredResistanceFinding[] {
  if (!priorLines?.length) return [];
  const cancers = [patient.cancer, ...cancerAncestors(patient.cancer, cancerParents)];
  const out: AcquiredResistanceFinding[] = [];
  for (const r of ACQUIRED_RESISTANCE_RULES) {
    if (!r.cancers.some(c => cancers.includes(c))) continue;
    if (r.answeredBy && stated(patient, r.answeredBy)?.length) continue;
    const ruledOut = r.notThisGene && stated(patient, r.notThisGene.dimension);
    if (ruledOut?.length && ruledOut.every(v => r.notThisGene!.values.includes(v))) continue;
    const progressed = priorLines.filter(l => l.outcome === "progressed" && (lineInClass(l, r.drugClass) || (l.drug !== undefined && Object.hasOwn(r.otherDrugs ?? {}, l.drug))));
    if (!progressed.length) continue;
    const drugs = [...new Set(progressed.map(l => l.drug ?? l.drugClass!))];
    const what = (d: string) => (DRUG_CLASSES[r.drugClass]?.includes(d) ? r.className : r.otherDrugs?.[d]);
    const named = drugs.filter(d => what(d) !== undefined);
    const kinds = [...new Set(named.map(d => what(d)!))];
    const on = !named.length ? r.className
      : kinds.length === 1 ? `${named.map(drugName).join(" and ")}, ${named.length > 1 ? "each " : ""}${kinds[0]}`
        : named.map(d => `${drugName(d)} (${what(d)})`).join(" and ");
    out.push({
      gene: r.gene, drugClass: r.drugClass, drugs, dimension: r.dimension, values: [...(stated(patient, r.dimension) ?? [])], basis: r.basis,
      detail: `The disease progressed on ${on}. Re-test for acquired ${r.gene} resistance before the next treatment is chosen, ${r.test(drugs)}. The mechanism found bears on which options can work, and this option's evidence was not read against it`,
    });
  }
  return out;
}
