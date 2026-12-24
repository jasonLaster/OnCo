/** Read the same corrected rows, reviews and reviewed inventories that the v3 migration proof converts.
 * Build and validate only the requested publication. Nothing loads until first use: the argument graph imports
 * this module, and importing the graph must not read the corpus (src/lib/reasoning/argument.test.ts).
 * Only lazy library readers are imported here, never `@/data/*`, which load the corpus when imported. */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { convexEdition } from "./convex-edition";
import { convexRoot } from "./convex-root";
import { siteBackfillSidecar, siteEnrolmentEnvelopes, sitePaperResultReviews } from "./convex-site";
import { graph } from "./graph";
import { PaperResultSchema } from "./paper-result";
import { PaperReviewSchema, type PaperReview } from "./paper-result-v2";
import type { PaperResultsV3 } from "./paper-result-v3";
import { migratePaperV3, type CohortIds, type PaperContext } from "./paper-result-v3-migrate";
import type { Publication } from "./reasoning/cohort-depth";
import { SidecarSchema, type Sidecar } from "./v3-backfill";

/** Reasoning cohort ids. A parent naming one is a cohort. Otherwise it is a population of this paper. */
export type { CohortIds };

function corpus() {
  const edition = convexEdition();
  if (!edition) throw Error("Convex edition is unavailable. Run: bun run convex:materialize");
  return edition.paperResults;
}

let inventories: ReadonlyMap<string, Publication> | undefined;
/** Every reviewed cohort-pilot inventory by PMID, without the site row's own fields (as src/data/reasoning/cohort-pilot.ts). */
export function reviewedInventories(): ReadonlyMap<string, Publication> {
  inventories ??= new Map(siteEnrolmentEnvelopes().filter(row => row.wave === "cohort-pilot").map(row => {
    const publication: Record<string, unknown> = { ...(row.payload as Publication) };
    for (const field of ["kind", "sourceFile", "source"]) delete publication[field];
    return [publication.pmid as string, publication as Publication];
  }));
  return inventories;
}

type Arm = { name: string; regimen?: { drugId?: string }[] };
type PaperRecord = Omit<PaperContext, "arms"> & {
  pmid?: string; pubmedIndex?: { pmid: string }; trials?: string[]; studyDesign?: { arms?: Arm[] };
};

let contexts: Record<string, PaperContext> | undefined;
/** Each paper's arms, trials, endpoints, cohorts, biomarkers and review, as `paperContexts()` in
 * src/data/paper-results-v2.ts builds them (src/lib/paper-results-v3.test.ts checks they are equal). */
export function paperContextsV3(): Readonly<Record<string, PaperContext>> {
  if (!contexts) {
    const reviews: Record<string, PaperReview> = {};
    for (const row of sitePaperResultReviews()) {
      const review = PaperReviewSchema.parse(row.payload);
      if (review.pmid !== row.pmid) throw Error(`${row.pmid}.json holds the review of ${review.pmid}`);
      reviews[review.pmid] = review;
    }
    const out: Record<string, PaperContext> = {};
    for (const p of graph().kind("paper") as unknown as PaperRecord[]) {
      const pmid = p.pmid ?? p.pubmedIndex?.pmid;
      if (!pmid) continue;
      const arms: NonNullable<PaperContext["arms"]> = (p.studyDesign?.arms ?? []).map(a => ({ record: "paper", name: a.name, regimen: a.regimen }));
      for (const trialId of p.trials ?? []) {
        for (const a of (graph().get(trialId) as { arms?: Arm[] } | undefined)?.arms ?? []) arms.push({ record: trialId, name: a.name, regimen: a.regimen });
      }
      out[pmid] = { endpoints: p.endpoints, cohorts: p.cohorts, biomarkerDefinitions: p.biomarkerDefinitions, arms, trials: p.trials, review: reviews[pmid] };
    }
    contexts = out;
  }
  return contexts;
}

