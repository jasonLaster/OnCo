import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { pageMeta } from "@/lib/seo";
import { graph } from "@/lib/graph";
import { routeFor } from "@/lib/schema";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { clientTool, DECISION_TOOLS, TONE_CLASS, TONE_ICON, TONE_LABEL, toolById, toolRoute } from "@/lib/decision-tools";
import { buildCardEvidenceMeta, compiledModelIds } from "@/lib/reasoning/decision-compiler";
import { toolProofHandles } from "@/lib/reasoning/proof-handle";
import { Container, GroupKicker, PageHeader } from "@/components/ui";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CancerIcon } from "@/components/CancerIcon";
import { PrintButton } from "@/components/PrintButton";
import { DecisionToolView } from "@/components/DecisionToolView";
import { CardEvidenceProvenance } from "@/components/CardEvidenceProvenance";
import { ToolGlyph } from "@/components/ToolGlyph";

/**
 * One decision aid (/tools/<id>/). The interactive part is DecisionToolView; below it the page prints every
 * statement the aid can show, with its source, so the quotes are on the page without JavaScript and indexable.
 *
 * The argument graph is read here, on the server, and only its compact results cross to the browser: the tool as
 * JSON (`clientTool`) and each card's evidence standing (`buildCardEvidenceMeta`): GRADE certainty, traced figures,
 * open caveats, papers and running trials. The same bar is printed under every statement below, where each card also
 * links its verified proof bundle by Merkle root (src/lib/reasoning/proof-handle.ts); that handle stays on the server.
 */
