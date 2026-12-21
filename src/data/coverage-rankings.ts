import { siteContentData } from "@/lib/convex-site";

/**
 * Which plans cover cancer care best: the data behind /coverage/rankings/.
 *
 * Rules of the file. Nothing is scored or combined: every ranking on the page is "ranked by one published
 * metric", chosen by the reader. Every number carries the year it refers to and the document it comes from.
 * A plan with no published figure for a metric shows a blank, never an estimate. Metrics are published
 * per parent organisation (KFF prior-authorisation analysis, CMS Star Ratings, Senate PSI report), so the
 * rows are parent organisations and plan types, not individual plan products. Verify with the linked
 * document before relying on a figure; insurers, contracts and rules change every year.
 */
export type Src = { label: string; url: string };

/** A published number with the year it describes and where it was published. */
export type MetricValue = { value: number; year: number; source: Src; note?: string };

/** A published statement (a finding, a rule, a count) with year and source. */
export type Fact = { text: string; year: number; source: Src };

export type UsMetricKey = "paDenialRate" | "paPerMember" | "appealRate" | "overturnRate" | "maShare" | "fiveStarContracts";

export type UsMetric = {
  key: UsMetricKey;
  label: string;
  unit: "%" | "per member" | "contracts";
  /** Which direction reads as better for a person with cancer; "neutral" when the metric is descriptive. */
  betterWhen: "lower" | "higher" | "neutral";
  year: number;
  source: Src;
  description: string;
};

export type UsPlanRow = {
  id: string;
  name: string;
  kind: "Original Medicare" | "Medicare Advantage" | "National carrier" | "Blue plans" | "Integrated system" | "Medicaid";
  /** Who it covers, one line. */
  who: string;
  /** The plan's official oncology or medical-policy page (where prior-authorisation criteria are published). */
  policy: Src;
  metrics: Partial<Record<UsMetricKey, MetricValue>>;
  facts: Fact[];
};

export type UkPlanRow = {
  id: string;
  name: string;
  kind: "NHS" | "Private medical insurance";
  /** How cancer treatment is paid for under this route, in plain words. */
  cancerCover: string;
  /** Time or money limits on cancer cover as the insurer describes them. */
  limits: string;
  /** Options that change the cancer cover (NHS top-up cover, reduced cover, upgrades). */
  options: string;
  /** The insurer's own cancer-cover page or policy documents. */
  docs: Src;
  year: number;
  note?: string;
};

export type IntlRow = {
  id: string;
  country: string;
  region?: "US" | "UK" | "EU" | "JP" | "CN" | "AU";
  /** Who pays and how prices are set, one or two sentences. */
  model: string;
  /** What the patient typically pays, as stated by the source. */
  patientShare: string;
  /** Body that decides whether a new drug is funded. */
  decider: string;
  year: number;
  source: Src;
};

const _data = siteContentData<{
  US_METRICS: UsMetric[];
  US_PLANS: UsPlanRow[];
  US_RULES: Fact[];
  US_EXTRA_SOURCES: Src[];
  PAYMENT_MECHANICS: Fact[];
  UK_ABI: Src;
  UK_PLANS: UkPlanRow[];
  INTL_ROWS: IntlRow[];
}>("guideline/coverage-rankings");

/** The metrics a reader can rank by. Each is a single published measure; none is combined with another. */
export const US_METRICS: UsMetric[] = _data.US_METRICS;
export const US_PLANS: UsPlanRow[] = _data.US_PLANS;
/** Rules that apply to everyone in a category, whichever plan they hold. Each carries the year it applies to. */
export const US_RULES: Fact[] = _data.US_RULES;
/** Extra sources named on the page. */
export const US_EXTRA_SOURCES: Src[] = _data.US_EXTRA_SOURCES;
/** How Medicare pays for a cancer drug or service, and where the public price files are. Figures only with year and source. */
export const PAYMENT_MECHANICS: Fact[] = _data.PAYMENT_MECHANICS;
export const UK_ABI: Src = _data.UK_ABI;
export const UK_PLANS: UkPlanRow[] = _data.UK_PLANS;
export const INTL_ROWS: IntlRow[] = _data.INTL_ROWS;
