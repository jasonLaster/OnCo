/** Public wire format and verdict policy. Only the portable decision program runs here. */
import { answerIndex, runProgram, TONE_LABEL } from "../decision-tool-core";
import type { Answers, CardStatus, ClientTool, ToolCard } from "../decision-tool-core";
import type { ProofBundle } from "./proof";

export type SourceLocator = {
  id: string;
  url: string;
  pmid?: string;
  doi?: string;
  pmcid?: string;
  section?: string;
  location?: string;
  /** Null when the extraction has no recorded check date. */
  checkedOn: string | null;
  rawSha256: string;
};

export type SourceSnapshots = Readonly<Record<string, string | { restricted: true }>>;
type Caveat = { id: string; status: "open" | "residual" | "note"; text: string };
export type Replay = {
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
  slotBindings: { field: string; offset: number; value: string }[];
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

export type ReleaseManifestV2 = {
  schemaVersion: "onco.release.v2";
  graphSha256: string;
  contentRoots: Record<string, string>;
  superseded: string[];
  manifestRoot: string;
};

export type VerificationV2 = {
  bundleIntegrity: "valid" | "invalid";
  renderingReproduced: "reproduced" | "mismatch" | "not-checked";
  sourceMatched: "matched" | "mismatch" | "source-unavailable";
  /** Relative to the supplied release, never a live fetch. */
  sourceCurrent: "current" | "superseded" | "unknown";
};

export const invalidProof = (): VerificationV2 => ({
  bundleIntegrity: "invalid", renderingReproduced: "not-checked", sourceMatched: "source-unavailable", sourceCurrent: "unknown",
});

/**
 * A receipt covers one card's text and its position among the witness's results. Sibling text belongs to
 * sibling receipts. Preserve numeric spelling, units and position, including repeated values and denominators.
 */
export function projectRendering({ card, caveats }: Replay, cardIds: string[], status: CardStatus) {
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
  const slotBindings = fields.flatMap(([field, text]) =>
    Array.from(text.matchAll(/\d+(?:[.,]\d+)*%?/g), m => ({ field, offset: m.index!, value: m[0] })));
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
  cardHash: string, reproduced: boolean, passageHashes: (string | undefined)[],
): VerificationV2 {
  const hex = (s: string) => typeof s === "string" && /^[0-9a-f]{64}$/.test(s);
  const manifestValid = manifest && manifest.schemaVersion === "onco.release.v2" && manifestRoot === manifest.manifestRoot
    && hex(manifest.graphSha256) && Object.values(manifest.contentRoots).every(hex);
  const listed = manifestValid && manifest.contentRoots[b.output.id] === root;
  const intact = b.schemaVersion === "onco.proof.v2" && b.output.surface === "tool-card" && hex(b.graphSha256)
    && root === b.contentRoot && cardHash === b.output.textSha256 && b.statements.every(s => s.storedCopyIntact && hex(s.sha256))
    && b.claims.every(c => hex(c.statementSha256)) && b.results.every(r => hex(r.spanSha256) && (r.contextSha256 === undefined || hex(r.contextSha256)))
    && b.sourceLocators.every(l => hex(l.rawSha256)) && Object.values(b.dependencies).every(hex)
    && (!manifest || (listed && b.graphSha256 === manifest.graphSha256));
  const mismatch = passageHashes.some((h, i) => h !== undefined && h !== b.sourceLocators[i].rawSha256);
  const complete = passageHashes.length > 0 && passageHashes.every(Boolean);
  const superseded = manifestValid && manifest.superseded.some(id => Object.hasOwn(b.dependencies, id) && !id.startsWith("history:"));
  return {
    bundleIntegrity: intact ? "valid" : "invalid",
    renderingReproduced: reproduced ? "reproduced" : "mismatch",
    sourceMatched: mismatch ? "mismatch" : complete ? "matched" : "source-unavailable",
    sourceCurrent: superseded ? "superseded" : listed && intact && b.sourceLocators.length ? "current" : "unknown",
  };
}
