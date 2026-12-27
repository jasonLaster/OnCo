/** Public wire format and verdict policy. Self-contained portable decision program replay. */
import type { ProofBundle } from "./proof";

export type Answers = Record<string, string>;
export type CardStatus = { eligibility: "applies" | "undetermined"; dependsOn: string[] };
export type ToolTone = "surgery" | "watch" | "stop" | "discuss" | "refer" | "info";
export type ToolCard = {
  id: string;
  title: string;
  tone: ToolTone;
  quotes: { text: string; grade?: string; source: { label: string; url: string } }[];
  meaning: string;
  links?: { label: string; href: string }[];
  questions?: string[];
};
type ToolInput = { id: string; label?: string; options: { value: string; label?: string }[] };
type EligibilityProgram = {
  labels: string[];
  answers: { drugs: string[]; priorUnknown: boolean }[][];
  options: { card: number; requiresPrior: string[]; branches: { rel: string; fixed: number[] }[]; companion?: true; lead?: { rel: string }[] }[];
  gapCard?: number;
  derived?: { from: number[]; size: number; table: number[] }[];
  inOrder?: true;
};
export type ClientTool = {
  inputs: ToolInput[];
  logic: { kind: "table"; rows: number[][]; table: number[] } | ({ kind: "program" } & EligibilityProgram);
};

const TONE_LABEL: Record<ToolTone, string> = {
  surgery: "Operation recommended",
  watch: "Follow-up scans",
  stop: "No follow-up needed",
  discuss: "For discussion",
  refer: "Specialist referral",
  info: "Context",
};

const APPLIES: CardStatus = { eligibility: "applies", dependsOn: [] };
const priorMet = (req: string, prior: readonly string[]) => prior.includes(req) || prior.some(p => p.startsWith(`${req}-`));
const relMatches = (rel: string, offsets: readonly number[], picked: readonly number[]) => picked.every((k, q) => rel[offsets[q] + k] !== "d");

function answerIndex(tool: Pick<ClientTool, "inputs">, a: Answers): number | undefined {
  let index = 0;
  for (const i of tool.inputs) {
    const k = i.options.findIndex(o => o.value === a[i.id]);
    if (k < 0) return undefined;
    index = index * i.options.length + k;
  }
  return index;
}

function runProgram(program: EligibilityProgram, inputs: ToolInput[], a: Answers): { card: number; status: CardStatus }[] {
  const picked = inputs.map(q => q.options.findIndex(o => o.value === a[q.id]));
  if (picked.some(k => k < 0)) return [];
  for (const d of program.derived ?? []) picked.push(d.table[d.from.reduce((n, q) => n * inputs[q].options.length + picked[q], 0)]);
  const widths = [...inputs.map(q => q.options.length), ...(program.derived ?? []).map(d => d.size)];
  const offsets = widths.map((_, i) => widths.slice(0, i).reduce((n, w) => n + w, 0));
  const real = picked.slice(0, inputs.length);
  const prior = [...new Set(real.flatMap((k, q) => program.answers[q][k].drugs))];
  const unknownPrior = real.map((k, q) => (program.answers[q][k].priorUnknown ? q : -1)).filter(q => q >= 0);
  type Shown = { card: number; status: CardStatus; at: number };
  const applies: Shown[] = [], maybe: Shown[] = [], leads: Shown[] = [], trailing: Shown[] = [];
  for (const [at, o] of program.options.entries()) {
    if (o.companion) {
      if (!o.branches.some(b => relMatches(b.rel, offsets, picked))) continue;
      (o.lead?.some(l => relMatches(l.rel, offsets, picked)) ? leads : trailing).push({ card: o.card, status: APPLIES, at });
      continue;
    }
    let state: "ineligible" | "undetermined" | "applies" = "ineligible";
    const missing = new Set<number>();
    for (const b of o.branches) {
      let contradicted = false;
      const open: number[] = [];
      for (let q = 0; q < picked.length; q++) {
        const r = b.rel[offsets[q] + picked[q]];
        if (r === "d") { contradicted = true; break; }
        if (r === "o") open.push(q);
      }
      if (contradicted) continue;
      open.push(...b.fixed);
      if (!open.length) { state = "applies"; break; }
      state = "undetermined";
      open.forEach(x => missing.add(x));
    }
    if (state === "ineligible") continue;
    if (state === "applies") missing.clear();
    const lacking = o.requiresPrior.filter(req => !priorMet(req, prior));
    if (lacking.length) {
      const could = lacking.map(req => unknownPrior.find(q => program.answers[q].some(x => x.drugs.some(d => d === req || d.startsWith(`${req}-`)))));
      if (could.some(q => q === undefined)) continue;
      state = "undetermined";
      could.forEach(q => missing.add(q!));
    }
    const dependsOn = [...missing].sort((x, y) => x - y).map(i => program.labels[i]);
    (state === "applies" ? applies : maybe).push({ card: o.card, status: state === "applies" ? APPLIES : { eligibility: "undetermined", dependsOn }, at });
  }
  const strip = (xs: Shown[]) => xs.map(({ card, status }) => ({ card, status }));
  if (!applies.length && !maybe.length) {
    const gap = program.gapCard === undefined ? [] : [{ card: program.gapCard, status: APPLIES, at: -1 }];
    return strip([...leads, ...gap, ...trailing]);
  }
  const body = program.inOrder ? [...applies, ...maybe, ...trailing].sort((x, y) => x.at - y.at) : [...applies, ...maybe, ...trailing];
  return strip([...leads, ...body]);
}

