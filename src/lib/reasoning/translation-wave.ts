import { z } from "zod";
import {
  ClaimSchema,
  DefeaterSchema,
  type Assumption,
  type ClaimInput,
  type Defeater,
  type Endpoint,
  type InterventionItem,
  type TransferKind,
  type TransferScale,
  type AssumptionFailure,
} from "./argument";
import type { EnvelopeCriterion } from "./enrolment-envelope";
import type { Dimension, Situation } from "./situation";

/**
 * TRANSLATION WAVES & ENROLMENT-ENVELOPE TRANSLATION BUILDER.
 *
 * The authoring kit equivalent of `definePool` (`src/data/reasoning/ingestion-pool.ts`) for typed
 * translation claims (`kind: "translation"`). A wave declares translation claims grouped by slice,
 * optionally attaches inline assumption-targeted defeaters, validates every record at build time
 * against `ClaimSchema` and `DefeaterSchema`, and overlays idempotently onto materialized Convex
 * slices so claims work immediately in `argumentGraph()`, pass all `gates.test.ts` checks, and
 * flow into the next Convex edition cut (`edition-cutover.ts`).
 */

export type InlineAssumptionDefeater = {
  /** Defeater id (kebab-case). Defaults to `<claimId>-<assumptionId>-untested`. */
  id?: string;
  kind?: Defeater["kind"];
  status?: Defeater["status"];
  statement: string;
  basis: Defeater["basis"];
  resolution?: Defeater["resolution"];
};

export type TranslationAssumptionSpec = Omit<Assumption, "from"> & {
  /** Premise ids this assumption carries from. Defaults to all non-absence premises of the claim if omitted. */
  from?: string[];
  /** Optional defeater aimed directly at `{ claim: claimId, assumption: assumption.id }`. */
  defeater?: InlineAssumptionDefeater;
};

export type TranslationClaimSpec = {
  id: string;
  statement: string;
  situation: Situation;
  outcome?: { endpoint: Endpoint; timeOrigin?: NonNullable<ClaimInput["outcome"]>["timeOrigin"] };
  intervention?: readonly InterventionItem[];
  comparator?: readonly InterventionItem[];
  regimen?: string;
  premises: readonly string[];
  /** Absence premise ids among `premises` (excluded from default assumption `from` inference). */
  absencePremises?: readonly string[];
  assumptions: readonly TranslationAssumptionSpec[];
  limitations?: string;
};

export type TranslationWaveSpec = {
  /** Short identifier for diagnostics (e.g. "wave-1-pilot-2026-12"). */
  wave: string;
  /** Translation claims grouped by reasoning slice id (e.g. "metastatic-nsclc"). */
  slices: Readonly<Record<string, readonly TranslationClaimSpec[]>>;
};

export type BuiltSliceTranslation = {
  readonly claims: readonly ClaimInput[];
  readonly defeaters: readonly z.input<typeof DefeaterSchema>[];
};

export type TranslationWave = {
  readonly wave: string;
  readonly slices: Readonly<Record<string, BuiltSliceTranslation>>;
  readonly claimCount: number;
  readonly defeaterCount: number;
};

/**
 * Canonical specification of each enrolment-envelope exclusion axis used to build excluded-population
 * translation claims (`envelopeTranslation`).
 */
export const ENVELOPE_AXIS_SPEC: Readonly<
  Record<
    EnvelopeCriterion,
    {
      readonly dimension: Dimension;
      readonly targetValues: readonly string[];
      readonly defaultKind: TransferKind;
      readonly defaultCarries: TransferScale;
      readonly defaultFailsTo: AssumptionFailure;
      readonly assumptionSlug: string;
    }
  >
> = {
  ecog: {
    dimension: "performanceStatus",
    targetValues: ["2"],
    defaultKind: "effect-homogeneity",
    defaultCarries: "relative-effect",
    defaultFailsTo: "smaller-effect",
    assumptionSlug: "holds-in-ecog-2",
  },
  age: {
    dimension: "ageBand",
    targetValues: ["70-or-older"],
    defaultKind: "effect-homogeneity",
    defaultCarries: "relative-effect",
    defaultFailsTo: "smaller-effect",
    assumptionSlug: "holds-in-older-adults",
  },
  cns: {
    dimension: "cnsMetastasisStatus",
    targetValues: ["active-untreated", "active-progressing"],
    defaultKind: "effect-homogeneity",
    defaultCarries: "direction-only",
    defaultFailsTo: "source-does-not-apply",
    assumptionSlug: "holds-with-active-brain-metastases",
  },
  renal: {
    dimension: "renalFunction",
    targetValues: ["crcl-30-to-59"],
    defaultKind: "effect-homogeneity",
    defaultCarries: "relative-effect",
    defaultFailsTo: "source-does-not-apply",
    assumptionSlug: "holds-with-moderate-renal-impairment",
  },
  cardiac: {
    dimension: "cardiacFunction",
    targetValues: ["lvef-reduced"],
    defaultKind: "effect-homogeneity",
    defaultCarries: "direction-only",
    defaultFailsTo: "source-does-not-apply",
    assumptionSlug: "holds-with-reduced-lvef",
  },
};

