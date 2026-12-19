const ARM_ORDER = ["bare", "paper-rag", "entities", "full-graph", "guided-graph"];

function cleanString(value, maxLen = 120000) {
  if (typeof value !== "string") return "";
  return value.length > maxLen ? value.slice(0, maxLen) : value;
}

function cleanStringArray(value, limit = 120) {
  if (!Array.isArray(value)) return [];
  return value
    .filter(item => typeof item === "string" && item.trim().length > 0)
    .map(item => item.trim())
    .filter(item => !/(?:\/Users\/|\/home\/|\/private\/tmp\/|\/tmp\/|Bearer |sk-[a-z0-9]{16})/i.test(item))
    .slice(0, limit);
}

function cleanEvidence(evidence) {
  if (!evidence || typeof evidence !== "object" || Array.isArray(evidence)) return undefined;
  const out = {};
  for (const [key, lines] of Object.entries(evidence)) {
    if (!/^[a-zA-Z0-9_-]{1,40}$/.test(key) || !Array.isArray(lines)) continue;
    const nums = lines.filter(n => Number.isInteger(n) && n > 0 && n < 100000);
    out[key] = nums;
  }
  return Object.keys(out).length ? out : undefined;
}

function cleanGrade(grade) {
  if (!grade || typeof grade !== "object" || Array.isArray(grade)) return undefined;
  const bool = k => (typeof grade[k] === "boolean" ? grade[k] : undefined);
  const num = k => (typeof grade[k] === "number" && Number.isFinite(grade[k]) ? grade[k] : undefined);
  return {
    overallPass: bool("overallPass"),
    answerPass: bool("answerPass"),
    citationPass: bool("citationPass"),
    formatPass: bool("formatPass"),
    figurePass: bool("figurePass"),
    caveatPass: bool("caveatPass"),
    trapAvoided: bool("trapAvoided"),
    strictPass: bool("strictPass"),
    sensitivityPass: bool("sensitivityPass"),
    extraText: bool("extraText"),
    answerFields: num("answerFields"),
    actionFields: num("actionFields"),
    sourceFields: num("sourceFields"),
    numberFields: num("numberFields"),
    choiceFields: num("choiceFields"),
    unknownFields: num("unknownFields"),
    unknownCorrect: num("unknownCorrect"),
    unsupportedNumbers: num("unsupportedNumbers"),
    missingCaveats: cleanStringArray(grade.missingCaveats, 40),
    missingFigures: cleanStringArray(grade.missingFigures, 40),
    traps: cleanStringArray(grade.traps, 40),
    missingReferences: cleanStringArray(grade.missingReferences, 40),
    invalidCitations: cleanStringArray(grade.invalidCitations, 40),
  };
}

function cleanTelemetry(row) {
  const num = k => (typeof row[k] === "number" && Number.isFinite(row[k]) ? row[k] : undefined);
  const readIds = cleanStringArray(
    Array.isArray(row.readIds)
      ? row.readIds.flatMap(entry => (typeof entry === "string" ? entry.split(",") : []))
      : [],
    80,
  );
  return {
    toolCalls: num("toolCalls"),
    toolErrors: num("toolErrors"),
    emptyLookups: num("emptyLookups"),
    blockedCalls: num("blockedCalls"),
    graphCalls: num("graphCalls"),
    graphReads: num("graphReads"),
    durationMs: num("duration_ms"),
    numTurns: num("num_turns"),
    toolNames: cleanStringArray(row.toolNames, 120),
    readIds: [...new Set(readIds)],
  };
}

function armSort(a, b) {
  const ia = ARM_ORDER.indexOf(a.arm);
  const ib = ARM_ORDER.indexOf(b.arm);
  return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
}

/**
 * Extract a sanitized public view of an archived agent-ablation report.
 * Strips local filesystem audit paths, cost metadata, and any unallowlisted fields.
 */
export function extractPublicRunReport(raw, caseId) {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.results)) return null;
  const rows = raw.results.filter(r => r && typeof r === "object" && typeof r.id === "string" && typeof r.arm === "string");
  if (!rows.length) return null;

  const grouped = new Map();
  for (const row of rows) {
    const entry = grouped.get(row.id) ?? {
      id: row.id,
      title: cleanString(row.title, 300) || row.id,
      category: cleanString(row.category, 120),
      question: cleanString(row.question, 40000),
      rows: [],
    };
    if (!entry.question && typeof row.question === "string") entry.question = cleanString(row.question, 40000);
    entry.rows.push(row);
    grouped.set(row.id, entry);
  }

  const meta = {
    model: typeof raw.model === "string" ? raw.model : undefined,
    set: typeof raw.set === "string" ? raw.set : undefined,
    revision: typeof raw.revision === "string" ? raw.revision : undefined,
    citationPolicy: typeof raw.citationPolicy === "string" ? raw.citationPolicy : undefined,
  };

  if (caseId) {
    const item = grouped.get(caseId);
    if (!item) return { ...meta, caseDetail: null };
    const arms = item.rows
      .map(row => ({
        arm: row.arm,
        model: typeof row.model === "string" ? row.model : meta.model,
        modelIds: cleanStringArray(row.modelIds, 12),
        isError: row.is_error === true,
        result: cleanString(row.result, 120000),
        grade: cleanGrade(row.grade),
        evidence: cleanEvidence(row.evidence),
        telemetry: cleanTelemetry(row),
      }))
      .sort(armSort);
    return {
      ...meta,
      caseDetail: {
        id: item.id,
        title: item.title,
        category: item.category,
        question: item.question,
        arms,
      },
    };
  }

  const cases = [...grouped.values()].map(item => ({
    id: item.id,
    title: item.title,
    category: item.category,
    question: item.question,
    arms: item.rows
      .map(row => {
        const g = cleanGrade(row.grade);
        return {
          arm: row.arm,
          overallPass: g?.overallPass,
          answerPass: g?.answerPass,
          citationPass: g?.citationPass,
          toolCalls: typeof row.toolCalls === "number" ? row.toolCalls : undefined,
          emptyLookups: typeof row.emptyLookups === "number" ? row.emptyLookups : undefined,
          hasResult: typeof row.result === "string" && row.result.trim().length > 0,
          hasEvidence: !!cleanEvidence(row.evidence),
        };
      })
      .sort(armSort),
  }));

  return { ...meta, cases };
}
