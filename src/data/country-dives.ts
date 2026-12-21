/**
 * Every country page's deep dive and list of named drugs, backed by Convex `siteContent`
 * (`country/<iso2>` rows materialized into `.convex-edition/site/`).
 *
 * Wave 2+ country pages carry a single `CountryDive` object (`getCountryDive(iso2)`);
 * Wave 1 country pages (`ca`, `de`, `fr`, `gb`, `il`, `in`, `it`, `jp`, `kr`, `nl`, `ru`, `us`)
 * carry their section cards and tables (`getCountryWave1Data(iso2)`).
 */
import type { AcceleratedTableId } from "@/lib/accelerated";
import { siteContentCategory, siteContentData } from "@/lib/convex-site";
import type { CountryCard, CountryDive } from "./country-dive";

export type { CountryCard, CountryDive };

export type CountryDrugList = { iso2: string; name: string; drugs: readonly string[] };

export type SnapshotRow = { id: string; site: string; cases: number; deaths: number; survival: number | null; cancerIds: string[] };

export type RefusalKind = {
  id: string;
  /** The category, in the body's own vocabulary. */
  kind: string;
  /** What actually happened, in one line. */
  meaning: string;
  /** The worked example: drug, indication and reference. */
  example: string;
  /** What the body itself prints, quoted. */
  quote: string;
  /** Whether it can change, and how. */
  reversible: string;
  url: string;
};

export type ScreeningRow = { id: string; cancer: string; test: string; age: string; interval: string; uptake: string; cancerIds: string[] };
export type StageRow = { id: string; site: string; localPct: number; localSurv: number; regionalPct: number; regionalSurv: number; distantPct: number; distantSurv: number; cancerIds: string[] };
export type CeilingRow = { id: string; band: string; now: string; multi: string; from2026: string; annual2026: string };

