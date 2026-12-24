import "./discounting.css";

const cases = [
  ["CLEOPATRA, breast", "Uncertain, moderate", "Supported for survival, high"],
  ["ADAURA, lung", "Uncertain; survival claim low", "Supported for survival, high at 5 years"],
  ["KEYNOTE-A18, cervix", "Uncertain; survival claim low", "Supported for survival, moderate"],
  ["ESPAC-4, pancreas", "Uncertain, moderate", "Supported for survival, moderate, with more severe side effects"],
  ["ASCENT-03, breast", "Uncertain, low", "Supported for progression; survival not known"],
  ["ARIEL4, ovary", "Supported, high, first of nine", "Not supported: survival was shorter"],
  ["PRIME II, breast", "Contested", "Depends on goals"],
  ["ProtecT, prostate", "Contested", "Depends on goals and risk group"],
  ["DeLLphi-301, lung, beside lenvatinib, salivary", "Both uncertain, low", "Both low certainty, with different context"],
  ["ENESTnd, leukaemia", "Contested, high v high", "Depends on goals; heart harm moderate"],
  ["ALPINE and CLL17, chronic lymphocytic leukaemia", "Uncertain; heart harm very low", "Similar disease control; more heart events, moderate"],
  ["KEYNOTE-522 after complete response", "Uncertain", "Stays uncertain"],
] as const;

// General decision context, Edition 76. The two gap counts may overlap.
const scenarios = [
  ["Edition 76", 165, 64, 72],
  ["Stricter subgroup rule", 177, 67, 80],
  ["Broader subgroup allowance", 179, 67, 81],
  ["Narrower scope for notes", 201, 73, 78],
  ["Notes + stricter rule", 214, 76, 86],
  ["Notes + broader allowance", 216, 76, 87],
] as const;

function Months({ title, drug, control }: { title: string; drug: number; control: number }) {
  return (
    <div className="dc-months">
      <b>{title}</b>
      {([["Rucaparib", drug], ["Chemotherapy", control]] as const).map(([label, value]) => (
        <div key={label}>
          {label}
          <svg aria-hidden="true" width="100%" height="12">
            <rect width={value / 25.4 * 100 + "%"} height="12" rx="2" />
          </svg>
          <b>{value}</b>
        </div>
      ))}
    </div>
  );
}

export function DiscountFigure({ name }: { name: string }) {
  switch (name) {
    case "range":
      return (
        <figure className="dc-chart">
          <figcaption>CLEOPATRA · Hazard ratio for death</figcaption>
          {([["Whole trial", 0.69, 0.58, 0.82], ["Subgroup", 0.68, 0.30, 1.55]] as const).map(
            ([label, estimate, low, high]) => (
              <div key={label} className="dc-range">
                <div>{label} <b>{estimate} ({low.toFixed(2)} to {high})</b></div>
                <svg width="100%" height="34" aria-hidden="true">
                  <path d="M0 17h1000" stroke="var(--hair)" />
                  <line x1="60%" x2="60%" y2="34" stroke="var(--dim)" strokeDasharray="3 2" />
                  <line x1={low * 60 + "%"} x2={high * 60 + "%"} y1="17" y2="17" stroke="currentColor" strokeWidth="3" />
                  <circle cx={estimate * 60 + "%"} cy="17" r="6" fill="currentColor" />
                </svg>
              </div>
            )
          )}
          <div className="dc-axis">1 · No difference</div>
        </figure>
      );
    case "months":
      return (
        <figure className="dc-chart">
          <figcaption>ARIEL4 · Median months</figcaption>
          <Months title="Time without progression" drug={7.4} control={5.7} />
          <Months title="Overall survival" drug={19.4} control={25.4} />
        </figure>
      );
    case "prime":
      return (
        <figure className="dc-chart">
          <figcaption>PRIME II · After ten years</figcaption>
          <table className="dc-grid">
            <thead><tr><th scope="col">Radiotherapy</th><th scope="col">Alive</th><th scope="col">Local recurrence</th></tr></thead>
            <tbody>
              <tr><th scope="row">Without</th><td>80.8%</td><td>9.5%</td></tr>
              <tr><th scope="row">With</th><td>80.7%</td><td>0.9%</td></tr>
            </tbody>
          </table>
        </figure>
      );
    case "scenarios":
      return (
        <details className="blog-disclosure">
          <summary>Compare all six simulations</summary>
          <p>Each row uses the general situation for each decision. The stricter rule still counts a subgroup pointing the other way as disagreement. The broader allowance can accept it if its range includes the trial result and no credible test shows a difference. Narrowing notes lets only doubts about the case in favour block support.</p>
          {scenarios.map(([label, total, survival, harm]) => (
            <div className="dc-scenario" key={label}>
              <div>{label} <b>{total} supported</b></div>
              <svg width="100%" height="8" aria-hidden="true">
                <rect width={total / 216 * 100 + "%"} height="8" fill="var(--blue)" />
              </svg>
              {survival} without moderate or stronger survival evidence in favour · {harm} without measured harm
            </div>
          ))}
        </details>
      );
    case "cases":
      return (
        <details className="blog-disclosure">
          <summary>Compare the twelve cases in the review</summary>
          <p>These are the AI reviewers’ proposed labels for specific comparisons. They have not been clinically validated.</p>
          {cases.map(([label, before, after]) => (
            <div className="dc-case" key={label}>
              <b>{label}</b>
              <div>Edition 76 · {before}</div>
              <div>Proposed · {after}</div>
            </div>
          ))}
        </details>
      );
    default:
      return null;
  }
}
