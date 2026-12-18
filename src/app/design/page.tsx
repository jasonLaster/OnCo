import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { Container, PageHeader, Section } from "@/components/ui";
import { Mark } from "@/components/SiteChrome";
import { DARK, LIGHT, ONCOBASE, PREVIOUS, TEXT_PAIRS, TOKEN_NAMES, TOKEN_ROLE, contrast, cssVars, type Palette, type TokenName } from "@/lib/design-tokens";

export const metadata: Metadata = pageMeta({
  title: "Design language",
  description: "The colours, type and components OnCo is built from, in light and dark, with the contrast of every text colour. The palette follows the oncobase reader.",
  path: "/design/",
  noindex: true,
});

/**
 * A working sheet for the design language: every token in both themes, the type scale and the shared components,
 * drawn from src/lib/design-tokens.ts and the real classes in src/app/globals.css. Each theme box sets `data-theme`
 * (so `dark:` utilities inside it follow) and the palette as inline custom properties, so both themes, and the
 * palette this one replaced, show on one page whatever the reader's own theme.
 */
type Theme = "light" | "dark";

function Island({ theme, palette, children, className = "" }: { theme: Theme; palette: Palette; children: ReactNode; className?: string }) {
  return (
    <div data-theme={theme} style={{ ...cssVars(palette), colorScheme: theme } as CSSProperties} className={`rounded-xl border border-border bg-background text-foreground p-4 sm:p-5 ${className}`}>
      {children}
    </div>
  );
}

const ratio = (n: number) => `${n.toFixed(1)}:1`;
const grade = (n: number) => (n >= 7 ? "AAA" : n >= 4.5 ? "AA" : n >= 3 ? "large only" : "fails");

