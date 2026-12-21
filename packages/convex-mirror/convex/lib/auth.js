// Who may call which operation on /evidence. Pure, so the rules are tested without a deployment.
import { sha256 } from "./canonical.js";

export const SCOPES = ["stage", "promote", "export", "admin"];

// The scopes that open each operation; `admin` opens them all. An author plans and stages and reads only what
// planning needs (revisions, positions and the content id of an unnamed row, never a body). A promoter makes a sealed changeset live and moves
// publication forward. An exporter reads everything and records the editions it cuts. Only an administrator
// rolls publication back or runs the benchmark.
const author = ["stage"], promoter = ["promote"], reader = ["export"], anyone = ["stage", "promote", "export"];
export const OPERATIONS = {
  tip: anyone, changeset: anyone, history: anyone, review: anyone, published: anyone, edition: anyone,
  heads: ["stage", "export"], live: ["stage", "export"], tail: author, group: author, identities: author, revs: author,
  open: author, stage: author, seal: author,
  promote: promoter, publish: promoter,
  kinds: reader, page: reader, bodies: reader, record: reader,
  validate: ["admin"],
};

const HEX = /^[0-9a-f]{64}$/;

// ONCO_EVIDENCE_TOKENS is JSON: { "<scope>": "<sha256 of a token>" or a list of them }. The deployment holds no
// token, only hashes. Anything else in it grants nothing, so a typing error closes the door instead of opening it.
export function parseTokens(raw) {
  let map;
  try {
    map = JSON.parse(raw);
  } catch {
    return null;
  }
  if (map === null || typeof map !== "object" || Array.isArray(map)) return null;
  const out = {};
  for (const [scope, value] of Object.entries(map)) {
    const hashes = Array.isArray(value) ? value : [value];
    if (!SCOPES.includes(scope) || !hashes.length || !hashes.every(h => typeof h === "string" && HEX.test(h))) return null;
    out[scope] = hashes;
  }
  return out;
}

// The scopes a request holds, or null when its token is unknown. Without ONCO_EVIDENCE_TOKENS the mirror's own
// token is the administrator, as it was before scopes; with it, the mirror token opens nothing here.
export async function granted(authorization, env) {
  const token = /^Bearer (\S{32,})$/.exec(authorization ?? "")?.[1];
  if (!token) return null;
  const digest = await sha256(token);
  if (!env.ONCO_EVIDENCE_TOKENS) {
    const mirror = env.ONCO_MIRROR_TOKEN;
    return mirror && mirror.length >= 32 && digest === await sha256(mirror) ? new Set(["admin"]) : null;
  }
  const tokens = parseTokens(env.ONCO_EVIDENCE_TOKENS);
  if (!tokens) return null;
  const scopes = new Set(SCOPES.filter(scope => tokens[scope]?.includes(digest)));
  return scopes.size ? scopes : null;
}

// The scopes one call needs. Moving publication back is an administrator's act, whoever may move it forward.
export function needed(op, args) {
  if (!Object.hasOwn(OPERATIONS, op)) return null;
  return op === "publish" && args?.rollback ? ["admin"] : OPERATIONS[op];
}

export const allowed = (scopes, needs) => scopes.has("admin") || needs.some(scope => scopes.has(scope));
