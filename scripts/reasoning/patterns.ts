/**
 * Run the cross-slice argument pattern audit: unfilled slots in adjuvant-drug-evidence,
 * unbridged absence claims, and decision-card integrity issues.
 *
 *   npx tsx scripts/reasoning/patterns.ts [pattern-name]
 */
import { argumentGraph } from "../../src/data/reasoning";
import { DECISION_TOOLS } from "../../src/lib/decision-tools";
import { auditPatterns } from "../../src/lib/reasoning/patterns";

const filter = process.argv[2] ?? "";
// The text a card prints, so a card that prints no figure is not asked for a model input it has no use for.
const cardText = (use: string) => {
  const [tool, card] = use.split("#");
  const c = DECISION_TOOLS.find(t => t.id === tool)?.cards.find(x => x.id === card);
  return c ? [c.title, c.meaning, ...c.quotes.map(q => q.text), ...(c.questions ?? [])].join(" ") : undefined;
};
const audit = auditPatterns(argumentGraph(), { cardText });
const gaps = filter ? audit.gaps.filter(g => g.pattern.includes(filter)) : audit.gaps;

console.log(`Audited ${audit.drugsAudited} drug/cancer groups, ${audit.absencesAudited} absence claims, ${audit.cardsAudited} decision cards -> ${gaps.length} named pattern gaps`);
for (const gap of gaps) {
  console.log(`  [${gap.pattern}] ${gap.subject} :: ${gap.slot} — ${gap.detail}`);
}
