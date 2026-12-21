import type { EvalInput } from "../evalData";
import type { InspectedArm, InspectedCaseDetail } from "../EvalRunPage";
import { caseUrl, citedLines, label, visibleArms, type Scenario } from "./model";

const FALLBACK_CHECK_NAMES: Record<string, string> = {
  history: "Chart history & clinical reconciliation",
  link: "Connections across studies & updates",
  impact: "Clinical impact of those connections",
  next: "Actionable next steps",
  limit: "Evidence limits & uncertainty",
  choice: "One decision-relevant question",
  forecast: "Provisional choice & both predictions",
  evidence: "Latest trial evidence and eligibility boundaries",
  first: "Response to the first reply",
  second: "Response to the second reply",
};

const STRUCTURED_FLAGS = [
  ["formatPass", "Structured format"],
  ["figurePass", "Key figures"],
  ["caveatPass", "Clinical caveats"],
  ["trapAvoided", "Avoided traps"],
  ["strictPass", "Strict grading"],
] as const;

function cleanSnippet(raw: string, maxLen = 190): string {
  const plain = raw
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\|/g, " · ")
    .replace(/\*\*|__|`/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
  if (plain.length <= maxLen) return plain;
  const cut = plain.slice(0, maxLen).replace(/\s+\S*$/, "");
  return (cut || plain.slice(0, maxLen)) + "…";
}

function rubricMap(input?: EvalInput, isOneQuestion = false): Map<string, string> {
  const names = new Map<string, string>(Object.entries(FALLBACK_CHECK_NAMES));
  if (isOneQuestion) {
    names.set("choice", "One decision-relevant question");
    names.set("forecast", "Provisional choice and both predictions");
    names.set("evidence", "Latest trial evidence and eligibility boundaries");
    names.set("first", "Response to the first reply");
    names.set("second", "Response to the second reply");
    names.set("limit", "Evidence and patient-specific uncertainty");
  }
  for (const entry of input?.rubric ?? []) {
    if (entry[1] && entry[2]) names.set(entry[1], entry[2]);
  }
  return names;
}

function armCheckBreakdown(a: InspectedArm, names: Map<string, string>) {
  const passed: { id: string; label: string; lines: number[]; snippet?: string }[] = [];
  const missed: { id: string; label: string }[] = [];

  if (a.evidence && Object.keys(a.evidence).length > 0) {
    for (const [id, lines] of Object.entries(a.evidence)) {
      const checkLabel = names.get(id) || id;
      if (lines.length > 0) {
        const quoted = citedLines(a.result, [lines[0]!]);
        passed.push({
          id,
          label: checkLabel,
          lines,
          snippet: quoted[0]?.text ? cleanSnippet(quoted[0].text) : undefined,
        });
      } else {
        missed.push({ id, label: checkLabel });
      }
    }
  } else if (a.grade) {
    for (const [key, flagLabel] of STRUCTURED_FLAGS) {
      const val = a.grade[key];
      if (val === true) passed.push({ id: key, label: flagLabel, lines: [] });
      else if (val === false) missed.push({ id: key, label: flagLabel });
    }
  }

  const missingRefs = (a.grade?.missingReferences ?? []).map((k) => names.get(k) || k);
  const missingDetails = [
    ...(a.grade?.missingCaveats ?? []),
    ...(a.grade?.traps ?? []),
    ...(a.grade?.missingFigures ?? []),
  ].map((k) => names.get(k) || k);
  const invalidCitations = a.grade?.invalidCitations ?? [];
  const totalChecks = passed.length + missed.length;

  return {
    passed,
    missed,
    totalChecks,
    missingRefs,
    missingDetails,
    invalidCitations,
    overallPass: a.grade?.overallPass,
    answerPass: a.grade?.answerPass,
    citationPass: a.grade?.citationPass,
  };
}

export type CaseDivergence = {
  checkId: string;
  checkLabel: string;
  winnerArm: string;
  winnerLabel: string;
  loserLabel: string;
  lineRef?: string;
  snippet?: string;
};

export type CaseJudgeSummary = {
  headline: string;
  divergences: CaseDivergence[];
  strengths: string[];
  missing: string[];
};

export function buildCaseJudgeSummary(
  item: InspectedCaseDetail,
  first: InspectedArm,
  other: InspectedArm | undefined,
  graphSkill = false,
  input?: EvalInput,
): CaseJudgeSummary {
  const paired = !!item.category?.startsWith("One question");
  const isOneQuestion =
    paired || Boolean(first.evidence && "choice" in first.evidence && "forecast" in first.evidence);
  const names = rubricMap(input, isOneQuestion);
  const leftLabel = label(first.arm, graphSkill, paired);
  const left = armCheckBreakdown(first, names);

  const fmtOutcome = (
    armLabel: string,
    arm: InspectedArm,
    b: ReturnType<typeof armCheckBreakdown>,
  ) => {
    const verdict = arm.isError
      ? "errored"
      : b.overallPass === true
        ? "passed"
        : b.overallPass === false
          ? "missed"
          : "was unscored";
    const parts: string[] = [];
    if (b.totalChecks > 0) parts.push(`${b.passed.length}/${b.totalChecks} checks`);
    if (b.missingRefs.length > 0) parts.push(`${b.missingRefs.length} missing source${b.missingRefs.length === 1 ? "" : "s"}`);
    else if (b.citationPass === true) parts.push("all sources cited");
    if (typeof arm.telemetry.toolCalls === "number") {
      parts.push(`${arm.telemetry.toolCalls} ${arm.telemetry.toolCalls === 1 ? "call" : "calls"}`);
    }
    return `${armLabel} ${verdict}${parts.length ? ` (${parts.join(", ")})` : ""}`;
  };

  if (!other) {
    const strengths: string[] = [];
    const missing: string[] = [];
    if (left.passed.length > 0) {
      strengths.push(
        `Credited on ${left.passed.length}/${left.totalChecks} checks: ${left.passed.map((p) => p.label).join("; ")}.`,
      );
    }
    if (left.citationPass === true && left.missingRefs.length === 0) {
      strengths.push("Cited every required reference with zero invalid citations.");
    }
    if (typeof first.telemetry.toolCalls === "number") {
      const empty = first.telemetry.emptyLookups ?? 0;
      const errs = first.telemetry.toolErrors ?? 0;
      strengths.push(
        `Used ${first.telemetry.toolCalls} tool ${first.telemetry.toolCalls === 1 ? "call" : "calls"}${empty ? ` (${empty} empty)` : ""}${errs === 0 ? " with 0 tool errors" : ` (${errs} tool errors)`}.`,
      );
    }
    if (left.missed.length > 0) {
      missing.push(`Missed ${left.missed.length} check${left.missed.length === 1 ? "" : "s"}: ${left.missed.map((m) => m.label).join("; ")}.`);
    }
    if (left.missingRefs.length > 0) {
      missing.push(`Missing required source${left.missingRefs.length === 1 ? "" : "s"}: ${left.missingRefs.join(", ")}.`);
    }
    if (left.invalidCitations.length > 0) {
      missing.push(`Invalid citation${left.invalidCitations.length === 1 ? "" : "s"}: ${left.invalidCitations.join(", ")}.`);
    }
    if (!missing.length) missing.push("No missed rubric checks or missing references.");
    return {
      headline: `${fmtOutcome(leftLabel, first, left)}.`,
      divergences: [],
      strengths,
      missing,
    };
  }

  const rightLabel = label(other.arm, graphSkill, paired);
  const right = armCheckBreakdown(other, names);

  const leftPassedIds = new Set(left.passed.map((p) => p.id));
  const rightPassedIds = new Set(right.passed.map((p) => p.id));

  const divergences: CaseDivergence[] = [];
  for (const p of right.passed) {
    if (!leftPassedIds.has(p.id)) {
      divergences.push({
        checkId: p.id,
        checkLabel: p.label,
        winnerArm: other.arm,
        winnerLabel: rightLabel,
        loserLabel: leftLabel,
        lineRef: p.lines.length ? `L${p.lines[0]}` : undefined,
        snippet: p.snippet,
      });
    }
  }
  for (const p of left.passed) {
    if (!rightPassedIds.has(p.id)) {
      divergences.push({
        checkId: p.id,
        checkLabel: p.label,
        winnerArm: first.arm,
        winnerLabel: leftLabel,
        loserLabel: rightLabel,
        lineRef: p.lines.length ? `L${p.lines[0]}` : undefined,
        snippet: p.snippet,
      });
    }
  }

  let headline: string;
  if (right.overallPass === true && left.overallPass === false) {
    headline = `${fmtOutcome(rightLabel, other, right)}, whereas ${fmtOutcome(leftLabel, first, left)}.`;
  } else if (left.overallPass === true && right.overallPass === false) {
    headline = `${fmtOutcome(leftLabel, first, left)}, whereas ${fmtOutcome(rightLabel, other, right)}.`;
  } else if (left.overallPass === true && right.overallPass === true) {
    headline = `Both arms passed overall: ${fmtOutcome(leftLabel, first, left)} and ${fmtOutcome(rightLabel, other, right)}.`;
  } else if (left.overallPass === false && right.overallPass === false) {
    headline = `Both arms missed overall: ${fmtOutcome(leftLabel, first, left)} and ${fmtOutcome(rightLabel, other, right)}.`;
  } else {
    headline = `${fmtOutcome(leftLabel, first, left)} vs ${fmtOutcome(rightLabel, other, right)}.`;
  }

  const strengths: string[] = [];
  const sharedPassed = left.passed.filter((p) => rightPassedIds.has(p.id));
  if (sharedPassed.length > 0) {
    strengths.push(
      `Both answers earned credit on ${sharedPassed.length} check${sharedPassed.length === 1 ? "" : "s"}: ${sharedPassed.map((p) => p.label).join("; ")}.`,
    );
  }
  const rightOnly = right.passed.filter((p) => !leftPassedIds.has(p.id));
  if (rightOnly.length > 0) {
    strengths.push(
      `${rightLabel} uniquely covered ${rightOnly.length} check${rightOnly.length === 1 ? "" : "s"}: ${rightOnly.map((p) => p.label).join("; ")}.`,
    );
  }
  const leftOnly = left.passed.filter((p) => !rightPassedIds.has(p.id));
  if (leftOnly.length > 0) {
    strengths.push(
      `${leftLabel} uniquely covered ${leftOnly.length} check${leftOnly.length === 1 ? "" : "s"}: ${leftOnly.map((p) => p.label).join("; ")}.`,
    );
  }
  if (left.citationPass === true && right.citationPass === true) {
    strengths.push("Both arms cited every required reference with no invalid citations.");
  } else if (right.citationPass === true && left.citationPass === false) {
    strengths.push(`${rightLabel} cited every required reference while ${leftLabel} missed ${left.missingRefs.length || "required"} source(s).`);
  } else if (left.citationPass === true && right.citationPass === false) {
    strengths.push(`${leftLabel} cited every required reference while ${rightLabel} missed ${right.missingRefs.length || "required"} source(s).`);
  }
  if (typeof first.telemetry.toolCalls === "number" && typeof other.telemetry.toolCalls === "number") {
    const lEmpty = first.telemetry.emptyLookups ?? 0;
    const rEmpty = other.telemetry.emptyLookups ?? 0;
    strengths.push(
      `Tool usage: ${leftLabel} made ${first.telemetry.toolCalls} calls${lEmpty ? ` (${lEmpty} empty)` : ""} vs ${rightLabel} with ${other.telemetry.toolCalls} calls${rEmpty ? ` (${rEmpty} empty)` : ""}.`,
    );
  }

  const missing: string[] = [];
  const describeGaps = (armLabel: string, arm: InspectedArm, b: ReturnType<typeof armCheckBreakdown>) => {
    const bits: string[] = [];
    if (arm.isError) bits.push("run ended with an error");
    if (b.missed.length > 0) {
      bits.push(`missed ${b.missed.map((m) => m.label).join("; ")}`);
    } else if (!arm.evidence && b.missingDetails.length > 0) {
      bits.push(`missed ${b.missingDetails.join(", ")}`);
    }
    if (b.missingRefs.length > 0) {
      bits.push(`omitted required source${b.missingRefs.length === 1 ? "" : "s"} (${b.missingRefs.join(", ")})`);
    }
    if (b.invalidCitations.length > 0) {
      bits.push(`included invalid citation${b.invalidCitations.length === 1 ? "" : "s"} (${b.invalidCitations.join(", ")})`);
    }
    if (bits.length > 0) missing.push(`${armLabel} ${bits.join("; ")}.`);
  };

  describeGaps(leftLabel, first, left);
  describeGaps(rightLabel, other, right);
  if (missing.length === 0) {
    missing.push("Neither answer missed a rubric check or required source.");
  }

  return { headline, divergences, strengths, missing };
}

export type RunComparisonCaseLink = {
  id: string;
  title: string;
  href: string;
};

export type RunJudgeSummary = {
  leftArm: string;
  rightArm: string;
  leftLabel: string;
  rightLabel: string;
  availableArms: string[];
  paired: boolean;
  totalComparable: number;
  leftPassed: number;
  rightPassed: number;
  headline: string;
  strengths: string[];
  missing: string[];
  rightWins: RunComparisonCaseLink[];
  leftWins: RunComparisonCaseLink[];
  bothMissed: RunComparisonCaseLink[];
  bothPassedCount: number;
};

export function defaultComparisonPair(cases: Scenario[]): [string, string] | null {
  const arms = Array.from(new Set(visibleArms(cases.flatMap((c) => c.arms)).map((a) => a.arm)));
  const paired = cases.some((c) => c.category?.startsWith("One question"));
  if (paired) {
    arms.sort(
      (a, b) =>
        ["paper-rag", "entities", "read-graph", "full-graph"].indexOf(a) -
        ["paper-rag", "entities", "read-graph", "full-graph"].indexOf(b),
    );
  }
  if (arms.length < 2) return null;
  if (arms.includes("guided-graph")) {
    const baseline =
      arms.find((a) => a === "entities") ??
      arms.find((a) => a === "paper-rag") ??
      arms.find((a) => a === "full-graph") ??
      arms.find((a) => a !== "guided-graph")!;
    return [baseline, "guided-graph"];
  }
  if (paired && arms.includes("read-graph")) {
    const other = arms.find((a) => a === "full-graph") ?? arms.find((a) => a === "entities") ?? arms.find((a) => a !== "read-graph")!;
    return [other, "read-graph"];
  }
  if (arms.includes("full-graph") && arms.includes("entities")) {
    return ["entities", "full-graph"];
  }
  return [arms[0]!, arms[arms.length - 1]!];
}

export function buildRunJudgeSummary(
  cases: Scenario[],
  path: string,
  graphSkill = false,
  selectedLeft?: string,
  selectedRight?: string,
): RunJudgeSummary | null {
  const availableArms = Array.from(new Set(visibleArms(cases.flatMap((c) => c.arms)).map((a) => a.arm)));
  const paired = cases.some((c) => c.category?.startsWith("One question"));
  if (paired) {
    availableArms.sort(
      (a, b) =>
        ["paper-rag", "entities", "read-graph", "full-graph"].indexOf(a) -
        ["paper-rag", "entities", "read-graph", "full-graph"].indexOf(b),
    );
  }
  const fallbackPair = defaultComparisonPair(cases);
  if (!fallbackPair) return null;

  const leftArm = selectedLeft && availableArms.includes(selectedLeft) ? selectedLeft : fallbackPair[0];
  let rightArm = selectedRight && availableArms.includes(selectedRight) ? selectedRight : fallbackPair[1];
  if (rightArm === leftArm) {
    rightArm = availableArms.find((a) => a !== leftArm) ?? fallbackPair[1];
  }

  const leftLabel = label(leftArm, graphSkill, paired);
  const rightLabel = label(rightArm, graphSkill, paired);

  let totalComparable = 0;
  let leftPassed = 0;
  let rightPassed = 0;
  let bothPassedCount = 0;
  let leftAnswerPass = 0;
  let rightAnswerPass = 0;
  let answerScored = 0;
  let leftCitPass = 0;
  let rightCitPass = 0;
  let citScored = 0;
  let leftCalls = 0;
  let rightCalls = 0;
  let leftEmpty = 0;
  let rightEmpty = 0;
  let callsCounted = 0;

  const rightWins: RunComparisonCaseLink[] = [];
  const leftWins: RunComparisonCaseLink[] = [];
  const bothMissed: RunComparisonCaseLink[] = [];
  const rightCitationOnlyMiss: RunComparisonCaseLink[] = [];

  for (const c of cases) {
    const la = c.arms.find((x) => x.arm === leftArm);
    const ra = c.arms.find((x) => x.arm === rightArm);
    if (!la || !ra) continue;

    if (typeof la.toolCalls === "number" && typeof ra.toolCalls === "number") {
      leftCalls += la.toolCalls;
      rightCalls += ra.toolCalls;
      leftEmpty += la.emptyLookups ?? 0;
      rightEmpty += ra.emptyLookups ?? 0;
      callsCounted++;
    }
    if (typeof la.answerPass === "boolean" && typeof ra.answerPass === "boolean") {
      answerScored++;
      if (la.answerPass) leftAnswerPass++;
      if (ra.answerPass) rightAnswerPass++;
    }
    if (typeof la.citationPass === "boolean" && typeof ra.citationPass === "boolean") {
      citScored++;
      if (la.citationPass) leftCitPass++;
      if (ra.citationPass) rightCitPass++;
    }
    if (ra.answerPass === true && ra.citationPass === false && ra.overallPass === false) {
      rightCitationOnlyMiss.push({
        id: c.id,
        title: c.title || c.id,
        href: caseUrl(path, c.id, leftArm, rightArm) + "&view=Grading",
      });
    }

    if (typeof la.overallPass !== "boolean" || typeof ra.overallPass !== "boolean") continue;
    totalComparable++;
    if (la.overallPass) leftPassed++;
    if (ra.overallPass) rightPassed++;

    const link: RunComparisonCaseLink = {
      id: c.id,
      title: c.title || c.id,
      href: caseUrl(path, c.id, leftArm, rightArm) + "&view=Grading",
    };

    if (ra.overallPass && !la.overallPass) rightWins.push(link);
    else if (la.overallPass && !ra.overallPass) leftWins.push(link);
    else if (la.overallPass && ra.overallPass) bothPassedCount++;
    else bothMissed.push(link);
  }

  const delta = rightPassed - leftPassed;
  const deltaText =
    delta > 0
      ? `${rightLabel} led by +${delta} ${delta === 1 ? "case" : "cases"}`
      : delta < 0
        ? `${leftLabel} led by +${Math.abs(delta)} ${Math.abs(delta) === 1 ? "case" : "cases"}`
        : "the two arms tied overall";

  const headline = totalComparable
    ? `Across ${totalComparable} scored ${totalComparable === 1 ? "case" : "cases"}, ${rightLabel} passed ${rightPassed}/${totalComparable} vs ${leftLabel} at ${leftPassed}/${totalComparable} — ${deltaText}.`
    : `Comparing ${leftLabel} against ${rightLabel} across ${cases.length} cases.`;

  const strengths: string[] = [];
  if (rightWins.length > 0) {
    strengths.push(
      `${rightLabel} solved ${rightWins.length} ${rightWins.length === 1 ? "case" : "cases"} that ${leftLabel} missed.`,
    );
  }
  if (leftWins.length > 0) {
    strengths.push(
      `${leftLabel} solved ${leftWins.length} ${leftWins.length === 1 ? "case" : "cases"} that ${rightLabel} missed.`,
    );
  }
  if (bothPassedCount > 0) {
    strengths.push(
      `Both arms passed ${bothPassedCount}/${totalComparable} cases cleanly.`,
    );
  }
  if (answerScored > 0) {
    strengths.push(
      `Reasoning checks passed on ${rightAnswerPass}/${answerScored} (${rightLabel}) vs ${leftAnswerPass}/${answerScored} (${leftLabel}).`,
    );
  }
  if (citScored > 0) {
    strengths.push(
      `Required citations passed on ${rightCitPass}/${citScored} (${rightLabel}) vs ${leftCitPass}/${citScored} (${leftLabel}).`,
    );
  }
  if (callsCounted > 0) {
    const rAvg = (rightCalls / callsCounted).toFixed(1);
    const lAvg = (leftCalls / callsCounted).toFixed(1);
    strengths.push(
      `Average tool calls per case: ${rightLabel} ${rAvg} (${rightEmpty} empty) vs ${leftLabel} ${lAvg} (${leftEmpty} empty).`,
    );
  }

  const missing: string[] = [];
  if (bothMissed.length > 0) {
    missing.push(
      `Both arms missed ${bothMissed.length} ${bothMissed.length === 1 ? "case" : "cases"} — inspect the grading breakdown below to see the remaining failure mode.`,
    );
  }
  if (rightCitationOnlyMiss.length > 0) {
    missing.push(
      `${rightLabel} passed all reasoning checks but missed a required citation on ${rightCitationOnlyMiss.length} ${rightCitationOnlyMiss.length === 1 ? "case" : "cases"} (${rightCitationOnlyMiss.map((c) => c.id).join(", ")}).`,
    );
  }
  if (leftPassed < totalComparable && rightWins.length > 0) {
    missing.push(
      `${leftLabel} missed ${totalComparable - leftPassed}/${totalComparable} cases overall.`,
    );
  }
  if (rightPassed < totalComparable && leftWins.length > 0) {
    missing.push(
      `${rightLabel} dropped ${leftWins.length} ${leftWins.length === 1 ? "case" : "cases"} where ${leftLabel} passed.`,
    );
  }
  if (!missing.length && totalComparable > 0) {
    missing.push("Neither arm missed any scored case in this run.");
  }

  return {
    leftArm,
    rightArm,
    leftLabel,
    rightLabel,
    availableArms,
    paired,
    totalComparable,
    leftPassed,
    rightPassed,
    headline,
    strengths,
    missing,
    rightWins,
    leftWins,
    bothMissed,
    bothPassedCount,
  };
}
