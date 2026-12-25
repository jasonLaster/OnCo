/**
 * Client for the model-written answer on Ask (`POST /written-answer` on the Convex site, streamed as events).
 * The question travels only in the request body: never in the address, in storage or in a Convex subscription.
 */
export type Finding = { subject: "identifier" | "figure"; status: string; text: string; start: number; detail: string; excerpt?: string };
export type Study = { id: string; title?: string; year?: string; journal?: string; url: string; state: string };
export type Written = {
  answer: string;
  findings: Finding[];
  studies: Study[];
  counts: { identifiers: number; figures: number; confirmed: number; flagged: number };
  words: number;
};
export type AnswerState =
  | { kind: "idle" }
  | { kind: "writing"; steps: string[]; urgent: boolean }
  | { kind: "done"; written: Written; urgent: boolean }
  /** `edit` means the question itself has to change; otherwise the page offers its own records instead. */
  | { kind: "stopped"; message: string; edit: boolean; urgent: boolean };

export const QUESTION_MIN = 15;
export const QUESTION_MAX = 700;

/** Convex serves HTTP routes beside its query address: `.convex.site` when hosted, the next port locally. */
export function siteUrl(convexUrl: string): string {
  const url = new URL(convexUrl);
  if (url.hostname.endsWith(".convex.cloud")) url.hostname = url.hostname.replace(/\.convex\.cloud$/, ".convex.site");
  else if (url.port) url.port = String(Number(url.port) + 1);
  return url.origin;
}

/** Splits a stream of text into complete server-sent events and what is left over. */
export function readEvents(buffer: string): { events: { event: string; data: unknown }[]; rest: string } {
  const blocks = buffer.split("\n\n");
  const rest = blocks.pop() ?? "";
  const events = blocks.flatMap(block => {
    const event = block.match(/^event: (.+)$/m)?.[1];
    const data = block.match(/^data: (.+)$/m)?.[1];
    if (!event || !data) return [];
    try {
      return [{ event, data: JSON.parse(data) as unknown }];
    } catch {
      return [];
    }
  });
  return { events, rest };
}

const FAILED = "The answer could not be written this time.";

export async function requestAnswer(endpoint: string, question: string, onState: (state: AnswerState) => void, signal: AbortSignal): Promise<void> {
  let urgent = false;
  const steps: string[] = [];
  const stop = (message: string, edit = false) => onState({ kind: "stopped", message, edit, urgent });
  onState({ kind: "writing", steps: [], urgent });
  try {
    const response = await fetch(endpoint, { method: "POST", body: JSON.stringify({ question }), signal, credentials: "omit", referrerPolicy: "no-referrer" });
    if (!response.ok || !response.body) {
      const body = (await response.json().catch(() => ({}))) as { message?: string; urgent?: boolean };
      urgent = body.urgent === true;
      return stop(body.message ?? FAILED, response.status === 422);
    }
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return stop(FAILED);
      const { events, rest } = readEvents(buffer + value);
      buffer = rest;
      for (const { event, data } of events) {
        if (event === "urgent") {
          urgent = true;
          onState({ kind: "writing", steps: [...steps], urgent });
        } else if (event === "step") {
          const text = (data as { text: string }).text;
          if (steps.at(-1) !== text) steps.push(text);
          onState({ kind: "writing", steps: [...steps], urgent });
        } else if (event === "answer") return onState({ kind: "done", written: data as Written, urgent });
        else if (event === "failed") return stop((data as { message: string }).message);
      }
    }
  } catch {
    if (!signal.aborted) stop(FAILED);
  }
}

/** Links bare identifiers and puts a dagger after each figure the check could not confirm. */
export function annotate({ answer, findings }: Pick<Written, "answer" | "findings">): string {
  let text = answer;
  const doubtful = findings.filter(f => f.subject === "figure" && !isConfirmed(f)).sort((a, b) => b.start - a.start);
  for (const f of doubtful) {
    const end = f.start + f.text.length;
    if (text.slice(f.start, end) === f.text) text = text.slice(0, end) + "[†](#unconfirmed)" + text.slice(end);
  }
  return text
    .replace(/(\[[^\]]*\]\([^)]*\))|\bPMID:?\s*(\d{6,9})\b/g, (_all, link: string | undefined, id: string) => link ?? `[PMID ${id}](https://pubmed.ncbi.nlm.nih.gov/${id}/)`)
    .replace(/(\[[^\]]*\]\([^)]*\))|\b(NCT\d{8})\b/g, (_all, link: string | undefined, id: string) => link ?? `[${id}](https://clinicaltrials.gov/study/${id})`);
}

export const isConfirmed = (f: Finding) => f.status === "verified" || f.status === "derived";

export function checkSummary({ counts }: Pick<Written, "counts">): string {
  const all = counts.confirmed + counts.flagged;
  if (!all) return "There were no figures or study numbers to check.";
  const items = `${counts.figures} ${counts.figures === 1 ? "figure" : "figures"} and ${counts.identifiers} study ${counts.identifiers === 1 ? "number" : "numbers"}`;
  return counts.flagged
    ? `A program compared ${items} with the public records. It confirmed ${counts.confirmed} of ${all}; the rest are listed below.`
    : `A program compared ${items} with the public records and found them all there.`;
}
