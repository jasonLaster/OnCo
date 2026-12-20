import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { Article, ClaimRow, Row, Slice } from "../api";
import { annotation } from "../annotations";
import { DecisionCard, UnifiedBindingCard, UnifiedCohortCard, parseDecisionModel } from "./Cards";
import { ArgumentFlow } from "./GraphView";
import { LedgerList } from "./Ledger";
import { Inspector } from "./Inspector";
import { ArticleContent } from "./ArticleView";
import {
  buildEvidencePath,
  buildEvidenceUrl,
  claimOverline,
  claimStanding,
  extractSubgroup,
  headlineFigure,
  parseEvidenceParams,
  parseEvidencePath,
  parseSafetyTable,
  searchArgsFromState,
} from "./model";

function makeClaim(overrides: Partial<ClaimRow> = {}): ClaimRow {
  return {
    kind: "claim",
    key: "breast-tnbc/k522-efs",
    rev: "r1",
    body: { id: "k522-efs", statement: "Pembrolizumab improves EFS in stage II–III TNBC." },
    sliceId: "breast-tnbc",
    claimId: "k522-efs",
    statement: "Pembrolizumab added to neoadjuvant chemotherapy improves event-free survival in stage II–III TNBC.",
    claimKind: "effect",
    cancer: "breast-cancer",
    subtypes: ["triple-negative"],
    settings: ["neoadjuvant", "post-neoadjuvant"],
    stages: ["II", "III"],
    rcb: [],
    drugs: ["pembrolizumab", "placebo"],
    interventionDrugs: ["pembrolizumab"],
    comparatorDrugs: ["placebo"],
    strategies: [],
    targets: ["pd-1"],
    payloads: [],
    endpoint: "event-free-survival",
    signal: "efficacy",
    isZeroCount: false,
    hasConflict: false,
    inDecision: true,
    decisions: [{ sliceId: "breast-tnbc", id: "tnbc-early", title: "Early TNBC systemic plan" }],
    premises: [],
    evidenceKey: "paper-result/k522-efs",
    pmid: "39282906",
    paperId: "keynote-522-2024",
    paperTitle: "Overall Survival with Pembrolizumab in Early-Stage Triple-Negative Breast Cancer",
    paperYear: 2024,
    openDefeatersCount: 0,
    defeaters: [],
    evidenceItems: [
      {
        resultId: "k522-efs-itt",
        key: "paper-result/k522-efs",
        rev: "r1",
        pmid: "39282906",
        paperId: "keynote-522-2024",
        paperTitle: "Overall Survival with Pembrolizumab in Early-Stage Triple-Negative Breast Cancer",
        paperYear: 2024,
        hasConflict: false,
        direction: "supports",
        inference: "randomized-comparison",
        body: {
          kind: "relative-effect",
          measure: "hazard-ratio",
          endpoint: "Event-free survival",
          population: "Stage II–III triple-negative breast cancer",
          group: "Pembrolizumab",
          referenceGroup: "Placebo",
          estimate: 0.65,
          confidenceInterval: { levelPercent: 95, lower: 0.51, upper: 0.83 },
          analysis: "primary",
          analysisSet: "intention-to-treat",
          nAnalysed: 1174,
          source: {
            section: "abstract",
            text: "The hazard ratio for event or death was 0.65 (95% CI, 0.51 to 0.83).",
            url: "https://pubmed.ncbi.nlm.nih.gov/39282906/",
          },
        },
      },
    ],
    ...overrides,
  };
}

