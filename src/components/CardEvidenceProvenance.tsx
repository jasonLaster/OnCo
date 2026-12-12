import Link from "next/link";
import { TIER_CLASS, TIER_LABEL, type CardEvidenceMeta, type EvidenceClaim } from "@/lib/decision-tool-core";

/**
 * The evidence standing of one decision-aid card, folded into a bar under it: how certain the evidence is (GRADE),
 * whether the figures under it are traced to a cited result, any stated doubt nobody has answered yet, and the papers
 * and running trials behind it. The data is computed on the server from the argument graph (buildCardEvidenceMeta)
 * and arrives as plain JSON; this component imports nothing heavier than the labels. It has no state: the fold is a
 * <details> element, so it works without JavaScript and in print.
 *
 * A card compiled from a decision model ends with a link to that model in the argument graph explorer
 * (`/reasoning/?decision=<id>`), where the reader can trace the card to its claims, the verbatim source spans and the
 * papers on PubMed.
 */

const ROLE: Record<EvidenceClaim["role"], string> = { card: "Rests on", for: "For", against: "Against", "open-question": "Open question" };
const DEFEATER: Record<string, string> = { rebutting: "The finding may not hold", undermining: "The evidence may be unsound", undercutting: "It may not carry to this situation" };
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function CardEvidenceProvenance({ meta }: { meta?: CardEvidenceMeta }) {
  if (!meta) return null;
  if (!meta.claims.length) {
    return <p className="mt-3 text-xs text-muted" data-evidence-bar="untraced">Evidence standing: not yet traced in OnCo&rsquo;s argument graph.</p>;
  }
  const figures = meta.inputs.traceable + meta.inputs.contested + meta.inputs.unsourced + meta.inputs.judgment;
  const caveats = meta.defeaters.length;
  return (
    <details className="mt-3 rounded-lg border border-border/70 bg-background/60 text-xs group" data-evidence-bar={meta.card}>
      <summary className="flex flex-wrap items-center gap-1.5 px-3 py-2 cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden">
        <span className="font-medium text-foreground/80">Evidence standing &amp; sources</span>
        <span className={`chip border ${TIER_CLASS[meta.tier]}`} title="GRADE certainty of the evidence">Certainty: {TIER_LABEL[meta.tier]}</span>
        {figures > 0 && <span className="chip border bg-foreground/5 border-border" title="Figures traced to a cited result with nothing open against them">{meta.inputs.traceable}/{figures} figures traced</span>}
        {caveats > 0 && <span className="chip border bg-amber-100 text-amber-900 border-amber-200 dark:bg-amber-900/40 dark:text-amber-100 dark:border-amber-900">{plural(caveats, "open caveat")}</span>}
        <span className="text-muted">{[meta.papers.length ? plural(meta.papers.length, "paper") : "", meta.trials.length ? plural(meta.trials.length, "trial running", "trials running") : ""].filter(Boolean).join(" · ")}</span>
        <span aria-hidden className="ms-auto text-muted group-open:rotate-180 transition-transform">▾</span>
      </summary>
      <div className="px-3 pb-3 space-y-3 text-foreground/85">
        <p className="text-muted">
          {meta.tierRule === "strongest-argument-for"
            ? "Certainty shown is that of the strongest result for this option. Each claim below is graded on its own; GRADE lowers a claim for each concern that applies to all of its evidence."
            : "Certainty shown is that of the least certain graded claim this card rests on. GRADE lowers a claim for each concern that applies to all of its evidence."}
        </p>
        {caveats > 0 && (
          <div>
            <div className="font-medium text-foreground/90">Open caveats</div>
            <ul className="mt-1 space-y-1">
              {meta.defeaters.map((d) => <li key={d.id} className="border-s-2 border-amber-400 ps-2"><span className="font-medium">{DEFEATER[d.kind] ?? d.kind}: </span>{d.statement}</li>)}
            </ul>
          </div>
        )}
        <div>
          <div className="font-medium text-foreground/90">Claims behind this card</div>
          <ul className="mt-1 space-y-2">
            {meta.claims.map((c) => (
              <li key={`${c.role}-${c.id}`}>
                <div className="flex flex-wrap items-center gap-1">
                  <span className="chip bg-foreground/5">{ROLE[c.role]}</span>
                  <span className={`chip border ${TIER_CLASS[c.tier]}`}>{TIER_LABEL[c.tier]}</span>
                </div>
                <p className="mt-0.5 leading-relaxed">{c.statement}</p>
                {c.downgrades.length > 0 && (
                  <ul className="mt-0.5 list-disc ps-4 text-muted">
                    {c.downgrades.map((d, i) => <li key={i}><span className="text-foreground/80">{d.domain}</span> (lowered {plural(d.steps, "step")}): {d.reason}</li>)}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </div>
        {(meta.papers.length > 0 || meta.trials.length > 0) && (
          <div className="flex flex-wrap items-center gap-1.5">
            {meta.papers.map((p) => <a key={p.pmid} href={p.url} className="chip border bg-card border-border hover:bg-foreground/5" rel="noopener noreferrer">PMID {p.pmid}</a>)}
            {meta.trials.map((t) => <a key={t.nctId} href={t.url} className="chip border bg-card border-border hover:bg-foreground/5" rel="noopener noreferrer">{t.nctId} (running)</a>)}
          </div>
        )}
        {meta.lineage && (
          <p><Link href={meta.lineage} className="underline font-medium" data-lineage-link={meta.lineage}>Trace lineage in argument graph →</Link> <span className="text-muted">From this card to each claim, the source sentence it rests on and the paper on PubMed.</span></p>
        )}
      </div>
    </details>
  );
}
