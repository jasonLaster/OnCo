import { siteContentData } from "@/lib/convex-site";

/**
 * Treatment journeys: what the months after diagnosis typically look like for a cancer at a stage, as a
 * sequence of phases with durations taken from the trial protocol or guideline named in `source`
 * (cycle counts × cycle length, radiotherapy fraction schedules, guideline follow-up intervals). Ranges
 * are stated as [min, max] weeks; anything open-ended (endocrine therapy, maintenance, surveillance)
 * carries `ongoing: true`. Drug and technology ids are corpus entities (checked by journeys.test.ts).
 * These are typical protocols, not individual advice; the decision points are where the plan forks.
 */
export type PhaseType = "diagnosis" | "neoadjuvant" | "surgery" | "radiotherapy" | "adjuvant" | "systemic" | "cell-therapy" | "surveillance";

export type JourneyPhase = {
  id: string; label: string; type: PhaseType;
  /** Duration in weeks. */
  weeks: [number, number];
  /** Runs alongside the previous phase rather than after it. */
  parallel?: boolean;
  /** Continues beyond the chart (years). */
  ongoing?: boolean;
  detail: string; drugs?: string[]; technologies?: string[]; source?: string;
};

export type Decision = { after: string; question: string; options: string[] };

export type Journey = { id: string; cancer: string; stage: string; title: string; tldr: string; phases: JourneyPhase[]; decisions: Decision[]; sources: string[]; asOf: string };

const _data = siteContentData<{
  JOURNEYS: Journey[];
}>("clinical-guide/journeys");

export const JOURNEYS: Journey[] = _data.JOURNEYS;

const asOf = "2026-09-09";

export function journeyFor(id: string): Journey | undefined { return JOURNEYS.find((j) => j.id === id); }

export function journeysForCancer(cancerId: string): Journey[] { return JOURNEYS.filter((j) => j.cancer === cancerId); }

/** Sequential layout: start and end week of each phase (parallel phases start with the previous phase). */
export function layoutPhases(j: Journey): Array<{ phase: JourneyPhase; start: number; endMin: number; endMax: number }> {
  const out: Array<{ phase: JourneyPhase; start: number; endMin: number; endMax: number }> = [];
  let cursor = 0, prevStart = 0;
  for (const p of j.phases) {
    const start = p.parallel ? prevStart : cursor;
    const endMin = start + p.weeks[0], endMax = start + p.weeks[1];
    out.push({ phase: p, start, endMin, endMax });
    if (!p.parallel) { prevStart = start; cursor = endMin; } else cursor = Math.max(cursor, endMin);
  }
  return out;
}