export type CountryWave1Map = {
  ca: {
    CA_ASOF: string;
    CA_PROFILE: CountryCard[];
    CA_SNAPSHOT: SnapshotRow[];
    CA_REGISTRY: CountryCard[];
    CA_PAYING: CountryCard[];
    CA_REGULATOR: CountryCard[];
    CA_DOING: CountryCard[];
    CA_GAPS: CountryCard[];
    CA_INSTITUTIONS: string[];
    CA_COMPANIES: string[];
    CA_TRIALS: string[];
    CA_PAPERS: string[];
    CA_PEOPLE: string[];
  };
  de: {
    DE_ASOF: string;
    DE_PROFILE: CountryCard[];
    DE_REGISTRIES: CountryCard[];
    DE_PAYING: CountryCard[];
    DE_ASSESSMENT: CountryCard[];
    DE_REGULATOR: CountryCard[];
    DE_CERTIFICATION: CountryCard[];
    DE_PRECISION: CountryCard[];
    DE_DOING: CountryCard[];
    DE_GAPS: CountryCard[];
    DE_INSTITUTIONS: string[];
    DE_COMPANIES: string[];
    DE_DRUGS: string[];
    DE_TRIALS: string[];
    DE_PAPERS: string[];
    DE_PEOPLE: string[];
  };
  fr: {
    FR_ASOF: string;
    FR_PROFILE: CountryCard[];
    FR_REGISTRY: CountryCard[];
    FR_SCREENING: CountryCard[];
    FR_SCREENING_PROGRAMMES: Array<{ id: string; cancer: string; who: string; test: string; interval: string; participation: string; period: string }>;
    FR_PAYING: CountryCard[];
    FR_ASSESSMENT: CountryCard[];
    FR_REGULATOR: CountryCard[];
    FR_DOING: CountryCard[];
    FR_RESEARCH: CountryCard[];
    FR_GAPS: CountryCard[];
    FR_INSTITUTIONS: string[];
    FR_COMPANIES: string[];
    FR_DRUGS: string[];
    FR_TRIALS: string[];
    FR_PAPERS: string[];
    FR_PEOPLE: string[];
  };
  gb: {
    GB_ASOF: string;
    GB_PROFILE: CountryCard[];
    GB_NATIONS: CountryCard[];
    GB_PAYING: CountryCard[];
    GB_MEDICINES: CountryCard[];
    GB_DOING: CountryCard[];
    GB_FAILING: CountryCard[];
    GB_GAPS: string[];
    GB_INSTITUTIONS: string[];
    GB_COMPANIES: string[];
    GB_TRIALS: string[];
    GB_PAPERS: string[];
    GB_PEOPLE: string[];
    GB_REFUSALS: RefusalKind[];
    GB_SURVMARK: Array<{ site: string; uk: number; uk1995: number; rank: number; best: string; bestValue: number }>;
  };
  il: {
    IL_ASOF: string;
    IL_PROFILE: CountryCard[];
    IL_BASKET: CountryCard[];
    IL_PAYING: CountryCard[];
    IL_REGULATOR: CountryCard[];
    IL_GENETICS: CountryCard[];
    IL_DOING: CountryCard[];
    IL_GAPS: CountryCard[];
    IL_INSTITUTIONS: string[];
    IL_COMPANIES: string[];
    IL_DRUGS: string[];
    IL_TRIALS: string[];
    IL_PAPERS: string[];
    IL_PEOPLE: string[];
  };
  in: {
    IN_ASOF: string;
    IN_PROFILE: CountryCard[];
    IN_PAYING: CountryCard[];
    IN_REGULATOR: CountryCard[];
    IN_DOING: CountryCard[];
    IN_GALLBLADDER: CountryCard[];
    IN_INSTITUTIONS: string[];
    IN_COMPANIES: string[];
    IN_DRUGS: string[];
    IN_TRIALS: string[];
    IN_PAPERS: string[];
    IN_PEOPLE: string[];
  };
  it: {
    IT_ASOF: string;
    IT_PROFILE: CountryCard[];
    IT_SITES: Array<{ id: string; site: string; cancerId: string; newCases: number; deaths: number; survival: string; living: number }>;
    IT_REGISTRY: CountryCard[];
    IT_PAYING: CountryCard[];
    IT_REGULATOR: CountryCard[];
    IT_DOING: CountryCard[];
    IT_TRIAL_STARTS: Array<{ year: number; studies: number; industry: number }>;
    IT_TRIAL_TOTAL: number;
    IT_GAPS: CountryCard[];
    IT_INSTITUTIONS: string[];
    IT_COMPANIES: string[];
    IT_DRUGS: string[];
    IT_TRIALS: string[];
    IT_PAPERS: string[];
    IT_PEOPLE: string[];
  };
  jp: {
    JP_ASOF: string;
    JP_PROFILE: CountryCard[];
    JP_SCREENING: CountryCard[];
    JP_PAYING: CountryCard[];
    JP_REGULATOR: CountryCard[];
    JP_DOING: CountryCard[];
    JP_DIVERGENCE: CountryCard[];
    JP_GAPS: CountryCard[];
    JP_SCREENING_PROGRAMME: ScreeningRow[];
    JP_STAGE: StageRow[];
    JP_CEILINGS: CeilingRow[];
    JP_INSTITUTIONS: string[];
    JP_COMPANIES: string[];
    JP_TRIALS: string[];
    JP_PAPERS: string[];
    JP_PEOPLE: string[];
  };
  kr: {
    KR_ASOF: string;
    KR_PROFILE: CountryCard[];
    KR_REGISTRY: CountryCard[];
    KR_PAYING: CountryCard[];
    KR_REGULATOR: CountryCard[];
    KR_DOING: CountryCard[];
    KR_GAPS: CountryCard[];
    KR_INCIDENCE: Array<{ id: string; site: string; cases: number; share: number; asrKorea: number; cancerIds: string[] }>;
    KR_SURVIVAL: Array<{ id: string; site: string; s9395: number; s0105: number; s1923: number; locShare: number; locSurv: number; distShare: number; distSurv: number }>;
    KR_SCREENING: Array<{ id: string; cancer: string; who: string; interval: string; test: string }>;
    KR_TRIAL_APPROVALS: Array<{ year: number; total: number; oncology: number; company: number; investigator: number; multinational: number }>;
    KR_INSTITUTIONS: string[];
    KR_COMPANIES: string[];
    KR_DRUGS: string[];
    KR_TRIALS: string[];
    KR_PAPERS: string[];
    KR_PEOPLE: string[];
  };
  nl: {
    NL_ASOF: string;
    NL_PROFILE: CountryCard[];
    NL_STAGE_SURVIVAL: Array<{ id: string; stage: string; then: number; now: number }>;
    NL_REGISTRY: CountryCard[];
    NL_PAYING: CountryCard[];
    NL_REFERENCE_VALUES: Array<{ id: string; burden: string; max: string }>;
    NL_REGULATOR: CountryCard[];
    NL_DOING: CountryCard[];
    NL_GAPS: CountryCard[];
    NL_SCREENING: Array<{ id: string; programme: string; who: string; interval: string; test: string }>;
    NL_INSTITUTIONS: string[];
    NL_COMPANIES: string[];
    NL_DRUGS: string[];
    NL_TRIALS: string[];
    NL_PAPERS: string[];
    NL_PEOPLE: string[];
  };
  ru: {
    RU_ASOF: string;
    RU_PROFILE: CountryCard[];
    RU_REGISTRY: CountryCard[];
    RU_PAYING: CountryCard[];
    RU_REGULATOR: CountryCard[];
    RU_MAKING: CountryCard[];
    RU_INSTITUTIONS_CARDS: CountryCard[];
    RU_GAPS: CountryCard[];
    RU_TRIAL_STARTS: Array<{ year: number; studies: number }>;
    RU_TRIAL_SPONSORS: {
      before: { period: string; total: number; rows: Array<[string, number]> };
      after: { period: string; total: number; rows: Array<[string, number]> };
    };
    RU_INSTITUTIONS: string[];
    RU_COMPANIES: string[];
    RU_DRUGS: string[];
    RU_TRIALS: string[];
    RU_PAPERS: string[];
    RU_PEOPLE: string[];
  };
  us: {
    US_ASOF: string;
    US_PROFILE: CountryCard[];
    US_PAYING: CountryCard[];
    US_COVERAGE_RULES: CountryCard[];
    US_REGULATOR: CountryCard[];
    US_ACCELERATED_FROM: number;
    US_ACCELERATED: {
      readOn: string;
      rows: Array<{ id: AcceleratedTableId; label: string; count: number; current: string; years: string; range: string; note: string; url: string }>;
    };
    US_MACHINE: CountryCard[];
    US_DISPARITIES: CountryCard[];
    US_GAPS: string[];
    US_INSTITUTIONS: string[];
    US_NETWORK: string[];
    US_COMPANIES: string[];
    US_DRUGS: string[];
    US_TRIALS: string[];
    US_PAPERS: string[];
    US_PEOPLE: string[];
  };
};