export function generateStaticParams() {
  return DECISION_TOOLS.map((t) => ({ id: t.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const t = toolById(id);
  return t ? pageMeta({ title: t.title, description: t.lede, path: toolRoute(t.id) }) : {};
}

export default async function ToolPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const tool = toolById(id);
  if (!tool) notFound();
  const c = graph().must(tool.cancerId);
  // Every model the aid reads, primary first: an aid compiled from several (a colon and a rectal model) passes them all.
  const models = tool.compiled ? compiledModelIds(tool.compiled).flatMap((id) => decisionModels.filter((m) => m.id === id)) : [];
  // A compiled aid with card specs passes its bindings, so a card that is a facet of an option, a companion, or a card
  // that names its own claims reads the claims it rests on rather than only a card whose id is an option's.
  const evidence = buildCardEvidenceMeta(argumentGraph(), tool.id, tool.cards.map((card) => card.id), models.length ? models : undefined, tool.compiled?.cards);
  // Server-only: each card's verified proof root. Passed to the printed statements below, never to DecisionToolView.
  const proofs = toolProofHandles(tool.id, tool.cards.map((card) => card.id));
  return (
    <>
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Decision aids", href: "/tools/" }, { label: tool.short, href: toolRoute(tool.id) }]} />
      <PageHeader
        kicker={<GroupKicker id="live"><span className="kicker">·</span><Link href={routeFor(c)} className="kicker hover:underline">{c.name}</Link></GroupKicker>}
        title={tool.title}
        lede={tool.lede}
        logo={<span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent"><CancerIcon cancerId={c.id} className="h-8 w-8" /></span>}
        right={<div className="flex flex-col items-end gap-2 text-xs text-muted"><PrintButton /><Link href={`${routeFor(c)}decisions/`} className="underline">Decisions for this cancer →</Link><Link href="/tools/" className="underline">All decision aids →</Link></div>} />
      <Container className="pb-16">
        <DecisionToolView tool={clientTool(tool)} evidence={evidence} />

        <section className="mt-12" id="statements">
          <h2 className="text-xl font-semibold tracking-tight inline-flex items-center gap-2"><span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent"><ToolGlyph name="flag" className="h-4 w-4" /></span>Every statement this aid can show</h2>
          <p className="text-sm text-muted mt-1 max-w-3xl">The aid picks from these {tool.cards.length} cards; each quotes its source word for word. Read them all here, with or without the questions above.</p>
          <ol className="mt-4 space-y-3">
            {tool.cards.map((card) => (
              <li key={card.id} id={`card-${card.id}`} className={`card p-4 border ${TONE_CLASS[card.tone].card} scroll-mt-24`}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`chip border inline-flex items-center gap-1 ${TONE_CLASS[card.tone].pill}`}><ToolGlyph name={TONE_ICON[card.tone]} className="h-3 w-3" />{TONE_LABEL[card.tone]}</span>
                </div>
                <h3 className="font-semibold mt-2 leading-snug">{card.title}</h3>
                <div className="mt-3 space-y-3">
                  {card.quotes.map((q, i) => (
                    <blockquote key={i} className="border-s-2 border-accent/50 ps-3 text-[15px] leading-relaxed">
                      <p>&ldquo;{q.text.replace(/\s+/g, " ")}&rdquo;</p>
                      <footer className="text-xs text-muted mt-1">{q.grade && <span className="chip bg-foreground/5 me-1.5">{q.grade}</span>}<a href={q.source.url} className="underline" rel="noopener noreferrer">{q.source.label}</a></footer>
                    </blockquote>
                  ))}
                </div>
                <p className="mt-3 text-[15px] leading-relaxed text-foreground/90"><span className="font-medium">What this means: </span>{card.meaning}</p>
                <CardEvidenceProvenance meta={evidence[card.id]} proof={proofs[card.id]} />
                {card.questions && card.questions.length > 0 && <ul className="mt-2 text-sm list-disc ps-5 space-y-0.5 text-foreground/85">{card.questions.map((qq, i) => <li key={i}>{qq}</li>)}</ul>}
                {card.links && card.links.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{card.links.map((l) => <Link key={l.href} href={l.href} className="chip border bg-card border-border hover:bg-foreground/5 text-xs">{l.label}</Link>)}</div>}
              </li>
            ))}
          </ol>
        </section>

        <div className="mt-8 grid gap-4 md:grid-cols-2 text-sm">
          <div className="card p-4 space-y-1.5">
            <h2 className="font-semibold inline-flex items-center gap-1.5"><ToolGlyph name="info" className="h-4 w-4 text-accent" />How this aid works</h2>
            {tool.compiled
              ? <p className="text-muted">This aid is compiled from a decision model in OnCo&rsquo;s argument graph. {tool.compiled.cards ? <>Each card states one of the options the model weighs, or one situation an option covers, quoting the source it rests on word for word</> : <>Each card is one option the model weighs, quoting the published results its arguments cite</>}; the questions are the patient features on which the options differ, and a card shows when your answers fall inside the population the option was studied in, or may apply when that turns on something not yet known. Nothing is scored or ranked. Compiled {tool.asOf}.</p>
              : <p className="text-muted">Each combination of answers maps to a fixed set of cards, and every card quotes the statement it implements with the page it was read from; nothing is scored or inferred. Where the sources disagree, both are quoted. The mapping is data in the OnCo repository and is tested against every combination of answers. Checked {tool.asOf}.</p>}
            {tool.compiled && tool.compiled.unasked.length > 0 && <p className="text-muted">Not asked, left to your team: {tool.compiled.unasked.map((u) => u.label).join("; ")}.</p>}
            <ul className="text-muted list-disc ps-5 space-y-0.5">{tool.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
          </div>
          <div className="card p-4 space-y-1.5">
            <h2 className="font-semibold inline-flex items-center gap-1.5"><ToolGlyph name="compass" className="h-4 w-4 text-accent" />Sources and related pages</h2>
            <ul className="text-muted list-disc ps-5 space-y-0.5">{tool.sources.map((s) => <li key={s.url}><a href={s.url} className="underline" rel="noopener noreferrer">{s.label}</a></li>)}</ul>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {tool.compiled && <Link href={`/reasoning/?decision=${tool.compiled.model}`} className="chip border bg-card border-border hover:bg-foreground/5 text-xs">Inspect full argument graph</Link>}
              {tool.links.map((l) => <Link key={l.href} href={l.href} className="chip border bg-card border-border hover:bg-foreground/5 text-xs">{l.label}</Link>)}
            </div>
            <p className="text-muted pt-1">This is an educational aid to prepare for a conversation with your care team. It is not medical advice, and it cannot see your scans or your history. OnCo is orientation, not medical advice.</p>
          </div>
        </div>
      </Container>
    </>
  );
}
