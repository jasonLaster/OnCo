import { writeFileSync } from "node:fs";
import { buildEvalSummary, exportEval } from "../src/lib/reasoning/api-export";

const sha = process.env.GITHUB_SHA;
if (!sha) throw new Error("The CI evaluation needs GITHUB_SHA");
const summary = exportEval();
const serialized = JSON.stringify({ sha, summary });
if (JSON.stringify(buildEvalSummary(serialized)) !== JSON.stringify(summary))
  throw new Error("The CI round trip changed the reasoning evaluation");
writeFileSync("reasoning-eval.json", serialized);
console.log(`Reasoning evaluation: ${summary.passed}/${summary.checks} passed`);
