/** Read-only review queue. Use --json for the typed witnesses and source ids. */
import { recordEval } from "../evals/capture";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { REGULATORY_RECORDS } from "@/data/reasoning/regulatory";
import { graph } from "@/lib/graph";
import { auditContradictions } from "@/lib/reasoning/contradictions";

const audit = auditContradictions(argumentGraph(), decisionModels, REGULATORY_RECORDS, graph());
recordEval(audit);
if (process.argv.includes("--json")) {
  console.log(JSON.stringify(audit, null, 2));
} else {
  console.log("Contradiction audit — review candidates");
  console.table(audit.counts);
  for (const f of audit.findings) {
    switch (f.category) {
      case "claim-vs-claim":
        console.log(f.category, f.endpoint, f.left, f.right);
        break;
      case "regulatory-scope-gap":
        console.log(f.category, f.classification, f.model, f.option, f.branch, f.claim, f.authority, f.record, JSON.stringify(f.dimensions));
        break;
      case "dual-side-claim":
        console.log(f.category, f.model, f.option, f.claim);
        break;
      case "prose-vs-graph":
        console.log(f.category, f.trial, f.field, f.status, f.detail);
        break;
      case "single-arm-overgrading":
        console.log(f.category, f.claim, f.tier, f.results.join(", "));
        break;
    }
  }
}