describe("Evidence reader model", () => {
  it("parses and builds URL parameters cleanly", () => {
    const state = parseEvidenceParams(new URLSearchParams("q=tnbc&cancer=breast-cancer&focus=contested&mode=full"));
    expect(state.q).toBe("tnbc");
    expect(state.cancer).toBe("breast-cancer");
    expect(state.focus).toBe("contested");
    expect(state.full).toBe(true);

    const args = searchArgsFromState(state);
    expect(args.hasConflict).toBe(true);
    expect(args.cancer).toBe("breast-cancer");

    const next = buildEvidenceUrl(new URLSearchParams("cancer=breast-cancer&focus=contested"), {
      focus: undefined,
      claim: "breast-tnbc/k522-efs",
    });
    expect(next).toBe("/evidence?cancer=breast-cancer&claim=breast-tnbc%2Fk522-efs");
  });

  it("derives standing, overline and headline figure accurately", () => {
    const direct = makeClaim();
    expect(claimStanding(direct).tone).toBe("supported");
    expect(claimStanding(direct).label).toBe("Direct evidence");
    expect(claimOverline(direct)).toEqual(["Breast cancer", "Post neoadjuvant", "Effect"]);
    expect(headlineFigure(direct)).toContain("0.65");

    const contested = makeClaim({
      openDefeatersCount: 1,
      defeaters: [
        { id: "d1", kind: "undercutting", status: "open", statement: "Comparator regimen predates current standard." },
      ],
    });
    expect(claimStanding(contested).tone).toBe("contested");
    expect(claimStanding(contested).label).toBe("1 open objection");

    const singleArm = makeClaim({
      openDefeatersCount: 1,
      defeaters: [{ id: "d2", kind: "undercutting", status: "open", statement: "Single-arm design with no control group." }],
    });
    expect(claimStanding(singleArm).tone).toBe("neutral");
    expect(claimStanding(singleArm).label).toBe("Single-arm");
  });

  it("extracts subgroup provenance and structured adverse-event tables", () => {
    const sg = extractSubgroup({
      subgroup: {
        definition: "Residual invasive disease after neoadjuvant chemotherapy",
        basis: "observed-outcome",
        prespecified: false,
        formedAt: "after-randomization",
        containedIn: "ITT population",
      },
    });
    expect(sg).toEqual({
      definition: "Residual invasive disease after neoadjuvant chemotherapy",
      basis: "observed-outcome",
      prespecified: false,
      formedAt: "after-randomization",
      containedIn: "ITT population",
    });

    const safety = parseSafetyTable({
      kind: "adverse-event-table",
      attribution: "treatment-related",
      leadingTo: "discontinuation",
      gradingSystem: "CTCAE v5.0",
      groups: [
        { group: "T-DXd", denominator: 257 },
        { group: "T-DM1", denominator: 261 },
      ],
      events: [
        {
          term: "Interstitial lung disease",
          adverseEventGrade: { minimum: 3 },
          counts: [
            { group: "T-DXd", n: 2, percent: 0.8 },
            { group: "T-DM1", n: 0, percent: 0 },
          ],
        },
      ],
      source: { section: "full-text", text: "Grade >=3 ILD occurred in 2/257 (0.8%) vs 0/261 (0%)." },
    });
    expect(safety?.attribution).toBe("treatment-related");
    expect(safety?.rows[0]).toEqual({
      term: "Interstitial lung disease",
      grade: "≥3",
      cells: { "T-DXd": "2/257 (0.8%)", "T-DM1": "0/261 (0%)" },
    });
  });
});

