import { entitiesHref, entityHref, filterClaimsHref } from "./links";
import { useReaderFeedback } from "./ReaderFeedback";

interface FooterColumn {
  heading: string;
  links: readonly { label: string; href: string; external?: boolean }[];
}

const FOOTER_COLUMNS: readonly FooterColumn[] = [
  {
    heading: "Cancers & biology",
    links: [
      { label: "All cancers", href: entitiesHref("cancer") },
      { label: "Triple-negative breast cancer", href: entityHref("tnbc", "cancer") },
      { label: "Non-small-cell lung cancer", href: entityHref("nsclc", "cancer") },
      { label: "Multiple myeloma", href: entityHref("multiple-myeloma", "cancer") },
      { label: "Prostate cancer", href: entityHref("prostate", "cancer") },
      { label: "Colorectal cancer", href: entityHref("colorectal", "cancer") },
      { label: "Targets", href: entitiesHref("target") },
      { label: "Biomarkers", href: entitiesHref("biomarker") },
      { label: "Pathways", href: entitiesHref("pathway") },
      { label: "Fronts", href: entitiesHref("section") },
    ],
  },
  {
    heading: "Treatments & trials",
    links: [
      { label: "All clinical trials", href: entitiesHref("trial") },
      { label: "Phase 3 trials", href: entitiesHref("trial", { phase: "3" }) },
      { label: "Positive trials", href: entitiesHref("trial", { status: "positive" }) },
      { label: "Drugs & treatments", href: entitiesHref("drug") },
      { label: "Approved drugs", href: entitiesHref("drug", { status: "approved" }) },
      { label: "ADC payloads", href: entitiesHref("payloads") },
      { label: "Technologies", href: entitiesHref("technology") },
      { label: "Pairings", href: entitiesHref("pairing") },
      { label: "Care protocols", href: entitiesHref("protocol") },
      { label: "Roadmaps", href: entitiesHref("roadmap") },
    ],
  },
  {
    heading: "Literature & field",
    links: [
      { label: "All papers", href: entitiesHref("paper") },
      { label: "Full-text papers", href: entitiesHref("paper", { full: "1" }) },
      { label: "Randomised trials", href: entitiesHref("paper", { paperType: "rct" }) },
      { label: "Meta-analyses", href: entitiesHref("paper", { paperType: "meta-analysis" }) },
      { label: "Guidelines", href: entitiesHref("paper", { paperType: "guideline" }) },
      { label: "Journals", href: entitiesHref("journal") },
      { label: "Institutions", href: entitiesHref("institution") },
      { label: "Companies", href: entitiesHref("company") },
      { label: "People", href: entitiesHref("person") },
      { label: "Glossary", href: entitiesHref("term") },
      { label: "Collections", href: entitiesHref("collection") },
    ],
  },
  {
    heading: "Claims & decisions",
    links: [
      { label: "Claims ledger", href: "/claims" },
      { label: "Effect claims", href: filterClaimsHref({ claimKind: "effect" }) },
      { label: "Safety claims", href: filterClaimsHref({ claimKind: "safety" }) },
      { label: "Rate claims", href: filterClaimsHref({ claimKind: "rate" }) },
      { label: "Prognosis claims", href: filterClaimsHref({ claimKind: "prognosis" }) },
      { label: "Translation assumptions", href: filterClaimsHref({ focus: "transfer" }) },
      { label: "Open objections", href: filterClaimsHref({ focus: "contested" }) },
      { label: "Clinical decisions", href: "/decisions" },
      { label: "Residual TNBC decision", href: "/decisions/tnbc-residual" },
      { label: "Myeloma decision", href: "/decisions/myeloma-treatment" },
      { label: "HER2 residual decision", href: "/decisions/her2-residual" },
    ],
  },
  {
    heading: "Graph, evals & open",
    links: [
      { label: "Interactive reasoning graph", href: "/graph" },
      { label: "TNBC reasoning graph", href: "/graph/tnbc-residual" },
      { label: "Top-line eval comparisons", href: "/evals" },
      { label: "All clinical evals", href: "/evals?type=all" },
      { label: "Reasoning checks", href: "/evals?eval=reasoning" },
      { label: "Safety checks", href: "/evals?eval=v18" },
      { label: "Ideas", href: entitiesHref("idea") },
      { label: "Bottlenecks", href: entitiesHref("bottleneck") },
      { label: "Year by year", href: entitiesHref("year") },
      { label: "Editions audit trail", href: "/editions" },
      { label: "Technical docs", href: "/docs" },
      { label: "GitHub", href: "https://github.com/judegomila/OnCo", external: true },
      { label: "onco.cc", href: "https://onco.cc", external: true },
    ],
  },
];

export function SiteFooter() {
  const { openFeedback } = useReaderFeedback();
  return (
    <footer className="site-footer" aria-label="Site directory">
      <div className="site-footer-inner">
        <div className="site-footer-grid">
          <div className="site-footer-about">
            <a href="/" className="brand site-footer-brand">
              <i aria-hidden="true" />
              OnCo
            </a>
            <p>
              The open, cited map of oncology: cancers, drugs, targets, trials, and papers linked
              into source-verified claims and clinical decisions.
            </p>
            <p className="site-footer-note">
              <strong>Research and educational reference only.</strong> Every figure traces to its
              source; nothing here is medical advice.
            </p>
          </div>

          {FOOTER_COLUMNS.map(col => (
            <div key={col.heading} className="site-footer-col">
              <h2>{col.heading}</h2>
              <ul>
                {col.links.map(link => (
                  <li key={link.href + link.label}>
                    {link.external ? (
                      <a href={link.href} target="_blank" rel="noopener noreferrer">
                        {link.label}
                      </a>
                    ) : (
                      <a href={link.href}>{link.label}</a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="site-footer-bottom">
          <span>OnCo · Open oncology knowledge graph &amp; reasoning engine · CC BY-NC 4.0 data · MIT code</span>
          <div className="site-footer-bottom-links">
            <a href="/entities">Entities</a>
            <a href="/claims">Claims</a>
            <a href="/decisions">Decisions</a>
            <a href="/graph">Graph</a>
            <a href="/evals">Evals</a>
            <a href="/docs">Docs</a>
            <button
              type="button"
              className="site-footer-feedback-btn"
              onClick={() => openFeedback({ surface: "footer", defaultCategory: "other" })}
            >
              Give feedback
            </button>
            <a href="https://github.com/judegomila/OnCo" target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
            <a href="https://onco.cc" target="_blank" rel="noopener noreferrer">
              onco.cc
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
