/**
 * Run the cross-slice argument pattern audit: unfilled slots in adjuvant-drug-evidence,
 * unbridged absence claims, and decision-card integrity issues.
 *
 *   npx tsx scripts/reasoning/patterns.ts [pattern-name]
 */
import { argumentGraph } from "../../src/data/reasoning";
import { auditPatterns } from "../../src/lib/reasoning/patterns";

const filter = process.argv[2] ?? "";
const audit = auditPatterns(argumentGraph());
const gaps = filter ? audit.gaps.filter(g => g.pattern.includes(filter)) : audit.gaps;

console.log(`Audited ${audit.drugsAudited} drug/cancer groups, ${audit.absencesAudited} absence claims, ${audit.cardsAudited} decision cards -> ${gaps.length} named pattern gaps`);
for (const gap of gaps) {
  console.log(`  [${gap.pattern}] ${gap.subject} :: ${gap.slot} — ${gap.detail}`);
}