describe("Evidence reader rendering", () => {
  it("renders a scannable ledger without inline raw JSON or bloated card chrome", () => {
    const row = makeClaim();
    const html = renderToStaticMarkup(
      <LedgerList
        items={[row]}
        loading={false}
        totalMatched={1}
        hasMore={false}
        state={parseEvidenceParams(new URLSearchParams())}
        onUpdate={() => {}}
      />,
    );
    expect(html).toContain('href="/evidence?claim=breast-tnbc%2Fk522-efs"');
    expect(html).toContain("Pembrolizumab added to neoadjuvant chemotherapy");
    expect(html).toContain("Direct evidence");
    expect(html).toContain("Decision");
    expect(html).not.toContain("Raw record JSON");
    expect(html).not.toContain("Transferability bridge");
  });

  it("renders the focused inspector with structured estimates, subgroup flags, safety tables, and open objections", () => {
    const row = makeClaim({
      openDefeatersCount: 1,
      defeaters: [
        { id: "d-sub", kind: "undercutting", status: "open", statement: "Subgroup formed after randomization." },
      ],
      evidenceItems: [
        {
          resultId: "r-sg",
          key: "paper-result/r-sg",
          rev: "r1",
          pmid: "39282906",
          paperTitle: "KEYNOTE-522",
          paperYear: 2024,
          hasConflict: false,
          direction: "supports",
          inference: "randomized-subgroup",
          body: {
            kind: "relative-effect",
            measure: "hazard-ratio",
            endpoint: "Event-free survival",
            population: "Residual disease",
            group: "Pembrolizumab",
            referenceGroup: "Placebo",
            estimate: 0.72,
            confidenceInterval: { levelPercent: 95, lower: 0.54, upper: 0.96 },
            subgroup: {
              definition: "Non-pCR at surgery",
              basis: "observed-outcome",
              prespecified: false,
              formedAt: "after-randomization",
              containedIn: "KEYNOTE-522 ITT",
            },
            source: { section: "full-text", location: "Figure 3", text: "In non-pCR, HR was 0.72 (0.54–0.96)." },
          },
        },
        {
          resultId: "r-ae",
          key: "paper-result/r-ae",
          rev: "r1",
          pmid: "39282906",
          paperTitle: "KEYNOTE-522",
          paperYear: 2024,
          hasConflict: false,
          direction: "disputes",
          inference: "randomized-comparison",
          body: {
            kind: "adverse-event-table",
            attribution: "treatment-related",
            gradingSystem: "CTCAE v4.0",
            groups: [
              { group: "Pembrolizumab", denominator: 783 },
              { group: "Placebo", denominator: 389 },
            ],
            events: [
              {
                term: "Immune-mediated AE",
                adverseEventGrade: { minimum: 3 },
                counts: [
                  { group: "Pembrolizumab", n: 101, percent: 12.9 },
                  { group: "Placebo", n: 4, percent: 1.0 },
                ],
              },
            ],
            source: { section: "full-text", location: "Table 3", text: "Grade 3+ immune AEs: 101 (12.9%) vs 4 (1.0%)." },
          },
        },
      ],
    });

    const html = renderToStaticMarkup(
      <Inspector
        row={row}
        tab="evidence"
        full={false}
        onToggleFull={() => {}}
        onTabChange={() => {}}
      />,
    );

    expect(html).toContain("Post-randomization");
    expect(html).toContain("Exploratory / not prespecified");
    expect(html).toContain("Inside KEYNOTE-522 ITT");
    expect(html).toContain("Immune-mediated AE");
    expect(html).toContain("101/783 (12.9%)");
    expect(html).toContain("Open objection (1)");
    expect(html).toContain("Subgroup formed after randomization.");
  });

  it("renders reasoning transferability and what-if composition cleanly", () => {
    const row = makeClaim({
      claimKind: "translation",
      assumptions: [
        {
          id: "a-homog",
          kind: "effect-homogeneity",
          statement: "Relative EFS benefit transfers to patients who received neoadjuvant pembrolizumab.",
          from: ["create-x-dfs"],
          bridges: ["neoadjuvantImmunotherapy"],
          carries: "relative-effect",
          failsTo: "no-effect",
          status: "contested",
          sourceSummary: "No prior IO",
          targetSummary: "Prior neoadjuvant IO",
        },
      ],
      compositions: [
        {
          inputId: "comp-1",
          label: "3-year EFS with adjuvant capecitabine after pembrolizumab",
          endpoint: "event-free-survival",
          timeOrigin: "surgery",
          landmarkValue: 36,
          landmarkUnit: "months",
          baselineClaimId: "k522-residual",
          baselineGroup: "Residual disease",
          baselinePercent: 67.4,
          centralPercent: 78.1,
          standing: "contested",
          scenarios: [
            { label: "Central", valuePercent: 78.1, kind: "central" },
            {
              label: "No capecitabine benefit after IO",
              valuePercent: 67.4,
              kind: "assumption-fails",
              assumption: { claim: "breast-tnbc/k522-efs", assumption: "a-homog" },
            },
          ],
        },
      ],
    });

    const html = renderToStaticMarkup(
      <Inspector
        row={row}
        tab="reasoning"
        full={true}
        onToggleFull={() => {}}
        onTabChange={() => {}}
      />,
    );
    expect(html).toContain("Composed estimate");
    expect(html).toContain("What if a-homog fails?");
    expect(html).toContain("Transferability bridge");
    expect(html).toContain("Prior neoadjuvant IO");
  });

  it("highlights matched prose inside the standalone ArticleContent viewer", () => {
    const row = makeClaim();
    const ann = annotation(row, row.evidenceItems[0]!, 0);
    const article: Article = {
      pmid: "39282906",
      pmcid: "PMC1234567",
      doi: "10.1056/NEJMoa2409932",
      title: "Overall Survival with Pembrolizumab in Early-Stage TNBC",
      journal: "NEJM",
      authors: "Schmid P et al.",
      year: "2024",
      pubType: "Journal Article",
      isOpenAccess: true,
      sourceKind: "pmc-fulltext",
      externalUrls: { pubmed: "https://pubmed.ncbi.nlm.nih.gov/39282906/" },
      abstract: [
        {
          id: "abs-1",
          text: "Among 1174 patients, the hazard ratio for event or death was 0.65 (95% CI, 0.51 to 0.83).",
        },
      ],
      sections: [],
    };
    const html = renderToStaticMarkup(
      <ArticleContent
        article={article}
        active={ann}
        annotations={[ann]}
        onSelectAnnotation={() => {}}
        onRetry={() => {}}
      />,
    );
    expect(html).toContain("article-highlight");
    expect(html).toContain("Matched in Abstract");
  });

  it("parses unified /evidence paths for claims, decisions, and graph views", () => {
    expect(parseEvidencePath("/evidence")).toEqual({ view: "claims", sliceId: "" });
    expect(parseEvidencePath("/evidence/decisions/dlbcl-treatment")).toEqual({
      view: "decisions",
      sliceId: "dlbcl-treatment",
    });
    expect(parseEvidencePath("/evidence/graph/breast-tnbc")).toEqual({
      view: "graph",
      sliceId: "breast-tnbc",
    });
    expect(buildEvidencePath("decisions", "dlbcl-treatment", { decision: "d1", claim: "c1" })).toBe(
      "/evidence/decisions/dlbcl-treatment?decision=d1&claim=c1",
    );
    expect(buildEvidencePath("graph", "breast-tnbc", { claim: "k522-efs" })).toBe(
      "/evidence/graph/breast-tnbc?claim=k522-efs",
    );
  });

  it("renders unified DecisionCard with For/Against balance, uncertainties, and claim trace highlighting", () => {
    const decisionRow: Row = {
      kind: "decision-model",
      key: "dlbcl-treatment/dlbcl-decision",
      rev: "r1",
      body: {
        id: "dlbcl-decision",
        title: "First-line DLBCL treatment",
        situation: { cancer: "dlbcl", dlbclLine: ["first-line"] },
        options: [
          {
            id: "pola-r-chp",
            label: "Pola-R-CHP",
            appliesTo: { dlbclIpi: ["2", "3-5"] },
            intervention: ["polatuzumab-vedotin", "rituximab"],
            argumentsFor: [{ claim: "dlbcl-polarix-pfs", summary: "Longer 5-year PFS vs R-CHOP." }],
            argumentsAgainst: [{ claim: "dlbcl-polarix-os", summary: "No significant OS difference." }],
            uncertainties: ["dlbcl-coo-gap"],
            requiresPrior: [],
            conflictsWith: ["r-chop"],
          },
        ],
      },
    };

    expect(parseDecisionModel(decisionRow)?.citedClaimIds).toEqual([
      "dlbcl-polarix-pfs",
      "dlbcl-polarix-os",
      "dlbcl-coo-gap",
    ]);

    const html = renderToStaticMarkup(
      <DecisionCard
        row={decisionRow}
        sliceId="dlbcl-treatment"
        highlightClaimId="dlbcl-polarix-pfs"
      />,
    );
    expect(html).toContain('href="/evidence?claimId=dlbcl-polarix-pfs&amp;sliceId=dlbcl-treatment"');
    expect(html).toContain('href="/evidence/graph/dlbcl-treatment?claim=dlbcl-polarix-pfs"');
    expect(html).toContain("First-line DLBCL treatment");
    expect(html).toContain("Pola-R-CHP");
    expect(html).toContain("Arguments for (1)");
    expect(html).toContain("Arguments against (1)");
    expect(html).toContain("Open uncertainties (1)");
    expect(html).toContain("is-traced");
    expect(html).toContain("dlbcl-polarix-pfs");
    expect(html).toContain("dlbcl-coo-gap");
  });

  it("renders unified 3-column ArgumentFlow plus Cohort and Binding cards", () => {
    const slice: Slice = {
      id: "breast-tnbc",
      title: "Triple-negative breast cancer",
      claims: 12,
      defeaters: 3,
      openDefeaters: 1,
      bindings: 8,
      cohorts: 4,
      decisions: 1,
      inputs: 1,
      consumers: 0,
    };
    const claim = makeClaim();
    const flowHtml = renderToStaticMarkup(
      <ArgumentFlow
        slice={slice}
        claim={claim}
        loading={false}
        downstreamClaims={[]}
        directDecisions={[
          {
            decisionKey: "breast-tnbc/tnbc-early",
            decisionId: "tnbc-early",
            title: "Early TNBC systemic plan",
            matches: [
              {
                optionId: "pembro-chemo",
                optionLabel: "Neoadjuvant pembrolizumab + chemo",
                role: "for",
                summary: "Improved EFS at 5 years.",
                interventions: ["pembrolizumab"],
                conflictsWithCount: 0,
              },
            ],
          },
        ]}
        indirectDecisions={[]}
        decisionsLoading={false}
      />,
    );
    expect(flowHtml).toContain('href="/evidence?claim=breast-tnbc%2Fk522-efs"');
    expect(flowHtml).toContain('href="/evidence/decisions/breast-tnbc?decision=tnbc-early&amp;claim=k522-efs"');
    expect(flowHtml).toContain("01 / Upstream");
    expect(flowHtml).toContain("02 / Claim");
    expect(flowHtml).toContain("03 / Downstream");
    expect(flowHtml).toContain("Early TNBC systemic plan");
    expect(flowHtml).toContain("Open full claim dossier");

    const cohortHtml = renderToStaticMarkup(
      <UnifiedCohortCard
        row={{
          kind: "cohort",
          key: "breast-tnbc/k522-itt",
          rev: "r1",
          body: {
            id: "k522-itt",
            description: "KEYNOTE-522 randomized ITT population",
            n: 1174,
            trial: "keynote-522",
            envelope: {
              ecogMax: 1,
              renalMinCrCl: 50,
              lvefMin: 50,
              enrolled: { medianAge: 49, ecog2Percent: 0 },
              sources: [],
            },
          },
        }}
      />,
    );
    expect(cohortHtml).toContain("n = 1,174");
    expect(cohortHtml).toContain("ECOG max");
    expect(cohortHtml).toContain("0–1");
    expect(cohortHtml).toContain("49 yr");

    const bindingHtml = renderToStaticMarkup(
      <UnifiedBindingCard
        row={{
          kind: "binding",
          key: "breast-tnbc/k522-efs-bind",
          rev: "r1",
          body: {
            result: "k522-efs-itt",
            endpoint: "event-free-survival",
            intervention: ["pembrolizumab"],
            comparator: ["placebo"],
            population: { cancer: "breast-cancer", clinicalStage: ["II", "III"] },
          },
        }}
      />,
    );
    expect(bindingHtml).toContain("Event free survival");
    expect(bindingHtml).toContain("Pembrolizumab vs Placebo");
  });
});