export type EnvelopeTranslationSpec = {
  id: string;
  /** The protocol exclusion axis being bridged (ecog, age, cns, renal, cardiac). */
  criterion: EnvelopeCriterion;
  /** Optional override for target dimension values (defaults to `ENVELOPE_AXIS_SPEC[criterion].targetValues`). */
  targetValues?: readonly string[];
  /** Base situation of the premise claim (the excluded dimension is applied on top). */
  premiseSituation: Situation;
  /** The source direct efficacy/rate claim being carried over. */
  premiseClaimId: string;
  /** Optional absence claim recording no direct RCT in this excluded subgroup. */
  untestedPer?: string;
  /** Optional warrant claims supporting partial or mechanistic transferability. */
  warrant?: readonly string[];
  outcome?: TranslationClaimSpec["outcome"];
  intervention?: readonly InterventionItem[];
  comparator?: readonly InterventionItem[];
  regimen?: string;
  /** Plain-language claim statement. Keep free of ungrounded numbers (ECOG labels are auto-masked). */
  statement: string;
  /** One-sentence typed assumption statement a reader can agree or disagree with. */
  assumptionStatement: string;
  /** Quoted protocol bound & verified source basis (`{ quote }`, `{ claim }`, or `{ result }`) for the open defeater. */
  protocolExclusionStatement: string;
  protocolBasis: Defeater["basis"];
  /** Optional overrides for assumption typing (defaults come from `ENVELOPE_AXIS_SPEC[criterion]`). */
  assumptionId?: string;
  kind?: TransferKind;
  carries?: TransferScale;
  failsTo?: AssumptionFailure;
  defeaterId?: string;
  defeaterStatus?: Defeater["status"];
  limitations?: string;
};

/**
 * Build a typed enrolment-envelope translation claim spec for a patient group excluded by a pivotal
 * trial's protocol (ECOG 2, age 70+, active brain metastases, moderate renal impairment, or reduced LVEF).
 *
 * Guarantees by construction:
 * - Sets the excluded fitness dimension on `situation` so `premiseTransferGaps` detects a real gap (`bridges: [dim]`).
 * - Attaches an explicit targeted `undercutting` defeater on `{ claim, assumption }` citing the protocol bound,
 *   so the assumption is surfaced as `contested` until direct evidence in that subgroup exists.
 */
export function envelopeTranslation(spec: EnvelopeTranslationSpec): TranslationClaimSpec {
  const axis = ENVELOPE_AXIS_SPEC[spec.criterion];
  const targetValues = [...(spec.targetValues ?? axis.targetValues)];
  const situation: Situation = {
    ...spec.premiseSituation,
    [axis.dimension]: targetValues,
  } as Situation;
  const assumptionId = spec.assumptionId ?? axis.assumptionSlug;
  const premises = spec.untestedPer ? [spec.premiseClaimId, spec.untestedPer] : [spec.premiseClaimId];

  return {
    id: spec.id,
    statement: spec.statement,
    situation,
    ...(spec.outcome ? { outcome: spec.outcome } : {}),
    ...(spec.intervention ? { intervention: spec.intervention } : {}),
    ...(spec.comparator ? { comparator: spec.comparator } : {}),
    ...(spec.regimen ? { regimen: spec.regimen } : {}),
    premises,
    ...(spec.untestedPer ? { absencePremises: [spec.untestedPer] } : {}),
    assumptions: [
      {
        id: assumptionId,
        kind: spec.kind ?? axis.defaultKind,
        statement: spec.assumptionStatement,
        from: [spec.premiseClaimId],
        bridges: [axis.dimension],
        carries: spec.carries ?? axis.defaultCarries,
        failsTo: spec.failsTo ?? axis.defaultFailsTo,
        ...(spec.untestedPer ? { untestedPer: spec.untestedPer } : {}),
        ...(spec.warrant?.length ? { warrant: [...spec.warrant] } : {}),
        defeater: {
          id: spec.defeaterId ?? `${spec.id}-excluded`,
          kind: "undercutting",
          status: spec.defeaterStatus ?? "open",
          statement: spec.protocolExclusionStatement,
          basis: spec.protocolBasis,
        },
      },
    ],
    ...(spec.limitations ? { limitations: spec.limitations } : {}),
  };
}

/**
 * Compile and validate a translation wave into schema-checked `ClaimInput` and `Defeater` records per slice.
 * Rejects untyped translations, empty assumption lists, and duplicate claim or defeater ids at build time.
 */
