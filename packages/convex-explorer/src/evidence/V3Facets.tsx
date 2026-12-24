import type { Fields, Json, ResultFacets, TrialSpecRecord, TrialSpecValue } from "../api";
import { passageSectionLine } from "./passageSection";
import { buildTrialSpecFeedbackDraft } from "./trialSpecsModel";
import { useReaderFeedback } from "./ReaderFeedback";
import { ClinicalTermTip, type ClinicalTermId } from "./ClinicalTerms";
import { endpointFacet, protocolSummariesOf, subgroupFacet, subgroupTimingFacet, timeOriginFacet, type FacetChip } from "./model";

function Chip({ chip }: { chip: FacetChip }) {
  return (
    <span className={"v3-chip is-" + chip.tone} title={chip.title}>
      {chip.text}
    </span>
  );
}

/**
 * Schema v3 facets of one paper result: the canonical endpoint with who decided it, and the subgroup family with its
 * levels, formation time and flags. Renders nothing for a row the version 3 registries do not describe.
 */
export function ResultFacetStrip({
  facets,
  bodyShowsSubgroup,
  bodyShowsFormedAt,
}: {
  facets?: ResultFacets;
  bodyShowsSubgroup?: boolean;
  bodyShowsFormedAt?: boolean;
}) {
  const endpoint = endpointFacet(facets);
  const subgroup = subgroupFacet(facets, bodyShowsSubgroup, bodyShowsFormedAt);
  const timing = subgroupTimingFacet(facets);
  const origin = timeOriginFacet(facets);
  if (!endpoint && !subgroup && !timing && !origin) return null;
  return (
    <div className="v3-facets" data-testid="v3-facets">
      {endpoint && (
        <div className="v3-facet-row">
          <span className="v3-facet-label">Endpoint</span>
          <code className="v3-code">{endpoint.code}</code>
          {endpoint.family && <span className="v3-family">{endpoint.family}</span>}
          <Chip chip={endpoint.from} />
        </div>
      )}
      {subgroup && (
        <div className="v3-facet-row">
          <span className="v3-facet-label">Subgroup</span>
          {subgroup.family && <strong>{subgroup.family}</strong>}
          {subgroup.strata.length > 0 && <span className="v3-family">{subgroup.strata.join(" · ")}</span>}
          {subgroup.chips.map(c => (
            <Chip key={c.text} chip={c} />
          ))}
        </div>
      )}
      {timing && (
        <div className="v3-facet-row">
          <span className="v3-facet-label">Subgroup timing</span>
          <span>{timing.text}</span>
          {timing.chip && <Chip chip={timing.chip} />}
        </div>
      )}
      {origin && (
        <div className="v3-facet-row">
          <span className="v3-facet-label">Time origin</span>
          <span>{origin.text}</span>
          {origin.chip && <Chip chip={origin.chip} />}
        </div>
      )}
    </div>
  );
}