export type SourceLocator = {
  id: string;
  url: string;
  pmid?: string;
  doi?: string;
  pmcid?: string;
  section?: string;
  location?: string;
  /** Record checks are weaker than a verified passage. Never use publication or trial start dates. */
  checkScope?: "span" | "statement" | "paper" | "trial" | "regulatory";
  checkedOn: string | null;
  rawSha256: string;
};

export type SourceSnapshots = Readonly<Record<string, string | { restricted: true }>>;
type Caveat = { id: string; status: "open" | "residual" | "note"; text: string };
/** Public cells from the cited result, restricted to the quote that contains its source span. */
export type ResultCell = {
  resultId: string;
  resultField: string;
  group: string | null;
  unit: string | null;
  timePoint: string | null;
  number: number;
};

export type Replay = {
  quoteCells: ResultCell[][];
  toolId: string;
  card: ToolCard;
  witness: Answers;
  branchPredicates: Pick<ClientTool, "inputs" | "logic"> & { cardIds: string[] };
  caveats: Caveat[];
};

export type Rendering = {
  locale: "en";
  cardIds: string[];
  status: CardStatus;
  caveatIds: string[];
  // Keep the rendered field path separate from the source cell path. Years, IDs and
  // ambiguous figures remain positional slots without an invented result binding.
  slotBindings: ({ field: string; offset: number; value: string } & Partial<Omit<ResultCell, "number">>)[];
  visibleTextHash: string;
};

export type ProofBundleV2 = Pick<ProofBundle, "output" | "claims" | "results" | "statements" | "sources"> & {
  schemaVersion: "onco.proof.v2";
  graphSha256: string;
  contentRoot: string;
  rendering: Rendering;
  replay: Replay;
  sourceLocators: SourceLocator[];
  /** Canonical hashes of the records used by this output, including earlier cuts. */
  dependencies: Record<string, string>;
};

/** DER SPKI (bytes or base64) or a public JWK, distributed separately from the release. */
export type TrustedPublicKey = ArrayBuffer | Uint8Array | string | JsonWebKey;

export type ReleaseManifestV2 = {
  compilerVersion: string;
  projectionVersion: string;
  safetyRulePackSha256: string;
  sourceInventorySha256: string;
  signature?: { algorithm: "Ed25519"; keyId: string; value: string };
  schemaVersion: "onco.release.v2";
  graphSha256: string;
  contentRoots: Record<string, string>;
  superseded: string[];
  manifestRoot: string;
};

/** The self-digest excludes the signature envelope. The signature covers that digest,
 * all API extension fields and the protected algorithm and key id, omitting only value. */
