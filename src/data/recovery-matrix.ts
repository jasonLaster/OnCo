import { siteContentData } from "@/lib/convex-site";

/**
 * The recovery matrix: for each treatment and each lasting effect, whether recovery is usual, partial or
 * unlikely, over what timescale, in what proportion, and from which source.
 *
 * The question people ask when treatment ends is "will this come back", and it is answered one organ at a time
 * in papers a patient will never see. This file puts the answers in one place. It is side data, like
 * src/data/survivorship.ts (which gives the screening test for each late effect) and src/data/hair-loss.ts;
 * `drugIds`, `relatedIds` and `entityIds` are ids in this corpus and are validated at build by /live/recovery/
 * and by src/data/recovery-matrix.test.ts.
 *
 * Rules this file is held to:
 *  - A cell exists only where a source states something about recovery. No cell is written from first principles.
 *  - `proportion` is copied from the source with the cohort it came from. A figure without a cohort is not a figure.
 *  - `quote` is a verbatim fragment of the abstract, label or guideline the cell rests on, and
 *    src/data/recovery-matrix.test.ts holds the shape of every cell. Quotes were checked against the Europe PMC
 *    abstract text at the time of writing, by exact string match, not by recollection.
 *  - A missing cell means no source was found, never that nothing happens. Cells with outlook "unknown" are the
 *    questions readers ask most often where the literature does not answer them, written out rather than left blank.
 *  - British spelling throughout, and a quotation is never altered.
 *
 * The matrix is deliberately sparse and the page says what share of it is filled, because a grid that looks
 * complete and is half guessed is worse than no grid.
 */
export type Source = { label: string; url: string };

/** Whether the function comes back: the four answers a source can support. */
export type RecoveryOutlook = "usual" | "partial" | "unlikely" | "unknown";

/** One lasting effect: a column of the matrix. */
export type RecoveryEffect = {
  id: string;
  label: string;
  /** Short label for the grid header. */
  short: string;
  /** One sentence for a reader meeting the term for the first time. */
  plain: string;
  /** Records in the corpus that cover this effect. */
  entityIds: string[];
};

/** One treatment or class: a row of the matrix. */
export type RecoveryTreatment = {
  id: string;
  label: string;
  group: "Chemotherapy" | "Antibodies and targeted medicines" | "Immunotherapy and cell therapy" | "Hormone therapy" | "Radiotherapy" | "Surgery";
  /** One sentence on what this is, for a reader who has only been told the brand name. */
  plain: string;
  drugIds: string[];
  relatedIds: string[];
  /** The matching entry in src/data/survivorship.ts, where one exists, so the two pages agree on what a class is. */
  survivorshipId?: string;
};

/** One cell: what happens to one effect after one treatment. */
export type RecoveryCell = {
  treatment: string;
  effect: string;
  outlook: RecoveryOutlook;
  /** The answer in one sentence, including the honest limit. */
  line: string;
  /** How long, in the source's own terms. */
  timescale?: string;
  /** The figure the source gives and the cohort it came from. Omitted where the source gives neither. */
  proportion?: { figure: string; cohort: string };
  source: Source;
  also?: Source;
  /** Verbatim fragment of the source the cell rests on. */
  quote?: string;
  /** Drugs this cell is specifically about, where it is narrower than the row. */
  drugIds?: string[];
  /** What was searched, for cells whose outlook is "unknown". */
  searched?: string;
};

/** A published cumulative dose above which the effect becomes much more likely. The number lives here, not in prose. */
export type RecoveryThreshold = {
  id: string;
  treatment: string;
  effect: string;
  /** The threshold in the source's own terms. */
  threshold: string;
  cohort: string;
  source: Source;
  quote?: string;
};

export type EndocrineRow = {
  id: string;
  gland: string;
  what: string;
  outlook: RecoveryOutlook;
  proportion?: { figure: string; cohort: string };
  source: Source;
  quote?: string;
};

