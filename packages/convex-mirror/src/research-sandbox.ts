// A separate fictional book exercises the same contracts and review logic without putting
// invented predictions in a real person's mouth. These dates and counts are test inputs only.
import { researchDigest } from "../../../src/lib/reasoning/research-admission";
import type { ResearchRow, ResearchSource } from "../../../src/lib/reasoning/research-schema";

export async function sandbox() {
  const rows: ResearchRow[] = [];
  const artifacts = new Map<string, Uint8Array>();
  const makeSource = async (url: string, span: string, date: string, medium: "post" | "register"): Promise<ResearchSource> => {
    const hash = await researchDigest(span);
    artifacts.set(hash, new TextEncoder().encode(span));
    return { url, span, published: date, medium, title: "Fictional " + (medium === "register" ? "register" : "forecast"),
      publisher: "Practice book", access: "full-primary", location: "Example text", verifier: "Simulation",
      method: "verbatim", fetchedAt: date + "T23:59:59.999Z", spanSha256: hash, artifactSha256: hash };
  };
  // Results are released one round at a time. The last two deadlines demonstrate pending and overdue.
  for (const [i, actual] of [12, 7, 9, null, null].entries()) {
    const key = "round-" + (i + 1), month = String(i + 1).padStart(2, "0");
    const deadline = "2026-" + month + "-20", forecastDate = "2026-" + month + "-02";
    const resolver = "https://registry.example/" + key;
    const reviewDate = "2026-" + month + "-21", subject = "library-" + key;
    const lines = [];
    const judgments: ResearchRow[] = [];
    for (const [alias, counts] of Object.entries({ Finch: [10, 6, 8, 5, 10], Kestrel: [9, 9, 9, 7, 6], Heron: [13, 8, 7, 6, 8] })) {
      const threshold = counts[i], speaker = { id: alias.toLowerCase(), name: alias };
      const id = "research:" + speaker.id + "-" + key, target = id + "-count";
      const criterion = "at least " + threshold + " new datasets";
      const statement = "The library will list " + criterion + " on " + deadline + ".";
      const source = await makeSource("https://forecasts.example/" + speaker.id + "/" + key, statement, forecastDate, "post");
      rows.push({ knownAt: source.fetchedAt, node: {
        kind: "hypothesis", id, caseId: "research:" + key, title: "Library releases · " + month, refs: [],
        scope: "Fictional public data library", statement, attribution: { speaker, source },
        speechAct: "quantified-forecast", modality: "asserted", scorability: "scorable-forecast",
        claims: [{ id: target, role: "attributed", statement, subject, test: "forecast" }],
        test: "Count distinct dataset releases in the published register.", trigger: "Check the dated register.",
        contract: { deadline, criterion, resolver, unit: "datasets", metric: "releases", comparison: "at-least", threshold },
      } });
      if (actual === null) continue;
      const met = actual >= threshold;
      lines.push({ target, relation: met ? "supports" as const : "disputes" as const, reason: "Count compared with the original threshold." });
      judgments.push({ knownAt: reviewDate + "T23:59:59.999Z", node: {
        kind: "update", id: id + "-review", action: "adjudicated", target: id, actor: "editor",
        reviewer: { id: "reviewer", name: "Practice editor" }, basis: "research:" + key + "-release",
        note: "The register listed " + actual + " datasets against a threshold of " + threshold + ".",
        result: met ? "met" : "missed",
      } });
    }
    if (actual === null) continue;
    const finding = "The library listed " + actual + " new datasets in " + key + ".";
    const source = await makeSource(resolver, finding, reviewDate, "register");
    rows.push({ knownAt: source.fetchedAt, node: {
      kind: "observation", id: "research:" + key + "-release", subject, group: key, effective: deadline, source,
      design: { kind: "inventory", universe: "Library", unit: "datasets" },
      measure: { metric: "releases", unit: "datasets", value: actual, analysis: "register", population: "Library", timeOrigin: deadline },
      finding, limitation: "Fictional example", lines,
    } }, ...judgments);
  }
  return { rows, artifacts };
}
