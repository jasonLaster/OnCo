const ARM_ORDER = ["bare", "paper-rag", "entities", "full-graph", "guided-graph"];
const SAFE_TARGET_KEYS = ["claimId", "modelId", "cohortId", "entityId", "resultId", "pmid", "sliceId", "kind", "view", "query", "id"];

function isSafeString(s) {
  return typeof s === "string" && s.trim().length > 0 && !/(?:\/Users\/|\/home\/|\/private\/tmp\/|\/tmp\/|Bearer |sk-[a-z0-9]{16})/i.test(s);
}

function cleanString(value, maxLen = 120000) {
  if (typeof value !== "string") return "";
  return value.length > maxLen ? value.slice(0, maxLen) : value;
}

function cleanStringArray(value, limit = 120) {
  if (!Array.isArray(value)) return [];
  return value
    .filter(isSafeString)
    .map(item => item.trim())
    .slice(0, limit);
}

function flattenIds(value, limit = 80) {
  if (!Array.isArray(value)) return [];
  const flat = [];
  for (const entry of value) {
    if (Array.isArray(entry)) {
      for (const sub of entry) {
        if (typeof sub === "string") flat.push(...sub.split(","));
      }
    } else if (typeof entry === "string") {
      flat.push(...entry.split(","));
    }
  }
  return [...new Set(cleanStringArray(flat, limit))];
}

function cleanTarget(raw, search = false) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const out = {};
  for (const key of search ? ["query", "cancer", "drug", "kind"] : SAFE_TARGET_KEYS) {
    const val = raw[key];
    if (isSafeString(val)) out[key] = val.trim().slice(0, search ? 500 : 180);
  }
  if (search && Number.isInteger(raw.limit) && raw.limit > 0 && raw.limit <= 30) out.limit = raw.limit;
  return Object.keys(out).length ? out : undefined;
}

function cleanMatches(rows) {
  // Preserve rank. An incomplete projection must not turn into a zero-hit search.
  if (!Array.isArray(rows) || rows.length > 30 || !rows.every(r =>
    isSafeString(r?.id) && /^[a-zA-Z0-9_.:-]{1,180}$/.test(r.id) &&
    isSafeString(r.kind) && /^[a-zA-Z_-]{1,40}$/.test(r.kind) &&
    isSafeString(r.statement) && r.statement.length <= 4000)) return {};
  return { matches: rows.map(({ id, kind, statement }) => ({ id, kind, statement })) };
}

