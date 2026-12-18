import type { CSSProperties, ReactNode } from "react";
import { DARK, LIGHT, ROLE, TEXT_PAIRS, TOKENS, contrast, cssVars, type Palette } from "./designTokens";

/**
 * /design: a working sheet for the Explorer's design language. Every token in both themes with its contrast, a
 * specimen drawn with the app's own classes, the type scale, and the direction the owner chose on 18 December 2026.
 * Each theme box carries the palette as inline custom properties, so both show whatever theme the reader is in.
 */
function Island({ palette, children }: { palette: Palette; children: ReactNode }) {
  return (
    <div className="design-island" style={{ ...cssVars(palette), colorScheme: palette === DARK ? "dark" : "light" } as CSSProperties}>
      {children}
    </div>
  );
}

const ratio = (n: number) => `${n.toFixed(1)}:1`;
const grade = (n: number) => (n >= 7 ? "AAA" : n >= 4.5 ? "AA" : n >= 3 ? "large only" : "fails");

function Swatches({ palette }: { palette: Palette }) {
  return (
    <ul className="design-swatches">
      {TOKENS.map((k) => (
        <li key={k}>
          <span className="design-chip" style={{ background: palette[k] }} aria-hidden />
          <span>
            <code>--{k}</code>
            <small>{palette[k]}</small>
          </span>
        </li>
      ))}
    </ul>
  );
}

function Contrast({ palette }: { palette: Palette }) {
  return (
    <table className="design-table">
      <thead>
        <tr><th>Text</th><th>On</th><th>Sample</th><th>Ratio</th></tr>
      </thead>
      <tbody>
        {TEXT_PAIRS.flatMap(({ fg, on }) =>
          on.map((bg) => {
            const r = contrast(palette[fg], palette[bg]);
            return (
              <tr key={fg + bg}>
                <td><code>{fg}</code></td>
                <td><code>{bg}</code></td>
                <td><span className="design-sample" style={{ color: palette[fg], background: palette[bg] }}>Aa 123</span></td>
                <td>{ratio(r)} <small>{grade(r)}</small></td>
              </tr>
            );
          }),
        )}
      </tbody>
    </table>
  );
}

function Specimen() {
  return (
    <div className="design-specimen">
      <div className="design-appbar">
        <strong>OnCo</strong> <span>Explorer</span>
        <em>Overview</em>
        <em aria-current="page">Claims</em>
        <em>Ask</em>
      </div>
      <p className="design-kicker">Triple-negative breast cancer</p>
      <h3>A sample question a reader might ask</h3>
      <p className="design-muted">A claim drawn from one trial report, with the passage it rests on.</p>
      <div className="design-card">
        <span className="design-pill">Supports</span>
        <p>Sample claim text. On a real page this is the finding, quoted from the source it rests on.</p>
        <a href="#specimen">Read the passage</a>
      </div>
      <div className="design-actions">
        <span className="design-primary">Research my cancer type</span>
        <span className="design-secondary">Find a trial</span>
      </div>
      <div className="design-well">A tinted well: notes, empty states, code.</div>
    </div>
  );
}

const DIRECTION: Array<[string, string]> = [
  ["Reader", "Patients and the people caring for them come first. Researcher depth stays one click away."],
  ["Navigation", "By task, not by object: understand my cancer, compare treatments, find a trial, follow the evidence. Everything else goes through search."],
  ["Look", "Bold product: one large search with the main action built in, an indigo band for the mission, strong contrast, quiet everywhere else."],
  ["System", "The oncobase reader's palette and the system UI face. JetBrains Mono for identifiers only."],
];

export function Design() {
  return (
    <div className="design-page">
      <div className="design-head">
        <p className="design-kicker">Design language</p>
        <h1>How the Explorer looks, and why</h1>
        <p className="design-muted">The colours, type and components the Explorer is built from, in both themes. The palette is the oncobase reader&apos;s, so the two read as one product. This page reads the same values the app does; change them here first.</p>
      </div>

      <section>
        <h2>Direction</h2>
        <dl className="design-direction">
          {DIRECTION.map(([k, v]) => (
            <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
          ))}
        </dl>
      </section>

      <section>
        <h2>Palette</h2>
        <div className="design-pair">
          <Island palette={LIGHT}><p className="design-kicker">Light</p><Swatches palette={LIGHT} /></Island>
          <Island palette={DARK}><p className="design-kicker">Dark</p><Swatches palette={DARK} /></Island>
        </div>
        <dl className="design-roles">
          {TOKENS.map((k) => (
            <div key={k}><dt><code>--{k}</code></dt><dd>{ROLE[k]}</dd></div>
          ))}
        </dl>
      </section>

      <section>
        <h2>Contrast</h2>
        <p className="design-muted">Every text colour on the backgrounds it sits on. Body text needs 4.5:1; designTokens.test.ts fails below that.</p>
        <div className="design-pair">
          <Island palette={LIGHT}><Contrast palette={LIGHT} /></Island>
          <Island palette={DARK}><Contrast palette={DARK} /></Island>
        </div>
      </section>

      <section id="specimen">
        <h2>Specimen</h2>
        <div className="design-pair">
          <Island palette={LIGHT}><Specimen /></Island>
          <Island palette={DARK}><Specimen /></Island>
        </div>
      </section>

      <section>
        <h2>Type</h2>
        <div className="design-type">
          <p style={{ fontSize: 44, fontWeight: 650, letterSpacing: "-0.04em", lineHeight: 1.1 }}>Every cancer, cited</p>
          <p style={{ fontSize: 30, fontWeight: 650, letterSpacing: "-0.03em" }}>Page title</p>
          <p style={{ fontSize: 21, fontWeight: 620 }}>Section heading</p>
          <p style={{ fontSize: 16 }}>Body: every claim carries a source, and a missing figure is named as missing rather than guessed.</p>
          <p style={{ fontSize: 13 }} className="design-muted">Small: checked against the trial report.</p>
          <p style={{ fontFamily: "var(--j-font-mono, ui-monospace, monospace)", fontSize: 13 }}>NCT00000000 · PMID 00000000 (sample identifiers)</p>
        </div>
        <p className="design-muted">System UI face (San Francisco, Segoe UI, Roboto) at 14 px base; JetBrains Mono for identifiers.</p>
      </section>
    </div>
  );
}
