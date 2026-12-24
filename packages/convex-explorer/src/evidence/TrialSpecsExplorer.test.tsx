import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { api } from "../api";
import type { HeldPaperIndexPayload, TrialSpecIndexPayload } from "./trialSpecsModel";

const mockUseQuery = vi.fn();
vi.mock("convex/react", () => ({
  useQuery: (...args: unknown[]) => mockUseQuery(...args),
}));

import { EntitiesDirectory, entityDirectoryQueryArgs } from "./EntitiesDirectory";
import { countActiveEntityFilters, parseEntitiesParams } from "./entityModel";
import { TrialSpecsExplorer, buildTrialSpecChips } from "./TrialSpecsExplorer";
import { parseTrialSpecsParams } from "./trialSpecsModel";

const FIXTURE_INDEX: TrialSpecIndexPayload = {
  version: 1,
  generatedAt: "2026-12-23",
  totalTrialsInCorpus: 7287,
  releasableCount: 2,
  noSpecCount: 135,
  unlandableCount: 39,
  cancerLabels: { nsclc: "Non-small-cell lung cancer" },
  entries: [
    {
      id: "impower110",
      nct: "NCT02409342",
      label: "IMpower110",
      name: "A Study of Atezolizumab in PD-L1-Selected NSCLC",
      cancers: ["nsclc"],
      phase: "3",
      status: "completed",
      ak: "randomized-protocol",
      gs: "trial-eligibility",
      w: "wave01",
      amin: 18,
      ecog: 1,
      crcl: 45,
      cv: 12,
      mv: 4,
      hv: 1,
      hg: 1,
      gatePath: "biomarkerGates[0]",
      gateClaims: 3,
    },
    {
      id: "trial-nospec-1",
      nct: "NCT08888888",
      pmid: "12345678",
      label: "NOSPEC-1",
      name: "Trial without an audited spec",
      cancers: ["nsclc"],
      ak: "",
      gs: "",
      w: "wave05",
      ss: "no-spec",
      cv: 0,
      mv: 0,
    },
    {
      id: "trial-withheld-cns",
      nct: "NCT09999999",
      label: "CNS-PASSAGE-1",
      name: "Trial with conditional CNS passage",
      cancers: ["nsclc"],
      phase: "2",
      status: "recruiting",
      ak: "single-arm-protocol",
      gs: "trial-eligibility",
      w: "wave05",
      amin: 18,
      pt: ["cns"],
      wh: ["cns", "ecog"],
      cv: 5,
      mv: 2,
    },
  ],
};

