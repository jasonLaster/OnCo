/** AI Gateway calls shared by read.ts and audit.ts. The key comes from AI_GATEWAY_API_KEY and is never written anywhere. */
export const GATEWAY = "https://ai-gateway.vercel.sh";

export async function gateway(path: string, init: { body?: unknown; headers?: Record<string, string> } = {}) {
  const key = process.env.AI_GATEWAY_API_KEY;
  if (!key) throw Error("Set AI_GATEWAY_API_KEY");
  for (let attempt = 0; ; attempt++) {
    const r = await fetch(GATEWAY + path, {
      method: init.body ? "POST" : "GET",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "anthropic-version": "2023-06-01", ...init.headers },
      body: init.body ? JSON.stringify(init.body) : undefined,
      signal: AbortSignal.timeout(900_000),
    });
    if (r.ok) return r;
    if (![429, 500, 502, 503, 529].includes(r.status) || attempt === 3) throw Error(`${r.status} ${(await r.text()).slice(0, 300)}`);
    await new Promise(done => setTimeout(done, 15_000 * (attempt + 1)));
  }
}

/** Message Batches: Anthropic itself when ANTHROPIC_API_KEY is set, else the Gateway. Both price a batch at half. */
export async function messages(path: string, init: { body?: unknown; headers?: Record<string, string> } = {}) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return gateway(path, init);
  const r = await fetch("https://api.anthropic.com" + path, { method: init.body ? "POST" : "GET", signal: AbortSignal.timeout(900_000),
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "Content-Type": "application/json" },
    body: init.body ? JSON.stringify(init.body) : undefined });
  if (!r.ok) throw Error(`${r.status} ${(await r.text()).slice(0, 300)}`);
  return r;
}

/** The outermost JSON object of a reply. */
export const replyObject = (text: string) => JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