/** What each protocol spec naming this trial obliges: its authority, gate strength, bounds and therapy rules. */
export function ProtocolSummarySection({ payload }: { payload: Fields }) {
  const specs = protocolSummariesOf(payload);
  if (!specs.length) return null;
  return (
    <section className="section-block" data-testid="protocol-summaries">
      <div className="section-label">Protocol eligibility ({specs.length})</div>
      <div className="u-stack">
        {specs.map(s => (
          <article key={s.specId} className="u-card">
            <div className="u-card-top">
              <span className="u-card-kind">{s.authority}</span>
              <span className="v3-chip is-plain">{s.gate}</span>
              {s.sourceCount > 0 && (
                <span
                  className="v3-chip is-proposed"
                  data-testid="protocol-summary-provenance"
                  data-trust="quoted"
                  title="Compiled from quoted protocol sources; not individually second-model audited like Trial eligibility specs"
                >
                  Source-quoted
                </span>
              )}
              {s.consensus && <span className="v3-chip is-plain">Consensus: {s.consensus}</span>}
              {s.supersededBy && (
                <span className="v3-chip is-warn" title={`Readers apply ${s.supersededBy} in its place`}>
                  Superseded
                </span>
              )}
            </div>
            {s.cohorts.length > 0 && (
              <p className="u-card-meta" data-testid="protocol-cohorts">
                Applies to cohort{s.cohorts.length === 1 ? "" : "s"}: {s.cohorts.join(", ")}
              </p>
            )}
            {s.eligibility.length > 0 ? (
              <p className="u-card-meta">{s.eligibility.join(" · ")}</p>
            ) : (
              <p className="u-card-meta">No fitness or organ bounds stated.</p>
            )}
            {s.caveats.length > 0 && (
              <ul className="v3-rules" data-testid="protocol-caveats">
                {s.caveats.map((c, i) => (
                  <li key={i} className="v3-family">
                    {c}
                  </li>
                ))}
              </ul>
            )}
            {s.therapyRules.length > 0 && (
              <ul className="v3-rules">
                {s.therapyRules.map((r, i) => (
                  <li key={i}>
                    <span className={"v3-chip is-" + (r.rule === "excluded" ? "warn" : "plain")}>{r.rule}</span>{" "}
                    {r.agent}
                    {r.phase && <span className="v3-family"> · {r.phase}</span>}
                    {r.timing && <span className="v3-family" data-testid="rule-timing"> · {r.timing}</span>}
                    {r.note && <span className="v3-family"> · {r.note}</span>}
                  </li>
                ))}
                {s.therapyRuleCount > s.therapyRules.length && (
                  <li className="v3-family">and {s.therapyRuleCount - s.therapyRules.length} more therapy rules</li>
                )}
              </ul>
            )}
            <p className="u-card-meta">
              {[
                s.biomarkerGateCount > 0 && `${s.biomarkerGateCount} biomarker gate${s.biomarkerGateCount === 1 ? "" : "s"}`,
                s.hasDiseaseGates && "disease gates",
                s.amendmentCount > 0 && `${s.amendmentCount} amendment${s.amendmentCount === 1 ? "" : "s"}`,
                `${s.sourceCount} quoted source${s.sourceCount === 1 ? "" : "s"}`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}

const SPEC_AUTHORITY_LABELS: Record<string, string> = {
  "randomized-protocol": "Randomized protocol",
  "single-arm-protocol": "Single-arm protocol",
  "observational-cohort": "Observational cohort",
  "regulatory-label": "Regulatory label",
  guideline: "Guideline",
  "consensus-vote": "Consensus vote",
};

const SPEC_GATE_LABELS: Record<string, string> = {
  "trial-eligibility": "Trial eligibility",
  "conclusion-condition": "Conclusion condition",
  "label-indication": "Label indication",
  "safety-contraindication": "Safety contraindication",
  "consensus-recommendation": "Consensus recommendation",
};

const SPEC_FIELD_TERM: Partial<Record<string, ClinicalTermId>> = {
  "fitness.ecogMax": "ecog",
  "enrolled.ecog2Percent": "ecog",
  "renal.minCrCl": "crcl",
  "cardiac.lvefMin": "lvef",
  "hepatic.childPugh": "child-pugh",
  "cns.policy": "cns",
  "enrolled.cnsPercent": "cns",
  "pulmonary.priorIldPneumonitis": "ild",
};

const SPEC_FIELD_LABELS: Record<string, string> = {
  "fitness.ageMin": "Minimum age",
  "fitness.ageMax": "Maximum age",
  "fitness.ecogMax": "ECOG performance status",
  "fitness.kpsMin": "Karnofsky performance status",
  "cns.policy": "Brain or CNS metastases",
  "cns.leptomeningeal": "Leptomeningeal disease",
  "renal.minCrCl": "Minimum kidney function (CrCl)",
  "renal.serumCrAlt": "Serum creatinine alternative",
  "cardiac.lvefMin": "Minimum heart pumping function (LVEF)",
  "cardiac.qtcFMaxMs": "Maximum QTcF interval",
  "hepatic.childPugh": "Liver function (Child-Pugh)",
  "pulmonary.priorIldPneumonitis": "Prior lung inflammation (ILD / pneumonitis)",
  "diseaseGates.stageAtEntry": "Cancer stage at entry",
  "diseaseGates.operability": "Whether surgery is possible",
  "diseaseGates.histologyRequired": "Required tumor histology",
  crossover: "Treatment crossover",
  authorityKind: "Trial design",
  "enrolled.medianAge": "Enrolled median age",
  "enrolled.ecog2Percent": "Enrolled ECOG ≥ 2 share",
  "enrolled.cnsPercent": "Enrolled brain / CNS metastasis share",
  "enrolled.age75PlusPercent": "Enrolled age ≥ 75 share",
};

const LEADING_NEGATED_EXCLUSION =
  /^\s*(?:[*•-]|\d+(?:\.\d+)*[.)]?|[a-z][.)])?\s*(?:(?:no|not|without|never|none)\b|free of\b|absence of\b|(?:(?:patients?|subjects?|participants?)\s+|there\s+)(?:(?:must|may|should|shall|will|can)\s+)?(?:not\b|cannot\b|(?:have|has|be)\s+(?:no|not|never)\b|with no\b|without\b))|\b(?:patients?|subjects?|participants?)\s+(?:must|should|shall|may)\s+(?:have\s+)?(?:no|not)\b/i;

const BIOMARKER_REQ_LABELS: Record<string, string> = {
  "required-positive": "required positive",
  "required-negative": "required negative",
  "testing-required": "testing required",
  excluded: "excluded",
  permitted: "permitted",
};

const SPECIMEN_LABELS: Record<string, string> = {
  "germline-blood": "germline blood",
  "tumour-tissue": "tumor tissue",
  "blood-ctdna": "blood ctDNA",
  "plasma-ctdna": "plasma ctDNA",
  other: "other specimen",
};

const TIMING_LABELS: Record<string, string> = {
  pretreatment: "pretreatment",
  "at-diagnosis": "at diagnosis",
  "post-neoadjuvant": "after neoadjuvant therapy",
  "post-all-local-therapy": "after local therapy",
  other: "other timing",
};

function hasOnlyKnownKeys(obj: Record<string, Json>, known: ReadonlySet<string>): boolean {
  return Object.keys(obj).every(k => known.has(k));
}

function formatTimeWindow(raw: Json): string | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const tw = raw as Record<string, Json>;
  if (!hasOnlyKnownKeys(tw, new Set(["min", "max", "unit", "measures", "direction", "relativeTo"]))) return null;
  const unit = typeof tw.unit === "string" ? tw.unit : "";
  const measures = tw.measures === "last-dose" ? "last dose" : tw.measures === "completion" ? "completion" : "";
  const direction = typeof tw.direction === "string" ? tw.direction : "";
  const relativeTo = typeof tw.relativeTo === "string" ? tw.relativeTo : "";
  if (!unit || !measures || !direction || !relativeTo) return null;
  const hasMin = typeof tw.min === "number";
  const hasMax = typeof tw.max === "number";
  if (!hasMin && !hasMax) return null;
  const span = hasMin && hasMax ? `${tw.min}–${tw.max} ${unit}` : hasMin ? `at least ${tw.min} ${unit}` : `within ${tw.max} ${unit}`;
  return `${measures} ${span} ${direction} ${relativeTo}`;
}

function formatPositivityRule(raw: Json): string | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const pr = raw as Record<string, Json>;
  if (!hasOnlyKnownKeys(pr, new Set(["text", "comparator", "thresholdPercent", "classifiesAs"]))) return null;
  const hasCutoff =
    typeof pr.comparator === "string" &&
    typeof pr.thresholdPercent === "number" &&
    typeof pr.classifiesAs === "string";
  if (hasCutoff) {
    return `cutoff ${pr.comparator} ${pr.thresholdPercent}% classified as ${pr.classifiesAs}`;
  }
  if (typeof pr.text === "string" && pr.text.trim()) return pr.text.trim();
  return null;
}

function formatCalendarDuration(raw: Json): string | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const cd = raw as Record<string, Json>;
  if (!hasOnlyKnownKeys(cd, new Set(["value", "unit", "approximate"]))) return null;
  if (typeof cd.value !== "number" || typeof cd.unit !== "string") return null;
  return `${cd.approximate ? "about " : ""}${cd.value} ${cd.unit}`;
}

export function specFieldLabel(path: string): string {
  if (SPEC_FIELD_LABELS[path]) return SPEC_FIELD_LABELS[path];
  if (path.startsWith("arms[") && path.includes(".schedules[")) return "Treatment schedule";
  if (path.startsWith("arms[")) return "Trial arm";
  if (path.startsWith("diseaseGates.otherCriteria[")) return "Eligibility criterion";
  if (path.startsWith("biomarkerGates[")) return "Biomarker requirement";
  if (path.startsWith("therapyRules[")) return "Prior or concurrent therapy";
  if (path.startsWith("unverified.")) return `Unverified ${path.slice(11)} limit`;
  return path;
}

/**
 * Format a releasable protocol spec value in plain words without losing any qualifier.
 * Returns `null` (omitting the value) if an object contains an unrecognized field or qualifier
 * rather than silently dropping it or dumping raw JSON.
 */
export function formatSpecValue(path: string, value: Json, spec?: Fields): string | null {
  if (value === null && path.startsWith("unverified.")) return "Limit stated in registry (see quote)";
  if (value === null || value === undefined) return null;

  const renalObj = spec?.renal && typeof spec.renal === "object" && !Array.isArray(spec.renal) ? (spec.renal as Fields) : undefined;
  const cardiacObj = spec?.cardiac && typeof spec.cardiac === "object" && !Array.isArray(spec.cardiac) ? (spec.cardiac as Fields) : undefined;

  if (typeof value === "number") {
    if (path === "fitness.ageMin") return `≥ ${value} years`;
    if (path === "fitness.ageMax") return `≤ ${value} years`;
    if (path === "fitness.ecogMax") return `≤ ${value}`;
    if (path === "fitness.kpsMin") return `≥ ${value}`;
    if (path === "renal.minCrCl") return `${renalObj?.exclusive === true ? ">" : "≥"} ${value} mL/min`;
    if (path === "cardiac.lvefMin") return `${cardiacObj?.lvefExclusive === true ? ">" : "≥"} ${value}%`;
    return String(value);
  }
  if (typeof value === "string") return value.trim() || null;
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) {
    const parts = value.map(item => formatSpecValue(path, item, spec));
    if (parts.some(p => p === null)) return null;
    return parts.join(", ");
  }

  const obj = value as Record<string, Json>;

  if (path.startsWith("arms[") && path.includes(".schedules[")) {
    if (!hasOnlyKnownKeys(obj, new Set(["cycles", "fractions", "calendarDuration", "description"]))) return null;
    const parts: string[] = [];
    if (typeof obj.cycles === "number") parts.push(`${obj.cycles} cycle${obj.cycles === 1 ? "" : "s"}`);
    if (typeof obj.fractions === "number") parts.push(`${obj.fractions} fraction${obj.fractions === 1 ? "" : "s"}`);
    if (obj.calendarDuration !== undefined) {
      const dur = formatCalendarDuration(obj.calendarDuration);
      if (!dur) return null;
      parts.push(dur);
    }
    if (typeof obj.description === "string" && obj.description.trim()) parts.push(obj.description.trim());
    return parts.length ? parts.join(" · ") : null;
  }

  if (path.startsWith("arms[")) {
    if (!hasOnlyKnownKeys(obj, new Set(["key", "label", "role", "regimen", "schedules"]))) return null;
    const labelText = typeof obj.label === "string" ? obj.label.trim() : "";
    const roleText = typeof obj.role === "string" ? obj.role.replace(/-/g, " ") : "";
    const regimenText = typeof obj.regimen === "string" ? obj.regimen.trim() : "";
    if (!labelText) return null;
    return [labelText, roleText && `(${roleText})`, regimenText && `— ${regimenText}`].filter(Boolean).join(" ");
  }

  if (path === "crossover") {
    if (!hasOnlyKnownKeys(obj, new Set(["allowed", "actualControlRatePercent", "trigger"]))) return null;
    if (typeof obj.allowed !== "boolean") return null;
    const parts: string[] = [obj.allowed ? "Crossover allowed" : "Crossover not allowed"];
    if (typeof obj.actualControlRatePercent === "number") {
      parts.push(`${obj.actualControlRatePercent}% of control arm crossed over`);
    }
    if (typeof obj.trigger === "string" && obj.trigger.trim()) {
      parts.push(`when: ${obj.trigger.trim()}`);
    }
    return parts.join(" · ");
  }

  if (path.startsWith("therapyRules[")) {
    if (!hasOnlyKnownKeys(obj, new Set(["agentOrClass", "phase", "rule", "timeWindow", "note", "sources"]))) return null;
    const rule = typeof obj.rule === "string" ? obj.rule : "";
    const agent = typeof obj.agentOrClass === "string" ? obj.agentOrClass.trim() : "";
    const phase = typeof obj.phase === "string" ? obj.phase : "";
    if (!rule || !agent) return null;
    const head = `${rule.charAt(0).toUpperCase() + rule.slice(1)}: ${agent}${phase ? ` (${phase})` : ""}`;
    const parts = [head];
    if (obj.timeWindow !== undefined) {
      const tw = formatTimeWindow(obj.timeWindow);
      if (!tw) return null;
      // On an excluded therapy a minimum is the washout that lets a patient in, not the period that bars them.
      const w = obj.timeWindow as Record<string, Json>;
      const washout = rule === "excluded" && typeof w.min === "number";
      if (washout && typeof w.max === "number") return null;
      parts.push(washout ? `unless ${tw.replace(" at least ", " was at least ")}` : tw);
    }
    if (typeof obj.note === "string" && obj.note.trim()) parts.push(obj.note.trim());
    return parts.join(" · ");
  }

  if (path.startsWith("biomarkerGates[")) {
    if (!hasOnlyKnownKeys(obj, new Set(["marker", "requirement", "specimen", "collectionTiming", "assay", "positivityRule", "requiredConfirmed"]))) {
      return null;
    }
    const marker = typeof obj.marker === "string" ? obj.marker.trim() : "";
    const reqKey = typeof obj.requirement === "string" ? obj.requirement : "";
    const req = BIOMARKER_REQ_LABELS[reqKey];
    if (!marker || !req) return null;
    const parts = [`${marker} (${req})`];
    if (obj.positivityRule !== undefined) {
      const pr = formatPositivityRule(obj.positivityRule);
      if (!pr) return null;
      parts.push(pr);
    }
    if (typeof obj.assay === "string" && obj.assay.trim()) parts.push(`assay: ${obj.assay.trim()}`);
    if (typeof obj.specimen === "string") {
      const sp = SPECIMEN_LABELS[obj.specimen];
      if (!sp) return null;
      parts.push(sp);
    }
    if (typeof obj.collectionTiming === "string") {
      const ct = TIMING_LABELS[obj.collectionTiming];
      if (!ct) return null;
      parts.push(ct);
    }
    if (obj.requiredConfirmed === true) parts.push("confirmed result required");
    return parts.join(" · ");
  }

  if (path.startsWith("diseaseGates.otherCriteria[")) {
    if (!hasOnlyKnownKeys(obj, new Set(["criterion", "requirement", "text"]))) return null;
    const req = typeof obj.requirement === "string" ? obj.requirement : "";
    const crit = typeof obj.criterion === "string" ? obj.criterion.trim().replace(/^[*•]\s+/, "") : "";
    if (!req || !crit) return null;
    // Never render "Excluded: No ..." which would invert the criterion's meaning.
    if (req === "excluded" && LEADING_NEGATED_EXCLUSION.test(crit)) return null;
    const prefix = req === "required" ? "Required" : req === "excluded" ? "Excluded" : req === "permitted" ? "Permitted" : "";
    if (!prefix) return null;
    return `${prefix}: ${crit}`;
  }

  if (path === "diseaseGates.stageAtEntry") {
    if (!hasOnlyKnownKeys(obj, new Set(["basis", "stages", "text"]))) return null;
    if (!Array.isArray(obj.stages) || !obj.stages.every(s => typeof s === "string")) return null;
    const basis = typeof obj.basis === "string" ? obj.basis.replace(/-/g, " ") : "";
    return [obj.stages.join(", "), basis && `(${basis})`].filter(Boolean).join(" ");
  }

  if (path === "diseaseGates.operability") {
    if (!hasOnlyKnownKeys(obj, new Set(["requirement", "text"]))) return null;
    return typeof obj.requirement === "string" ? obj.requirement.replace(/-/g, " ") : null;
  }

  if (path === "diseaseGates.histologyRequired") {
    if (!hasOnlyKnownKeys(obj, new Set(["histologies", "text"]))) return null;
    if (!Array.isArray(obj.histologies) || !obj.histologies.every(s => typeof s === "string")) return null;
    return obj.histologies.join(", ");
  }

  if (path === "cardiac.qtcFMaxMs") {
    if (!hasOnlyKnownKeys(obj, new Set(["male", "female", "exclusive"]))) return null;
    if (typeof obj.male !== "number" || typeof obj.female !== "number" || typeof obj.exclusive !== "boolean") return null;
    const op = obj.exclusive ? "<" : "≤";
    return `male ${op} ${obj.male} ms, female ${op} ${obj.female} ms`;
  }

  // Unknown object shape: omit rather than silently dropping fields or dumping raw JSON.
  return null;
}

