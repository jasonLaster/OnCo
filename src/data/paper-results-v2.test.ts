import { describe, expect, it } from "vitest";
import { z } from "zod";
import { isReasoningEligibleResult, PaperResultSchema, resultNumbers, type PaperResult } from "@/lib/paper-result";
import { isContentId, resultNumbersV2 } from "@/lib/paper-result-v2";
import { misplaced, resultIds, uncovered } from "@/lib/paper-result-v2-migrate";
import { readReviews } from "../../scripts/migrate-paper-results-v2";
import { convertPaperResults, paperResultIdsV2, paperReviews, paperResultsV2, paperResultsV2Problems } from "./paper-results-v2";

/**
 * The reasoning graph takes its result ids from version 2 (`citableResults()` over `paperResultIdsV2()`). These tests
 * prove that changed nothing it reads: every id names the same result, in the same paper, as the version 1 rule did,
 * and the version 2 result each binding reaches carries every value of the version 1 result the graph is handed.
 */
const { argumentData, citableResults } = await import("@/data/reasoning");
const { paperResults } = await import("@/data/paper-results");
const v2 = paperResultsV2();
const cited = citableResults();

/** The version 1 rule `citableResults()` followed before it read version 2: every reasoning-eligible result with a name, by name. */
function citableV1() {
  const out = new Map<string, { pmid: string; result: PaperResult }>();
  for (const [pmid, results] of Object.entries(paperResults)) for (const result of results) {
    if (!isReasoningEligibleResult(result)) continue;
    const rid = "id" in result ? result.id : undefined;
    if (!rid) continue;
    if (out.has(rid)) throw new Error(`Result id ${rid} is used by ${out.get(rid)!.pmid} and ${pmid}`);
    out.set(rid, { pmid, result });
  }
  return out;
}

describe("the reasoning graph reads version 2", () => {
  it("cites the same results, in the same papers and order, as the version 1 rule", () => {
    const v1 = citableV1();
    expect([...cited.keys()]).toEqual([...v1.keys()]);
    const moved = [...v1].filter(([rid, { pmid, result }]) => cited.get(rid)?.pmid !== pmid || cited.get(rid)?.result !== result);
    expect(moved.map(([rid]) => rid)).toEqual([]);
    // 59,273 named results at cac30993c (18 December 2026); a broken lookup would find few or none.
    expect(cited.size).toBeGreaterThan(50_000);
  });

  it("brings every binding to the same paper, and to a version 2 result with the same values", () => {
    const byId = new Map(Object.entries(v2).flatMap(([pmid, doc]) => doc.results.map((r, i) => [r.id, { pmid, doc, r, old: paperResults[pmid][i] }] as const)));
    const sorted = (ns: number[]) => [...ns].sort((a, b) => a - b).join();
    const problems: string[] = [];
    // Every result id the argument graph cites: each binding's, and any other `result` or `results` key.
    const ids = new Set<string>(argumentData.bindings.map(b => b.result));
    const walk = (v: unknown) => {
      if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) {
        if ((k === "result" || k === "results") && typeof x === "string") ids.add(x);
        else if (k === "results" && Array.isArray(x) && x.every(y => typeof y === "string")) x.forEach(y => ids.add(y));
        else walk(x);
      }
    };
    walk(argumentData);
    const bound = new Set([...ids].filter(rid => cited.has(rid)));
    console.log(`bindings ${argumentData.bindings.length}, cited ids ${ids.size}, resolving ${bound.size}`);
    for (const rid of bound) {
      const { pmid, result } = cited.get(rid)!;
      const hit = byId.get(rid);
      if (!hit) { problems.push(`${rid}: no version 2 result`); continue; }
      if (hit.pmid !== pmid || hit.old !== result) { problems.push(`${rid}: ${hit.pmid} in version 2, ${pmid} in version 1`); continue; }
      const old = PaperResultSchema.parse(result);
      for (const v of uncovered(old, hit.r, hit.doc)) problems.push(`${rid}: not carried ${JSON.stringify(v)}`);
      for (const m of misplaced(old, hit.r, hit.doc)) problems.push(`${rid}: under another group ${m}`);
      if (sorted(resultNumbersV2(hit.r)) !== sorted(resultNumbers(old))) problems.push(`${rid}: numbers differ`);
    }
    expect(problems).toEqual([]);
    // Ids no paper holds are the reasoning tests' concern (proof.test.ts), not this one's. 26,043 cited ids resolved
    // at cac30993c (18 December 2026); a broken walk would find few or none.
    expect(bound.size).toBeGreaterThan(20_000);
  }, 120_000);

  it("gives each result one id, whether read from the ids or from the paper's document, so the Convex rekey can use either", () => {
    const ids = paperResultIdsV2();
    expect(Object.keys(v2)).toEqual(Object.keys(paperResults));
    expect(Object.keys(ids)).toEqual(Object.keys(paperResults));
    // The documents are converted on first read; reading every one here converts them all.
    const differ = Object.entries(paperResults).filter(([pmid, rs]) => {
      const fromDoc = v2[pmid].results.map(r => r.id).join("\n");
      return fromDoc !== ids[pmid].join("\n") || fromDoc !== resultIds(z.array(PaperResultSchema).parse(rs)).join("\n");
    });
    expect(differ.map(([pmid]) => pmid)).toEqual([]);
    const unnamed = Object.values(ids).flat().filter(isContentId).length;
    // 10,227 unnamed results on 18 December 2026.
    expect(unnamed).toBeGreaterThan(5_000);
    expect(paperResultIdsV2()).toBe(ids);
    expect(paperResultsV2()[Object.keys(paperResults)[0]]).toBe(v2[Object.keys(paperResults)[0]]);
  }, 120_000);

  it("applies the same review files whether they are read from the folder or from the bundled index", () => {
    expect(paperReviews()).toEqual(readReviews());
    expect(paperResultsV2Problems()).toEqual([]);
    expect(paperResultsV2()).toBe(v2);
    expect(() => { (v2 as Record<string, unknown>)["24954781"] = null; }).toThrow();
  });

  it("converts a paper without its review when a decision no longer applies, and keeps its ids", () => {
    const pmid = "24954781";
    const results = paperResults[pmid];
    const stale = { pmid, reviewedBy: "test", groups: { "A label no result uses": { decision: "not-an-arm" as const } } };
    const { output, problems } = convertPaperResults({ [pmid]: results }, { [pmid]: { review: stale } });
    expect(problems).toEqual([expect.stringMatching(/^24954781: .*no result uses/)]);
    expect(output[pmid].results.map(r => r.id)).toEqual(v2[pmid].results.map(r => r.id));
    expect(() => convertPaperResults({ [pmid]: [{ ...results[0], id: "hazard-ratio-0123abcd" } as PaperResult] }, {})).toThrow(/24954781 do not convert/);
  });
});
