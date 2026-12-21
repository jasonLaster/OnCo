#!/usr/bin/env npx tsx
import { writeFileSync } from "node:fs";
import { argumentGraph, decisionModels, namedSlices, reasoningSlices } from "@/data/reasoning";
import { envelopeGraph } from "@/lib/reasoning/tumor-board";
import {
  discoverTranslationCandidates,
  type TranslationDiscoveryReport,
} from "@/lib/reasoning/translation-candidates";

/**
 * Scan the live ArgumentGraph, DecisionModels, and Wave 15/16+ enrolment envelopes to discover
 * ranked translation claim candidates across all slices.
 *
 * Usage (run on Modal via onco-modal-runner for full corpus):
 *   npx tsx scripts/reasoning/translation-candidates.ts
 *   npx tsx scripts/reasoning/translation-candidates.ts --slice metastatic-nsclc
 *   npx tsx scripts/reasoning/translation-candidates.ts --family absences --top 25
 *   npx tsx scripts/reasoning/translation-candidates.ts --json
 *   npx tsx scripts/reasoning/translation-candidates.ts --write docs/proposals/translation-candidates-census.md
 */

function parseArgs(argv: string[]) {
  const out: { slice?: string; family?: string; top: number; json: boolean; write?: string } = {
    top: 20,
    json: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (a === "--slice") out.slice = argv[++i];
    else if (a === "--family") out.family = argv[++i];
    else if (a === "--top") out.top = Math.max(1, Number(argv[++i] ?? "20"));
    else if (a === "--json") out.json = true;
    else if (a === "--write") out.write = argv[++i];
  }
  return out;
}

