// Keep only run metadata and aggregate token counters. Never persist command text,
// tool output, reasoning content, session IDs or local paths in the public ledger.
type Spend = { requests: number; uncached: number; read: number; output: number; reasoning: number | null };
const empty = (): Spend => ({ requests: 0, uncached: 0, read: 0, output: 0, reasoning: 0 });
const valid = (n: unknown): n is number => typeof n === "number" && Number.isSafeInteger(n) && n >= 0;
const label = (s: unknown) => typeof s === "string" && /^[a-z0-9][a-z0-9._-]{0,79}$/i.test(s) ? s : "unknown";
export function splitAntigravityModel(raw: unknown, explicitEffort?: unknown): { model: string; effort: string } {
  if (typeof raw !== "string" || !raw) return { model: "unknown", effort: label(explicitEffort) };
  if (typeof explicitEffort === "string" && explicitEffort) return { model: label(raw), effort: label(explicitEffort) };
  const m = /^(.+?)-(low|medium|high|xhigh)$/.exec(raw);
  return m ? { model: label(m[1]), effort: label(m[2]) } : { model: label(raw), effort: "unknown" };
}
export type Trajectory = {
  settings: string[];
  total: Spend;
  afterGate: Spend | null;
  complete: boolean;
};

/** Split on the first combined Modal validation batch. Count usage events timestamped after launch,
 * including review, commit and handoff. This is not a measure of mistakes or wasted work. */
export function trajectory(sessions: string[][], gateStart?: number): Trajectory {
  const settings = new Set<string>();
  const total = empty(), after = empty();
  let complete = true, before = false, afterStart = false, missingTime = false;
  for (const lines of sessions) {
    let model = "unknown", effort = "unknown";
    let previous = empty();
    const seen = new Set<string>();
    const start = total.requests;
    function count(timestamp: string, input: number, read: number, output: number, reasoning: number | null) {
      if (![input, read, output].every(valid)) { complete = false; return; }
      const when = Date.parse(timestamp);
      if (!Number.isFinite(when)) missingTime = true;
      const gated = gateStart !== undefined && when >= gateStart;
      if (gated) afterStart = true;
      else before = true;
      settings.add(model + "/" + effort);
      for (const s of gated ? [total, after] : [total]) {
        s.requests++; s.uncached += input; s.read += read; s.output += output;
        s.reasoning = valid(reasoning) && s.reasoning !== null ? s.reasoning + reasoning : null;
      }
    }
    for (const line of lines) {
      if (!line) continue;
      const o = JSON.parse(line), p = o.payload, m = o.message;
      if (o.type === "turn_context") {
        model = label(p?.model); effort = label(p?.effort);
      }
      const t = p?.info?.total_token_usage;
      if (o.type === "event_msg" && p?.type === "token_count" && t) {
        const read = t.cached_input_tokens, input = t.input_tokens, output = t.output_tokens;
        if (![read, input, output].every(valid)) { complete = false; continue; }
        const uncached = input - read;
        if (uncached === previous.uncached && read === previous.read && output === previous.output) continue;
        count(o.timestamp, uncached - previous.uncached, read - previous.read, output - previous.output,
          valid(t.reasoning_output_tokens) && previous.reasoning !== null ? t.reasoning_output_tokens - previous.reasoning : null);
        previous = { requests: 0, uncached, read, output, reasoning: t.reasoning_output_tokens ?? null };
      }
      if (o.type === "PLANNER_RESPONSE") {
        const parsed = splitAntigravityModel(o.model, o.thought_level ?? o.effort);
        model = parsed.model; effort = parsed.effort;
        const read = o.cache_read_tokens ?? 0;
        count(o.created_at, o.input_tokens, read, o.output_tokens, valid(o.reasoning_tokens) ? o.reasoning_tokens : null);
        continue;
      }
      if (o.type !== "assistant" || !m?.usage || m.model === "<synthetic>") continue;
      const key = m.id ?? o.requestId;
      if (!key) { complete = false; continue; }
      if (!seen.has(key)) {
        seen.add(key);
        model = label(m.model); effort = label(o.perTurnEffort ?? o.effort);
        const u = m.usage;
        count(o.timestamp, u.input_tokens + (u.cache_creation_input_tokens ?? 0), u.cache_read_input_tokens ?? 0,
          u.output_tokens, u.output_tokens_details?.thinking_tokens ?? null);
      }
    }
    if (start === total.requests) complete = false;
  }
  return { settings: [...settings].sort(), total, afterGate: before && afterStart && !missingTime && sessions.length === 1 ? after : null,
    complete: complete && total.requests > 0 };
}
