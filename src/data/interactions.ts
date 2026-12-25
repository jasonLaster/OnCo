import _raw from "../../.convex-edition/client/content/interactions.json";

/**
 * Drug interaction and contraindication data for oncology products and the co-medications that most often collide
 * with them. Side data; product ids must resolve in the graph (validated by src/lib/interactions.ts) and
 * co-medications are marked `external`. Pairwise flags are derived from the pharmacological properties below
 * (CYP3A4 substrate x strong inhibitor, QT-prolonging x QT-prolonging, acid-dependent absorption x PPI, and so on)
 * by the rule engine in src/lib/interactions.ts; `pairs` records interactions the label calls out by name that the
 * rules would not derive. Every entry cites the US prescribing information (DailyMed) unless stated; CYP
 * classifications follow the FDA drug interaction tables and QT risk follows CredibleMeds where the label is silent.
 */
export type Strength = "strong" | "moderate" | "weak";

export type Severity = "contraindicated" | "major" | "moderate" | "minor";

export type Victim = "cyp3a4Inhibitor" | "cyp3a4Inducer" | "acidReducer" | "qt" | "pgpInhibitor" | "cyp2d6Inhibitor" | "cyp2c8Inhibitor" | "cyp1a2Inhibitor" | "anticoagulant";

export type AgentProps = {
  cyp3a4Substrate?: "sensitive" | "moderate";
  cyp3a4Inhibitor?: Strength;
  cyp3a4Inducer?: Strength;
  cyp2d6Substrate?: boolean;
  cyp2d6Inhibitor?: Strength;
  cyp2c8Substrate?: boolean;
  cyp2c8Inhibitor?: Strength;
  cyp1a2Substrate?: boolean;
  cyp1a2Inhibitor?: Strength;
  /** QT prolongation: "known" = label warning or CredibleMeds known risk; "possible" = conditional or possible risk. */
  qt?: "known" | "possible";
  /** Absorption falls at higher gastric pH. */
  acidDependent?: boolean;
  acidReducer?: "ppi" | "h2" | "antacid";
  pgpSubstrate?: boolean;
  pgpInhibitor?: boolean;
  anticoagulant?: boolean;
  /** Raises bleeding risk with anticoagulants or antiplatelets (e.g. BTK inhibitors, bevacizumab). */
  bleedingRisk?: boolean;
  /** Label names a warfarin interaction (usually INR rise). */
  warfarin?: string;
};

export type ExplicitPair = { with: string; severity: Severity; mechanism: string; management: string; source?: string };

export type Agent = {
  id: string;
  name: string;
  /** Co-medication with no product record in OnCo. */
  external?: boolean;
  class: string;
  props: AgentProps;
  /** What to do when this drug is the victim of the named perpetrator class. */
  management?: Partial<Record<Victim, string>>;
  /** Food effect worth a line on the label. */
  food?: string;
  /** Hepatic impairment guidance from the label. */
  hepatic?: string;
  /** Renal impairment guidance from the label. */
  renal?: string;
  pairs?: ExplicitPair[];
  source: string;
};

const _data = _raw as unknown as {
  SOURCES: { fdaCyp: { label: string; url: string; }; crediblemeds: { label: string; url: string; }; };
  agents: Agent[];
};

export const SOURCES: { fdaCyp: { label: string; url: string; }; crediblemeds: { label: string; url: string; }; } = _data.SOURCES;

/**
 * Label facts the stored interaction table does not yet hold. Encorafenib (Braftovi, sections 5.8 and 7.2; DailyMed setid
 * 235dfc38-0f0b-4037-b501-7a9f4294740c, read 2026-12-24): "BRAFTOVI is a strong CYP3A4 inducer at steady-state." The
 * pacritinib label contraindicates every strong CYP3A4 inducer. Remove an entry once the stored table carries it.
 */
const LABEL_ADDITIONS: Readonly<Record<string, { props?: AgentProps; pairs: ExplicitPair[] }>> = {
  encorafenib: {
    props: { cyp3a4Inducer: "strong" },
    pairs: [{
      with: "hormonal-contraceptive", severity: "major",
      mechanism: "Encorafenib is a strong CYP3A4 inducer at steady state and can make hormonal contraceptives ineffective.",
      management: "Use an effective non-hormonal method of contraception during treatment and for 2 weeks after the last dose.",
      source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=235dfc38-0f0b-4037-b501-7a9f4294740c",
    }],
  },
  pacritinib: {
    pairs: [{
      with: "encorafenib", severity: "contraindicated",
      mechanism: "Encorafenib is a strong CYP3A4 inducer. Rifampin, another, cut pacritinib AUC to 0.13 of its value alone.",
      management: "Contraindicated by the pacritinib label: choose another medicine or another treatment.",
    }],
  },
};

export const agents: Agent[] = _data.agents.map(a => {
  const add = LABEL_ADDITIONS[a.id];
  if (!add) return a;
  const known = new Set(a.pairs?.map(p => p.with));
  return { ...a, props: { ...a.props, ...add.props }, pairs: [...(a.pairs ?? []), ...add.pairs.filter(p => !known.has(p.with))] };
});