function renderMarkdown(report: TranslationDiscoveryReport, top: number, family?: string): string {
  const s = report.summary;
  const lines: string[] = [
    "# Translation Claim Candidate Census",
    "",
    `Generated from the live argument graph (${s.totalClaims.toLocaleString()} total claims: ${s.directClaims.toLocaleString()} direct, ${s.translationClaims.toLocaleString()} translation, ${s.typedTranslationClaims.toLocaleString()} typed).`,
    "",
    "## Summary",
    "",
    "| Metric | Count |",
    "| --- | ---: |",
    `| Slices total | ${s.totalSlices} |`,
    `| Slices with translation claims | ${s.slicesWithTranslations} |`,
    `| Slices with zero translation claims | ${s.slicesWithoutTranslations} |`,
    `| Absence claims total | ${s.absenceClaims} |`,
    `| Unbridged absence claims (no downstream translation) | ${s.unbridgedAbsences} (${s.unbridgedAbsencesWithOngoing} with ongoingTrials) |`,
    `| Competing option pairs covered by a translation claim | ${s.competingOptionPairsClosedByClaim} |`,
    `| Competing co-eligible decision option pairs without coverage | ${s.competingOptionPairs} |`,
    `| — triaged: written reason for skipping the comparison | ${s.competingOptionPairsWrittenSkip} |`,
    `| — open: a translation claim can close it | ${s.competingOptionPairsOpen} |`,
    `| — triaged: an option is a process step (Review, Discuss, Stop ...) | ${s.competingOptionPairsProcessOption} |`,
    `| — triaged: an option has no effect or rate claim (missing evidence, not a missing bridge) | ${s.competingOptionPairsNoLeadEvidence} |`,
    `| Enrolment-envelope exclusion hotspots (decision-linked claims) | ${s.envelopeHotspots} |`,
    `| — open: a source names the exclusion and no written skip applies | ${s.envelopeHotspotsOpen} |`,
    `| — triaged: written reason for skipping the exclusion | ${s.envelopeHotspotsWrittenSkip} |`,
    `| — triaged: no protocol source names the exclusion (for example a CNS flag whose only wording is M0 or metastatic disease) | ${s.envelopeHotspotsNoAxisQuote} |`,
    `| — ECOG 2 excluded (protocol <= 1) | ${s.envelopeHotspotsByCriterion.ecog} |`,
    `| — Active CNS metastases excluded | ${s.envelopeHotspotsByCriterion.cns} |`,
    `| — Moderate renal impairment CrCl 30–59 excluded | ${s.envelopeHotspotsByCriterion.renal} |`,
    `| — Reduced LVEF excluded | ${s.envelopeHotspotsByCriterion.cardiac} |`,
    `| — Older adults 70+ excluded (ageMax < 75) | ${s.envelopeHotspotsByCriterion.age} |`,
    `| Anchored indirect comparison pairs (explicit comparator) | ${s.anchoredIndirectPairs} |`,
    `| Randomised HRs with empty comparator (normalization backlog) | ${s.emptyComparatorRandomizedHrs} |`,
    "",
    `## Top ${Math.min(top, report.slices.length)} Priority Slices`,
    "",
    "| Slice | Decisions | Options | Direct | Translations | Unbridged Absences | Competing Pairs | Envelope Hotspots | Anchored Pairs | Empty-Cmp HRs | Score |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
    ...report.slices
      .slice(0, top)
      .map(
        r =>
          `| \`${r.slice}\` | ${r.decisionCount} | ${r.optionCount} | ${r.directClaims} | ${r.translationClaims} | ${r.unbridgedAbsences} | ${r.competingOptionPairs} | ${r.envelopeHotspots} | ${r.anchoredIndirectPairs} | ${r.emptyComparatorRandomizedHrs} | ${r.priorityScore} |`,
      ),
  ];

  if (!family || family === "absences") {
    lines.push(
      "",
      `## Top ${Math.min(top, report.unbridgedAbsences.length)} Unbridged Absence Claims`,
      "",
      "| Slice | Absence Claim | Decision Models | Ongoing Trials | Candidate Premises |",
      "| --- | --- | --- | --- | --- |",
      ...report.unbridgedAbsences
        .slice(0, top)
        .map(
          a =>
            `| \`${a.slice}\` | \`${a.claimId}\` | ${a.decisionModels.join(", ") || "—"} | ${a.ongoingTrials.join(", ") || "—"} | ${a.candidatePremises.slice(0, 3).map(p => `\`${p}\``).join(", ") || "—"} |`,
        ),
    );
  }

  if (!family || family === "pairs") {
    lines.push(
      "",
      `## Top ${Math.min(top, report.summary.competingOptionPairsOpen)} Open Competing Decision Option Pairs (triaged pairs omitted)`,
      "",
      "| Slice | Model | Option A vs Option B | Lead Premises A | Lead Premises B | Shared Absences |",
      "| --- | --- | --- | --- | --- | --- |",
      ...report.competingOptionPairs
        .filter(p => !p.triage)
        .slice(0, top)
        .map(
          p =>
            `| \`${p.slice}\` | \`${p.modelId}\` | \`${p.optionA}\` vs \`${p.optionB}\` | ${p.leadPremisesA.slice(0, 2).map(x => `\`${x}\``).join(", ")} | ${p.leadPremisesB.slice(0, 2).map(x => `\`${x}\``).join(", ")} | ${p.sharedAbsenceIds.map(x => `\`${x}\``).join(", ") || "—"} |`,
        ),
    );
  }

  if (!family || family === "envelopes") {
    lines.push(
      "",
      `## Top ${Math.min(top, report.envelopeHotspots.length)} Enrolment-Envelope Exclusion Hotspots`,
      "",
      "| Slice | Premise Claim | Trial / Cohort | Axis | Protocol Bound | Enrolled |",
      "| --- | --- | --- | --- | --- | --- |",
      ...report.envelopeHotspots
        .slice(0, top)
        .map(
          h =>
            `| \`${h.slice}\` | \`${h.premiseClaimId}\` | ${h.trial ?? h.cohortId} | \`${h.dimension}\` (${h.targetValues.join("/")}) | ${h.protocolBound} | ${h.enrolledNote ?? "—"} |`,
        ),
    );
  }

  if (!family || family === "anchored") {
    lines.push(
      "",
      `## Top ${Math.min(top, report.anchoredIndirectPairs.length)} Anchored Indirect Comparison Pairs`,
      "",
      "| Slice | Endpoint | Anchor | Intervention A (`claimA`) | Intervention B (`claimB`) |",
      "| --- | --- | --- | --- | --- |",
      ...report.anchoredIndirectPairs
        .slice(0, top)
        .map(
          a =>
            `| \`${a.slice}\` | \`${a.endpoint}\` | ${a.anchor.join(" + ")} | ${a.interventionA.join(" + ")} (\`${a.claimA}\`) | ${a.interventionB.join(" + ")} (\`${a.claimB}\`) |`,
        ),
    );
  }

  return lines.join("\n") + "\n";
}

const args = parseArgs(process.argv.slice(2));
const g = argumentGraph();
const sliceByClaim = new Map<string, string>();
for (const [sliceName, sliceData] of namedSlices) {
  for (const c of sliceData.claims) sliceByClaim.set(c.id, sliceName);
}
const sliceByModel = new Map<string, string>();
for (const r of reasoningSlices) {
  for (const mid of r.decisionIds) sliceByModel.set(mid, r.slice);
}

const report = discoverTranslationCandidates(g, decisionModels, {
  envelopeGraph: envelopeGraph(g),
  sliceByClaim,
  sliceByModel,
  ...(args.slice ? { slice: args.slice } : {}),
});

if (args.json) {
  console.log(JSON.stringify(report, null, 2));
} else {
  const md = renderMarkdown(report, args.top, args.family);
  if (args.write) {
    writeFileSync(args.write, md, "utf8");
    console.log(`Wrote translation candidate census to ${args.write}`);
  } else {
    console.log(md);
  }
}
