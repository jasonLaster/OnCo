/**
 * Validates the corpus: schema, duplicate ids, dangling references, and the link-sense rules that have no tolerance.
 * Run: npm run validate
 *
 * A link can resolve and still point at the wrong thing. Three rules from scripts/link-sense-audit.ts are held at zero
 * here because every finding they have produced was a real error: a typed field holding a glossary stub where a record
 * of the right kind has the same name (a trial's cancers naming the term "brain metastases" rather than the cancer), a
 * link to the namesake outside the linking record's cancers (76 colorectal trials linked to the glioblastoma-indication
 * bevacizumab record), and an alias that is a generic word ("Inc."). The other classes are ratcheted, not zeroed, in
 * scripts/link-sense-audit.test.ts.
 *
 * The drug interaction table is checked here too (scripts/interaction-findings.ts), because it drives safety flags.
 */
import { assertLocalCorpusScriptAllowed } from "./local-worker-guard";

async function main() {
  assertLocalCorpusScriptAllowed("tsx scripts/validate.ts");
  // Full JSON + Zod validation must run unconditionally in `npm run validate`.
  process.env.ONCO_CORPUS_SNAPSHOT = "0";
  const [{ graph }, { makeCtx, nameFindings, roleFindings }, { agents }, { interactionFindings }] = await Promise.all([
    import("../src/lib/graph"),
    import("./link-sense-audit"),
    import("../src/data/interactions"),
    import("./interaction-findings"),
  ]);
  const { assertEditionEvidence } = await import("../src/lib/reasoning/evidence-gates");
  assertEditionEvidence();
  const g = graph();
  const counts = [...g.byKind.entries()].map(([k, v]) => `${k}: ${v.length}`).join(", ");
  const c = makeCtx(g, { ctgovDir: null });
  const zero = [...roleFindings(c).filter((f) => f.rule === "field-kind-namesake" && f.confidence === "high"), ...nameFindings(c).filter((f) => f.confidence === "high")];
  if (zero.length) {
    console.error(`Links that resolve to the wrong record (scripts/link-sense-audit.ts):\n${zero.map((f) => `  ${f.cls}/${f.rule}: ${f.reason}`).join("\n")}`);
    process.exit(1);
  }
  const interactions = interactionFindings(agents, (id) => g.get(id)?.kind);
  if (interactions.length) {
    console.error(`Invalid interaction data (src/data/interactions.ts):\n${interactions.map((x) => `  ${x}`).join("\n")}`);
    process.exit(1);
  }
  const localPathRe = /(?:^|[^:/])(?:\/Users\/[A-Za-z0-9._-]+\/|\/var\/folders\/|\/private\/tmp\/|[A-Za-z]:\\Users\\)/;
  const localPathHits: string[] = [];
  const scanForLocalPaths = (value: unknown, where: string) => {
    if (typeof value === "string") {
      if (localPathRe.test(value)) localPathHits.push(`${where}: ${value.slice(0, 120)}`);
    } else if (Array.isArray(value)) {
      for (let i = 0; i < value.length; i++) scanForLocalPaths(value[i], `${where}[${i}]`);
    } else if (value && typeof value === "object") {
      for (const [k, v] of Object.entries(value)) scanForLocalPaths(v, `${where}.${k}`);
    }
  };
  for (const entity of g.entities) scanForLocalPaths(entity, `entity:${entity.id}`);
  if (localPathHits.length) {
    console.error(`Local filesystem paths found in published records (${localPathHits.length}):\n${localPathHits.slice(0, 20).map((x) => `  ${x}`).join("\n")}`);
    process.exit(1);
  }
  console.log(`OK — ${g.entities.length} entities (${counts})`);
}

main().catch((e) => {
  console.error(String(e instanceof Error ? e.message : e));
  process.exit(1);
});