function fillMethodChip(fillMethod: TrialSpecValue["fillMethod"]): FacetChip {
  if (fillMethod === "code-copied") {
    return {
      text: "Copied from registry",
      tone: "decided",
      title: "Copied directly from structured ClinicalTrials.gov registry fields",
    };
  }
  return {
    text: "Extracted from registry text",
    tone: "proposed",
    title: "Extracted from ClinicalTrials.gov eligibility text by a model and checked by a second model, not by a clinician",
  };
}

function formatPatientGap(gap: string): string | null {
  if (/^No claim rests on this trial's results alone/i.test(gap)) return null;
  if (/^No typed pivotal criterion/i.test(gap)) return null;
  if (/^An observational study imposes no gate/i.test(gap)) return null;
  if (/^ecogMax:/i.test(gap)) return "ECOG performance status was not captured here; check the registry entry.";
  if (/^renal:/i.test(gap)) return "Minimum kidney function (CrCl) was not captured here; check the registry entry.";
  if (/^cardiac:/i.test(gap)) return "Minimum heart function (LVEF) was not captured here; check the registry entry.";
  if (/^stage:/i.test(gap)) return "Cancer stage at entry was not captured here; check the registry entry.";
  if (/paper-quoted model value/i.test(gap)) {
    return "Details reported only in linked papers are not shown yet because they have not passed our accuracy check.";
  }
  if (/excluded after audit/i.test(gap)) {
    return "Some automatically extracted items were left out after a second-model accuracy check.";
  }
  if (/^No criterion is copied by code:/i.test(gap)) {
    return "Eligibility criteria vary by group or arm and were not copied automatically.";
  }
  if (/eligibility items were not copied:/i.test(gap)) {
    return "Some complex eligibility lines were not copied automatically; check the full registry entry for complete criteria.";
  }
  return gap;
}

/**
 * Audited protocol spec for a trial (Schema v3, TS-SERVE).
 * Renders nothing when no audited spec is available for the trial.
 * Shows only releasable values from ClinicalTrials.gov, how each value was filled,
 * its verbatim quote and source link, verbatim registry passages for withheld classes,
 * and what is missing.
 */
/**
 * Suppress the raw registry `section` chip (`inclusion` / `exclusion`) when the
 * structured value already carries an explicit polarity that contradicts the
 * chunker's section label (e.g. a multi-cohort inclusion biomarker mis-tagged
 * as `exclusion` by the registry text splitter).
 */
export function shouldShowSectionChip(item: Pick<TrialSpecValue, "path" | "value" | "section">): boolean {
  if (!item.section) return false;
  if (item.value && typeof item.value === "object" && !Array.isArray(item.value)) {
    const rec = item.value as Record<string, Json>;
    if (item.path.startsWith("biomarkerGates[")) {
      const req = rec.requirement;
      if (
        item.section === "exclusion" &&
        (req === "required-positive" || req === "required-negative" || req === "testing-required")
      ) {
        return false;
      }
    }
    if (item.path.startsWith("therapyRules[")) {
      const rule = rec.rule;
      if ((item.section === "exclusion" && rule === "required") || (item.section === "inclusion" && rule === "excluded")) {
        return false;
      }
    }
  }
  return true;
}

export function TrialSpecSection({ trialSpec }: { trialSpec?: TrialSpecRecord | null }) {
  if (!trialSpec) return null;

  const authority = SPEC_AUTHORITY_LABELS[trialSpec.authorityKind] ?? trialSpec.authorityKind;
  const gateLabel = SPEC_GATE_LABELS[trialSpec.gateStrength] ?? trialSpec.gateStrength;
  const { openFeedback } = useReaderFeedback();
  const renderedValues = (trialSpec.values ?? [])
    .map(item => ({ item, formatted: formatSpecValue(item.path, item.value, trialSpec.spec) }))
    .filter((entry): entry is { item: TrialSpecValue; formatted: string } => entry.formatted !== null);
  const passages = (trialSpec.passages ?? []).filter(p => Boolean(p && p.text?.trim()));
  const gaps = [...new Set((trialSpec.gaps ?? []).map(formatPatientGap).filter((g): g is string => g !== null))];

  return (
    <section className="section-block" data-testid="trial-spec">
      <div className="section-label">Trial eligibility and protocol details</div>
      <article className="u-card">
        <div className="u-card-top">
          <span className="u-card-kind">{authority}</span>
          <span className="v3-chip is-plain">{gateLabel}</span>
        </div>
        <p className="u-card-meta" data-testid="trial-spec-counts">
          {[
            trialSpec.codeValueCount > 0 && `${trialSpec.codeValueCount} copied from ClinicalTrials.gov`,
            trialSpec.modelValueCount > 0 && `${trialSpec.modelValueCount} extracted from registry text`,
          ]
            .filter(Boolean)
            .join(" · ")}
          {" · "}Checked by a second model, not by a clinician.
        </p>

        {renderedValues.length > 0 ? (
          <ul className="v3-rules" data-testid="trial-spec-values">
            {renderedValues.map(({ item, formatted }, idx) => {
              const termId = SPEC_FIELD_TERM[item.path];
              return (
              <li key={`${item.path}-${idx}`} data-trust="checked">
                <div>
                  <strong>{specFieldLabel(item.path)}</strong>
                  {termId ? <>{" "}<ClinicalTermTip term={termId} /></> : null}: {formatted}{" "}
                  <span
                    className="v3-chip is-decided"
                    title="Checked: passed 2% second-model audit bar (not clinician-reviewed)"
                  >
                    Audited
                  </span>{" "}
                  <Chip chip={fillMethodChip(item.fillMethod)} />
                  {shouldShowSectionChip(item) && <span className="v3-chip is-plain">{item.section}</span>}{" "}
                  <button
                    type="button"
                    className="ts-feedback-link"
                    data-feedback-trigger="trial-spec-value"
                    onClick={() =>
                      openFeedback(
                        buildTrialSpecFeedbackDraft({
                          trialId: trialSpec.trialId,
                          studyLabel: trialSpec.studyLabel,
                          nctId: trialSpec.nctId,
                          path: item.path,
                          tier: "Audited",
                          value: formatted,
                          quote: item.quote,
                        }),
                      )
                    }
                  >
                    Feedback
                  </button>
                </div>
                {item.quote && (
                  <div className="v3-family">
                    “{item.quote}”{" "}
                    {item.sourceUrl ? (
                      <a href={item.sourceUrl} target="_blank" rel="noreferrer" className="u-link">
                        {item.sourceLabel || "ClinicalTrials.gov"}
                      </a>
                    ) : (
                      <span>{item.sourceLabel}</span>
                    )}
                  </div>
                )}
              </li>
              );
            })}
          </ul>
        ) : passages.length === 0 ? (
          <p className="u-card-meta">No protocol values are available to display.</p>
        ) : null}

        {passages.length > 0 && (
          <div className="v3-passages" data-testid="trial-spec-passages">
            {passages.map((p, idx) => {
              const secLine = passageSectionLine(p.section);
              return (
                <div key={`${p.topic}-${idx}`} className="v3-passage" data-testid="trial-spec-passage" data-trust="quoted">
                  <div className="v3-passage-head">
                    <strong>{p.heading}</strong>
                    <span
                      className="v3-chip is-decided"
                      title="Quoted: copied directly from ClinicalTrials.gov registry text"
                    >
                      Verbatim passage
                    </span>
                    <button
                      type="button"
                      className="ts-feedback-link"
                      data-feedback-trigger="trial-spec-passage"
                      onClick={() =>
                        openFeedback(
                          buildTrialSpecFeedbackDraft({
                            trialId: trialSpec.trialId,
                            studyLabel: trialSpec.studyLabel,
                            nctId: trialSpec.nctId,
                            path: `passage:${p.topic}`,
                            tier: "Verbatim passage",
                            quote: p.text,
                          }),
                        )
                      }
                    >
                      Feedback
                    </button>
                  </div>
                  {secLine && <div className="v3-passage-meta">{secLine}</div>}
                  {p.leadIns.length > 0 && (
                    <div className="v3-passage-leadins">
                      {p.leadIns.map((lead, lIdx) => (
                        <div key={lIdx}>{lead}</div>
                      ))}
                    </div>
                  )}
                  <blockquote className="v3-passage-quote">{p.text.replace(/^(\s*)\* /gm, "$1• ")}</blockquote>
                  <div className="v3-passage-source">
                    {p.sourceUrl ? (
                      <a href={p.sourceUrl} target="_blank" rel="noreferrer" className="u-link">
                        {p.sourceLabel || "ClinicalTrials.gov"}
                      </a>
                    ) : (
                      <span>{p.sourceLabel}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {trialSpec.gate && (
          <div className="v3-facets" data-testid="trial-spec-gate">
            <div className="v3-facet-row">
              <span className="v3-facet-label">Key eligibility condition</span>
              <span>
                {trialSpec.gate.reversalTriggers[0]?.condition?.path
                  ? specFieldLabel(trialSpec.gate.reversalTriggers[0].condition.path)
                  : "Trial entry rule"}
              </span>
              <span className="v3-family">
                Applies to {trialSpec.gate.claimIds.length} linked finding{trialSpec.gate.claimIds.length === 1 ? "" : "s"}
              </span>
            </div>
          </div>
        )}

        {gaps.length > 0 && (
          <div data-testid="trial-spec-gaps">
            <p className="u-card-meta">
              <strong>Not recorded here ({gaps.length})</strong>
            </p>
            <ul className="v3-rules">
              {gaps.map((gap, idx) => (
                <li key={idx} className="v3-family">
                  {gap}
                </li>
              ))}
            </ul>
          </div>
        )}
      </article>
    </section>
  );
}
