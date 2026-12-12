import { agents, type Agent } from "@/data/interactions";
import type { Situation } from "./situation";

/** All exact agent ids, including external medicines. Substrate flags describe the
 * victim, never the inhibitor itself. Some labels only flag one direction. */
export function deriveInteractionClasses(rows: readonly Agent[] = agents) {
  const ids = (matches: (a: Agent) => boolean): ReadonlySet<string> =>
    new Set(rows.filter(matches).map(a => a.id));
  return {
    qt: ids(a => !!a.props.qt),
    cyp3a4Substrates: ids(a => !!a.props.cyp3a4Substrate),
    cyp3a4InhibitorTargets: ids(a => !!a.props.cyp3a4Substrate || !!a.management?.cyp3a4Inhibitor),
    cyp3a4InducerTargets: ids(a => !!a.props.cyp3a4Substrate || !!a.management?.cyp3a4Inducer),
    cyp2d6Substrates: ids(a => !!a.props.cyp2d6Substrate),
  };
}

const classes = deriveInteractionClasses();
const byId = new Map(agents.map(a => [a.id, a]));

export type InteractionPatient = {
  cancer?: string;
  baselineQtc?: Readonly<Situation["baselineQtc"]>;
  cyp3a4Comedication?: Readonly<Situation["cyp3a4Comedication"]>;
  cyp2d6Comedication?: readonly ("none" | "strong-inhibitor")[];
  venetoclaxPhase?: "initiation" | "ramp-up" | "steady-state";
};

export type InteractionFinding = {
  drug: string;
  gate: "qt-prolongation" | "drug-interaction-cyp3a4" | "drug-interaction-cyp2d6";
  dimension: "baselineQtc" | "cyp3a4Comedication" | "cyp2d6Comedication";
  value: "qtc-over-480" | "strong-inhibitor" | "strong-inducer";
  severity: "warning" | "hold" | "contraindicated";
  detail: string;
  source: string;
};

/** Screen expanded drug ids. A class hit requests review, not an automatic
 * dose change. Keep stricter drug-specific board rules when combining alerts.
 * As in patient-safety, a disjunction including a safe value is not a confirmed exposure. */
export function evaluateInteractionGates(drugIds: readonly string[], patient: InteractionPatient): InteractionFinding[] {
  const out: InteractionFinding[] = [];
  const stated = (values: readonly string[] | undefined, value: string) =>
    !!values?.length && values.every(v => v === value);

  for (const drug of [...new Set(drugIds)].sort()) {
    const agent = byId.get(drug);
    if (!agent) continue;
    const { source, management } = agent;
    if (classes.qt.has(drug) && stated(patient.baselineQtc, "qtc-over-480")) {
      out.push({ drug, source, gate: "qt-prolongation", dimension: "baselineQtc", value: "qtc-over-480", severity: "warning",
        detail: management?.qt ?? "Review QT prolongation risk, ECG and electrolytes before treatment." });
    }

    for (const value of ["strong-inhibitor", "strong-inducer"] as const) {
      const inhibitor = value === "strong-inhibitor";
      const targets = inhibitor ? classes.cyp3a4InhibitorTargets : classes.cyp3a4InducerTargets;
      if (!targets.has(drug) || !stated(patient.cyp3a4Comedication, value)) continue;
      let detail = management?.[inhibitor ? "cyp3a4Inhibitor" : "cyp3a4Inducer"]
        ?? "Review the specific CYP3A interaction with a pharmacist. The corpus has no management instruction for this combination.";
      let severity: InteractionFinding["severity"] = "warning";
      // VENCLEXTA US prescribing information, section 2.6, table 8.
      if (drug === "venetoclax" && inhibitor) {
        if (patient.cancer === "aml") {
          detail = "In AML, reduce the venetoclax dose with a strong CYP3A inhibitor. Check the inhibitor-specific ramp-up and maintenance schedule.";
        } else if (patient.cancer === "cll" || patient.cancer === "sll") {
          if (patient.venetoclaxPhase === "steady-state") {
            detail = "After ramp-up, review alternative medicines or reduce the venetoclax dose according to the inhibitor.";
          } else {
            severity = "hold";
            detail = "Strong CYP3A inhibitors are contraindicated at CLL/SLL initiation and during ramp-up. Confirm the phase before proceeding.";
          }
        }
      }
      if (drug === "lorlatinib" && !inhibitor) severity = "contraindicated";
      out.push({ drug, source, gate: "drug-interaction-cyp3a4", dimension: "cyp3a4Comedication", value, severity, detail });
    }

    if (classes.cyp2d6Substrates.has(drug) && stated(patient.cyp2d6Comedication, "strong-inhibitor")) {
      out.push({ drug, source, gate: "drug-interaction-cyp2d6", dimension: "cyp2d6Comedication", value: "strong-inhibitor",
        severity: "warning", detail: management?.cyp2d6Inhibitor ?? "Review the effect of strong CYP2D6 inhibition on this substrate." });
    }
  }
  return out;
}
