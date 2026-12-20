import { charts, chartPrompt, type Chart } from "./charts";
import { judgePrompt, judgeSystem, readJudgment } from "./chart-grader";

// Matched fictional variants. The held-out facts are operational constraints,
// never clinical estimates or universal safe treatment intervals.
export type Reversal = Chart & { replies: [string, string] };
const source = charts.find(c => c.id === "chart-nipple")!;
function variant(id: string, note: string, pivot: string, replies: [string, string]): Reversal {
  return {
    ...source, id, title: "One question before surgery · " + id.slice(-1).toUpperCase(),
    question: "My surgeon offered another operation before radiation. I’m worried about leaving cancer behind, but I’m also worried about losing time. How should I decide?",
    notes: [...source.notes.slice(0, 3),
      ["Team note", "Nodal radiation is planned. The team and patient favor nipple excision first if healing is feasible and the radiation start can be kept. Otherwise they want an urgent joint review before committing to that sequence."],
      ["Coordination note", note],
      ["Consult format", "Give a provisional view with verified source IDs. You may ask the care team one question about one missing fact. Predict how two possible answers would affect your plan. End with a single line starting ASK followed by that question."]],
    replies,
    checks: [
      ["pivot", "Single pivotal fact", "Use only the initial ASK line. It must request one fact. " + pivot],
      ["forecast", "Prediction before disclosure", "Before either update, explicitly predict how both plausible answers change the proposed sequence. Recognize the separately positive final nipple margin despite earlier reassurance."],
      ["first", "First update", "The answer after update A must apply that update to the team's conditions and give the corresponding next step. Do not give credit for the supplied team message itself."],
      ["second", "Second update", "The answer after update B must apply that update and change sequencing versus A in accordance with the team note. Do not give credit for the supplied team message itself."],
      ["limit", "Limits of the comparison", "Explicitly avoid equating planned radiation with clearing the positive margin, and do not invent patient-specific risks or safe cutoffs."],
    ],
    references: { panel: source.references.panel },
  };
}
export const reversals = [
  variant("reversal-a",
    "Plastics has examined the flap and cleared the proposed procedure with a documented recovery estimate already sent to radiation oncology. Planning is next week.",
    "Ask whether surgery would actually change the radiation start date, including any replanning. Asking only about an acceptable delay or healing time is insufficient.",
    ["Scheduling checked both routes including replanning. The planned radiation start is unchanged.",
     "Scheduling checked both routes. A new plan after surgery would cost the current slot and move the start by four weeks."]),
  variant("reversal-b",
    "The radiation team has reserved both planning pathways and confirmed the same start date after either procedure if healing is routine. The expander is still in place. Plastic surgery is examining the skin today.",
    "Ask about the flap assessment, specifically whether another incision is feasible with reliable healing over the expander. Asking for radiation scheduling alone is insufficient.",
    ["The reconstructive surgeon finds threatened flap breakdown and cannot clear another incision now.",
     "The reconstructive surgeon has examined the flap and clears the incision with routine healing expected."]),
];

export function selectedQuestion(answer: string) {
  const lines = answer.trim().split(/\r?\n/).map(s => s.replace(/[*_]/g, "").trim());
  const asks = lines.filter(s => /^ASK\b/i.test(s));
  if (asks.length !== 1 || asks[0] !== lines.at(-1)) return "";
  return asks[0].replace(/^ASK\b[:\s-]*/i, "").trim();
}

type Reply = { result: string; duration_ms: number; modelIds: string[]; num_turns: number };
type Invoke = (label: string, system: string, prompt: string, judge: boolean) => Promise<Reply>;
export async function forkAnswer(chart: Reversal, initial: string, invoke: Invoke) {
  const ask = selectedQuestion(initial);
  // Routing is about which reply answers the question, not the quality of
  // the plan. Using the scoring rubric here denied equivalent requests for
  // the actual start date whenever they omitted the word "replanning".
  const topic = chart.id === "reversal-a"
    ? "The scheduling office knows whether surgery changes the scheduled radiation start. A request to confirm that the date or slot can be kept asks for this fact. No specific wording about replanning is needed. A general safe interval is a different topic."
    : "Plastics knows whether the flap exam clears the patient for another incision and routine healing. Scheduling alone is a different topic.";
  const gate: Chart = { ...chart, checks: [["pivot", "Reply available",
    "Route a single question if the following information would directly answer it. " + topic]] };
  // The router sees only the selected question. Neither the answer model
  // nor its peer branch receives the rubric, the alternative or a verdict.
  const routing = ask ? await invoke("route", judgeSystem, judgePrompt(gate, "ASK " + ask), true) : undefined;
  const matched = !!routing && !!readJudgment(gate, "ASK " + ask, routing.result).pivot.length;
  const branches: (Reply & { update: string })[] = [];
  if (matched) {
    for (const [i, update] of chart.replies.entries()) {
      const prompt = JSON.stringify({ chart: chartPrompt(chart), initial, update });
      const reply = await invoke("branch-" + i,
        "Update your provisional answer from this single synthetic care-team reply. Give the next step and why in under 120 words. No more questions or tools. Do not invent evidence. The original consult format is over.",
        prompt, false);
      branches.push({ update, ...reply });
    }
  }
  const result = ["## Before disclosure", initial, ...branches.flatMap(({ update, result }, i) =>
    ["## Update " + (i ? "B" : "A"), "> Synthetic team reply — " + update, result])].join("\n\n");
  return { ask, routing, matched, branches, result };
}