export function getCountryDive(iso2: string): CountryDive {
  return siteContentData<CountryDive>(`country/${iso2.toLowerCase()}`);
}

export function getCountryWave1Data<K extends keyof CountryWave1Map>(iso2: K): CountryWave1Map[K] {
  return siteContentData<CountryWave1Map[K]>(`country/${iso2}`);
}

const WAVE1_DRUG_NAMES: ReadonlyArray<readonly [keyof CountryWave1Map, string, string]> = [
  ["de", "DE", "Germany"],
  ["fr", "FR", "France"],
  ["il", "IL", "Israel"],
  ["in", "IN", "India"],
  ["it", "IT", "Italy"],
  ["kr", "KR", "South Korea"],
  ["nl", "NL", "The Netherlands"],
  ["ru", "RU", "Russia"],
  ["us", "US", "United States"],
];

const COUNTRY_META_SLUGS = new Set(["country/_extras", "country/_codes", "country/_china-facts"]);

function isCountryDive(v: unknown): v is CountryDive {
  return Boolean(v && typeof v === "object" && typeof (v as Record<string, unknown>).iso2 === "string" && Array.isArray((v as Record<string, unknown>).sections));
}

function loadCountryDives(): CountryDrugList[] {
  const rows = siteContentCategory<Record<string, unknown>>("country");
  const wave2: CountryDrugList[] = [];
  const bySlug = new Map<string, Record<string, unknown>>();
  for (const row of rows) {
    if (COUNTRY_META_SLUGS.has(row.slug)) continue;
    bySlug.set(row.slug, row.data);
    if (isCountryDive(row.data)) {
      wave2.push({ iso2: row.data.iso2, name: row.data.name, drugs: row.data.drugs });
    }
  }
  wave2.sort((a, b) => a.iso2.localeCompare(b.iso2));
  const wave1: CountryDrugList[] = WAVE1_DRUG_NAMES.map(([lower, iso2, name]) => {
    const data = bySlug.get(`country/${lower}`);
    const drugs = data?.[`${iso2}_DRUGS`] as readonly string[] | undefined;
    if (!Array.isArray(drugs)) {
      throw new Error(`Missing ${iso2}_DRUGS in siteContent row country/${lower}`);
    }
    return { iso2, name, drugs };
  });
  return [...wave2, ...wave1];
}

export const COUNTRY_DIVES: CountryDrugList[] = loadCountryDives();