export const manifestBody = (m: ReleaseManifestV2) => ({ ...m, signature: undefined, manifestRoot: undefined });
export const signingPayload = (m: ReleaseManifestV2, keyId: string) => ({ ...m, signature: { algorithm: "Ed25519", keyId } });

const decode = (base64: string) => Uint8Array.from(atob(base64), c => c.charCodeAt(0));

export async function verifyManifestSignature(
  manifest: ReleaseManifestV2 | undefined, publicKey: TrustedPublicKey | undefined, canonical: (x: unknown) => string,
): Promise<boolean> {
  const sig = manifest?.signature;
  if (!manifest || !publicKey || sig?.algorithm !== "Ed25519" || typeof sig.keyId !== "string" || !sig.keyId.trim()
    || Object.keys(sig).length !== 3 || typeof sig.value !== "string" || sig.value.length !== 88) return false;
  try {
    const bytes = decode(sig.value);
    if (bytes.length !== 64 || btoa(String.fromCharCode(...bytes)) !== sig.value) return false;
    const data = new TextEncoder().encode(canonical(signingPayload(manifest, sig.keyId)));
    const subtle = globalThis.crypto.subtle;
    const key = typeof publicKey === "string" || publicKey instanceof ArrayBuffer || publicKey instanceof Uint8Array
      ? await subtle.importKey("spki", typeof publicKey === "string" ? decode(publicKey) : new Uint8Array(publicKey), "Ed25519", false, ["verify"])
      : await subtle.importKey("jwk", publicKey, "Ed25519", false, ["verify"]);
    return await subtle.verify("Ed25519", key, bytes, data);
  } catch {
    return false;
  }
}

export type VerificationV2 = {
  bundleIntegrity: "valid" | "invalid" | "unverified-manifest";
  renderingReproduced: "reproduced" | "mismatch" | "not-checked";
  sourceMatched: "matched" | "mismatch" | "source-unavailable";
  /** Relative to the signed release. A conflicting passage rules out unqualified currency. */
  sourceCurrent: "current" | "current-with-passage-mismatch" | "superseded" | "unknown";
};

export const invalidProof = (): VerificationV2 => ({
  bundleIntegrity: "invalid", renderingReproduced: "not-checked", sourceMatched: "source-unavailable", sourceCurrent: "unknown",
});

// A bare number is not evidence of its role. In particular, a patient count
// can equal the response rate in the opposite arm of the same comparison.
function printedRole(before: string, value: string, after: string): string | undefined {
  if (/\bp(?:[- ]?value)?\s*(?:[=<>≤≥]|was|of)\s*$/i.test(before)) return "probability";
  if (/\b(?:HR|hazard ratio)\s*(?:[=:,]|was|of)?\s*$/i.test(before)) return "hazard-ratio";
  if (/\bhazard ratio for (?:[a-z-]+ ){0,7}[a-z-]+(?:,| was)\s*$/i.test(before) && !value.endsWith("%")) return "hazard-ratio";
  if (/\bOR\s*(?:[=:,]|was|of)?\s*$/.test(before) || /\bodds ratio\s*(?:[=:,]|was|of)?\s*$/i.test(before)) return "odds-ratio";
  if (value.endsWith("%") || /^\s*(?:%|per ?cent\b)/i.test(after)) {
    // A confidence level and a negative difference are not an arm's rate.
    if (/^\s*(?:CI|CrI|confidence interval|credible interval)\b/i.test(after) || /[-−]$/.test(before)) return;
    return "%";
  }
  const duration = /^\s*[-‐‑]?(day|week|month|year)s?\b/i.exec(after);
  if (duration) {
    if (/follow[- ]?up(?: of| was)?\s*$/i.test(before) || /^\s*\w+ (?:of )?follow[- ]?up\b/i.test(after)) return;
    return duration[1].toLowerCase() + "s";
  }
  if (/\bn\s*=\s*$/i.test(before) || /\d\s*(?:of|\/)\s*$/i.test(before)) return "denominator";
  if (/^\s*(?:of\s+|\/)\d/.test(after)) return "numerator";
}

