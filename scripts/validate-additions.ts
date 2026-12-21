/**
 * Validates cross-references from curated non-entity collections (calendar, digests, resistance, payloads,
 * linkers, isotopes) against the materialized Convex entity graph.
 * Run: npx tsx scripts/validate-additions.ts
 */
import { graph } from "../src/lib/graph";
import { calendar } from "../src/data/calendar";
import { digests } from "../src/data/digests";
import { resistance } from "../src/data/resistance";
import { payloads, linkers } from "../src/data/payloads";
import { isotopes } from "../src/data/isotopes";

const g = graph();
const ids = new Set(g.entities.map((e) => e.id));
const errors: string[] = [];
const check = (from: string, id: string) => { if (!ids.has(id)) errors.push(`${from} -> unknown id "${id}"`); };
for (const e of calendar) for (const id of e.refs) check(`calendar "${e.title}"`, id);
for (const d of digests) for (const it of d.items) for (const id of it.refs) check(`digest ${d.id} "${it.title}"`, id);
for (const r of resistance) { for (const id of r.exemplars) check(`resistance ${r.id}`, id); for (const m of r.mechanisms) { for (const id of m.refs) check(`resistance ${r.id}/${m.name}`, id); for (const c of m.countermeasures) for (const id of c.refs) check(`resistance ${r.id}/${m.name}/cm`, id); } }
for (const p of payloads) for (const id of p.adcs) check(`payload ${p.id}`, id);
for (const l of linkers) for (const id of l.adcs) check(`linker ${l.id}`, id);
for (const i of isotopes) for (const id of [...i.supplierIds, ...i.refs]) check(`isotope ${i.id}`, id);

if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log(`OK — ${g.entities.length} entities; calendar ${calendar.length}, digests ${digests.length}, resistance ${resistance.length}, payloads ${payloads.length}, linkers ${linkers.length}, isotopes ${isotopes.length}`);