describe("TrialSpecsExplorer", () => {
  beforeEach(() => {
    mockUseQuery.mockReset();
  });

  it("renders the non-advice disclaimer, model-check disclosure, withheld badge, and makes 0 Convex queries on list browse", () => {
    mockUseQuery.mockReturnValue(undefined);
    const html = renderToStaticMarkup(
      <TrialSpecsExplorer
        params={new URLSearchParams("ecog=1")}
        onNavigate={() => {}}
        initialIndex={FIXTURE_INDEX}
      />,
    );
    expect(mockUseQuery).not.toHaveBeenCalled();
    expect(html).toContain("not eligibility advice");
    expect(html).toContain("Checked by a second model, not by a clinician.");
    expect(html).toContain("IMpower110");
    expect(html).toContain("CNS-PASSAGE-1");
    expect(html).toContain("Withheld (ECOG) — check registry");
    expect(html).toContain("Not stated");
  });

  it("degrades gracefully in the inspector when getTrialSpec returns null", () => {
    mockUseQuery.mockReturnValue(null);
    const html = renderToStaticMarkup(
      <TrialSpecsExplorer
        trialId="trial-withheld-cns"
        params={new URLSearchParams()}
        onNavigate={() => {}}
        initialIndex={FIXTURE_INDEX}
      />,
    );
    expect(html).toContain("Full spec not yet synced");
    expect(html).toContain("Checked by a second model, not by a clinician.");
    expect(html).toContain("NCT09999999");
    expect(html).toContain("Not stated");
  });

  it("renders full quoted TrialSpecSection when getTrialSpec returns a spec", () => {
    mockUseQuery.mockReturnValue({
      specId: "spec-impower110",
      trialId: "impower110",
      nctId: "NCT02409342",
      studyLabel: "IMpower110",
      authorityKind: "randomized-protocol",
      gateStrength: "trial-eligibility",
      wave: "wave01",
      codeValueCount: 1,
      modelValueCount: 0,
      heldValueCount: 0,
      rejectedValueCount: 0,
      hasGate: false,
      sha256: "abc",
      spec: { fitness: { ageMin: 18 } },
      values: [
        {
          path: "fitness.ageMin",
          value: 18,
          fillMethod: "code-copied",
          quote: "Minimum Age: 18 Years",
          sourceLabel: "ClinicalTrials.gov NCT02409342",
          sourceUrl: "https://clinicaltrials.gov/study/NCT02409342",
          grade: "OK",
        },
      ],
      gaps: [],
    });
    const html = renderToStaticMarkup(
      <TrialSpecsExplorer
        trialId="impower110"
        params={new URLSearchParams()}
        onNavigate={() => {}}
        initialIndex={FIXTURE_INDEX}
      />,
    );
    expect(html).toContain("Minimum Age: 18 Years");
    expect(html).toContain("Audited");
    expect(html).toContain("Feedback");
    expect(html).toContain("Decision gate");
    expect(html).toContain("Biomarker requirement");
    expect(html).toContain("Checked by a second model, not by a clinician.");
  });

  it("renders held paper-quoted preview values with human-readable labels, unverified null handling, disclaimer, and feedback link", () => {
    mockUseQuery.mockReturnValue(null);
    const heldPaper: HeldPaperIndexPayload = {
      version: 1,
      generatedAt: "2026-12-23",
      totalValues: 2,
      excludedP1Count: 0,
      excludedUngradedCount: 0,
      trialCount: 1,
      byTrial: {
        impower110: [
          {
            path: "enrolled.medianAge",
            value: 64,
            quote: "The median age was 64 years",
            pmid: "32997907",
            sourceLabel: "PMID 32997907",
            sourceUrl: "https://pubmed.ncbi.nlm.nih.gov/32997907/",
            grade: "OK",
            tier: "held-paper-preview",
          },
          {
            path: "unverified.hepatic",
            value: null,
            quote: "Adequate hepatic function required per protocol",
            pmid: "32997907",
            sourceLabel: "PMID 32997907",
            sourceUrl: "https://pubmed.ncbi.nlm.nih.gov/32997907/",
            grade: "OK",
            tier: "held-paper-preview",
          },
        ],
      },
    };
    const html = renderToStaticMarkup(
      <TrialSpecsExplorer
        trialId="impower110"
        params={new URLSearchParams()}
        onNavigate={() => {}}
        initialIndex={FIXTURE_INDEX}
        initialHeldPaper={heldPaper}
      />,
    );
    expect(html).toContain("Failed audit bar (2.87% P1) — research preview");
    expect(html).toContain("Enrolled median age");
    expect(html).toContain("The median age was 64 years");
    expect(html).toContain("Unverified hepatic limit");
    expect(html).toContain("Limit stated in paper (see quote)");
    expect(html).toContain("PMID 32997907");
    expect(html).toContain("Feedback");
  });

  it("renders No audited spec disclaimer, source links, and skips Convex query for trials without a spec", () => {
    mockUseQuery.mockReturnValue(undefined);
    const html = renderToStaticMarkup(
      <TrialSpecsExplorer
        trialId="trial-nospec-1"
        params={new URLSearchParams()}
        onNavigate={() => {}}
        initialIndex={FIXTURE_INDEX}
      />,
    );
    expect(mockUseQuery).toHaveBeenCalledWith(api.getTrialSpec, "skip");
    expect(html).toContain("No audited spec available");
    expect(html).toContain("NCT08888888");
    expect(html).toContain("PMID 12345678");
    expect(html).toContain("Feedback");
  });
});