function Swatches({ palette }: { palette: Palette }) {
  return (
    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
      {TOKEN_NAMES.map((k) => (
        <li key={k} className="flex items-center gap-3 rounded-lg border border-border bg-card p-2">
          <span className="h-9 w-9 shrink-0 rounded-md border border-border-strong" style={{ background: palette[k] }} aria-hidden />
          <span className="min-w-0">
            <code className="block text-[13px] font-medium">--{k}</code>
            <span className="block text-xs text-muted tabular-nums">{palette[k]}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function ContrastTable({ palette }: { palette: Palette }) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-muted text-xs">
          <th className="py-1.5 pe-3 font-medium">Text</th>
          <th className="py-1.5 pe-3 font-medium">On</th>
          <th className="py-1.5 pe-3 font-medium">Sample</th>
          <th className="py-1.5 font-medium text-right">Ratio</th>
        </tr>
      </thead>
      <tbody>
        {TEXT_PAIRS.flatMap(({ fg, on }) => on.map((bg) => {
          const r = contrast(palette[fg], palette[bg]);
          return (
            <tr key={`${fg}-${bg}`} className="border-t border-border">
              <td className="py-1.5 pe-3"><code className="text-xs">{fg}</code></td>
              <td className="py-1.5 pe-3"><code className="text-xs">{bg}</code></td>
              <td className="py-1.5 pe-3"><span className="rounded px-2 py-0.5" style={{ color: palette[fg], background: palette[bg] }}>Aa 123</span></td>
              <td className="py-1.5 text-right tabular-nums">{ratio(r)} <span className="text-muted text-xs">{grade(r)}</span></td>
            </tr>
          );
        }))}
      </tbody>
    </table>
  );
}

/** A small slice of a real page: header row, page title, a card, chips and buttons, all from the site's own classes. */
function Specimen() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2.5 border-b border-border pb-3">
        <Mark size={24} />
        <span className="text-[15px] font-semibold tracking-tight">OnCo</span>
        <span className="ms-auto h-8 w-40 rounded-[0.625rem] border border-border bg-card text-xs text-muted px-3 inline-flex items-center">Search</span>
      </div>
      <div>
        <p className="kicker">Cancers</p>
        <p className="mt-1 text-2xl font-semibold tracking-tight leading-tight">Triple-negative breast cancer</p>
        <p className="mt-1.5 text-[15px] text-foreground/85 leading-relaxed">A breast cancer without oestrogen, progesterone or HER2 receptors. Treated with chemotherapy, immunotherapy and antibody-drug conjugates.</p>
      </div>
      <div className="card p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="font-medium">Sacituzumab govitecan</span>
          <span className="chip tone-ok">Approved</span>
        </div>
        <p className="mt-1 text-sm text-muted">Antibody-drug conjugate against TROP2. <a href="#specimen" className="text-accent underline underline-offset-2">Read the trial</a></p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <span className="chip chip-ref k-drug">Drug</span>
          <span className="chip chip-ref k-target">Target</span>
          <span className="chip chip-ref k-trial">Trial</span>
          <span className="chip chip-ref k-cancer">Cancer</span>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="see-all">Primary action</span>
        <span className="pill-link">Pill link</span>
        <span className="inline-flex items-center rounded-lg border border-border bg-card px-3.5 py-1.5 text-sm font-medium">Secondary</span>
        <span className="inline-flex items-center rounded-lg px-2 py-1 text-sm outline-2 outline-offset-2 outline-[var(--ring)]" style={{ outlineStyle: "solid" }}>Focused</span>
      </div>
      <div className="rounded-lg bg-surface p-3 text-sm text-muted">A surface well: notes, empty states, code.</div>
      <div className="rounded-lg border border-accent/30 bg-accent-soft p-3 text-sm"><strong className="text-accent">Accent soft.</strong> Selection, hover and a highlighted notice.</div>
    </div>
  );
}

const TYPE: Array<{ name: string; spec: string; el: ReactNode }> = [
  { name: "Display", spec: ".display, 40 to 68 px, 600", el: <p className="display">Every cancer, cited</p> },
  { name: "Page title", spec: "h1, 30 to 36 px, 600, tracking tight", el: <p className="text-3xl sm:text-4xl font-semibold tracking-tight leading-[1.1]">Design language</p> },
  { name: "Section", spec: "h2, 18 to 24 px, 600", el: <p className="text-xl font-semibold tracking-tight">Standard of care</p> },
  { name: "Subsection", spec: "h3, 17 px, 600", el: <p className="text-[17px] font-semibold">First line</p> },
  { name: "Lede", spec: "17 to 18 px, foreground at 85%", el: <p className="text-[17px] sm:text-lg text-foreground/85 leading-relaxed">What a reader will find here, in a sentence.</p> },
  { name: "Body", spec: "15 to 16 px, line height 1.55", el: <p className="text-body">Every claim carries a source, and a missing figure is named as missing rather than guessed.</p> },
  { name: "Small", spec: "13 px, muted", el: <p className="text-small text-muted">Checked against the FDA label, 12 December 2026.</p> },
  { name: "Kicker", spec: ".kicker, 11 px caps, tracked 0.14em", el: <p className="kicker">Treatments</p> },
  { name: "Mono", spec: "Geist Mono, identifiers", el: <p className="font-mono text-sm">NCT02574455 · 10.1056/NEJMoa2028485</p> },
];

const OPEN: Array<{ q: string; note: string }> = [
  { q: "Typeface", note: "oncobase sets its reader in the system UI face (San Francisco, Segoe UI). OnCo still loads Geist Sans. Moving to the system face would match the reader and drop one font download from every page; Geist would stay for mono only, or go too." },
  { q: "Garden line art", note: "The fronds behind page titles and the footer grass are OnCo's own and have no oncobase counterpart. They are now drawn in a quiet slate. Keep, simplify, or remove." },
  { q: "Raster icons", note: "src/app/icon.svg, the manifest and the header mark are indigo. apple-icon.png, favicon.ico and the Open Graph images are still the pink mark and need redrawing." },
  { q: "Corner radius", note: "OnCo cards round at 14 px; oncobase panels at 8 to 12 px and buttons at 8 px. Cards could come down to 10 px." },
  { q: "Data colours left as they were", note: "Kind pills (a cancer is rose), status tones and the checkpoint drawings' approved-drug pink encode meaning rather than brand, so they did not move. The approved-drug pink now sits beside an indigo accent; check the immune-synapse and cell-cycle drawings." },
];

export default function DesignPage() {
  return (
    <>
      <PageHeader title="Design language" lede="The colours, type and components every OnCo page is built from, shown in both themes. The palette is the oncobase reader's, so the reference and the reader look like one product. This page reads the same values the site does; change them here first." />
      <Container className="pb-16">
        <nav aria-label="On this page" className="flex flex-wrap gap-2 text-sm">
          {[["palette", "Palette"], ["contrast", "Contrast"], ["specimen", "Specimen"], ["type", "Type"], ["before", "Before and after"], ["mapping", "From oncobase"], ["open", "Open questions"]].map(([id, label]) => (
            <a key={id} href={`#${id}`} className="pill-link">{label}</a>
          ))}
        </nav>

        <Section id="palette" title="Palette">
          <p className="text-muted text-sm mb-4 max-w-3xl">Indigo on neutral grays by day, deep navy by night. One accent carries meaning: links, the primary action, the active item and keyboard focus. Cards are white on a faint gray page.</p>
          <div className="grid gap-4 lg:grid-cols-2">
            <Island theme="light" palette={LIGHT}><p className="kicker mb-3">Light</p><Swatches palette={LIGHT} /></Island>
            <Island theme="dark" palette={DARK}><p className="kicker mb-3">Dark</p><Swatches palette={DARK} /></Island>
          </div>
          <dl className="mt-4 grid gap-x-6 gap-y-1.5 sm:grid-cols-2 text-sm max-w-4xl">
            {TOKEN_NAMES.map((k: TokenName) => (
              <div key={k} className="flex gap-2"><dt><code className="text-xs">--{k}</code></dt><dd className="text-muted">{TOKEN_ROLE[k]}</dd></div>
            ))}
          </dl>
        </Section>

        <Section id="contrast" title="Contrast">
          <p className="text-muted text-sm mb-4 max-w-3xl">Every pairing of a text colour and the backgrounds it sits on, against WCAG. Body text needs 4.5:1; src/lib/design-tokens.test.ts fails below that.</p>
          <div className="grid gap-4 lg:grid-cols-2">
            <Island theme="light" palette={LIGHT}><ContrastTable palette={LIGHT} /></Island>
            <Island theme="dark" palette={DARK}><ContrastTable palette={DARK} /></Island>
          </div>
        </Section>

        <Section id="specimen" title="Specimen">
          <p className="text-muted text-sm mb-4 max-w-3xl">A slice of a page drawn with the site&apos;s own classes: <code>.card</code>, <code>.chip</code>, <code>.kicker</code>, <code>.see-all</code>, <code>.pill-link</code> and the kind pills.</p>
          <div className="grid gap-4 lg:grid-cols-2">
            <Island theme="light" palette={LIGHT}><Specimen /></Island>
            <Island theme="dark" palette={DARK}><Specimen /></Island>
          </div>
        </Section>

        <Section id="type" title="Type">
          <div className="card divide-y divide-border">
            {TYPE.map((t) => (
              <div key={t.name} className="grid gap-1 sm:grid-cols-[12rem_minmax(0,1fr)] items-baseline p-4">
                <div><p className="text-sm font-medium">{t.name}</p><p className="text-xs text-muted">{t.spec}</p></div>
                <div className="min-w-0">{t.el}</div>
              </div>
            ))}
          </div>
        </Section>

        <Section id="before" title="Before and after">
          <p className="text-muted text-sm mb-4 max-w-3xl">The garden palette this replaced (pink on warm stone, green-gray by night) beside the oncobase palette, on the same specimen.</p>
          <div className="grid gap-4 lg:grid-cols-2">
            <Island theme="light" palette={PREVIOUS.light}><p className="kicker mb-3">Before, light</p><Specimen /></Island>
            <Island theme="light" palette={LIGHT}><p className="kicker mb-3">After, light</p><Specimen /></Island>
            <Island theme="dark" palette={PREVIOUS.dark}><p className="kicker mb-3">Before, dark</p><Specimen /></Island>
            <Island theme="dark" palette={DARK}><p className="kicker mb-3">After, dark</p><Specimen /></Island>
          </div>
          <p className="mt-3 text-xs text-muted">The mark in the &ldquo;before&rdquo; boxes is the new indigo one; only the tokens change.</p>
        </Section>

        <Section id="mapping" title="From oncobase">
          <p className="text-muted text-sm mb-4 max-w-3xl">Where each OnCo token comes from in oncobase (<code>packages/wiki-shell/src/theme.css</code>, and the landing page&apos;s <code>--lp-*</code> variables). Tokens with no entry are OnCo&apos;s own.</p>
          <div className="card overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs text-muted"><th className="p-3 font-medium">OnCo token</th><th className="p-3 font-medium">oncobase source, light / dark</th></tr></thead>
              <tbody>
                {TOKEN_NAMES.map((k) => (
                  <tr key={k} className="border-t border-border"><td className="p-3"><code className="text-xs">--{k}</code></td><td className="p-3 text-muted">{ONCOBASE[k] ?? "OnCo only"}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <Section id="open" title="Open questions">
          <ul className="space-y-3 max-w-3xl">
            {OPEN.map((o) => (
              <li key={o.q} className="card p-4"><p className="font-medium">{o.q}</p><p className="mt-1 text-sm text-muted leading-relaxed">{o.note}</p></li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-muted">The tokens live in <code>src/app/globals.css</code> and, as data for this page, <code>src/lib/design-tokens.ts</code>. Writing rules are in the <Link href="/about/" className="text-accent underline underline-offset-2">methodology</Link> and docs/HOUSE-STYLE.md.</p>
        </Section>
      </Container>
    </>
  );
}