/** The checked model readings of one paper, if any. Git files win while backfill writes to Git; falls back to the Convex copy only when Git has no sidecar directory. */
export function backfillSidecar(pmid: string): Sidecar | undefined {
  const digits = pmid.replace(/\D/g, "");
  const file = join(convexRoot(), "src/data/v3-backfill", digits + ".json");
  if (existsSync(file)) return SidecarSchema.parse(JSON.parse(readFileSync(file, "utf8")));
  // A file a correction deleted must stay deleted, so the copy is read only where Git has no sidecars at all.
  if (existsSync(join(convexRoot(), "src/data/v3-backfill"))) return undefined;
  const fromConvex = siteBackfillSidecar(digits);
  return fromConvex ? SidecarSchema.parse(fromConvex) : undefined;
}

/** What one reader needs from the corpus. Tests substitute their own. */
export type ReaderSources = {
  pmids(): readonly string[];
  results(pmid: string): readonly unknown[] | undefined;
  context(pmid: string): PaperContext | undefined;
  inventory(pmid: string): Publication | undefined;
  backfill?(pmid: string): Sidecar | undefined;
};

const corpusSources: ReaderSources = {
  pmids: () => Object.keys(corpus()),
  results: pmid => Object.hasOwn(corpus(), pmid) ? corpus()[pmid] : undefined,
  context: pmid => paperContextsV3()[pmid],
  inventory: pmid => reviewedInventories().get(pmid),
  backfill: backfillSidecar,
};

export type PaperResultsV3Reader = {
  /** Enumerating PMIDs is cheap. Reading a property converts that paper at most once. */
  all(): Readonly<Record<string, PaperResultsV3>>;
  get(pmid: string): PaperResultsV3 | undefined;
  /**
   * The interaction tests a reviewed inventory applies to a result. `[]` is an answer: the inventory reviewed this
   * estimate and no test applies. `undefined` means no inventory reviewed it, and only then may a caller guess.
   */
  interactionTests(pmid: string, resultId: string): readonly string[] | undefined;
  /**
   * The timing and time-origin fields of `get(pmid)` that a rule or a model filled, as `<registry id>:<field>`.
   * Nothing in the paper's extracted rows or a reviewed inventory states them, so a reader must not show them as if it did.
   */
  filled(pmid: string): ReadonlySet<string>;
  /** Papers whose review no longer applies or whose document fails, one line each. */
  problems(): readonly string[];
};

const readers = new WeakMap<CohortIds, PaperResultsV3Reader>();

/** One reader per cohort registry, so every graph over the same cohorts shares its documents. */
export function paperResultsV3Reader(cohorts: CohortIds, sources?: ReaderSources): PaperResultsV3Reader {
  if (sources) return createReader(cohorts, sources);
  let reader = readers.get(cohorts);
  if (!reader) readers.set(cohorts, reader = createReader(cohorts, corpusSources));
  return reader;
}

const PaperResultArraySchema = z.array(PaperResultSchema);