describe("Trials inside Entities (unified Filters tab over one list)", () => {
  it("renders ONE unified Filters tab with core + eligibility filters, no TrialViewSwitch, and 0 Convex browse reads on /trials", () => {
    mockUseQuery.mockReset();
    const html = renderToStaticMarkup(
      <TrialSpecsExplorer params={new URLSearchParams()} initialIndex={FIXTURE_INDEX} onNavigate={() => {}} />,
    );
    expect(html).toContain('aria-label="Browse by entity kind"');
    expect(html).not.toContain('aria-label="Trial views"');
    expect(html).not.toContain("Open Protocol specs");
    expect(html).toContain('role="tablist"');
    expect(html).toContain('id="ent-tab-filters"');
    expect(html).toContain('id="ent-tab-types"');
    // Core trial filters + Eligibility limits section inside the same Filters tab
    expect(html).toContain("Trials filters");
    expect(html).toContain("Phase");
    expect(html).toContain("Outcome or status");
    expect(html).toContain("Has results");
    expect(html).toContain("Full text");
    expect(html).toContain("Conflicts");
    expect(html).toContain('data-testid="eligibility-limits-section"');
    expect(html).toContain("Eligibility limits");
    expect(html).toContain("Age (years)");
    expect(html).toContain("ECOG status");
    expect(html).toContain("Kidney CrCl");
    expect(html).toContain("Heart LVEF");
    expect(html).toContain("Brain / CNS metastases");
    expect(mockUseQuery).not.toHaveBeenCalled();
  });

  it("supports URL-backed sidebar=types and active filter count badge without Convex queries", () => {
    mockUseQuery.mockReset();
    const filtersHtml = renderToStaticMarkup(
      <TrialSpecsExplorer
        params={new URLSearchParams("ecog=1&cancer=nsclc")}
        initialIndex={FIXTURE_INDEX}
        onNavigate={() => {}}
      />,
    );
    expect(filtersHtml).toContain('id="ent-tab-filters" type="button" role="tab" aria-selected="true"');
    expect(filtersHtml).toContain('aria-label="2 active">2</span>');
    expect(filtersHtml).toContain('id="ent-panel-types" role="tabpanel" aria-labelledby="ent-tab-types" class="ent-sidebar-panel" hidden=""');

    const typesHtml = renderToStaticMarkup(
      <TrialSpecsExplorer
        params={new URLSearchParams("ecog=1&sidebar=types")}
        initialIndex={FIXTURE_INDEX}
        onNavigate={() => {}}
      />,
    );
    expect(typesHtml).toContain('id="ent-tab-types" type="button" role="tab" aria-selected="true"');
    expect(typesHtml).toContain('id="ent-panel-filters" role="tabpanel" aria-labelledby="ent-tab-filters" class="ent-sidebar-panel" hidden=""');
    expect(mockUseQuery).not.toHaveBeenCalled();
  });

  it("shows a helpful empty state with the query and reset button when search has no matches", () => {
    mockUseQuery.mockReset();
    const html = renderToStaticMarkup(
      <TrialSpecsExplorer
        params={new URLSearchParams("q=NONEXISTENT-999")}
        initialIndex={FIXTURE_INDEX}
        onNavigate={() => {}}
      />,
    );
    expect(html).toContain("NONEXISTENT-999");
    expect(html).toContain("Clear all filters");
    expect(mockUseQuery).not.toHaveBeenCalled();
  });

  it("unifies /entities/trials with Eligibility limits in the same Filters tab and skips Convex browse reads when eligibility filters are active", () => {
    mockUseQuery.mockReset();
    mockUseQuery.mockReturnValue(undefined);

    const params = new URLSearchParams("phase=3&ecog=1&unstated=1");
    const state = parseEntitiesParams(params);
    expect(countActiveEntityFilters(state, "trial")).toBe(2);

    const queryArgs = entityDirectoryQueryArgs("trial", state);
    expect(queryArgs.trialSpecMode).toBe(true);
    expect(queryArgs.listArgs).toBe("skip");

    const html = renderToStaticMarkup(
      <EntitiesDirectory
        stats={null}
        activeKind="trial"
        state={state}
        onNavigate={() => {}}
        initialTrialSpecsIndex={FIXTURE_INDEX}
      />,
    );

    // Every Convex useQuery call on /entities/trials with eligibility filter active must pass "skip"
    for (const call of mockUseQuery.mock.calls) {
      expect(call[1]).toBe("skip");
    }

    // Unified UI: no split switcher, no link card, safety disclaimer + trust labels + unified row link
    expect(html).not.toContain('aria-label="Trial views"');
    expect(html).not.toContain("Open Protocol specs");
    expect(html).toContain('data-testid="eligibility-limits-section"');
    expect(html).toContain('data-testid="trial-specs-disclaimer"');
    expect(html).toContain("not eligibility advice");
    expect(html).toContain("Checked by a second model, not by a clinician.");
    expect(html).toContain("IMpower110");
    expect(html).toContain("Decision gate");
    expect(html).toContain("+1 held paper preview");
    expect(html).toContain('href="/entities/trials/impower110?phase=3&amp;ecog=1&amp;unstated=1"');
  });

  it("shows a removable 'Including \"Not stated\"' chip when unstated=1 is active and omits it by default", () => {
    const onUpdate = vi.fn();
    const defaultChips = buildTrialSpecChips(parseTrialSpecsParams(new URLSearchParams()), {}, onUpdate);
    expect(defaultChips.find(c => c.key === "unstated")).toBeUndefined();

    const activeChips = buildTrialSpecChips(parseTrialSpecsParams(new URLSearchParams("unstated=1")), {}, onUpdate);
    const chip = activeChips.find(c => c.key === "unstated");
    expect(chip).toBeDefined();
    expect(chip?.text).toBe('Including "Not stated"');
    chip?.onClear();
    expect(onUpdate).toHaveBeenCalledWith({ unstated: undefined });
  });
});