export function defineTranslationWave(spec: TranslationWaveSpec): TranslationWave {
  const seenClaims = new Set<string>();
  const seenDefeaters = new Set<string>();
  const slices: Record<string, BuiltSliceTranslation> = {};
  let claimCount = 0;
  let defeaterCount = 0;

  for (const [sliceName, specs] of Object.entries(spec.slices)) {
    const claims: ClaimInput[] = [];
    const defeaters: z.input<typeof DefeaterSchema>[] = [];

    for (const c of specs) {
      if (seenClaims.has(c.id)) {
        throw new Error(`Translation wave "${spec.wave}": duplicate claim id "${c.id}"`);
      }
      seenClaims.add(c.id);
      if (!c.assumptions.length) {
        throw new Error(`Translation wave "${spec.wave}": claim "${c.id}" must declare at least one typed assumption`);
      }

      const absenceSet = new Set(c.absencePremises ?? []);
      const defaultFrom = c.premises.filter(p => !absenceSet.has(p));

      const builtAssumptions: Assumption[] = [];
      for (const a of c.assumptions) {
        const from = a.from?.length ? [...a.from] : [...defaultFrom];
        if (!from.length) {
          throw new Error(
            `Translation wave "${spec.wave}": assumption "${c.id}/${a.id}" has no source premises in "from"`,
          );
        }
        const { defeater, from: _ignoredFrom, ...rest } = a;
        builtAssumptions.push({ ...rest, from });

        if (defeater) {
          const defId = defeater.id ?? `${c.id}-${a.id}-untested`;
          if (seenDefeaters.has(defId)) {
            throw new Error(`Translation wave "${spec.wave}": duplicate defeater id "${defId}"`);
          }
          seenDefeaters.add(defId);
          const defRecord: z.input<typeof DefeaterSchema> = {
            id: defId,
            kind: defeater.kind ?? "undercutting",
            status: defeater.status ?? "open",
            target: { claim: c.id, assumption: a.id },
            statement: defeater.statement,
            basis: defeater.basis,
            ...(defeater.resolution ? { resolution: defeater.resolution } : {}),
          };
          DefeaterSchema.parse(defRecord);
          defeaters.push(defRecord);
          defeaterCount++;
        }
      }

      const claimRecord: ClaimInput = {
        id: c.id,
        statement: c.statement,
        kind: "translation",
        situation: c.situation,
        ...(c.outcome ? { outcome: c.outcome } : {}),
        ...(c.intervention ? { intervention: [...c.intervention] } : {}),
        ...(c.comparator ? { comparator: [...c.comparator] } : {}),
        ...(c.regimen ? { regimen: c.regimen } : {}),
        premises: [...c.premises],
        assumptions: builtAssumptions,
        ...(c.limitations ? { limitations: c.limitations } : {}),
      };
      ClaimSchema.parse(claimRecord);
      claims.push(claimRecord);
      claimCount++;
    }

    slices[sliceName] = { claims, defeaters };
  }

  return { wave: spec.wave, slices, claimCount, defeaterCount };
}

type SliceEntry = readonly [
  string,
  {
    readonly claims: readonly ClaimInput[];
    readonly defeaters: readonly z.input<typeof DefeaterSchema>[];
    readonly [k: string]: readonly unknown[];
  },
];

export type TranslationRevision = {
  kind: "claim" | "defeater";
  id: string;
  reason: string;
};

function overlayRecords<R extends { id: string }>(
  edition: readonly R[],
  records: readonly R[],
  kind: TranslationRevision["kind"],
  pending: Set<string>,
): readonly R[] {
  const positions = new Map(edition.map((record, index) => [record.id, index]));
  let result: R[] | undefined;
  for (const record of records) {
    const index = positions.get(record.id);
    const key = `${kind}:${record.id}`;
    if (index === undefined) {
      if (pending.has(key)) throw new Error(`Translation revision ${key} missing from edition`);
      result ??= [...edition];
      positions.set(record.id, result.length);
      result.push(record);
    } else if (pending.delete(key)) {
      result ??= [...edition];
      result[index] = record;
    }
  }
  return result ?? edition;
}

/** Append new records and preserve published positions. Only explicit revisions override the edition. */
export function applyTranslationWaves<T extends SliceEntry>(
  slices: readonly T[],
  waves: readonly TranslationWave[],
  revisions: readonly TranslationRevision[] = [],
): T[] {
  const pending = new Set(revisions.map(r => `${r.kind}:${r.id}`));
  const byName = new Map(slices.map(([name, data]) => [name, data]));
  for (const w of waves) {
    for (const sliceName of Object.keys(w.slices)) {
      if (!byName.has(sliceName)) {
        throw new Error(`Translation wave "${w.wave}" targets unknown slice "${sliceName}"`);
      }
    }
  }

  const overlaid = slices.map(entry => {
    const [name, data] = entry;
    const additions = waves.map(w => w.slices[name]).filter((x): x is BuiltSliceTranslation => Boolean(x));
    if (!additions.length) return entry;

    const claims = overlayRecords(data.claims, additions.flatMap(a => a.claims), "claim", pending);
    const defeaters = overlayRecords(data.defeaters, additions.flatMap(a => a.defeaters), "defeater", pending);
    if (claims === data.claims && defeaters === data.defeaters) return entry;
    return [name, { ...data, claims, defeaters }] as unknown as T;
  });
  if (pending.size) throw new Error(`Translation revisions missing from waves: ${[...pending].join(", ")}`);
  return overlaid;
}
