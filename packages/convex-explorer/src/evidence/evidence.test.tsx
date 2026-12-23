import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { Article, ClaimRow, EntityDetail, Row, Slice, Stats } from "../api";
import { annotation } from "../annotations";
import { ClaimsWalkthrough } from "./ClaimsWalkthrough";
import { DocsPage } from "./DocsPage";
import { DOCS_PAGES } from "./docsData";
import { ENDPOINTS_BY_FAMILY, ENTITY_ENUMS, POPULATION_ENUMS, REASONING_ENUMS, RESULT_ENUMS, SITUATION_DIMENSIONS } from "./docsSchemaConstants";
import { TECHNICAL_WALKTHROUGH_URL, buildEntityGrid, buildPipelineRows } from "./landingModel";
import { DecisionCard, UnifiedBindingCard, UnifiedCohortCard, parseDecisionModel } from "./Cards";
import {
  EntityDirectoryRow,
  EntityKindMobileNav,
  EntityKindNav,
  EntityKindSidebar,
  PayloadsLensView,
  entityDirectoryQueryArgs,
  entityListParams,
} from "./EntitiesDirectory";
import { EntityDossierContent, dedupeEdgesById } from "./EntityDossier";
import {
  ENTITY_KINDS,
  ENTITY_SIDEBAR_GROUPS,
  claimFilterForEntity,
  countActiveEntityFilters,
  displayEntityTags,
  kindDirectoryConfig,
  kindFromSlug,
  kindSlug,
  matchPayloadFamily,
  parseEntitiesParams,
  prevalenceMidpoint,
  resolveEntitiesSidebarTab,
} from "./entityModel";
import { AtlasBranch } from "./AtlasGraph";
import { DecisionReport } from "./DecisionReport";
import { buildClientDecisionReport, evaluateCardAgainstFilters } from "./decisionReportModel";
import {
  clampTraceDockHeight,
  EvalTraceDockBody,
  maxTraceDockHeight,
  nextTraceDockHeightForDrag,
  nextTraceDockHeightForKey,
  readStoredTraceHeight,
  TRACE_DEFAULT_HEIGHT,
  TRACE_HEIGHT_STORAGE_KEY,
  TRACE_MIN_HEIGHT,
  writeStoredTraceHeight,
} from "./EvalTraceDock";
import {
  collectTraceRecordIds,
  graphTraceHref,
  initialGraphTargetForCase,
  isAtlasKeyInTrace,
  parseGraphTraceParams,
  stepToAtlasNodeKey,
} from "./evalTraceModel";
import { ArgumentFlow } from "./GraphView";
import { Combobox, matchOptions } from "./Combobox";
import { buildFacetMenu, isGroup } from "./facetMenu";
import { aimingAt } from "./menuAim";
import { ClaimsListHead, ClaimsMobileNav, ClaimsSidebar, LedgerList } from "./Ledger";
import { AppPanes, clampPane, readStoredWidths, PANE_DEFAULTS } from "./AppPanes";
import { parseEvidenceParams as claimsState } from "./model";
import { Inspector } from "./Inspector";
import { ArticleContent } from "./ArticleView";
import { docsHref, entitiesHref, entityHref } from "./links";
import {
  atlasNodeHref,
  buildCardSelection,
  buildClaimSelection,
  buildDecisionSelection,
  buildEntitySelection,
  filterByType,
  parseAtlasNodeKey,
  pickDefaultSlice,
  resolveAtlasNodeKey,
} from "./atlasModel";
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

    const legacy = parseEvidenceParams(new URLSearchParams("claimKey=breast-tnbc/k522-efs"));
    expect(legacy.claim).toBe("breast-tnbc/k522-efs");

    const next = buildEvidenceUrl(new URLSearchParams("cancer=breast-cancer&focus=contested"), {
      focus: undefined,
      claim: "breast-tnbc/k522-efs",
    });
    expect(next).toBe("/claims?cancer=breast-cancer&claim=breast-tnbc%2Fk522-efs");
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
        state={parseEvidenceParams(new URLSearchParams())}
        onUpdate={() => {}}
      />,
    );
    expect(html).toContain('href="/claims?claim=breast-tnbc%2Fk522-efs"');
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

  it("parses canonical top-level and legacy /evidence paths for home, claims, decisions, and graph views", () => {
    expect(parseEvidencePath("/")).toEqual({ view: "home", sliceId: "" });
    expect(buildEvidencePath("home")).toBe("/");
    expect(parseEvidencePath("/claims")).toEqual({ view: "claims", sliceId: "" });
    expect(parseEvidencePath("/decisions/dlbcl-treatment")).toEqual({
      view: "decisions",
      sliceId: "dlbcl-treatment",
    });
    expect(parseEvidencePath("/graph/breast-tnbc")).toEqual({
      view: "graph",
      sliceId: "breast-tnbc",
    });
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
      "/decisions/dlbcl-treatment?decision=d1&claim=c1",
    );
    expect(buildEvidencePath("graph", "breast-tnbc", { claim: "k522-efs" })).toBe(
      "/graph/breast-tnbc?claim=k522-efs",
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
    expect(html).toContain('href="/claims?claimId=dlbcl-polarix-pfs&amp;sliceId=dlbcl-treatment"');
    expect(html).toContain('href="/graph/dlbcl-treatment?claim=dlbcl-polarix-pfs"');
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
    expect(flowHtml).toContain('href="/claims?claim=breast-tnbc%2Fk522-efs"');
    expect(flowHtml).toContain('href="/decisions/breast-tnbc?decision=tnbc-early&amp;claim=k522-efs"');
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
    expect(cohortHtml).toContain("/entities/trials/keynote-522");
  });

  it("parses top-level /entities routes and builds canonical entity links", () => {
    expect(parseEvidencePath("/entities")).toEqual({ view: "entities", sliceId: "", entityKind: "", entityId: "" });
    expect(parseEvidencePath("/entities/trials")).toEqual({
      view: "entities",
      sliceId: "",
      entityKind: "trial",
      entityId: "",
    });
    expect(parseEvidencePath("/entities/papers/keynote-522-2024")).toEqual({
      view: "entities",
      sliceId: "",
      entityKind: "paper",
      entityId: "keynote-522-2024",
    });
    expect(parseEvidencePath("/entities/payloads")).toEqual({
      view: "entities",
      sliceId: "",
      entityKind: "payloads",
      entityId: "",
    });
    expect(parseEvidencePath("/entities/id/trastuzumab-deruxtecan")).toEqual({
      view: "entities",
      sliceId: "",
      entityKind: "",
      entityId: "trastuzumab-deruxtecan",
    });
    expect(parseEvidencePath("/evidence/entities/drugs/pembrolizumab")).toEqual({
      view: "entities",
      sliceId: "",
      entityKind: "drug",
      entityId: "pembrolizumab",
    });

    expect(entitiesHref("trial", { phase: "3" })).toBe("/entities/trials?phase=3");
    expect(entitiesHref("payloads")).toBe("/entities/payloads");
    expect(entityHref("keynote-522", "trial")).toBe("/entities/trials/keynote-522");
    expect(entityHref("keynote-522")).toBe("/entities/id/keynote-522");

    expect(parseAtlasNodeKey("claim:breast-tnbc/k522-efs")).toEqual({
      raw: "claim:breast-tnbc/k522-efs",
      kind: "claim",
      id: "breast-tnbc/k522-efs",
      sliceId: "breast-tnbc",
      claimId: "k522-efs",
    });
    expect(resolveAtlasNodeKey("breast-tnbc", new URLSearchParams("claim=k522-efs"))).toBe(
      "claim:breast-tnbc/k522-efs",
    );
    expect(atlasNodeHref("entity:keynote-522", new URLSearchParams("tab=json"))).toBe(
      "/graph?tab=json&node=entity%3Akeynote-522",
    );

    const claimSel = buildClaimSelection(makeClaim(), [], [], []);
    expect(claimSel.label.type).toBe("claim");
    expect(claimSel.left.some(l => l.type === "result")).toBe(true);
    expect(claimSel.left.some(l => l.type === "paper")).toBe(true);
    expect(claimSel.right.some(r => r.type === "decision")).toBe(true);
    expect(claimSel.dossierHref).toBe("/claims?claim=breast-tnbc%2Fk522-efs");

    const [types, active, filtered] = filterByType(claimSel.left, "paper");
    expect(types.length).toBeGreaterThanOrEqual(2);
    expect(active).toBe("paper");
    expect(filtered.every(i => i.type === "paper")).toBe(true);

    const entSel = buildEntitySelection(
      {
        entity: {
          entityId: "keynote-522",
          kind: "trial",
          name: "KEYNOTE-522",
          tldr: "TNBC trial",
          hasFullText: true,
          resultCount: 1,
          conflictCount: 0,
          edgeCount: 2,
          tags: [],
        },
        payload: { id: "keynote-522" },
        edgesByKind: {
          paper: [
            { toId: "k522-2024", toKind: "paper", toName: "KEYNOTE-522 OS", direction: "out", relation: "reported_by" },
            { toId: "k522-2024", toKind: "paper", toName: "KEYNOTE-522 OS", direction: "in", relation: "reports" },
          ],
          drug: [
            { toId: "pembrolizumab", toKind: "drug", toName: "Pembrolizumab", direction: "out", relation: "evaluates" },
          ],
        },
        totalEdgesLoaded: 3,
        linkedPmids: [],
        paperResults: [],
      },
      [makeClaim()],
    );
    // Reciprocal paper edge on a trial stays downstream in Referenced by, while drug stays in References.
    expect(entSel.left.map(l => l.key)).toEqual(["entity:pembrolizumab"]);
    expect(entSel.right.map(r => r.key)).toContain("entity:k522-2024");
    expect(entSel.right.map(r => r.key)).toContain("claim:breast-tnbc/k522-efs");

    expect(kindSlug("paper")).toBe("papers");
    expect(kindFromSlug("key-papers")).toBe("paper");
    expect(matchPayloadFamily("DXd (exatecan derivative)")?.familyId).toBe("dxd");
    expect(prevalenceMidpoint("55-65")).toBe(60);
  });

  it("renders entity directory rows, payloads lens, and per-kind editorial dossiers", () => {
    const trialRowHtml = renderToStaticMarkup(
      <EntityDirectoryRow
        showKind={false}
        entity={{
          entityId: "keynote-522",
          kind: "trial",
          name: "KEYNOTE-522",
          tldr: "Perioperative pembrolizumab in stage II–III TNBC.",
          nctId: "NCT03036488",
          phase: "3",
          status: "positive",
          hasFullText: true,
          resultCount: 84,
          conflictCount: 0,
          edgeCount: 42,
          tags: [],
        }}
      />,
    );
    expect(trialRowHtml).toContain("/entities/trials/keynote-522");
    expect(trialRowHtml).toContain("Phase 3");
    expect(trialRowHtml).toContain("84 results");

    // Sidebar covers every single one of the 21 corpus entity kinds plus Payloads with zero duplicates.
    const sidebarKinds = ENTITY_SIDEBAR_GROUPS.flatMap(g => [...g.kinds]);
    expect(new Set(sidebarKinds).size).toBe(ENTITY_KINDS.length + 1);
    for (const meta of ENTITY_KINDS) {
      expect(sidebarKinds).toContain(meta.kind);
    }
    expect(sidebarKinds).toContain("payloads");

    const sidebarHtml = renderToStaticMarkup(
      <EntityKindSidebar
        stats={{
          commit: "abc",
          syncedAt: "2026-12-20T00:00:00Z",
          editionSeq: 1,
          editionManifestSha256: null,
          editionContentSha256: null,
          totalEntities: 27857,
          totalEdges: 0,
          totalEvidenceRows: 0,
          totalPaperResults: 0,
          totalClaims: 0,
          totalDefeaters: 0,
          totalBindings: 0,
          totalCohorts: 0,
          totalDecisionModels: 0,
          totalSlices: 0,
          totalConflicts: 0,
          conflictPapers: 0,
          fullTextPapers: 0,
          entityCounts: [
            { kind: "trial", count: 7285 },
            { kind: "drug", count: 1770 },
            { kind: "cancer", count: 476 },
          ],
          evidenceCounts: [],
          slices: [],
        }}
        activeKind="drug"
        mobileOpen={false}
        onToggleMobile={() => {}}
        onSelectKind={() => {}}
      />,
    );
    expect(sidebarHtml).toContain("Core Clinical");
    expect(sidebarHtml).toContain("Biology &amp; Tech");
    expect(sidebarHtml).toContain("Literature &amp; Data");
    expect(sidebarHtml).toContain("Field &amp; Direction");
    expect(sidebarHtml).toContain('href="/entities/drugs"');
    expect(sidebarHtml).toContain("1,770");
    expect(sidebarHtml).toContain("7,285");
    expect(sidebarHtml).toContain("ADC Payloads");

    // Per-kind directory configs & query args
    expect(kindDirectoryConfig("trial").defaultSort).toBe("results");
    expect(kindDirectoryConfig("paper").defaultSort).toBe("results");
    expect(kindDirectoryConfig("drug").defaultSort).toBe("edges");
    expect(kindDirectoryConfig("cancer").defaultSort).toBe("edges");
    expect(kindDirectoryConfig("year").defaultSort).toBe("year");

    const parsedDrugParams = parseEntitiesParams(new URLSearchParams("status=approved&tag=generic&sort=edges"));
    const drugQuery = entityDirectoryQueryArgs("drug", parsedDrugParams);
    expect(drugQuery.isPayloads).toBe(false);
    expect(drugQuery.listArgs).toMatchObject({
      kind: "drug",
      status: "approved",
      tag: "generic",
      sort: "edges",
    });

    const parsedTrialParams = parseEntitiesParams(new URLSearchParams("phase=3&results=1&full=1&sidebar=types"));
    const trialQuery = entityDirectoryQueryArgs("trial", parsedTrialParams);
    expect(trialQuery.listArgs).toMatchObject({
      kind: "trial",
      phase: "3",
      hasResults: true,
      hasFullText: true,
      sort: "results",
    });
    expect(parsedTrialParams.sidebar).toBe("types");
    expect(countActiveEntityFilters(parsedTrialParams, "trial")).toBe(3);
    expect(entityListParams(parsedTrialParams).sidebar).toBe("types");

    // Sidebar tab resolution defaults: explicit kind with filters -> filters; kind without filters or top-level -> types; active filters -> filters; explicit URL param wins.
    expect(
      resolveEntitiesSidebarTab(undefined, { hasFiltersPanel: true, activeFilterCount: 0, explicitKind: true }),
    ).toBe("filters");
    expect(
      resolveEntitiesSidebarTab(undefined, { hasFiltersPanel: false, activeFilterCount: 0, explicitKind: true }),
    ).toBe("types");
    expect(
      resolveEntitiesSidebarTab(undefined, { hasFiltersPanel: true, activeFilterCount: 0, explicitKind: false }),
    ).toBe("types");
    expect(
      resolveEntitiesSidebarTab(undefined, { hasFiltersPanel: true, activeFilterCount: 2, explicitKind: false }),
    ).toBe("filters");
    expect(
      resolveEntitiesSidebarTab("types", { hasFiltersPanel: true, activeFilterCount: 2, explicitKind: true }),
    ).toBe("types");

    // Verified real fields from live audit: drug includes standard-of-care and who-essential; non-faceted kinds declare empty slices honestly.
    expect(kindDirectoryConfig("drug").statusOptions.some(o => o.value === "standard-of-care")).toBe(true);
    expect(kindDirectoryConfig("drug").tagOptions.some(o => o.value === "who-essential")).toBe(true);
    for (const noFilterKind of ["journal", "pairing", "roadmap", "section", "year"]) {
      const cfg = kindDirectoryConfig(noFilterKind);
      expect(cfg.quickSlices).toEqual([]);
      expect(cfg.statusOptions).toEqual([]);
      expect(cfg.tagOptions).toEqual([]);
      expect(cfg.showResultToggles).toBe(false);
    }

    // Tabbed EntityKindNav renders both Filters (with active badge) and Entity types panels with proper ARIA state.
    const tabbedNavHtml = renderToStaticMarkup(
      <EntityKindNav
        stats={null}
        activeKind="trial"
        filters={<div>Trial filters body</div>}
        sidebarTab="filters"
        activeFilterCount={2}
      />,
    );
    expect(tabbedNavHtml).toContain('role="tablist"');
    expect(tabbedNavHtml).toContain('id="ent-tab-filters" type="button" role="tab" aria-selected="true"');
    expect(tabbedNavHtml).toContain('aria-label="2 active">2</span>');
    expect(tabbedNavHtml).toContain("Trial filters body");
    expect(tabbedNavHtml).toContain('id="ent-panel-types" role="tabpanel" aria-labelledby="ent-tab-types" class="ent-sidebar-panel" hidden=""');

    // Mobile nav exposes both Filters (with badge) and Types buttons when filters are present.
    const mobileHtml = renderToStaticMarkup(
      <EntityKindMobileNav
        stats={null}
        activeKind="trial"
        mobileOpen={true}
        onToggleMobile={() => {}}
        onSelectKind={() => {}}
        filters={<div>Mobile trial filters</div>}
        sidebarTab="filters"
        activeFilterCount={1}
      />,
    );
    expect(mobileHtml).toContain("Filters");
    expect(mobileHtml).toContain("Types");
    expect(mobileHtml).toContain('aria-label="1 active">1</span>');
    expect(mobileHtml).toContain("Mobile trial filters");

    // Clean tag filtering strips internal ingestion tags
    expect(displayEntityTags(["ctgov-ingest", "gap-fill", "adc-target", "kinase", "target"], "target")).toEqual([
      "adc-target",
      "kinase",
    ]);

    const drugRowHtml = renderToStaticMarkup(
      <EntityDirectoryRow
        showKind={false}
        entity={{
          entityId: "trastuzumab-deruxtecan",
          kind: "drug",
          name: "Trastuzumab deruxtecan (T-DXd)",
          tldr: "HER2-directed ADC with DXd payload.",
          status: "approved",
          hasFullText: false,
          resultCount: 0,
          conflictCount: 0,
          edgeCount: 184,
          tags: ["ctgov-ingest", "nci-list", "frontier"],
        }}
      />,
    );
    expect(drugRowHtml).toContain("Approved");
    expect(drugRowHtml).toContain("184 connections");
    // The list row stays two lines: tags belong to the dossier, not the list.
    expect(drugRowHtml).not.toContain("NCI list");
    expect(drugRowHtml).not.toContain("ctgov-ingest");

    const payloadsHtml = renderToStaticMarkup(
      <PayloadsLensView
        stats={null}
        loading={false}
        payloadTerms={[
          {
            entityId: "dxd",
            kind: "term",
            name: "DXd",
            tldr: "Exatecan-derived topoisomerase-I inhibitor payload.",
            hasFullText: false,
            resultCount: 0,
            conflictCount: 0,
            edgeCount: 16,
            tags: [],
          },
        ]}
      />,
    );
    expect(payloadsHtml).toContain("DXd (deruxtecan)");
    expect(payloadsHtml).toContain("/entities/terms/dxd");

    const noop = () => {};

    // Target dossier with prevalence & external gene IDs
    const targetDetail: EntityDetail = {
      entity: {
        entityId: "her2",
        kind: "target",
        name: "HER2",
        tldr: "Growth-signal receptor targeted by trastuzumab and T-DXd.",
        hasFullText: false,
        resultCount: 0,
        conflictCount: 0,
        edgeCount: 22,
        tags: [],
      },
      payload: {
        id: "her2",
        kind: "target",
        name: "HER2",
        symbol: "ERBB2",
        targetClass: "surface-antigen",
        hgnc: "HGNC:3430",
        ensembl: "ENSG00000141736",
        uniprot: "P04626",
        role: ["drug-target", "oncogene-driver"],
        specificity: "tumour-associated",
        distribution: "many-types",
        biology: "Ligand-less receptor driving PI3K and MAPK signalling.",
        prevalence: [{ cancerId: "breast-hr-positive", pct: "55-65", measure: "HER2-low IHC" }],
      },
      edgesByKind: {
        drug: [{ toId: "trastuzumab-deruxtecan", toKind: "drug", toName: "Trastuzumab deruxtecan", direction: "in", relation: "referenced-by" }],
      },
      totalEdgesLoaded: 1,
      linkedPmids: [],
      paperResults: [],
    };
    const targetSpec = claimFilterForEntity(targetDetail.entity, targetDetail.payload, []);
    const targetHtml = renderToStaticMarkup(
      <EntityDossierContent
        data={targetDetail}
        stats={null}
        tab="overview"
        selectedPmid=""
        claims={[]}
        claimsTotal={18}
        claimsLoading={false}
        claimsSpec={targetSpec}
        onTabChange={noop}
        onSelectPmid={noop}
      />,
    );
    expect(targetHtml).toContain("HGNC:3430");
    expect(targetHtml).toContain("55-65%");
    expect(targetHtml).toContain("/entities/drugs/trastuzumab-deruxtecan");
    expect(targetHtml).toContain("/claims?target=her2");

    // Cancer dossier Standard of Care tab
    const cancerDetail: EntityDetail = {
      entity: {
        entityId: "tnbc",
        kind: "cancer",
        name: "Triple-negative breast cancer (TNBC)",
        tldr: "ER-, PR- and HER2-negative breast cancer.",
        hasFullText: false,
        resultCount: 0,
        conflictCount: 0,
        edgeCount: 40,
        tags: [],
      },
      payload: {
        id: "tnbc",
        kind: "cancer",
        group: "breast",
        standardOfCare: [
          {
            setting: "Stage II-III",
            approach: "Neoadjuvant pembrolizumab + chemotherapy (KEYNOTE-522).",
            refs: ["keynote-522", "pembrolizumab"],
            guideline: { nccn: "Category 1, preferred", esmoMcbs: "A" },
          },
        ],
      },
      edgesByKind: {},
      totalEdgesLoaded: 0,
      linkedPmids: [],
      paperResults: [],
    };
    const cancerSpec = claimFilterForEntity(cancerDetail.entity, cancerDetail.payload, []);
    expect(cancerSpec?.queryArgs).toMatchObject({ cancer: "breast-cancer", subtype: "triple-negative" });
    const cancerSocHtml = renderToStaticMarkup(
      <EntityDossierContent
        data={cancerDetail}
        stats={null}
        tab="soc"
        selectedPmid=""
        claims={[]}
        claimsTotal={42}
        claimsLoading={false}
        claimsSpec={cancerSpec}
        onTabChange={noop}
        onSelectPmid={noop}
      />,
    );
    expect(cancerSocHtml).toContain("Stage II-III");
    expect(cancerSocHtml).toContain("ESMO-MCBS A");
    expect(cancerSocHtml).toContain("Category 1, preferred");

    // Institution dossier
    const instDetail: EntityDetail = {
      entity: {
        entityId: "mskcc",
        kind: "institution",
        name: "Memorial Sloan Kettering Cancer Center",
        tldr: "New York cancer centre.",
        hasFullText: false,
        resultCount: 0,
        conflictCount: 0,
        edgeCount: 55,
        tags: [],
      },
      payload: {
        id: "mskcc",
        kind: "institution",
        city: "New York",
        country: "US",
        institutionType: "cancer-center",
        nci: "comprehensive",
        newsweekOncology2026: 1,
        programs: ["MSK-IMPACT / OncoKB", "CAR-T (Sadelain)"],
      },
      edgesByKind: {},
      totalEdgesLoaded: 0,
      linkedPmids: [],
      paperResults: [],
    };
    const instHtml = renderToStaticMarkup(
      <EntityDossierContent
        data={instDetail}
        stats={null}
        tab="overview"
        selectedPmid=""
        claims={[]}
        claimsTotal={0}
        claimsLoading={false}
        claimsSpec={null}
        onTabChange={noop}
        onSelectPmid={noop}
      />,
    );
    expect(instHtml).toContain("Newsweek #1");
    expect(instHtml).toContain("MSK-IMPACT / OncoKB");
  });

  it("matches live cancer facets before aliases, deduplicates edges, hides empty claims links, and renders ADC/access/regulatory/sources", () => {
    const noop = () => {};
    const liveFacets = {
      cancers: [
        { value: "breast-cancer", label: "Breast cancer", count: 5744 },
        { value: "nsclc", label: "NSCLC", count: 3102 },
        { value: "prostate", label: "Prostate", count: 2150 },
        { value: "colorectal", label: "Colorectal", count: 1592 },
        { value: "multiple-myeloma", label: "Multiple myeloma", count: 868 },
      ],
      subtypes: [],
      settings: [],
      stages: [],
      rcb: [],
      drugs: [],
      targets: [],
      payloads: [],
      endpoints: [],
      claimKinds: [],
      signals: [],
    };
    for (const slug of ["nsclc", "prostate", "colorectal", "multiple-myeloma"]) {
      const spec = claimFilterForEntity(
        {
          entityId: slug,
          kind: "cancer",
          name: slug,
          tldr: "",
          hasFullText: false,
          resultCount: 0,
          conflictCount: 0,
          edgeCount: 0,
          tags: [],
        },
        {},
        [],
        liveFacets,
      );
      expect(spec?.queryArgs).toMatchObject({ cancer: slug });
    }

    // Deduplicate connected edges preferring specific relation over generic referenced-by
    const deduped = dedupeEdgesById([
      { toId: "carboplatin", toKind: "drug", toName: "Carboplatin", direction: "in", relation: "referenced-by" },
      { toId: "carboplatin", toKind: "drug", toName: "Carboplatin", direction: "out", relation: "drugs" },
    ]);
    expect(deduped).toHaveLength(1);
    expect(deduped[0]?.relation).toBe("drugs");

    // Drug dossier with real ConjugateComposition, mechanismSteps, dosing.source, regulatoryClaims, access, and curated links
    const adcDetail: EntityDetail = {
      entity: {
        entityId: "trastuzumab-emtansine",
        kind: "drug",
        name: "Trastuzumab emtansine (T-DM1)",
        tldr: "HER2-directed ADC carrying the DM1 tubulin inhibitor.",
        status: "approved",
        hasFullText: false,
        resultCount: 0,
        conflictCount: 0,
        edgeCount: 2,
        tags: [],
      },
      payload: {
        id: "trastuzumab-emtansine",
        kind: "drug",
        modality: "ADC",
        mechanismSteps: ["Binds HER2 on the cell surface", "Releases Lys-MCC-DM1 after lysosomal degradation"],
        conjugateComposition: {
          deliveryTargetIds: ["her2"],
          payloads: [
            {
              id: "dm1",
              chemical: { name: "DM1 (emtansine)", entityId: "dm1" },
              cargoKind: "small-molecule",
              mechanism: "Inhibits microtubule polymerisation at the maytansine site.",
              classIds: ["maytansinoids"],
              molecularTargets: [{ name: "Beta-tubulin" }],
              attachedSpecies: "MCC-DM1 linked via lysine",
              releasedSpecies: [{ chemical: { name: "Lys-MCC-DM1" }, context: "Primary intracellular catabolite" }],
              loadingObservations: [
                {
                  value: "3.5",
                  unit: "payload-molecules/antibody",
                  scope: "Mean DAR in commercial product",
                  method: "UV/Vis",
                  sources: [{ label: "FDA label", url: "https://www.accessdata.fda.gov/example" }],
                },
              ],
            },
          ],
          note: "Non-cleavable thioether linker limits bystander diffusion.",
        },
        dosing: {
          route: "IV infusion",
          schedule: "3.6 mg/kg every 21 days",
          source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=example",
        },
        approvals: [{ region: "US", year: "2013", indication: "HER2-positive metastatic breast cancer" }],
        regulatoryClaims: [
          {
            subject: { name: "Kadcyla", type: "product" },
            claimType: "marketing-authorization",
            authority: "FDA",
            jurisdiction: "US",
            scope: "Adjuvant HER2+ early breast cancer with residual disease",
            statement: "Approved on KATHERINE invasive DFS.",
            intendedUse: { diseaseIds: ["breast-her2-positive"], specimen: "HER2 IHC 3+ or ISH+" },
            effectiveOn: "2019-05-03",
            checkedOn: "2026-04-01",
            sources: [{ label: "FDA approval", url: "https://www.fda.gov/example" }],
          },
        ],
        access: [
          {
            country: "US",
            reimbursement: "Covered under Medicare Part B and commercial plans",
            listPrice: "~$13,000/cycle",
            assistance: "https://www.genentech-access.com/",
          },
        ],
        links: [{ label: "DailyMed prescribing information", url: "https://dailymed.nlm.nih.gov/example" }],
      },
      edgesByKind: {
        drug: [
          { toId: "carboplatin", toKind: "drug", toName: "Carboplatin", direction: "in", relation: "referenced-by" },
          { toId: "carboplatin", toKind: "drug", toName: "Carboplatin", direction: "out", relation: "drugs" },
        ],
      },
      totalEdgesLoaded: 2,
      linkedPmids: [],
      paperResults: [],
    };
    const adcOverviewHtml = renderToStaticMarkup(
      <EntityDossierContent
        data={adcDetail}
        stats={null}
        tab="overview"
        selectedPmid=""
        claims={[]}
        claimsTotal={0}
        claimsLoading={false}
        claimsSpec={{ queryArgs: { drug: "trastuzumab-emtansine" }, ledgerParams: { drug: "trastuzumab-emtansine" }, label: "Claims citing this drug" }}
        onTabChange={noop}
        onSelectPmid={noop}
      />,
    );
    expect(adcOverviewHtml).toContain("Binds HER2 on the cell surface");
    expect(adcOverviewHtml).toContain("Lys-MCC-DM1");
    expect(adcOverviewHtml).toContain("3.5 payload molecules/antibody");
    expect(adcOverviewHtml).toContain("US prescribing information (DailyMed)");
    expect(adcOverviewHtml).toContain("DailyMed prescribing information");
    expect(adcOverviewHtml).toContain("Cost &amp; access");
    expect(adcOverviewHtml).toContain("0 claims");
    expect(adcOverviewHtml).not.toContain("Claims citing this drug");
    expect(adcOverviewHtml.match(/Carboplatin/g)?.length).toBe(1);

    const adcAccessHtml = renderToStaticMarkup(
      <EntityDossierContent
        data={adcDetail}
        stats={null}
        tab="access"
        selectedPmid=""
        claims={[]}
        claimsTotal={0}
        claimsLoading={false}
        claimsSpec={null}
        onTabChange={noop}
        onSelectPmid={noop}
      />,
    );
    expect(adcAccessHtml).toContain("United States");
    expect(adcAccessHtml).toContain("genentech-access.com");

    const adcRegHtml = renderToStaticMarkup(
      <EntityDossierContent
        data={adcDetail}
        stats={null}
        tab="regulatory"
        selectedPmid=""
        claims={[]}
        claimsTotal={0}
        claimsLoading={false}
        claimsSpec={null}
        onTabChange={noop}
        onSelectPmid={noop}
      />,
    );
    expect(adcRegHtml).toContain("Scoped regulatory claims");
    expect(adcRegHtml).toContain("Approved on KATHERINE invasive DFS.");

    // Connected tab omits duplicate ConnectedGraphList in the right rail
    const adcConnectedHtml = renderToStaticMarkup(
      <EntityDossierContent
        data={adcDetail}
        stats={null}
        tab="connected"
        selectedPmid=""
        claims={[]}
        claimsTotal={0}
        claimsLoading={false}
        claimsSpec={null}
        onTabChange={noop}
        onSelectPmid={noop}
      />,
    );
    expect(adcConnectedHtml.match(/Connected graph \(1\)/g)?.length).toBe(1);
    expect(adcConnectedHtml).not.toContain("entity-rail");

    // Paper changedPractice chip
    const paperHtml = renderToStaticMarkup(
      <EntityDossierContent
        data={{
          entity: {
            entityId: "keynote-522-2024",
            kind: "paper",
            name: "KEYNOTE-522 OS paper",
            tldr: "OS improvement in early TNBC.",
            pmid: "39282906",
            hasFullText: true,
            resultCount: 0,
            conflictCount: 0,
            edgeCount: 0,
            tags: [],
          },
          payload: { id: "keynote-522-2024", kind: "paper", changedPractice: true },
          edgesByKind: {},
          totalEdgesLoaded: 0,
          linkedPmids: [],
          paperResults: [],
        }}
        stats={null}
        tab="overview"
        selectedPmid=""
        claims={[]}
        claimsTotal={0}
        claimsLoading={false}
        claimsSpec={null}
        onTabChange={noop}
        onSelectPmid={noop}
      />,
    );
    expect(paperHtml).toContain("Changed practice");
  });

  it("renders both References and Options & scope graph columns with sticky headers and full scrollable lists", () => {
    const noop = () => {};
    const makeItems = (count: number, prefix: string, type: "claim" | "drug") =>
      Array.from({ length: count }, (_, idx) => ({
        key: `${type}:${prefix}-${idx + 1}`,
        type,
        title: `${prefix} item ${idx + 1}`,
        relation: type === "claim" ? "For" : "Option",
      }));

    const refsHtml = renderToStaticMarkup(
      <AtlasBranch
        items={makeItems(10, "Reference", "claim")}
        side="References"
        position="left"
        local={false}
        type=""
        chooseType={noop}
        filter=""
        chooseFilter={noop}
        params={new URLSearchParams()}
      />,
    );
    expect(refsHtml).toContain('class="atlas-branch atlas-branch-left"');
    expect(refsHtml).toContain('class="atlas-branch-head"');
    expect(refsHtml).toContain('class="atlas-stack atlas-stack-scroll"');
    expect(refsHtml).toContain('data-branch-side="left"');
    expect(refsHtml).toContain('role="region"');
    expect(refsHtml).toContain('aria-label="References"');
    expect(refsHtml).toContain("Reference item 1");
    expect(refsHtml).toContain("Reference item 10");
    expect(refsHtml).not.toContain("atlas-pager");

    const optionsHtml = renderToStaticMarkup(
      <AtlasBranch
        items={makeItems(8, "Option", "drug")}
        side="Options & scope"
        position="right"
        local={false}
        type=""
        chooseType={noop}
        filter=""
        chooseFilter={noop}
        params={new URLSearchParams()}
      />,
    );
    expect(optionsHtml).toContain('class="atlas-branch atlas-branch-right"');
    expect(optionsHtml).toContain('class="atlas-branch-head"');
    expect(optionsHtml).toContain('data-branch-side="right"');
    expect(optionsHtml).toContain('aria-label="Options &amp; scope"');
    expect(optionsHtml).toContain("Option item 1");
    expect(optionsHtml).toContain("Option item 8");
    expect(optionsHtml).not.toContain("atlas-pager");
  });

  it("synthesizes Decision Report, filters by situation, renders card drill-down, and wires Compiled card graph nodes", () => {
    // 1. Default landing slice prefers tnbc-residual
    const slices: Slice[] = [
      { id: "myeloma-treatment", title: "Myeloma", claims: 60, defeaters: 5, bindings: 10, cohorts: 5, decisions: 1, inputs: 0, consumers: 0 },
      { id: "tnbc-residual", title: "TNBC after chemotherapy", claims: 45, defeaters: 8, bindings: 12, cohorts: 4, decisions: 2, inputs: 0, consumers: 0 },
    ];
    expect(pickDefaultSlice(slices, "")?.id).toBe("tnbc-residual");
    expect(pickDefaultSlice(slices, "myeloma-treatment")?.id).toBe("myeloma-treatment");

    // 2. Card node key parsing
    const parsedCard = parseAtlasNodeKey("card:tnbc-residual/tnbc-residual-adjuvant-decision/opt-tnbc-adjuvant-capecitabine");
    expect(parsedCard).toMatchObject({
      kind: "card",
      sliceId: "tnbc-residual",
      decisionId: "tnbc-residual-adjuvant-decision",
      optionId: "opt-tnbc-adjuvant-capecitabine",
    });

    // 3. Build report from a decision-model row + slice claims
    const decisionRow: Row = {
      kind: "decision-model",
      key: "tnbc-residual/tnbc-residual-adjuvant-decision",
      rev: "r1",
      group: "tnbc-residual",
      body: {
        id: "tnbc-residual-adjuvant-decision",
        title: "Adjuvant therapy for triple-negative breast cancer after neoadjuvant chemo-immunotherapy",
        situation: { cancer: "breast-cancer", pathologicResponse: ["rcb-ii", "pcr"] },
        options: [
          {
            id: "opt-tnbc-adjuvant-capecitabine",
            label: "Add adjuvant capecitabine",
            appliesTo: [{ cancer: "breast-cancer", pathologicResponse: ["rcb-ii"] }],
            intervention: ["capecitabine"],
            argumentsFor: [
              { claim: "capecitabine-dfs-residual-tnbc-without-io", summary: "CREATE-X DFS benefit in chemo-only residual TNBC." },
            ],
            argumentsAgainst: [
              { claim: "capecitabine-toxicity-cbcsg010", summary: "Hand-foot syndrome and neutropenia." },
            ],
            uncertainties: ["no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab"],
          },
          {
            id: "opt-tnbc-pcr-continue-adjuvant-pembrolizumab",
            label: "Continue adjuvant pembrolizumab after pCR",
            appliesTo: [{ cancer: "breast-cancer", pathologicResponse: ["pcr"] }],
            intervention: ["pembrolizumab"],
            argumentsFor: [
              { claim: "pembrolizumab-os-5y-whole-trial", summary: "KEYNOTE-522 whole-trial OS benefit." },
            ],
            argumentsAgainst: [],
            uncertainties: ["no-rct-stopping-pembrolizumab-after-pcr"],
          },
        ],
      },
    };

    const report = buildClientDecisionReport(decisionRow, "tnbc-residual", []);
    expect(report).not.toBeNull();
    expect(report!.narrativeStatus).toBe("authored");
    expect(report!.cards).toHaveLength(2);
    expect(report!.questions.some(q => q.id === "pathologicResponse")).toBe(true);

    // 4. Situation filter narrows options cleanly
    const capCard = report!.cards.find(c => c.optionId === "opt-tnbc-adjuvant-capecitabine")!;
    const pcrCard = report!.cards.find(c => c.optionId === "opt-tnbc-pcr-continue-adjuvant-pembrolizumab")!;
    expect(evaluateCardAgainstFilters(capCard, report!.questions, { pathologicResponse: "rcb-ii" })).toBe("applies");
    expect(evaluateCardAgainstFilters(pcrCard, report!.questions, { pathologicResponse: "rcb-ii" })).toBe("ineligible");

    // 5. Graph selection wires Compiled Option Cards on right for decision, and claims -> card -> decision on drill-down
    const decSel = buildDecisionSelection(decisionRow, "tnbc-residual", [], report);
    expect(decSel.right.every(r => r.type === "card")).toBe(true);
    expect(decSel.right[0]?.key).toBe("card:tnbc-residual/tnbc-residual-adjuvant-decision/opt-tnbc-adjuvant-capecitabine");

    const cardSel = buildCardSelection(report!, capCard, []);
    expect(cardSel.label.type).toBe("card");
    expect(cardSel.left.some(l => l.relation === "For")).toBe(true);
    expect(cardSel.left.some(l => l.relation === "Against")).toBe(true);
    expect(cardSel.right[0]?.type).toBe("decision");

    // 6. Decision report overview renders up-front comparability verdict, comparator diagram, and option cards
    const reportHtml = renderToStaticMarkup(<DecisionReport report={report!} />);
    expect(reportHtml).toContain("What treatment after surgery for triple-negative breast cancer?");
    expect(reportHtml).toContain("What each study actually compared");
    expect(reportHtml).toContain("Adjuvant capecitabine");
    expect(reportHtml).toContain("For your next conversation");

    // 7. Single compiled card drill-down renders Back link without redundant option tab strip
    const drillHtml = renderToStaticMarkup(
      <DecisionReport report={report!} selectedOptionId="opt-tnbc-adjuvant-capecitabine" />,
    );
    expect(drillHtml).toContain("Back to decision report");
    expect(drillHtml).toContain("Adjuvant capecitabine");
    expect(drillHtml).toContain("Findings, caveats &amp; open questions");
    expect(drillHtml).not.toContain("Switch compiled card");
  });

  it("wires Evals tool traces to the bottom Graph UI trace dock and preserves trace params across navigation", () => {
    const runKey = "62ce620f3567e3d07125afbb2eacc8c33535afcb28687e1627e9902b11104db1";
    const initial = initialGraphTargetForCase("colon-duration");
    expect(initial).toEqual({
      sliceId: "colon-adjuvant",
      nodeKey: "decision:colon-adjuvant/colon-adjuvant-decision",
    });

    const href = graphTraceHref({
      runKey,
      caseId: "colon-duration",
      arm: "guided-graph",
      sliceId: initial.sliceId,
      nodeKey: initial.nodeKey,
    });
    expect(href).toBe(
      `/graph/colon-adjuvant?node=decision%3Acolon-adjuvant%2Fcolon-adjuvant-decision&run=${runKey}&case=colon-duration&arm=guided-graph`,
    );

    const parsedParams = new URLSearchParams(href.split("?")[1]);
    expect(parseGraphTraceParams(parsedParams)).toEqual({
      runKey,
      caseId: "colon-duration",
      arm: "guided-graph",
      step: undefined,
    });

    // Preserves run/case/arm/step when navigating between nodes in /graph
    const nextNodeUrl = atlasNodeHref("claim:colon-adjuvant/colon-duration-scot-whole-trial", parsedParams, {
      step: "5",
    });
    expect(nextNodeUrl).toContain(`run=${runKey}`);
    expect(nextNodeUrl).toContain("case=colon-duration");
    expect(nextNodeUrl).toContain("arm=guided-graph");
    expect(nextNodeUrl).toContain("step=5");

    const steps = [
      {
        index: 1,
        tool: "search_claims",
        readIds: [],
        target: { query: "SCOT colon adjuvant duration" },
        matches: [
          { id: "colon-duration-scot-whole-trial", kind: "effect", statement: "SCOT 3 vs 6 months non-inferiority" },
        ],
      },
      {
        index: 2,
        tool: "get_claim",
        readIds: ["41512219", "29611518"],
        target: { claimId: "colon-duration-scot-whole-trial" },
      },
      {
        index: 3,
        tool: "create_claim",
        readIds: [],
        draft: {
          id: "draft-colon-note",
          statement: "Reconcile CAPOX vs FOLFOX duration.",
          limitation: "Subgroup heterogeneity.",
          premises: ["colon-duration-scot-whole-trial"],
        },
      },
    ];

    expect(stepToAtlasNodeKey(steps[1]!, "colon-adjuvant")).toBe(
      "claim:colon-adjuvant/colon-duration-scot-whole-trial",
    );
    const traceIds = collectTraceRecordIds(steps);
    expect(isAtlasKeyInTrace("claim:colon-adjuvant/colon-duration-scot-whole-trial", traceIds)).toBe(true);
    expect(isAtlasKeyInTrace("entity:41512219", traceIds)).toBe(true);
    expect(isAtlasKeyInTrace("claim:colon-adjuvant/unrelated-claim", traceIds)).toBe(false);

    const dockHtml = renderToStaticMarkup(
      <EvalTraceDockBody
        trace={{ runKey, caseId: "colon-duration", arm: "guided-graph", step: 1 }}
        summary={{
          graphSkill: true,
          caseDetail: {
            id: "colon-duration",
            title: "Do three reports support stopping now?",
            category: "Evidence chart",
            question: "Q",
            arms: [
              {
                arm: "guided-graph",
                modelIds: [],
                isError: false,
                result: "Answer",
                grade: {
                  overallPass: true,
                  missingCaveats: [],
                  missingFigures: [],
                  traps: [],
                  missingReferences: [],
                  invalidCitations: [],
                },
                telemetry: {
                  toolCalls: 3,
                  toolNames: ["search_claims", "get_claim", "create_claim"],
                  toolSteps: steps,
                  readIds: ["41512219", "29611518"],
                },
              },
            ],
          },
        }}
        loading={false}
        failed={false}
        activeSliceId="colon-adjuvant"
        params={parsedParams}
        onNavigate={() => {}}
        onClose={() => {}}
      />,
    );

    expect(dockHtml).toContain("Eval trace");
    expect(dockHtml).toContain("Do three reports support stopping now?");
    expect(dockHtml).toContain("All tools");
    expect(dockHtml).toContain("Graph nodes");
    expect(dockHtml).toContain("Created drafts");
    expect(dockHtml).toContain("search claims");
    expect(dockHtml).toContain("get claim");
    expect(dockHtml).toContain("create claim");
    expect(dockHtml).toContain("colon-duration-scot-whole-trial");
    expect(dockHtml).toContain(`href="/evals/${runKey}?case=colon-duration&amp;arm=guided-graph&amp;view=Tools"`);
    expect(dockHtml).toContain('class="trace-dock-divider"');
    expect(dockHtml).toContain('role="separator"');
    expect(dockHtml).toContain('aria-orientation="horizontal"');
    expect(dockHtml).toContain('aria-label="Resize eval trace dock"');
    expect(dockHtml).toContain(`aria-valuemin="${TRACE_MIN_HEIGHT}"`);
    expect(dockHtml).toContain(`aria-valuenow="${TRACE_DEFAULT_HEIGHT}"`);
    expect(dockHtml).toContain('aria-label="Expand trace dock taller"');
  });

  it("clamps, resizes by pointer/keyboard, and persists EvalTraceDock height cleanly", () => {
    // 1. Dynamic upper bound up to 80% of canvas height while reserving space for graph above
    expect(maxTraceDockHeight(800)).toBe(640);
    expect(maxTraceDockHeight(960)).toBe(768);
    expect(maxTraceDockHeight(600)).toBe(440);
    expect(maxTraceDockHeight(220)).toBe(TRACE_MIN_HEIGHT);

    // 2. Clamping respects compact minimum and upper bound
    expect(clampTraceDockHeight(80, 800)).toBe(TRACE_MIN_HEIGHT);
    expect(clampTraceDockHeight(900, 800)).toBe(640);
    expect(clampTraceDockHeight(412.6, 800)).toBe(413);

    // 3. Drag upward (smaller clientY) increases height; downward decreases height
    expect(nextTraceDockHeightForDrag(252, 500, 300, 800)).toBe(452);
    expect(nextTraceDockHeightForDrag(252, 500, 700, 800)).toBe(TRACE_MIN_HEIGHT);
    expect(nextTraceDockHeightForDrag(252, 500, 10, 800)).toBe(640);

    // 4. Keyboard ArrowUp/ArrowDown resize with Shift acceleration
    expect(nextTraceDockHeightForKey(252, "ArrowUp", false, 800)).toBe(276);
    expect(nextTraceDockHeightForKey(252, "ArrowDown", false, 800)).toBe(228);
    expect(nextTraceDockHeightForKey(252, "ArrowUp", true, 800)).toBe(324);
    expect(nextTraceDockHeightForKey(170, "ArrowDown", false, 800)).toBe(TRACE_MIN_HEIGHT);
    expect(nextTraceDockHeightForKey(252, "Enter", false, 800)).toBeNull();

    // 5. localStorage persistence & reset via onco.atlas.traceHeight
    const map = new Map<string, string>();
    const storage = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => {
        map.set(k, v);
      },
      removeItem: (k: string) => {
        map.delete(k);
      },
    };
    expect(readStoredTraceHeight(storage)).toBeUndefined();
    writeStoredTraceHeight(488.4, storage);
    expect(map.get(TRACE_HEIGHT_STORAGE_KEY)).toBe("488");
    expect(readStoredTraceHeight(storage)).toBe(488);

    // Below-minimum or corrupt values are ignored
    map.set(TRACE_HEIGHT_STORAGE_KEY, "90");
    expect(readStoredTraceHeight(storage)).toBeUndefined();
    map.set(TRACE_HEIGHT_STORAGE_KEY, "not-a-number");
    expect(readStoredTraceHeight(storage)).toBeUndefined();

    // Reset clears the stored preference
    writeStoredTraceHeight(520, storage);
    expect(readStoredTraceHeight(storage)).toBe(520);
    writeStoredTraceHeight(undefined, storage);
    expect(map.has(TRACE_HEIGHT_STORAGE_KEY)).toBe(false);
    expect(readStoredTraceHeight(storage)).toBeUndefined();
  });

  it("builds the landing page entity grid, 5-stage pipeline table, and Capecitabine walkthrough", () => {
    const sampleStats: Stats = {
      commit: "536665c16",
      syncedAt: "2026-12-20T00:00:00Z",
      editionSeq: 37,
      editionManifestSha256: null,
      editionContentSha256: null,
      totalEntities: 27857,
      totalEdges: 402932,
      totalEvidenceRows: 213699,
      totalPaperResults: 90029,
      totalClaims: 37919,
      totalDefeaters: 37254,
      totalOpenDefeaters: 15986,
      totalBindings: 37593,
      totalCohorts: 9649,
      totalDecisionModels: 77,
      totalSlices: 72,
      totalConflicts: 3261,
      conflictPapers: 860,
      fullTextPapers: 2311,
      entityCounts: [
        { kind: "trial", count: 7285 },
        { kind: "paper", count: 5117 },
        { kind: "cancer", count: 476 },
        { kind: "drug", count: 1770 },
      ],
      evidenceCounts: [
        { kind: "paper-result", count: 90029 },
        { kind: "model-input", count: 930 },
        { kind: "consumer", count: 141 },
      ],
      slices: [
        {
          id: "tnbc-residual",
          title: "Residual TNBC",
          claims: 200,
          defeaters: 40,
          openDefeaters: 12,
          bindings: 120,
          cohorts: 30,
          decisions: 1,
          inputs: 14,
          consumers: 2,
        },
      ],
      claimFacets: {
        cancers: [{ value: "breast-cancer", label: "Breast cancer", count: 5000 }],
        subtypes: [{ value: "triple-negative", label: "Triple-negative", count: 2000 }],
        settings: [{ value: "adjuvant", label: "Adjuvant", count: 3000 }],
        stages: [{ value: "III", label: "Stage III", count: 1200 }],
        rcb: [],
        drugs: [{ value: "capecitabine", label: "Capecitabine", count: 400 }],
        targets: [{ value: "trop2", label: "TROP2", count: 300 }],
        payloads: [],
        endpoints: [{ value: "overall-survival", label: "Overall survival", count: 4200 }],
        claimKinds: [
          { value: "effect", label: "Effect", count: 6643 },
          { value: "safety", label: "Safety", count: 13682 },
          { value: "translation", label: "Translation", count: 87 },
        ],
      },
    };

    const grid = buildEntityGrid(sampleStats);
    expect(grid.map(g => g.kind)).toEqual(["cancer", "drug", "trial", "paper"]);
    expect(grid[0]).toMatchObject({ label: "Cancers", count: 476, href: "/entities/cancers" });

    const rows = buildPipelineRows(
      sampleStats,
      {
        queue: {
          total: 26581,
          fullTextReady: 2072,
          pdfStored: 1889,
          pendingFullText: 246,
          byStatus: { verified: 1154, extracted: 1978, pending: 23449 },
          byBucket: {},
          commit: "abc",
          updatedAt: 0,
        },
        ledger: { events: 50, kinds: {}, waves: [], lastAt: null },
        feedback: { open: 3, byStatus: {} },
      },
      [
        { id: "a11y", name: "Accessibility", family: "Operations", count: 62, testCount: 94 },
        { id: "agent-ablation", name: "Agent ablation", family: "Clinical", count: 40, testCount: 186 },
      ],
    );

    expect(rows.map(r => r.id)).toEqual(["ingestion", "evidence", "reasoning", "decisions", "evals"]);
    // Row 1 (Ingestion) focuses on papers & clinical trials, without extracted result counts or queue jargon
    expect(rows[0]!.metrics.some(m => m.label.includes("indexed papers"))).toBe(true);
    expect(rows[0]!.metrics.some(m => m.label.includes("clinical trials"))).toBe(true);
    expect(rows[0]!.metrics.some(m => m.label.includes("extracted results"))).toBe(false);
    expect(rows[0]!.links.map(l => l.href)).toContain("/entities/papers?full=1");
    expect(rows[0]!.links.map(l => l.href)).toContain("/entities/papers?paperType=rct");
    // Row 2 (Evidence) includes extracted results and schema facets without cohort/conflict jargon
    expect(rows[1]!.metrics[0]!.value).toBe("90,029");
    expect(rows[1]!.chips?.map(c => c.label)).toEqual([
      "cancers",
      "settings",
      "subtypes",
      "stages",
      "endpoints",
      "drugs",
      "targets",
    ]);
    // Row 3 (Reasoning) covers claims, open objections, and translation claims
    expect(rows[2]!.metrics[0]!.value).toBe("37,919");
    expect(rows[2]!.metrics[1]!.value).toBe("15,986");
    expect(rows[2]!.chips?.map(c => c.label)).toEqual(["Effect", "Safety", "Translation"]);
    // Row 4 (Decisions) and Row 5 (Evals: patient-chart cases + suites, no archived runs)
    expect(rows[3]!.metrics[0]!.value).toBe("77");
    expect(rows[4]!.metrics[0]!.value).toBe("186");
    expect(rows[4]!.metrics[1]!.value).toBe("2");

    const wtHtml = renderToStaticMarkup(<ClaimsWalkthrough />);
    expect(wtHtml).toContain("CREATE-X");
    expect(wtHtml).toContain("HR 0.52");
    expect(wtHtml).toContain("SYSUCC-001");
    expect(wtHtml).toContain("GEICAM/CIBOMA");
    expect(wtHtml).toContain("Lower hazard of death with capecitabine");
    expect(wtHtml).toContain("Prior immunotherapy");
    expect(wtHtml).toContain("Adjuvant capecitabine");
    expect(wtHtml).toContain("View record");
    expect(wtHtml).toContain("View graph");
    expect(wtHtml).toContain("/graph?node=claim%3Atnbc-residual%2Fcapecitabine-os-residual-tnbc-without-io");
    expect(TECHNICAL_WALKTHROUGH_URL).toBe("/docs");
  });

  it("parses /docs routes and renders the documentation index, architecture walkthrough, kernel, compiler, and subpages", () => {
    expect(parseEvidencePath("/docs")).toEqual({ view: "docs", sliceId: "", docSlug: "" });
    expect(parseEvidencePath("/docs/")).toEqual({ view: "docs", sliceId: "", docSlug: "" });
    expect(parseEvidencePath("/docs/architecture")).toEqual({
      view: "docs",
      sliceId: "",
      docSlug: "architecture",
    });
    expect(parseEvidencePath("/docs/argument-graph")).toEqual({
      view: "docs",
      sliceId: "",
      docSlug: "argument-graph",
    });
    expect(buildEvidencePath("docs")).toBe("/docs");
    expect(buildEvidencePath("docs", "kernel")).toBe("/docs/kernel");
    expect(docsHref()).toBe("/docs");
    expect(docsHref("compiler", "decision-compiler")).toBe("/docs/compiler#decision-compiler");

    const indexHtml = renderToStaticMarkup(<DocsPage slug="" />);
    expect(indexHtml).toContain("How OnCo is built.");
    expect(indexHtml).toContain("Claims engine docs");
    for (const page of DOCS_PAGES) {
      expect(indexHtml).toContain(page.title);
      expect(indexHtml).toContain(`href="/docs/${page.slug}"`);
    }
    expect(indexHtml).toContain('href="/claims"');
    expect(indexHtml).toContain('href="/decisions"');
    expect(indexHtml).toContain('href="/graph"');
    expect(indexHtml).toContain('href="/entities"');
    expect(indexHtml).toContain('href="/evals"');

    const archHtml = renderToStaticMarkup(<DocsPage slug="architecture" />);
    expect(archHtml).toContain("OnCo architecture");
    expect(archHtml).toContain("From a quote to a PaperResult");
    expect(archHtml).toContain("create-x-os-hr-tnbc");
    expect(archHtml).toContain("ratio-holds-after-io");
    expect(archHtml).toContain("dmmmdmdmmmmm");
    expect(archHtml).toContain("/claims?claim=tnbc-residual%2Fcapecitabine-os-residual-tnbc-without-io");
    expect(archHtml).toContain("/decisions/tnbc-residual");
    expect(archHtml).toContain('href="#the-five-parts"');

    const kernelHtml = renderToStaticMarkup(<DocsPage slug="kernel" />);
    expect(kernelHtml).toContain("The reasoning kernel");
    expect(kernelHtml).toContain("Reasoning kernel modules");
    expect(kernelHtml).toContain("26,879");
    expect(kernelHtml).toContain("/docs-diagrams/kernel-1.svg");

    const compilerHtml = renderToStaticMarkup(<DocsPage slug="compiler" />);
    expect(compilerHtml).toContain("The decision compiler");
    expect(compilerHtml).toContain("siii-pacific");
    expect(compilerHtml).toContain("runProgram → undetermined");
    expect(compilerHtml).toContain("/docs-diagrams/compiler-1.svg");

    const evalsHtml = renderToStaticMarkup(<DocsPage slug="evals" />);
    expect(evalsHtml).toContain("Evaluation registry");
    expect(evalsHtml).toContain('href="/evals"');
    expect(evalsHtml).toContain("/docs-diagrams/evals-1.svg");
    expect(evalsHtml).not.toContain("/claims/docs/");

    const ingestionHtml = renderToStaticMarkup(<DocsPage slug="ingestion" />);
    expect(ingestionHtml).toContain('id="raw-sources-to-structured-data"');
    expect(ingestionHtml).toContain('id="what-is-stored-for-reuse"');
    expect(ingestionHtml).toContain("audit.ts --work DIR");
    expect(ingestionHtml).toContain("ONCO_BACKFILL_ARCHIVE");
    expect(ingestionHtml).toContain("provenance.jsonl");
    expect(ingestionHtml).toContain("/docs/schema");

    // Legacy /docs/backfill resolves to /docs/ingestion
    const backfillHtml = renderToStaticMarkup(<DocsPage slug="backfill" />);
    expect(backfillHtml).toContain('id="raw-sources-to-structured-data"');
    expect(backfillHtml).toContain("audit.ts --work DIR");

    // Multi-segment docs routes for the Skills folder and Schema page
    expect(parseEvidencePath("/docs/schema")).toEqual({
      view: "docs",
      sliceId: "",
      docSlug: "schema",
    });
    expect(parseEvidencePath("/docs/skills/mcp")).toEqual({
      view: "docs",
      sliceId: "",
      docSlug: "skills/mcp",
    });
    expect(buildEvidencePath("docs", "skills/mcp")).toBe("/docs/skills/mcp");
    expect(docsHref("skills/use-onco-graph", "connect")).toBe("/docs/skills/use-onco-graph#connect");

    const schemaHtml = renderToStaticMarkup(<DocsPage slug="schema" />);
    expect(schemaHtml).toContain("OnCo data schema");
    expect(schemaHtml).toContain("Record (Entity)");
    expect(schemaHtml).toContain("PaperResult");
    expect(schemaHtml).toContain("ResultBinding");
    expect(schemaHtml).toContain("EvidenceLine");
    expect(schemaHtml).toContain("DecisionModel");
    expect(schemaHtml).toContain("convex-edition.lock.json");
    expect(schemaHtml).toContain('class="jh-key"');
    expect(schemaHtml).toContain('class="jh-num"');
    expect(schemaHtml).toContain("/docs/schema/entities");
    expect(schemaHtml).toContain("/docs/schema/populations");
    expect(schemaHtml).toContain("/docs/schema/results-and-endpoints");
    expect(schemaHtml).toContain("/docs/schema/claims-and-reasoning");

    const schemaEntitiesHtml = renderToStaticMarkup(
      <DocsPage
        slug="schema/entities"
        schemaCatalog={{
          generatedAt: "2026-12-22T00:00:00.000Z",
          usage: {
            kinds: { drug: 1234 },
            statuses: { approved: 567 },
            paperResultKinds: {},
            groupBases: {},
            timeOrigins: {},
            endpoints: {},
            claimKinds: {},
            inferences: {},
            transferKinds: {},
            defeaterKinds: {},
            defeaterStatuses: {},
            situationDimensions: {},
          },
          totals: {
            entities: 28000,
            paperResults: 90000,
            claims: 39000,
            bindings: 37000,
            cohorts: 9700,
            defeaters: 38000,
            decisionModels: 77,
          },
        }}
      />,
    );
    expect(schemaEntitiesHtml).toContain("Records and entities");
    expect(schemaEntitiesHtml).toContain("Entity kinds (KINDS)");
    expect(schemaEntitiesHtml).toContain("1,234");

    const schemaPopulationsHtml = renderToStaticMarkup(<DocsPage slug="schema/populations" />);
    expect(schemaPopulationsHtml).toContain("Populations, cohorts and subgroups");
    expect(schemaPopulationsHtml).toContain("Situation dimensions");
    expect(schemaPopulationsHtml).toContain("receptorStatus");
    expect(schemaPopulationsHtml).toContain("CNS_ENVELOPES");

    const schemaResultsHtml = renderToStaticMarkup(<DocsPage slug="schema/results-and-endpoints" />);
    expect(schemaResultsHtml).toContain("Paper results and endpoints");
    expect(schemaResultsHtml).toContain("relative-effect");
    expect(schemaResultsHtml).toContain("overall-survival");

    const schemaReasoningHtml = renderToStaticMarkup(<DocsPage slug="schema/claims-and-reasoning" />);
    expect(schemaReasoningHtml).toContain("Claims, assumptions and decisions");
    expect(schemaReasoningHtml).toContain("effect-homogeneity");
    expect(schemaReasoningHtml).toContain("randomized-comparison");

    const skillsHtml = renderToStaticMarkup(<DocsPage slug="skills" />);
    expect(skillsHtml).toContain("Skills: using OnCo");
    expect(skillsHtml).toContain("/docs/skills/use-onco-graph");
    expect(skillsHtml).toContain("/docs/skills/mcp");
    expect(skillsHtml).toContain("/docs/skills/ingest-paper");
    expect(skillsHtml).toContain("/docs/skills/eval-report");

    // Legacy /docs/skill resolves to skills/use-onco-graph
    const legacySkillHtml = renderToStaticMarkup(<DocsPage slug="skill" />);
    expect(legacySkillHtml).toContain("Trace the evidence behind a decision with OnCo");
    expect(legacySkillHtml).toContain("https://onco.jlast.io/mcp");

    const mcpHtml = renderToStaticMarkup(<DocsPage slug="skills/mcp" />);
    expect(mcpHtml).toContain("Connect with the public MCP API");
    expect(mcpHtml).toContain("claude mcp add --transport http onco https://onco.jlast.io/mcp");
    expect(mcpHtml).toContain("search_claims");
    expect(mcpHtml).toContain("get_paper_results");

    const ingestSkillHtml = renderToStaticMarkup(<DocsPage slug="skills/ingest-paper" />);
    expect(ingestSkillHtml).toContain("Ingest an oncology paper");
    expect(ingestSkillHtml).toContain("fulltext-digest.ts");

    const evalSkillHtml = renderToStaticMarkup(<DocsPage slug="skills/eval-report" />);
    expect(evalSkillHtml).toContain("Publish an evaluation report");
    expect(evalSkillHtml).toContain("evalReportsData.ts");

    // No visible v1/v2/v3/v4 version labels on new or updated pages
    for (const rendered of [
      schemaHtml,
      skillsHtml,
      legacySkillHtml,
      mcpHtml,
      ingestSkillHtml,
      evalSkillHtml,
      backfillHtml,
      evalsHtml,
      compilerHtml,
      archHtml,
    ]) {
      const visibleText = rendered
        .replace(/<(code|pre)\b[^>]*>[\s\S]*?<\/\1>/g, " ") // file names and commands keep their real names
        .replace(/<[^>]+>/g, " ");
      expect(visibleText).not.toMatch(/\b[vV][1-4]\b/);
    }

    const missingHtml = renderToStaticMarkup(<DocsPage slug="does-not-exist" />);
    expect(missingHtml).toContain("Documentation page not found");
  });
});

