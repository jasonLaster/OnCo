/**
 * Spike registry compatibility surface for scripts/audit.ts.
 *
 * After the Phase 3 Convex cutover, entities are stored canonically in the materialized Convex edition
 * (`convex-edition.lock.json`) rather than per-spike modules under `src/data/spikes/`.
 * This module preserves the exported `Spike` shape and historical pool source registries with zero
 * imports from deleted raw `src/data/spikes/*` or `src/data/reasoning/ingestion-backfill-*` files.
 */
import type { EntityInput } from "../src/lib/schema";
import type { PaperResult } from "../src/lib/paper-result";
import { paperResults } from "../src/data/paper-results";

export type Spike = {
  cancerId: string;
  entities: EntityInput[];
  patch?: Record<string, unknown>;
};

export const SPIKE_FILES: Record<string, Spike> = {};
export const NON_SPIKE_FILES: string[] = [];
export const spikeSources: Spike[] = Object.values(SPIKE_FILES);

export const REASONING_SOURCES = {
  "ingestion-backfill-pool114-paed-rt-surg-2026-12": {
    "25047029": {
      pmcid: "PMC4159563",
      doi: "10.1007/s00401-014-1319-6",
      sha256: "1c1ca30b16746a6fae88ba523a798eae9f3f53dadd8124280f1462b02a270765",
    },
    "38771986": {
      pmcid: "PMC11305939",
      doi: "10.1200/jco.23.02019",
      sha256: "9eabd078be2ae2ddf0ff827129f3f1a6cca92a7ccc9f2e13b4f22a7d1e4bbc79",
    },
  },
  "ingestion-backfill-pool115-thoracic-gynae-2026-12": {
    "37046096": "PMC10115649",
    "29216356": "PMC5889041",
    "41778185": "PMC12950885",
    "40847388": "PMC12374289",
  },
  "ingestion-backfill-pool120-unread-rcts-2026-12": {
    "34600602": "PMC9377412",
    "37080223": "PMC11075114",
    "33592176": "PMC8687736",
    "27979383": "PMC6886121",
  },
  "ingestion-backfill-pool123-cns-rare-2026-12": Object.fromEntries(
    ["30419129", "32767735", "34009369", "33479225"].map((pmid) => [
      pmid,
      (paperResults[pmid] ?? []).filter((r) => "id" in r && typeof r.id === "string" && r.id.startsWith("p123-")),
    ]),
  ) as Record<string, PaperResult[]>,
} as const;

export const REASONING_SOURCE_PMIDS = {
  "ingestion-backfill-pool116-heme-2026-12": ["28885612", "32055000", "34310745", "40353795"],
} as const;

export const FULLTEXT_SOURCES = {
  "ingestion-backfill-pool117-prevention-supportive-2026-12": {
    "30415629": "PMC6425757",
    "30221595": "PMC6433466",
    "36477032": "PMC9870590",
    "39085400": "PMC11291882",
  },
} as const;

export const reasoningSources = {
  "ingestion-backfill-pool118-floor-lifter-2026-12": {
    "33729863": "paper-igcccg-update-seminoma-beyer-jco-2021",
    "33822655": "paper-igcccg-update-gillessen-jco-2021",
    "34862247": "paper-ramaswami-pomalidomide-kaposi-clin-cancer-res-2022",
    "42229584": "paper-soft-text-final",
  },
};

export const REASONING_BACKFILL_SOURCES = {
  "ingestion-backfill-pool119-floor-lifter-2026-12": {
    "36657089": "PMC10022855",
    "38755585": "PMC11100112",
    "39972124": "PMC11946889",
    "41037308": "PMC12581501",
  },
} as const;

export const backfillSpikeSources = {
  "ingestion-backfill-pool122-gi-2026-12": {
    "29449673": "rna-tests",
    "33535552": "gallbladder-evidence",
    "33918309": "gallbladder-molecular",
    "35704792": "pancreatic-evidence",
  },
} as const;