const _data = siteContentData<{
  OUTLOOK_META: Record<RecoveryOutlook, { label: string; blurb: string; chip: string; dot: string }>;
  RECOVERY_EFFECTS: RecoveryEffect[];
  RECOVERY_TREATMENTS: RecoveryTreatment[];
  RECOVERY_CELLS: RecoveryCell[];
  RECOVERY_THRESHOLDS: RecoveryThreshold[];
  ENDOCRINE_EXCEPTION: { title: string; intro: string; outro: string; rows: EndocrineRow[] };
}>("clinical-guide/recovery-matrix");

export const OUTLOOK_META: Record<RecoveryOutlook, { label: string; blurb: string; chip: string; dot: string }> = _data.OUTLOOK_META;
export const RECOVERY_EFFECTS: RecoveryEffect[] = _data.RECOVERY_EFFECTS;
export const RECOVERY_TREATMENTS: RecoveryTreatment[] = _data.RECOVERY_TREATMENTS;
export const RECOVERY_CELLS: RecoveryCell[] = _data.RECOVERY_CELLS;
export const RECOVERY_THRESHOLDS: RecoveryThreshold[] = _data.RECOVERY_THRESHOLDS;
/**
 * Checkpoint inhibitors are the one treatment where the usual order is reversed: the inflammation of a visceral
 * organ mostly settles, and the damage to a hormone gland mostly does not. It has its own section on the page
 * because it is the thing patients are least often told at the time of consent.
 */
export const ENDOCRINE_EXCEPTION: { title: string; intro: string; outro: string; rows: EndocrineRow[] } = _data.ENDOCRINE_EXCEPTION;

/**
 * How much of the grid is filled, measured rather than asserted. The page states this in its first paragraph,
 * because a reader should know how much of this is unknown before they read any of it.
 *
 * `sourced` counts answers, `squares` counts the treatment-and-effect squares at least one of them fills: a pair
 * can carry more than one answer where the literature separates, for example, the acute and the lasting form of
 * oxaliplatin nerve damage. `pct` is squares over the whole grid, which is the conservative reading: some pairs
 * in the grid do not arise at all, so the true share of answerable questions that are answered is higher.
 */
export function recoveryFill() {
  const grid = RECOVERY_TREATMENTS.length * RECOVERY_EFFECTS.length;
  const answered = RECOVERY_CELLS.filter((c) => c.outlook !== "unknown");
  const squares = new Set(answered.map((c) => `${c.treatment}|${c.effect}`)).size;
  return {
    grid,
    cells: RECOVERY_CELLS.length,
    sourced: answered.length,
    squares,
    withProportion: RECOVERY_CELLS.filter((c) => c.proportion).length,
    named: RECOVERY_CELLS.filter((c) => c.outlook === "unknown").length,
    thresholds: RECOVERY_THRESHOLDS.length,
    treatments: RECOVERY_TREATMENTS.length,
    effects: RECOVERY_EFFECTS.length,
    pct: Math.round((squares / grid) * 1000) / 10,
  };
}

/** Every cell for one treatment, in column order. */
export const cellsFor = (treatment: string): RecoveryCell[] =>
  RECOVERY_EFFECTS.flatMap((e) => RECOVERY_CELLS.filter((c) => c.treatment === treatment && c.effect === e.id));

/** Every cell that applies to one medicine, through the row it belongs to or through a cell of its own. */
export const cellsForDrug = (drugId: string): RecoveryCell[] => {
  const rows = RECOVERY_TREATMENTS.filter((t) => t.drugIds.includes(drugId)).map((t) => t.id);
  return RECOVERY_CELLS.filter((c) => (c.drugIds ? c.drugIds.includes(drugId) : rows.includes(c.treatment) && !c.drugIds));
};

/** The medicines in the corpus that gain a recovery line from this file. */
export const recoveryDrugIds = (): string[] =>
  [...new Set([...RECOVERY_TREATMENTS.flatMap((t) => t.drugIds), ...RECOVERY_CELLS.flatMap((c) => c.drugIds ?? [])])].sort();
