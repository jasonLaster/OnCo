/** node_modules/.bin/tsx scripts/v3-backfill/sample.ts --work DIR [--seed 1] [--all]
 * DIR/sample.json for an independent auditor: every follow-up and other number up to 100, plus a random 5% of all
 * accepted values (at least 40). Reads the sidecars of the papers in DIR/in. */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { SidecarSchema } from "../../src/lib/v3-backfill";
import { arg, SIDECARS } from "./shared";

const work = resolve(arg("work")), seed = arg("seed", "1");
const all = readdirSync(join(work, "in")).filter(f => existsSync(join(SIDECARS, f))).flatMap(f => {
  const s = SidecarSchema.parse(JSON.parse(readFileSync(join(SIDECARS, f), "utf8")));
  return s.entries.filter(e => e.basis === "quoted").map(e => ({ pmid: s.pmid, pmcid: s.pmcid, model: s.model, ...e }));
});
const order = (x: unknown) => createHash("sha256").update(seed + JSON.stringify(x)).digest("hex");
all.sort((a, b) => order(a).localeCompare(order(b)));
const isFollowUp = (e: (typeof all)[number]) => e.target !== "baseline" && e.field === "followUp";
const numbers = [...all.filter(isFollowUp), ...all.filter(e => e.target === "baseline")].slice(0, 100);
const random = all.slice(0, Math.max(40, Math.ceil(all.length * 0.05)));
const sample = process.argv.includes("--all") ? all : [...new Set([...numbers, ...random])];
writeFileSync(join(work, "sample.json"), JSON.stringify(sample, null, 1));
console.log({ accepted: all.length, sampled: sample.length, numbers: numbers.length });