describe("Schema constant catalogues", () => {
  const repo = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
  const parse = (file: string) =>
    ts.createSourceFile(file, readFileSync(resolve(repo, file), "utf8"), ts.ScriptTarget.Latest, true);
  function nodes(root: ts.Node): ts.Node[] {
    const out: ts.Node[] = [root];
    ts.forEachChild(root, child => void out.push(...nodes(child)));
    return out;
  }
  function declared(file: ts.SourceFile, name: string): ts.Node {
    for (const node of nodes(file)) {
      if (ts.isVariableDeclaration(node) && node.name.getText(file) === name) return node.initializer!;
      if (ts.isTypeAliasDeclaration(node) && node.name.text === name) return node.type;
    }
    throw new Error(name + " not found in " + file.fileName);
  }
  const strings = (node: ts.Node) => nodes(node).filter(ts.isStringLiteral).map(n => n.text);
  const property = (root: ts.Node, name: string) =>
    nodes(root).filter(ts.isPropertyAssignment).filter(p => p.name.getText() === name).map(p => p.initializer);

  const kinds = parse("src/lib/kinds.ts");
  const paper = parse("src/lib/paper-result.ts");
  const argument = parse("src/lib/reasoning/argument-schema.ts");
  const tool = parse("src/lib/decision-tool-core.ts");
  const inferences = parse("src/lib/reasoning/inferences.ts");
  const named = (file: ts.SourceFile, name: string) => strings(declared(file, name));

  it("lists exactly the values in the sources", () => {
    const defeater = declared(argument, "DefeaterSchema");
    const special: Record<string, () => string[]> = {
      "analysis-roles": () => named(paper, "analysis"),
      "analysis-sets": () => named(paper, "analysisSet"),
      "subgroup-formed-at": () => strings(property(paper, "formedAt")[0]!),
      "paper-result-kinds": () => property(declared(paper, "PaperResultSchema"), "kind").flatMap(strings),
      "inferences": () => named(inferences, "INFERENCES"),
      "defeater-kinds": () => strings(property(defeater, "kind")[0]!),
      "defeater-statuses": () => strings(property(defeater, "status")[0]!),
      "tool-tones": () => named(tool, "ToolTone"),
      "tool-actions": () => named(tool, "ToolAction"),
    };
    const files: Record<string, ts.SourceFile> = {
      "src/lib/kinds.ts": kinds,
      "src/lib/paper-result.ts": paper,
      "src/lib/reasoning/argument-schema.ts": argument,
    };
    for (const group of [...ENTITY_ENUMS, ...POPULATION_ENUMS, ...RESULT_ENUMS, ...REASONING_ENUMS]) {
      const constant = group.title.match(/\(([A-Z_]+)\)/)?.[1];
      const source = special[group.id]?.() ?? named(files[group.source]!, constant!);
      expect(group.values, group.id).toEqual(source);
    }
  });

  it("lists every Situation dimension and canonical endpoint", () => {
    const folder = "src/lib/reasoning/situation/";
    const names = named(parse(folder + "dimensions.ts"), "DIMENSION_NAMES");
    const values = new Map<string, string[]>();
    for (const module of ["core", "breast", "thoracic", "gi", "gu", "gynae", "heme", "skin", "cns", "head-neck", "endocrine", "sarcoma", "other"]) {
      for (const node of nodes(parse(folder + module + ".ts"))) {
        if (!ts.isPropertyAssignment(node) || !ts.isObjectLiteralExpression(node.initializer)) continue;
        const list = node.initializer.properties.filter(ts.isPropertyAssignment).find(p => p.name.getText() === "values");
        if (list) values.set(node.name.getText(), strings(list.initializer));
      }
    }
    expect(SITUATION_DIMENSIONS.map(d => d.name)).toEqual(names);
    for (const d of SITUATION_DIMENSIONS) expect(d.values, d.name).toEqual(values.get(d.name));

    expect(Object.values(ENDPOINTS_BY_FAMILY).flat().sort()).toEqual(named(argument, "ENDPOINTS").sort());
    const family = new Map(
      nodes(declared(argument, "ENDPOINT_FAMILY"))
        .filter(ts.isPropertyAssignment)
        .map(p => [p.name.getText().replace(/"/g, ""), strings(p.initializer)[0]]),
    );
    for (const [name, endpoints] of Object.entries(ENDPOINTS_BY_FAMILY))
      for (const endpoint of endpoints) expect(family.get(endpoint), endpoint).toBe(name);
  });
});

describe("claims directory layout", () => {
  it("puts every claim filter in the sidebar pane, with search, sort and chips heading the list pane", () => {
    const state = claimsState(new URLSearchParams("focus=safety&drug=osimertinib&stage=III"));
    const html = renderToStaticMarkup(
      <AppPanes
        sidebarLabel="Claim filters"
        listLabel="Claims list"
        detailLabel="Selected claim"
        hasDetail={false}
        sidebar={<ClaimsSidebar totalClaims={1200} state={state} onUpdate={() => {}} />}
        mobileNav={<ClaimsMobileNav totalClaims={1200} state={state} onUpdate={() => {}} />}
        list={
          <ClaimsListHead
            state={state}
            totalMatched={80}
            shownCount={40}
            loading={false}
            truncated={false}
            onUpdate={() => {}}
          />
        }
        detail={<p>detail</p>}
      />,
    );
    const sidebar = html.slice(html.indexOf("<aside"), html.indexOf("</aside>"));
    for (const name of ["cancer", "setting", "claim kind", "drug", "target", "endpoint", "subtype"]) {
      expect(sidebar).toContain(`aria-label="Filter by ${name}"`);
    }
    expect(sidebar).toContain('aria-pressed="true">Safety');
    const list = html.slice(html.indexOf('aria-label="Claims list"'), html.indexOf('aria-label="Selected claim"'));
    expect(list).toContain('type="search"');
    expect(list).toContain('aria-label="Sort claims"');
    expect(list).toContain("Stage · III");
    expect(list).toContain("1–40 of 80");
    expect(list).toContain('aria-controls="claims-mobile-filters"');
    expect(html.match(/role="separator"/g)).toHaveLength(2);
  });

  it("clamps stored pane widths and falls back to defaults", () => {
    expect(readStoredWidths(null)).toEqual(PANE_DEFAULTS);
    expect(readStoredWidths("not json")).toEqual(PANE_DEFAULTS);
    expect(readStoredWidths('{"sidebar":20,"list":9000}')).toEqual({ sidebar: 180, list: 640 });
    expect(readStoredWidths('{"list":420}')).toEqual({ sidebar: PANE_DEFAULTS.sidebar, list: 420 });
    expect(clampPane("list", 300.4)).toBe(300);
  });
});

describe("claims filter typeahead", () => {
  const cancers = [
    { value: "nsclc", label: "Non-small-cell lung cancer", count: 3 },
    { value: "sclc", label: "Small-cell lung cancer", count: 2 },
    { value: "waldenstrom", label: "Waldenström macroglobulinaemia", count: 1 },
  ];
  it("matches words in the label or slug, ignores accents and puts prefix hits first", () => {
    const values = (q: string) => matchOptions(cancers, q).map(o => o.value);
    expect(values("")).toEqual(["nsclc", "sclc", "waldenstrom"]);
    expect(values("small-cell lung")).toEqual(["sclc", "nsclc"]);
    expect(values("nsclc")).toEqual(["nsclc"]);
    expect(values("waldenstrom")).toEqual(["waldenstrom"]);
    expect(values("melanoma")).toEqual([]);
  });
  it("shows the chosen option on the closed trigger", () => {
    const html = renderToStaticMarkup(
      <Combobox
        ariaLabel="Filter by cancer"
        allLabel="All cancers"
        value="sclc"
        menu={buildFacetMenu("cancer", cancers)}
        onChange={() => {}}
      />,
    );
    expect(html).toContain('role="combobox"');
    expect(html).toContain("Small-cell lung cancer (2)");
  });
});

describe("claims infinite list", () => {
  const list = (url: string, more: { canLoadMore: boolean; isLoadingMore: boolean }) =>
    renderToStaticMarkup(
      <LedgerList
        items={[makeClaim()]}
        loading={false}
        totalMatched={500}
        more={{ ...more, loadMore: () => {}, sentinelRef: () => {} }}
        state={parseEvidenceParams(new URLSearchParams(url))}
        onUpdate={() => {}}
      />,
    );

  it("ends in a load-more foot instead of pages", () => {
    const html = list("", { canLoadMore: true, isLoadingMore: false });
    expect(html).toContain("Load more claims");
    expect(html).toContain("1 of 500 loaded");
    expect(html).not.toContain("Next");
    expect(html).not.toContain("Starting at claim");
    expect(list("", { canLoadMore: true, isLoadingMore: true })).toContain("Loading more claims");
    expect(list("", { canLoadMore: false, isLoadingMore: false })).toContain("End of the list · 500 claims");
  });

  it("starts an old ?offset= link partway down and offers the top", () => {
    const html = list("offset=80", { canLoadMore: true, isLoadingMore: false });
    expect(html).toContain("Starting at claim 81.");
    expect(html).toContain("Show from the first claim");
  });
});

describe("claims filter menus", () => {
  const option = (value: string, label: string, count: number) => ({ value, label, count });
  const groups = (menu: ReturnType<typeof buildFacetMenu>) => menu.entries.filter(isGroup);

  it("groups cancers by organ system and steps subtypes under their parent without adding counts up", () => {
    const menu = buildFacetMenu("cancer", [
      option("nsclc", "Non-small-cell lung cancer", 3608),
      option("lung-cancer", "Lung cancer (all types)", 17),
      option("basket-trial", "Basket trial", 5),
      option("not-a-record", "Added later", 1),
    ]);
    const [lung, other] = groups(menu);
    expect(lung!.label).toBe("Lung");
    expect(lung!.items.map(i => [i.value, i.label, i.depth, i.count])).toEqual([
      ["lung-cancer", "Lung cancer", 0, 17],
      ["nsclc", "Non-small-cell lung cancer", 1, 3608],
    ]);
    expect(lung!.items[0]!.hint).toBe("Subtypes counted separately");
    expect(other!.label).toBe("Other");
    expect(other!.items.map(i => i.value)).toEqual(["basket-trial", "not-a-record"]);
    expect(menu.options.find(o => o.value === "nsclc")!.context).toBe("Lung · Lung cancer");
  });

  it("files a setting under each broader one it counts towards and leaves the rest at the top", () => {
    const menu = buildFacetMenu("setting", [
      option("metastatic", "Metastatic (all)", 10),
      option("metastatic-first-line", "Metastatic · First-line", 5),
      option("neoadjuvant", "Neoadjuvant", 2),
    ]);
    const byId = Object.fromEntries(groups(menu).map(g => [g.id, g.items.map(i => i.value)]));
    expect(byId).toEqual({
      metastatic: ["metastatic", "metastatic-first-line"],
      "first-line": ["metastatic-first-line"],
    });
    expect(menu.entries.filter(e => !isGroup(e)).map(e => (e as { value: string }).value)).toEqual(["neoadjuvant"]);
  });

  it("keeps a facet with no stated hierarchy flat and searches past a hundred matches", () => {
    expect(groups(buildFacetMenu("claimKind", [option("safety", "Safety", 2)]))).toEqual([]);
    const many = Array.from({ length: 250 }, (_, i) => option(`drug-${i}`, `Drug ${i}`, 1));
    expect(matchOptions(buildFacetMenu("drug", many).options, "drug")).toHaveLength(250);
  });

  it("treats a diagonal into the submenu as aiming, and a move down the list as not", () => {
    const edge = { x: 300, top: 0, bottom: 300 };
    expect(aimingAt({ x: 100, y: 100 }, { x: 130, y: 130 }, edge)).toBe(true);
    expect(aimingAt({ x: 100, y: 100 }, { x: 100, y: 130 }, edge)).toBe(false);
    expect(aimingAt({ x: 100, y: 100 }, { x: 80, y: 100 }, edge)).toBe(false);
    expect(aimingAt({ x: 100, y: 100 }, { x: 105, y: 160 }, edge)).toBe(false);
    // A submenu that opened to the left.
    expect(aimingAt({ x: 400, y: 100 }, { x: 370, y: 130 }, edge)).toBe(true);
  });
});