function createReader(cohorts: CohortIds, sources: ReaderSources): PaperResultsV3Reader {
  const docs = new Map<string, PaperResultsV3>();
  const ruled = new Map<string, string[]>();
  const problems = new Map<string, string>();
  const links = new Map<string, Map<string, string[]>>();
  let all: Readonly<Record<string, PaperResultsV3>> | undefined;

  function convert(pmid: string): PaperResultsV3 | undefined {
    const cached = docs.get(pmid);
    if (cached) return cached;
    const doc = migrate(pmid, sources.backfill?.(pmid));
    if (doc) docs.set(pmid, doc);
    return doc;
  }

  function migrate(pmid: string, backfill: Sidecar | undefined): PaperResultsV3 | undefined {
    const input = sources.results(pmid);
    if (!input) return;
    // The same parse and default ids as scripts/migrate-paper-results-v3.ts.
    const results = PaperResultArraySchema.parse(input);
    const context = sources.context(pmid), inventory = sources.inventory(pmid);
    let fills: string[] = [];
    const run = (ctx: PaperContext | undefined) => {
      fills = [];
      return migratePaperV3(pmid, results, ctx, inventory, cohorts, undefined,
        fill => fills.push(...fill.fields.map(field => `${fill.id}:${field}`)), backfill);
    };
    let doc: PaperResultsV3;
    try {
      doc = run(context);
    } catch (e) {
      // A review decision that no longer applies does not take the paper down, as in the version 2 reader.
      if (!context?.review) throw Error(`Results of ${pmid} do not convert to version 3: ${(e as Error).message}`);
      doc = run({ ...context, review: undefined });
      problems.set(pmid, `${pmid}: review set aside: ${(e as Error).message}`);
    }
    ruled.set(pmid, fills);
    return doc;
  }

  /** The rule fills, and what the sidecar added: the fields that differ from the same document read without it. */
  function filledFields(pmid: string) {
    const doc = convert(pmid);
    if (!doc) return new Set<string>();
    const out = new Set(ruled.get(pmid));
    const backfill = sources.backfill?.(pmid);
    if (!backfill) return out;
    const rules = ruled.get(pmid)!;
    const base = migrate(pmid, undefined)!;
    ruled.set(pmid, rules);
    for (const [id, a] of Object.entries(doc.analyses)) {
      if (a.timeOrigin !== base.analyses[id]?.timeOrigin) out.add(`${id}:timeOrigin`);
    }
    for (const [id, f] of Object.entries(doc.subgroupFamilies)) {
      const was = base.subgroupFamilies[id]?.timing;
      if (f.timing.at !== was?.at) out.add(`${id}:timing.at`);
      if (f.timing.formedAt !== was?.formedAt) out.add(`${id}:timing.formedAt`);
    }
    return out;
  }

  /** Every verified estimate of the inventory gets an answer. The validated document supplies the targets. If it
   * cannot be built, the reviewed inventory's own rows do: a reasoner is never left to guess for a reviewed result. */
  function linksFor(pmid: string, inventory: Publication) {
    const byTarget = new Map<string, string[]>();
    for (const row of inventory.rows) if (row.kind === "estimate" && row.status === "verified" && row.result) byTarget.set(row.result, []);
    const add = (target: string, test: string) => {
      const tests = byTarget.get(target);
      if (tests) tests.push(test);
      else byTarget.set(target, [test]);
    };
    let doc: PaperResultsV3 | undefined;
    try {
      doc = convert(pmid);
    } catch (e) {
      problems.set(pmid, `${pmid}: interaction links read from the inventory: ${(e as Error).message}`);
    }
    if (doc) {
      // The v3 validator has checked each target against analysis, family and tested level.
      for (const test of doc.results) {
        if (test.statistic !== "interaction") continue;
        for (const id of test.appliesTo ?? []) add(id, test.id);
      }
    } else {
      const rows = new Map(inventory.rows.map(r => [r.id, r]));
      for (const row of inventory.rows) {
        if (row.kind !== "test" || row.status !== "verified" || !row.result) continue;
        for (const id of row.appliesTo) {
          const target = rows.get(id)?.result;
          if (target) add(target, row.result);
        }
      }
    }
    return byTarget;
  }

  return {
    all() {
      if (!all) {
        const out: Record<string, PaperResultsV3> = Object.create(null);
        for (const pmid of sources.pmids()) Object.defineProperty(out, pmid, { enumerable: true, get: () => convert(pmid) });
        all = Object.preventExtensions(out);
      }
      return all;
    },
    get: pmid => convert(pmid),
    filled: filledFields,
    interactionTests(pmid, resultId) {
      const inventory = sources.inventory(pmid);
      if (!inventory) return;
      let byTarget = links.get(pmid);
      if (!byTarget) links.set(pmid, byTarget = linksFor(pmid, inventory));
      return byTarget.get(resultId);
    },
    problems: () => [...problems.values()],
  };
}
