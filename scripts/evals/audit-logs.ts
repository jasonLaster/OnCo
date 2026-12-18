/** Decoders for older, uninstrumented product audits. Only call these for a job that
 * actually invoked the matching script. No arbitrary log excerpts become result data. */
import { type Reading } from "./logs";
import { list, obj, project, safe, type Row } from "./score";

const paperLine = /^[ \t]*([\d.]+) +(\d+) +ext +([\d.]+) wire +([\d.]+) +res +(\d+) id +(\d+) bound +(\d+) cited +(\d+) +impact +([\d.]+) +(.*)$/;
function paper(match: RegExpMatchArray) {
  const [, score, pmid, extraction, wiring, resultsCount, citableCount, boundCount, citedInClaimsCount, impact, name] = match;
  return { score: +score, pmid, extraction: +extraction, wiring: +wiring, resultsCount: +resultsCount,
    citableCount: +citableCount, boundCount: +boundCount, citedInClaimsCount: +citedInClaimsCount,
    impact: +impact, name: safe(name) };
}
function yieldRows(text: string, add: (data: Row, variant?: string) => void) {
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const summary = line.match(/^Extraction yield: (\d+) papers with extracted results, (\d+) results/);
    if (summary) {
      const a = lines[i + 1]?.match(/^ +corpus score +([\d.]+)\/100/);
      const b = lines[i + 2]?.match(/^ +claim-cited score +([\d.]+)\/100/);
      if (!a || !b) continue;
      const missing = lines[i + 3]?.match(/trial papers with no extracted result at all: (\d+)/);
      const itemCoverage = [], bySlice = [], debt: Row = {};
      for (let j = i + 4; j < Math.min(lines.length, i + 180); j++) {
        const l = lines[j];
        if (l && !/^ +|^(?:Checklist coverage|Unbound result debt|By argument slice)/.test(l)) break;
        const item = l.match(/^ +([\d.]+) +([\w-]+) +(\d+) papers *(.*)$/);
        if (item?.[4]) itemCoverage.push({ id: item[2], mean: +item[1], applicable: +item[3], label: safe(item[4]) });
        else if (item) bySlice.push({ slice: item[2], score: +item[1], papers: +item[3] });
        const n = l.match(/^ +(\d+) /)?.[1];
        if (n && l.includes("clinical results carry no id")) debt.noId = +n;
        if (n && l.includes("results have an id but no typed binding")) debt.idNotBound = +n;
        if (n && l.includes("bound results are cited by no claim")) debt.boundNotCited = +n;
        if (n && l.includes("load-bearing results")) debt.coreUnwired = +n;
      }
      add({ papers: +summary[1], results: +summary[2], corpusScore: +a[1], citedScore: +b[1],
        unextractedTrialPapers: missing ? +missing[1] : undefined, debt, itemCoverage, bySlice });
      continue;
    }
    const slice = line.match(/^([\w-]+): ([\d.]+)\/100 over (\d+) papers$/);
    const top = line.match(/^Top (\d+) under-extracted high-impact papers/);
    if (slice || top) {
      const papers = [];
      for (let j = i + 1; j < lines.length; j++) {
        const match = lines[j].replace(/^ *\d+\. value +[\d.]+ +/, "").match(paperLine);
        if (!match) break;
        papers.push(paper(match));
        if (top && lines[j + 1]?.startsWith("      ")) j++;
        i = j;
      }
      if (slice) add({ slice: slice[1], score: +slice[2], papers, reportedPapers: +slice[3] }, slice[1]);
      else if (top && papers.length === +top[1]) add({ top: papers }, "Top papers");
      continue;
    }
    const absent = line.match(/^PMID (\d+) (?:is in the corpus .*with NO extracted results|is not in paper-results:)/);
    if (absent) {
      add({ pmid: absent[1], extracted: false }, "PMID " + absent[1]);
      continue;
    }
    const match = line.match(paperLine);
    if (!match || !lines[i + 1]?.startsWith("  trials:")) continue;
    const data: Row = paper(match), items = [];
    for (let j = i + 2; j < lines.length; j++) {
      const check = lines[j].match(/^ +(?:(\d+)%|n\/a) +([\w-]+) +(.*)$/);
      if (check) {
        const [, missing] = check[3].split(" <- ");
        items.push({ id: check[2], applicable: !!check[1], score: check[1] ? +check[1] / 100 : undefined,
          missing: missing ? [safe(missing)] : [] });
        continue;
      }
      const base = lines[j].match(/^ +base ([\d.]+|unscored) +delta ([-+\d.]+|n\/a)$/);
      if (base && base[1] !== "unscored") data.baseScore = +base[1];
      if (base && base[2] !== "n/a") data.delta = +base[2];
      break;
    }
    add({ ...data, items }, "PMID " + match[2]);
  }
}

export function parityRows(raw: unknown) {
  // Older dumps include local paths, stacks and sample payloads. Only retain the
  // measured comparison fields, including the edition fingerprint when available.
  const surfaces = list(obj(raw).surfaces).filter(o => typeof o.identical === "boolean").map(s => {
    const diff = obj(s.editionVsNormal);
    return {
      group: safe(s.group), surface: safe(s.surface), items: s.items, bytes: s.bytes, identical: s.identical,
      controlDiffers: s.controlDiffers, editionSha256: safe(s.editionSha256),
      editionVsNormal: { same: diff.same, keyOrderOnly: diff.keyOrderOnly, otherValues: diff.otherValues,
        unmatched: typeof diff.onlyInFirst === "number" && typeof diff.onlyInSecond === "number" ?
          diff.onlyInFirst + diff.onlyInSecond : undefined },
    };
  });
  return surfaces.length ? { surfaces } : undefined;
}