function cellRole(cell: ResultCell): string | undefined {
  const field = cell.resultField.split(".").at(-1);
  if (field === "n" || field === "denominator") return "denominator";
  if (field === "numerator") return "numerator";
  if (field === "percent" || field === "estimatedPercent") return "%";
  if (field === "pValue") return "probability";
  if (field === "estimate" && (cell.unit === "hazard-ratio" || cell.unit === "odds-ratio")) return cell.unit;
  if (field === "estimate" || field === "median" || field === "mean" || field === "value") {
    if (cell.unit && /^(?:days|weeks|months|years|%)$/.test(cell.unit)) return cell.unit;
  }
}

// A directly labelled arm ("Placebo (n=...)" or "Drug A: ...%") constrains
// even a unique numeric match. Never infer arm order from position in prose.
function labelledArm(before: string, cells: ResultCell[], role?: string): string | undefined {
  const prefix = before.replace(/\bn\s*=\s*$/i, "").replace(/[\s(:,]+$/, "").toLowerCase();
  let arm: string | undefined;
  for (const { group } of cells) {
    if (!group || (arm && arm.length >= group.length) || !prefix.endsWith(group.toLowerCase())) continue;
    if (!/[a-z0-9]/.test(prefix[prefix.length - group.length - 1] ?? "")) arm = group;
  }
  // In "40% (30-50) for A, 60% for B", A belongs to the preceding rate.
  if (role === "%" && arm && /,\s*$/.test(before) &&
    /(?:%|\bper ?cent)\s*(?:\([^()]*\)\s*)?for\s+$/i.test(prefix.slice(0, -arm.length))) return;
  return arm;
}

function trailingRateArm(after: string, cells: ResultCell[]): string | undefined {
  const label = /^\s*(?:(?:%|per ?cent\b)\s*)?(?:\([^()]*\)\s*)?for\s+([^,;().”]+)/i.exec(after)?.[1].trim().toLowerCase();
  if (!label) return;
  return cells.find(c => c.group?.toLowerCase() === label)?.group ?? undefined;
}

// In "X (rate; confidence interval) of Y patients" the parenthesis qualifies X.
// Bind the two counts together, never across results, arms or analysis units.
function patientCounts(text: string, cells: ResultCell[]) {
  // Null reserves both offsets when the quote lacks a unique matching pair.
  const counts = new Map<number, ResultCell | null>();
  if (!cells.length) return counts;
  const phrase = /(?<![\w.·])(\d+(?:,\d{3})*)(\s+(?:\([^()]*\)\s+)?of\s+)(\d+(?:,\d{3})*)\s+patients?\b/gi;
  for (const m of text.matchAll(phrase)) {
    const numeratorOffset = m.index!, denominatorOffset = numeratorOffset + m[1].length + m[2].length;
    const arm = labelledArm(text.slice(0, numeratorOffset), cells);
    const numerator = Number(m[1].replaceAll(",", "")), denominator = Number(m[3].replaceAll(",", ""));
    const pairs = cells.filter(c => c.number === numerator && c.unit === "patients" &&
      cellRole(c) === "numerator" && (!arm || c.group === arm)).flatMap(n =>
      cells.filter(d => d.number === denominator && d.unit === n.unit && d.resultId === n.resultId &&
        d.group === n.group && d.resultField === n.resultField.replace(/numerator$/, "denominator"))
        .map(d => ({ n, d })));
    counts.set(numeratorOffset, pairs.length === 1 ? pairs[0].n : null);
    counts.set(denominatorOffset, pairs.length === 1 ? pairs[0].d : null);
  }
  return counts;
}

/**
 * A receipt covers one card's text and its position among the witness's results. Sibling text belongs to
 * sibling receipts. Preserve numeric spelling, units and position, including repeated values and denominators.
 */
export function projectRendering({ card, caveats, quoteCells }: Replay, cardIds: string[], status: CardStatus) {
  const fields: [string, string][] = [["tone", TONE_LABEL[card.tone]]];
  if (cardIds[0] === card.id) fields.push(["headline", "Headline"]);
  if (status.eligibility === "undetermined") fields.push(["eligibility", "May apply"]);
  fields.push(["title", card.title]);
  if (status.dependsOn.length) fields.push(["dependsOn", `Depends on ${status.dependsOn.join("; ")}.`]);
  card.quotes.forEach((q, i) => {
    fields.push([`quotes.${i}.text`, `“${q.text.replace(/\s+/g, " ")}”`]);
    if (q.grade) fields.push([`quotes.${i}.grade`, q.grade]);
    fields.push([`quotes.${i}.source`, q.source.label]);
  });
  fields.push(["meaning", `What this means: ${card.meaning}`]);
  card.links?.forEach((l, i) => fields.push([`links.${i}`, l.label]));
  for (const c of caveats) fields.push([c.id, c.text]);
  const slotBindings = fields.flatMap(([field, text]) => {
    const quote = /^quotes\.(\d+)\.text$/.exec(field);
    const cells = quote ? quoteCells[Number(quote[1])] : [];
    const counts = patientCounts(text, cells);
    // Keep leading decimal points (P=.66) and typographical decimal dots (0·66)
    // in the slot so the verifier never sees an integer fragment of a decimal.
    const tokens = [...text.matchAll(/(?:\d+(?:[.,·]\d+)*|[.·]\d+)%?/g)].map(m => {
      const slot = { field, offset: m.index!, value: m[0] };
      const count = counts.get(slot.offset);
      const role = count ? cellRole(count) : printedRole(text.slice(0, slot.offset), slot.value, text.slice(slot.offset + slot.value.length));
      const printed = Number(slot.value.replace(/%$/, "").replace(/·/g, ".").replace(/,(?=\d{3}\b)/g, ""));
      return { slot, role, printed, count };
    });
    const bindings: Rendering["slotBindings"] = tokens.map(({ slot, role, printed, count }) => {
      if (count === null || !role || !cells.length || tokens.some(t => t.slot !== slot && t.role === role && t.printed === printed)) return slot;
      const preceding = labelledArm(text.slice(0, slot.offset), cells, role);
      const following = role === "%" ? trailingRateArm(text.slice(slot.offset + slot.value.length), cells) : undefined;
      if (preceding && following && preceding !== following) return slot;
      const arm = preceding ?? following;
      const matches = count ? [count] : cells.filter(c => c.number === printed && cellRole(c) === role && (!arm || c.group === arm));
      if (matches.length !== 1) return slot;
      const { resultId, resultField, group, unit, timePoint } = matches[0];
      return { ...slot, resultId, resultField, group, unit, timePoint };
    });
    // Anchor both limits to a uniquely bound estimate. An arm rate owns
    // only its own group's interval. The confidence level stays positional.
    for (const [i, anchor] of bindings.entries()) {
      const prefix = anchor.unit === "hazard-ratio" && anchor.resultField === "estimate" ? ""
        : anchor.unit === "%" ? /^(groups\.\d+\.)(?:percent|estimatedPercent)$/.exec(anchor.resultField ?? "")?.[1] : undefined;
      if (prefix === undefined) continue;
      const lower = tokens[i + 2], upper = tokens[i + 3];
      if (!lower || !upper || lower.role || upper.role || lower.slot.value.endsWith("%") || upper.slot.value.endsWith("%")) continue;
      const label = text.slice(anchor.offset + anchor.value.length, lower.slot.offset);
      const separator = text.slice(lower.slot.offset + lower.slot.value.length, upper.slot.offset);
      if (!/^\s*[;,(]\s*\d+(?:\.\d+)?%\s*(?:CI|confidence interval(?: \[CI\])?)\s*[:,]?\s*$/i.test(label) ||
          !/^\s*(?:to|[-–])\s*$/i.test(separator)) continue;
      const limit = (resultField: string, value: number) => cells.filter(c => c.resultId === anchor.resultId &&
        c.group === anchor.group && c.timePoint === anchor.timePoint && c.unit === anchor.unit && c.resultField === prefix + resultField && c.number === value);
      const lo = limit("confidenceInterval.lower", lower.printed), hi = limit("confidenceInterval.upper", upper.printed);
      if (lo.length !== 1 || hi.length !== 1) continue;
      bindings[i + 2] = { ...anchor, ...lower.slot, resultField: lo[0].resultField };
      bindings[i + 3] = { ...anchor, ...upper.slot, resultField: hi[0].resultField };
    }
    return bindings;
  });
  return {
    text: fields.map(([, text]) => text).join("\n"),
    ordered: { locale: "en" as const, cardIds, status, caveatIds: caveats.map(c => c.id), slotBindings },
  };
}

/** Re-run the public program, without accepting a single precomputed row as the rule. */
export function replayRendering({ replay, output }: ProofBundleV2) {
  const { toolId, card, branchPredicates: p, witness } = replay;
  if (output.id !== `${toolId}#${card.id}`) return;
  const index = answerIndex(p, witness);
  if (index === undefined) return;
  const shown = p.logic.kind === "program" ? runProgram(p.logic, p.inputs, witness)
    : p.logic.rows[p.logic.table[index]].map(card => ({ card, status: { eligibility: "applies" as const, dependsOn: [] } }));
  const target = shown.find(x => p.cardIds[x.card] === card.id);
  if (target) return projectRendering(replay, shown.map(x => p.cardIds[x.card]), target.status);
}

/** A snapshot is the exact passage at the locator, supplied separately by the auditor. */
export function verdicts(
  b: ProofBundleV2, manifest: ReleaseManifestV2 | undefined, root: string, manifestRoot: string | undefined,
  cardHash: string, reproduced: boolean, passageHashes: (string | undefined)[], signature: "verified" | "failed" | "no-key",
): VerificationV2 {
  const hex = (s: string) => typeof s === "string" && /^[0-9a-f]{64}$/.test(s);
  const manifestValid = manifest && manifest.schemaVersion === "onco.release.v2" && manifestRoot === manifest.manifestRoot
    && typeof manifest.compilerVersion === "string" && !!manifest.compilerVersion.trim()
    && typeof manifest.projectionVersion === "string" && !!manifest.projectionVersion.trim()
    && hex(manifest.safetyRulePackSha256) && hex(manifest.sourceInventorySha256)
    && hex(manifest.graphSha256) && Object.values(manifest.contentRoots).every(hex);
  const listed = manifestValid && manifest.contentRoots[b.output.id] === root;
  const intact = signature !== "failed" && b.schemaVersion === "onco.proof.v2" && b.output.surface === "tool-card" && hex(b.graphSha256)
    && root === b.contentRoot && cardHash === b.output.textSha256 && b.statements.every(s => s.storedCopyIntact && hex(s.sha256))
    && b.claims.every(c => hex(c.statementSha256)) && b.results.every(r => hex(r.spanSha256) && (r.contextSha256 === undefined || hex(r.contextSha256)))
    && b.sourceLocators.every(l => hex(l.rawSha256)) && Object.values(b.dependencies).every(hex)
    && (!manifest || (listed && b.graphSha256 === manifest.graphSha256));
  const mismatch = passageHashes.some((h, i) => h !== undefined && h !== b.sourceLocators[i].rawSha256);
  const complete = passageHashes.length > 0 && passageHashes.every(Boolean);
  const superseded = signature === "verified" && manifestValid && manifest.superseded.some(id => Object.hasOwn(b.dependencies, id) && !id.startsWith("history:"));
  return {
    bundleIntegrity: !intact ? "invalid" : signature === "verified" ? "valid" : "unverified-manifest",
    renderingReproduced: reproduced ? "reproduced" : "mismatch",
    sourceMatched: mismatch ? "mismatch" : complete ? "matched" : "source-unavailable",
    sourceCurrent: superseded ? "superseded"
      : signature !== "verified" || !listed || !intact || !b.sourceLocators.length ? "unknown"
      : mismatch ? "current-with-passage-mismatch" : "current",
  };
}