function cleanPaperMatches(rows) {
  // Preserve rank. An incomplete projection must not turn into a zero-hit search.
  if (!Array.isArray(rows) || rows.length > 30 || !rows.every(r =>
    isSafeString(r?.pmid) && /^\d{1,9}$/.test(r.pmid.trim()) &&
    isSafeString(r.title) && r.title.length <= 600 &&
    (r.year === undefined || (Number.isInteger(r.year) && r.year >= 1800 && r.year <= 2100)))) return {};
  return {
    matches: rows.map(({ pmid, title, year }) => ({
      pmid: pmid.trim(),
      title: title.trim(),
      ...(year !== undefined ? { year } : {}),
    })),
  };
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

function cleanDraft(tool, d, decisions) {
  const id = s => isSafeString(s) && /^[a-z0-9-]{1,180}$/.test(s);
  const ids = list => Array.isArray(list) && list.length <= 6 && list.every(id);
  const text = s => isSafeString(s) && s.length <= 600;
  if (tool === "create_claim" && id(d?.id) && text(d.statement) && text(d.limitation) && ids(d.premises)) {
    return { id: d.id, statement: d.statement, limitation: d.limitation, premises: d.premises };
  }
  if (tool === "create_decision" && id(d?.modelId) && text(d.title) && Array.isArray(d.options) &&
    d.options.length >= 2 && d.options.length <= 5 && d.options.every(o =>
      text(o?.label) && ids(o.supports) && ids(o.opposes))) {
    // Reconstruct the questions visible at this step from this answer only.
    const parent = id(d.revises) && decisions.get(d.revises);
    const inherited = parent?.patientQuestions ?? [];
    const questions = new Map(inherited.map(q => [q.question, q]));
    if (Array.isArray(d.patientQuestions) && d.patientQuestions.length <= 4) {
      for (const q of d.patientQuestions) {
        if (text(q?.ask) && text(q.question) && text(q.impact) && !questions.has(q.question)) {
          questions.set(q.question, { ask: q.ask, question: q.question, impact: q.impact });
        }
      }
    }
    const decision = { id: d.modelId, title: d.title,
      ...(parent && { revises: parent.id }),
      ...(questions.size && { patientQuestions: [...questions.values()] }),
      options: d.options.map(({ label, supports, opposes }) => ({ label, supports, opposes })) };
    decisions.set(d.modelId, decision);
    return decision;
  }
}

function cleanToolSteps(row, sessionGraph) {
  const names = cleanStringArray(row.toolNames, 120);
  const rawTrace = Array.isArray(row.toolTrace) ? row.toolTrace : [];
  const rawReads = Array.isArray(row.readIds) ? row.readIds : [];
  const rawSizes = Array.isArray(row.responseSizes) ? row.responseSizes : [];
  const count = Math.max(names.length, rawTrace.length);
  const steps = [];
  const decisions = new Map();
  for (let i = 0; i < Math.min(count, 120); i++) {
    const tr = rawTrace[i] && typeof rawTrace[i] === "object" ? rawTrace[i] : undefined;
    const tool = isSafeString(tr?.tool) ? tr.tool.trim() : names[i];
    if (!tool) continue;
    const sz = rawSizes[i] && typeof rawSizes[i] === "object" ? rawSizes[i] : undefined;
    const resultBytes =
      typeof tr?.resultBytes === "number" && Number.isFinite(tr.resultBytes)
        ? tr.resultBytes
        : typeof sz?.resultBytes === "number" && Number.isFinite(sz.resultBytes)
          ? sz.resultBytes
          : undefined;
    const originalBytes =
      typeof sz?.originalBytes === "number" && Number.isFinite(sz.originalBytes) ? sz.originalBytes : undefined;
    const stepReads = flattenIds(Array.isArray(tr?.readIds) ? tr.readIds : Array.isArray(rawReads[i]) ? rawReads[i] : typeof rawReads[i] === "string" ? [rawReads[i]] : [], 24);
    const target = cleanTarget(tr?.target, tool === "search_claims" || tool === "search_papers");
    const draft = sessionGraph && tr?.found && !tr.isError && !tr.blocked && cleanDraft(tool, tr.draft, decisions);
    const draftRead = sessionGraph && tr?.draftRead === true;
    if (tool === "get_claim" && !draftRead && target?.id && !target.claimId) target.claimId = target.id;
    steps.push({
      index: i + 1,
      tool,
      readIds: stepReads,
      ...(resultBytes !== undefined ? { resultBytes } : {}),
      ...(originalBytes !== undefined ? { originalBytes } : {}),
      ...(typeof tr?.found === "boolean" ? { found: tr.found } : {}),
      ...(typeof tr?.isError === "boolean" ? { isError: tr.isError } : {}),
      ...(tr?.blocked === true ? { blocked: true } : {}),
      ...(target ? { target } : {}),
      ...(draft ? { draft } : {}),
      ...(draftRead ? { draftRead: true } : {}),
      ...(tool === "search_claims" && !tr?.isError && !tr?.blocked ? cleanMatches(tr?.matches) : {}),
      ...(tool === "search_papers" && !tr?.isError && !tr?.blocked ? cleanPaperMatches(tr?.matches) : {}),
    });
  }
  return steps;
}

function cleanTelemetry(row, sessionGraph) {
  const num = k => (typeof row[k] === "number" && Number.isFinite(row[k]) ? row[k] : undefined);
  const toolSteps = cleanToolSteps(row, sessionGraph);
  const readIds = flattenIds(
    [
      ...(Array.isArray(row.readIds) ? row.readIds : []),
      ...toolSteps.map(s => s.readIds),
    ],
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
    toolNames: toolSteps.map(s => s.tool),
    toolSteps,
    readIds,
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
export function extractPublicRunReport(raw, caseId, claims = []) {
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
    graphSkill: raw.graphSkill === true,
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
        telemetry: cleanTelemetry(row, raw.sessionGraph === true && row.arm === "full-graph"),
      }))
      .sort(armSort);
    for (const [id, arm, index, entry] of claims) {
      if (id !== caseId) continue;
      const step = arms.find(a => a.arm === arm)?.telemetry.toolSteps?.find(s => s.index === index);
      if (!step || step.matches || step.blocked || step.isError) continue;
      if (step.tool === "get_claim" && !step.target && typeof entry === "string" && /^[a-zA-Z0-9_.:-]{1,180}$/.test(entry)) {
        step.target = { claimId: entry };
      } else if (step.tool === "search_claims" && !step.target) {
        const target = cleanTarget(entry?.target, true);
        const { matches } = cleanMatches(entry?.matches);
        if (target && matches) Object.assign(step, { target, matches, replayed: true, found: matches.length > 0 });
      } else if (step.tool === "search_papers") {
        const target = step.target
          ? { ...step.target, ...(Number.isInteger(entry?.target?.limit) && entry.target.limit > 0 && entry.target.limit <= 30 && !step.target.limit ? { limit: entry.target.limit } : {}) }
          : cleanTarget(entry?.target, true);
        const { matches } = cleanPaperMatches(entry?.matches);
        if (target && matches) Object.assign(step, { target, matches, replayed: true, found: matches.length > 0 });
      }
    }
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