export function parseAudits(text: string, ids: Set<string>) {
  const results: Reading[] = [];
  function add(id: string, data: Row, variant?: string, gate?: boolean) {
    const score = project(id, data);
    if (!score.metrics.length) return;
    if (gate !== undefined) score.gate = gate;
    results.push({ id, score, variant, data });
  }
  if (ids.has("ingestion-audit")) {
    yieldRows(text, (data, variant) => add("ingestion-audit", data, variant));
    for (const line of text.matchAll(/^\[\{"pmid":.+\}\]$/gm)) {
      let data;
      try { data = JSON.parse(line[0]); } catch { continue; }
      if (!Array.isArray(data) || !data.every(p => "claimsReviewed" in p && Array.isArray(p.changedGrades))) continue;
      add("ingestion-audit", { coverage: data.map(p => ({ pmid: p.pmid, status: p.status, legacyScore: p.legacyScore,
        claimsReviewed: p.claimsReviewed, changedGrades: p.changedGrades.length })) }, "Coverage");
    }
  }
  if (ids.has("diff-tools")) {
    for (const m of text.matchAll(/^OnCo decision-tool differential [^\n]+\n([\s\S]*?)^TOTAL +(\d+) tools, (\d+) answer vectors tested, (\d+) vector-level hits, (\d+) distinct mismatches$/gm)) {
      const tools = Array.from(m[1].matchAll(/^([\w-]+) +(\d+) vectors +(\d+) with mismatch +(\d+) distinct/gm),
        x => ({ toolId: x[1], vectors: +x[2], vectorsWithMismatch: +x[3], mismatches: +x[4] }));
      add("diff-tools", { tools: tools.length === +m[2] ? tools : +m[2], vectors: +m[3], vectorsWithMismatch: +m[4], mismatches: +m[5] });
    }
  }
  if (ids.has("check-results")) {
    for (const m of text.matchAll(/^(?:Raw JSON audit: (\d+) files, (\d+) schema-valid results\n)?(?:ok: (\d+) results|(\d+) problem\(s\))$/gm)) {
      const auditAll = !!m[1];
      const checked = m[3] ?? m[2];
      add("check-results", { auditAll, checked: checked ? +checked : undefined, problems: +(m[4] ?? 0),
        files: m[1] ? +m[1] : undefined }, auditAll ? undefined : "Selected batches", !m[4]);
    }
  }
  if (ids.has("audit-contradictions")) {
    for (const m of text.matchAll(/^Contradiction audit — review candidates\n((?:[┌├│└].*\n?)+)/gm)) {
      const counts = Object.fromEntries(Array.from(m[1].matchAll(/^│ +([\w-]+) +│ +(\d+) +│/gm), x => [x[1], +x[2]]));
      if ("claim-vs-claim" in counts) add("audit-contradictions", { counts });
    }
  }
  if (ids.has("audit-quotes")) {
    for (const m of text.matchAll(/^QUOTES\n([\s\S]*?)^(?:OK: registry and regulatory chain are consistent|FAILED: (\d+) problem\(s\))/gm)) {
      const select = (label: string) => {
        const n = m[1].match(new RegExp("^ +" + label + " +(\\d+)", "m"))?.[1];
        return n ? +n : undefined;
      };
      const quotes = { total: select("all quotes"), claimLines: select("claim evidence lines"), defeaterBases: select("defeater bases"),
        toolCardQuotes: select("decision-tool card quotes") };
      if (quotes.total) add("audit-quotes", { quotes, statements: select("distinct statements .*?"), problems: +(m[2] ?? 0),
        transitions: select("transitions"), counts: { records: select("records") } }, undefined, !m[2]);
    }
  }
  if (ids.has("link-sense-audit")) {
    for (const m of text.matchAll(/^(\d+) findings written to docs\/proposals\/link-sense-audit\.\{md,json\}/gm)) add("link-sense-audit", { total: +m[1] });
    const counts = Object.fromEntries(Array.from(text.matchAll(/^([\w/-]+) +high +(\d+) +medium +(\d+) +low +(\d+)$/gm),
      x => [x[1], { high: +x[2], medium: +x[3], low: +x[4] }]));
    if (Object.keys(counts).length) add("link-sense-audit", { counts });
  }
  if (ids.has("phase3-parity-surfaces")) {
    const surfaces = Array.from(text.matchAll(/^([=≠]) ([a-z]+)\/([^:\n]+): (\d+) items; edition vs normal (\d+) same, (\d+) key order, (\d+) values, (\d+) unmatched; .*?; control (differs|identical|same)$/gm),
      m => ({ group: m[2], surface: m[3], items: +m[4], identical: m[1] === "=", controlDiffers: m[9] === "differs",
        editionVsNormal: { same: +m[5], keyOrderOnly: +m[6], otherValues: +m[7], unmatched: +m[8] } }));
    const end = text.match(/^(\d+) of (\d+) surfaces identical between the edition and git's normal form/m);
    if (end && surfaces.length === +end[2]) add("phase3-parity-surfaces", { surfaces }, undefined, end[1] === end[2]);
  }
  return results;
}
