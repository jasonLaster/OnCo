import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import type { EntityDetail, ResultFacets } from "../api";
import { EntityDossierContent } from "./EntityDossier";
import { endpointFacet, interactionGapChip, protocolSummariesOf, subgroupFacet, subgroupTimingFacet, timeOriginFacet } from "./model";
import { formatSpecValue, ProtocolSummarySection, ResultFacetStrip, TrialSpecSection } from "./V3Facets";

const noop = () => {};

describe("endpoint provenance", () => {
  it("separates decisions (reviewed, label) from proposals (rule, suggested)", () => {
    const of = (from: NonNullable<ResultFacets["endpointCodeFrom"]>) =>
      endpointFacet({ endpointCode: "pfs", endpointFamily: "event", endpointCodeFrom: from })!;
    expect(of("review").from).toMatchObject({ text: "Reviewed", tone: "decided" });
    expect(of("label").from).toMatchObject({ text: "From label", tone: "decided" });
    expect(of("rule").from).toMatchObject({ text: "Label rule", tone: "proposed" });
    expect(of("suggested").from).toMatchObject({ text: "Suggested", tone: "proposed" });
    expect(of("review")).toMatchObject({ code: "pfs", family: "Event" });
    // A code with no source, or a source with no code, shows nothing rather than a guess.
    expect(endpointFacet({ endpointCode: "pfs" })).toBeNull();
    expect(endpointFacet({ endpointCodeFrom: "review" })).toBeNull();
    expect(endpointFacet(undefined)).toBeNull();
  });
});

describe("interaction-test gaps", () => {
  it("says what the gap says: a confirmed absence is not the same as evidence that could not be read", () => {
    const text = (kind: ResultFacets["interactionTestGapKind"]) => interactionGapChip(kind).text;
    expect(text("unreported")).toBe("No interaction test reported");
    expect(text("no-interaction-test")).toBe("No interaction test reported");
    expect(text("inaccessible")).toBe("Interaction test not accessible");
    expect(text("figure-only")).toBe("Interaction test only in a figure");
    expect(text("supplement-only")).toBe("Interaction test only in a supplement");
    // Rows synced before the kind was stored claim neither: no "reported" wording, no "not accessible" wording.
    expect(text(undefined)).toBe("No interaction test available");
    expect(interactionGapChip("inaccessible").title).toContain("not known whether one exists");
    const chips = (kind: ResultFacets["interactionTestGapKind"]) =>
      subgroupFacet({ hasSubgroup: true, interactionTestGap: true, interactionTestGapKind: kind })!.chips.map(c => c.text);
    expect(chips("inaccessible")).toEqual(["Interaction test not accessible"]);
    expect(chips("inaccessible")).not.toContain("No interaction test reported");
  });
});

describe("subgroup facets", () => {
  const facets: ResultFacets = {
    hasSubgroup: true,
    subgroupFamily: "Menopausal status",
    subgroupStrata: ["Premenopausal", "Postmenopausal"],
    subgroupFormedAt: "after-randomization",
    subgroupPrespecified: false,
    interactionTestGap: true,
    interactionTestGapKind: "unreported",
    subgroupConflict: true,
  };
  it("lists formation, prespecification and the flags", () => {
    const view = subgroupFacet(facets)!;
    expect(view.family).toBe("Menopausal status");
    expect(view.strata).toEqual(["Premenopausal", "Postmenopausal"]);
    expect(view.chips.map(c => c.text)).toEqual([
      "Post-randomization",
      "Not stated as prespecified",
      "No interaction test reported",
      "Source conflict in subgroup",
    ]);
    expect(view.chips.every(c => c.tone === "warn")).toBe(true);
  });
  it("does not repeat what the row's own subgroup strip prints", () => {
    const view = subgroupFacet(facets, true)!;
    expect(view.chips.map(c => c.text)).toEqual(["No interaction test reported", "Source conflict in subgroup"]);
  });
  it("is absent for a row with no subgroup", () => {
    expect(subgroupFacet({ endpointCode: "os" })).toBeNull();
    expect(subgroupFacet(undefined)).toBeNull();
    expect(subgroupFacet({ hasInteractionTest: true })!.chips[0]).toMatchObject({ text: "Interaction test" });
  });
});

describe("subgroup timing and time origin", () => {
  it("shows stated values plainly, marks filled ones as inferred and shows nothing for missing ones", () => {
    expect(subgroupTimingFacet({ subgroupTimingAt: "baseline-clinical" })).toEqual({ text: "Measured or formed at baseline", chip: undefined });
    expect(subgroupTimingFacet({ subgroupTimingAt: "surgery", subgroupTimingInferred: true })!.chip!.text).toBe("Inferred");
    expect(timeOriginFacet({ timeOrigin: "start-of-treatment" })).toEqual({ text: "Counted from start of treatment", chip: undefined });
    expect(timeOriginFacet({ timeOrigin: "randomization", timeOriginInferred: true })!.chip!.text).toBe("Inferred");
    expect(subgroupTimingFacet({ hasSubgroup: true })).toBeNull();
    expect(timeOriginFacet({ timeOrigin: "not-stated" })).toBeNull();
    expect(renderToStaticMarkup(<ResultFacetStrip facets={{ timeOrigin: "surgery" }} />)).toContain("Counted from surgery");
  });
  it("marks a filled formation time as inferred", () => {
    const view = subgroupFacet({ hasSubgroup: true, subgroupFormedAt: "before-randomization", subgroupFormedAtInferred: true })!;
    expect(view.chips.map(c => c.text)).toEqual(["Pre-randomization (inferred)"]);
  });
});

describe("facet strip", () => {
  it("prints the endpoint code with its provenance badge and the subgroup family", () => {
    const html = renderToStaticMarkup(
      <ResultFacetStrip
        facets={{
          endpointCode: "rpfs",
          endpointFamily: "event",
          endpointCodeFrom: "suggested",
          hasSubgroup: true,
          subgroupFamily: "PAM50",
          subgroupStrata: ["Basal"],
        }}
      />,
    );
    expect(html).toContain("<code");
    expect(html).toContain("rpfs");
    expect(html).toContain("v3-chip is-proposed");
    expect(html).toContain("Suggested");
    expect(html).toContain("PAM50");
    expect(html).toContain("Basal");
    expect(html).not.toContain("is-decided");
  });
  it("marks a reviewed code as decided, and renders nothing without facets", () => {
    const reviewed = renderToStaticMarkup(
      <ResultFacetStrip facets={{ endpointCode: "os", endpointCodeFrom: "review" }} />,
    );
    expect(reviewed).toContain("v3-chip is-decided");
    expect(reviewed).toContain("Reviewed");
    expect(renderToStaticMarkup(<ResultFacetStrip />)).toBe("");
    expect(renderToStaticMarkup(<ResultFacetStrip facets={{}} />)).toBe("");
  });
});

describe("protocol summaries", () => {
  const spec = {
    specId: "pilot:acosog-z11102",
    origin: "authored",
    authorityKind: "randomized-protocol",
    gateStrength: "trial-eligibility",
    eligibility: ["ECOG ≤ 1", "Age ≥ 18"],
    therapyRules: [{ rule: "excluded", phase: "prior", agentOrClass: "chemotherapy" }],
    therapyRuleCount: 3,
    biomarkerGateCount: 1,
    hasDiseaseGates: true,
    amendmentCount: 1,
    sourceCount: 4,
  };
  it("parses typed entries and drops malformed ones", () => {
    const views = protocolSummariesOf({ protocolSummaries: [spec, { specId: "", gateStrength: "x" }, "junk", null] });
    expect(views).toHaveLength(1);
    expect(views[0]).toMatchObject({
      authority: "Randomised trial protocol",
      gate: "Trial eligibility",
      eligibility: ["ECOG ≤ 1", "Age ≥ 18"],
      therapyRuleCount: 3,
    });
    expect(protocolSummariesOf({})).toEqual([]);
    expect(protocolSummariesOf(null)).toEqual([]);
  });
  it("keeps cohort scope, the female floor, the serum creatinine route and the protocol's own caveats", () => {
    const scoped = {
      ...spec,
      cohortIds: ["axrt-b51", "axrt-b51-node"],
      eligibility: ["CrCl ≥ 60 mL/min", "Women: CrCl floor 45 mL/min", "Or serum creatinine: ≤ 1.5 × ULN", "QTcF ≤ 450 ms (men), 470 ms (women)"],
      caveats: ["Organ function: adequate per local lab", "Not verified (lvefMin): limit not printed"],
    };
    expect(protocolSummariesOf({ protocolSummaries: [scoped] })[0]).toMatchObject({
      cohorts: ["axrt-b51", "axrt-b51-node"],
      caveats: scoped.caveats,
    });
    const html = renderToStaticMarkup(<ProtocolSummarySection payload={{ protocolSummaries: [scoped] }} />);
    expect(html).toContain("Applies to cohorts: axrt-b51, axrt-b51-node");
    expect(html).toContain("Women: CrCl floor 45 mL/min");
    expect(html).toContain("Or serum creatinine: ≤ 1.5 × ULN");
    expect(html).toContain("Organ function: adequate per local lab");
    expect(html).toContain("Not verified (lvefMin): limit not printed");
    // A spec with no cohort scope and no caveats shows neither block.
    const bare = renderToStaticMarkup(<ProtocolSummarySection payload={{ protocolSummaries: [spec] }} />);
    expect(bare).not.toContain("Applies to cohort");
    expect(bare).not.toContain("protocol-caveats");
  });
  it("renders each therapy rule with its calendar window and the protocol's own note", () => {
    const timed = {
      ...spec,
      therapyRules: [
        { rule: "required", phase: "adjuvant", agentOrClass: "Local therapy", timing: "completed 2–12 weeks before trial entry", note: "Completed at least 2 weeks and not more than 12 weeks before trial entry." },
        { rule: "excluded", phase: "prior", agentOrClass: "Chemotherapy", timing: "", note: "" },
      ],
      therapyRuleCount: 2,
    };
    const [view] = protocolSummariesOf({ protocolSummaries: [timed] });
    expect(view?.therapyRules[0]).toMatchObject({ timing: "completed 2–12 weeks before trial entry", note: expect.stringContaining("2 weeks") });
    expect(view?.therapyRules[1]?.timing).toBeUndefined();
    const html = renderToStaticMarkup(<ProtocolSummarySection payload={{ protocolSummaries: [timed] }} />);
    expect(html).toContain("completed 2–12 weeks before trial entry");
    expect(html).toContain("Completed at least 2 weeks and not more than 12 weeks before trial entry.");
    expect(html.match(/data-testid="rule-timing"/g)).toHaveLength(1);
  });
  it("names the legacy origin when a spec states no authority kind", () => {
    const { authorityKind, ...legacy } = { ...spec, origin: "cohort-protocol" };
    expect(authorityKind).toBe("randomized-protocol");
    expect(protocolSummariesOf({ protocolSummaries: [legacy] })[0]?.authority).toBe("Cohort protocol");
  });
  it("renders on a trial's overview with its gate strength and bounds, and not on one without", () => {
    const detail = (payload: Record<string, unknown>): EntityDetail => ({
      entity: {
        entityId: "z11102",
        kind: "trial",
        name: "ACOSOG Z11102",
        tldr: "",
        hasFullText: false,
        resultCount: 0,
        conflictCount: 0,
        edgeCount: 0,
        tags: [],
      },
      payload: { id: "z11102", kind: "trial", ...payload },
      edgesByKind: {},
      totalEdgesLoaded: 0,
      linkedPmids: [],
      paperResults: [],
    });
    const render = (d: EntityDetail) =>
      renderToStaticMarkup(
        <EntityDossierContent
          data={d}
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
    const html = render(detail({ protocolSummaries: [spec] }));
    expect(html).toContain("Protocol eligibility (1)");
    expect(html).toContain("Randomised trial protocol");
    expect(html).toContain("Trial eligibility");
    expect(html).toContain("ECOG ≤ 1 · Age ≥ 18");
    expect(html).toContain("chemotherapy");
    expect(html).toContain("and 2 more therapy rules");
    expect(html).toContain("1 biomarker gate");
    expect(render(detail({}))).not.toContain("Protocol eligibility");
    expect(renderToStaticMarkup(<ProtocolSummarySection payload={{}} />)).toBe("");
  });
});

describe("result card integration", () => {
  it("shows the facets on a paper result card in the dossier, beside the row's own subgroup strip", () => {
    const row = (key: string, extra: object) => ({
      kind: "paper-result",
      key,
      rev: "r",
      group: "1",
      seq: 1,
      body: {
        kind: "relative-effect",
        endpoint: "Progression-free survival",
        population: "ITT",
        estimate: 0.7,
        source: { text: "HR 0.70", location: "Table 2" },
        ...extra,
      },
    });
    const detail: EntityDetail = {
      entity: { entityId: "t1", kind: "trial", name: "T1", tldr: "", hasFullText: false, resultCount: 2, conflictCount: 0, edgeCount: 0, tags: [] },
      payload: { id: "t1", kind: "trial" },
      edgesByKind: {},
      totalEdgesLoaded: 0,
      linkedPmids: [],
      paperResults: [
        {
          ...row("1/~aaaaaaaaaaaa", { subgroup: { definition: "Stage III", formedAt: "after-randomization", prespecified: false } }),
          facets: {
            endpointCode: "pfs",
            endpointFamily: "event",
            endpointCodeFrom: "review",
            hasSubgroup: true,
            subgroupFamily: "Stage",
            subgroupFormedAt: "after-randomization",
            interactionTestGap: true,
            interactionTestGapKind: "unreported",
          },
        },
        row("1/~bbbbbbbbbbbb", {}),
      ],
    };
    // The section reads rows from the entity detail here (no PMID is selected), so the client never subscribes.
    const html = renderToStaticMarkup(
      <ConvexProvider client={new ConvexReactClient("https://example.convex.cloud")}>
        <EntityDossierContent
          data={detail}
          stats={null}
          tab="results"
          selectedPmid=""
          claims={[]}
          claimsTotal={0}
          claimsLoading={false}
          claimsSpec={null}
          onTabChange={noop}
          onSelectPmid={noop}
        />
      </ConvexProvider>,
    );
    expect(html.match(/data-testid="v3-facets"/g)).toHaveLength(1);
    expect(html).toContain("Reviewed");
    expect(html).toContain("No interaction test reported");
    // The row's own strip already says "Post-randomization"; the facet strip does not say it again.
    expect(html.match(/Post-randomization/g)).toHaveLength(1);
  });
});

describe("dossier tabs", () => {
  // The tab buttons expose `aria-selected` (not `aria-pressed`, which a tab does not support), so the active look and
  // the active badge must key off it. Both selectors were once tied to `aria-pressed` alone and the state vanished.
  const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
  it("styles the selected tab and its badge from aria-selected", () => {
    const source = readFileSync(new URL("./EntityDossier.tsx", import.meta.url), "utf8");
    const tab = source.slice(source.indexOf('role="tab"') - 120, source.indexOf('role="tab"') + 220);
    expect(tab).toContain("aria-selected={effectiveTab === t.id}");
    expect(tab).not.toContain("aria-pressed");
    const rule = (selector: string) => css.split("}").some(block => (block.split("{")[0] ?? "").includes(selector));
    expect(rule('.switch button[role="tab"][aria-selected="true"]')).toBe(true);
    expect(rule('.switch button[role="tab"][aria-selected="true"] .tab-badge')).toBe(true);
  });
});

describe("audited trial spec display", () => {
  it("formats therapy timeWindow, biomarker positivityRule, schedules, crossovers, and exclusive bounds without raw JSON", () => {
    expect(
      formatSpecValue(
        "therapyRules[0]",
        {
          agentOrClass: "platinum chemotherapy",
          phase: "prior",
          rule: "excluded",
          timeWindow: { min: 4, unit: "weeks", measures: "last-dose", direction: "before", relativeTo: "trial entry" },
          note: "adjuvant allowed",
        },
      ),
    ).toBe("Excluded: platinum chemotherapy (prior) · unless last dose was at least 4 weeks before trial entry · adjuvant allowed");

    expect(
      formatSpecValue(
        "biomarkerGates[0]",
        {
          marker: "PD-L1",
          requirement: "required-positive",
          specimen: "tumour-tissue",
          collectionTiming: "pretreatment",
          assay: "22C3 pharmDx",
          positivityRule: { text: "CPS >= 10", comparator: ">=", thresholdPercent: 10, classifiesAs: "positive" },
          requiredConfirmed: true,
        },
      ),
    ).toBe("PD-L1 (required positive) · cutoff >= 10% classified as positive · assay: 22C3 pharmDx · tumor tissue · pretreatment · confirmed result required");

    expect(
      formatSpecValue("arms[0].schedules[0]", {
        cycles: 6,
        calendarDuration: { value: 18, unit: "weeks", approximate: true },
      }),
    ).toBe("6 cycles · about 18 weeks");

    expect(
      formatSpecValue("crossover", {
        allowed: true,
        actualControlRatePercent: 32,
        trigger: "disease progression",
      }),
    ).toBe("Crossover allowed · 32% of control arm crossed over · when: disease progression");

    expect(formatSpecValue("renal.minCrCl", 60, { renal: { exclusive: true } })).toBe("> 60 mL/min");
    expect(formatSpecValue("renal.minCrCl", 60, { renal: { exclusive: false } })).toBe("≥ 60 mL/min");
    expect(formatSpecValue("cardiac.lvefMin", 50, { cardiac: { lvefExclusive: true } })).toBe("> 50%");
    expect(formatSpecValue("cardiac.lvefMin", 50, {})).toBe("≥ 50%");

    // Negated excluded criterion is omitted so meaning is never inverted.
    expect(
      formatSpecValue("diseaseGates.otherCriteria[3]", {
        criterion: "6.1 No history of other malignancy within 4 years",
        requirement: "excluded",
      }),
    ).toBeNull();

    // Unknown qualifier key causes omission rather than silent dropping or raw JSON.
    expect(
      formatSpecValue("therapyRules[0]", {
        agentOrClass: "taxane",
        phase: "prior",
        rule: "excluded",
        unknownQualifier: "except in Japan",
      }),
    ).toBeNull();
  });

  it("renders patient-facing wording without internal terms and omits raw gate paths", () => {
    const html = renderToStaticMarkup(
      <TrialSpecSection
        trialSpec={{
          specId: "trial:demo-trial",
          trialId: "demo-trial",
          nctId: "NCT01234567",
          studyLabel: "DEMO-1",
          authorityKind: "randomized-protocol",
          gateStrength: "trial-eligibility",
          wave: "wave01",
          codeValueCount: 1,
          modelValueCount: 1,
          heldValueCount: 2,
          rejectedValueCount: 1,
          hasGate: true,
          sha256: "abc",
          spec: { renal: { exclusive: true } },
          values: [
            {
              path: "fitness.ageMin",
              value: 18,
              fillMethod: "code-copied",
              quote: "Minimum age: 18 Years",
              sourceLabel: "ClinicalTrials.gov NCT01234567",
              sourceUrl: "https://clinicaltrials.gov/study/NCT01234567",
              grade: "OK",
            },
            {
              path: "renal.minCrCl",
              value: 60,
              fillMethod: "registry-model",
              quote: "CrCl > 60 mL/min",
              sourceLabel: "ClinicalTrials.gov NCT01234567",
              sourceUrl: "https://clinicaltrials.gov/study/NCT01234567",
              section: "inclusion",
              grade: "OK",
            },
          ],
          gaps: [
            "cardiac: no value read from the sources.",
            "2 paper-quoted model values held (not exported pending audit threshold).",
            "1 value excluded after audit.",
          ],
          gate: {
            id: "trial-gate-demo-trial",
            authorityKind: "randomized-protocol",
            gateStrength: "trial-eligibility",
            claimIds: ["c1"],
            resultIds: ["r1"],
            specIds: ["trial:demo-trial"],
            branches: { met: "Met", unmet: "Unmet" },
            reversalTriggers: [{ factKind: "organ-fitness", condition: { kind: "protocol", specId: "trial:demo-trial", path: "fitness.ecogMax" } }],
          },
        }}
      />,
    );
    expect(html).toContain("Trial eligibility and protocol details");
    expect(html).toContain("Checked by a second model, not by a clinician.");
    expect(html).toContain("Copied from registry");
    expect(html).toContain("Extracted from registry text");
    expect(html).toContain("&gt; 60 mL/min");
    expect(html).toContain("Minimum age: 18 Years");
    expect(html).toContain("https://clinicaltrials.gov/study/NCT01234567");
    expect(html).toContain("Minimum heart function (LVEF) was not captured here; check the registry entry.");
    expect(html).toContain("ECOG performance status");
    // Internal terms must not appear on the patient-facing page.
    expect(html).not.toContain("wave01");
    expect(html).not.toContain("paper-quoted held");
    expect(html).not.toContain("audit-omitted");
    expect(html).not.toContain("fitness.ecogMax");
  });

  it("renders quoted registry passages with neutral headings, section line, lead-ins, preserved line breaks, and source link", () => {
    const html = renderToStaticMarkup(
      <TrialSpecSection
        trialSpec={{
          specId: "trial:demo-trial",
          trialId: "demo-trial",
          nctId: "NCT01234567",
          studyLabel: "DEMO-1",
          authorityKind: "randomized-protocol",
          gateStrength: "trial-eligibility",
          wave: "wave01",
          codeValueCount: 1,
          modelValueCount: 0,
          heldValueCount: 0,
          rejectedValueCount: 0,
          hasGate: false,
          sha256: "abc",
          spec: {},
          values: [],
          passages: [
            {
              topic: "cns",
              heading: "Registry text about brain or CNS metastases",
              section: "exclusion",
              leadIns: ["Cohort A (Expansion):"],
              text: "* Untreated brain metastases, except:\n  * Asymptomatic and stable >= 4 weeks\n  * Off steroids",
              sourceLabel: "ClinicalTrials.gov NCT01234567",
              sourceUrl: "https://clinicaltrials.gov/study/NCT01234567",
              checkedOn: "2026-12-22",
            },
            {
              topic: "schedule",
              heading: "Registry description of arm Arm A",
              leadIns: ["Arm A (Experimental)"],
              text: "Drug X IV Q3W for up to 6 cycles.",
              sourceLabel: "ClinicalTrials.gov NCT01234567",
              sourceUrl: "https://clinicaltrials.gov/study/NCT01234567",
              checkedOn: "2026-12-22",
            },
          ],
          gaps: [],
        }}
      />,
    );
    expect(html).toContain('data-testid="trial-spec-passages"');
    expect(html).toContain("Registry text about brain or CNS metastases");
    expect(html).toContain("Listed under exclusion criteria");
    expect(html).toContain("Cohort A (Expansion):");
    expect(html).toContain("• Untreated brain metastases, except:\n  • Asymptomatic and stable &gt;= 4 weeks\n  • Off steroids");
    expect(html).toContain("Registry description of arm Arm A");
    expect(html).toContain("Arm A (Experimental)");
    expect(html).toContain("Drug X IV Q3W for up to 6 cycles.");
    expect(html).toContain("https://clinicaltrials.gov/study/NCT01234567");
    expect(html).not.toContain("No protocol values are available to display.");
  });

  it("renders nothing when no audited spec is available", () => {
    expect(renderToStaticMarkup(<TrialSpecSection trialSpec={null} />)).toBe("");
    expect(renderToStaticMarkup(<TrialSpecSection trialSpec={undefined} />)).toBe("");
  });

  it("suppresses contradictory section chips on required biomarker gates and therapy rules (render-audit-3 fix)", () => {
    const html = renderToStaticMarkup(
      <TrialSpecSection
        trialSpec={{
          specId: "trial:brf113928",
          trialId: "brf113928",
          studyLabel: "BRF113928",
          nctId: "NCT01336634",
          authorityKind: "single-arm-protocol",
          gateStrength: "trial-eligibility",
          wave: "wave05",
          codeValueCount: 0,
          modelValueCount: 2,
          heldValueCount: 0,
          rejectedValueCount: 0,
          hasGate: false,
          sha256: "abc",
          spec: {},
          values: [
            {
              path: "biomarkerGates[0]",
              value: { marker: "BRAF V600E", requirement: "required-positive", specimen: "tumour-tissue" },
              fillMethod: "registry-model",
              grade: "OK",
              section: "exclusion",
              quote: "Presence of a BRAF V600E mutation in lung cancer tissue.",
              sourceLabel: "ClinicalTrials.gov NCT01336634",
              sourceUrl: "https://clinicaltrials.gov/study/NCT01336634",
            },
            {
              path: "therapyRules[0]",
              value: { agentOrClass: "anti-PD-1", phase: "prior", rule: "excluded" },
              fillMethod: "registry-model",
              grade: "OK",
              section: "inclusion",
              quote: "No prior anti-PD-1 therapy.",
              sourceLabel: "ClinicalTrials.gov NCT01336634",
              sourceUrl: "https://clinicaltrials.gov/study/NCT01336634",
            },
          ],
          passages: [],
          gaps: [],
        }}
      />,
    );
    expect(html).toContain("BRAF V600E (required positive)");
    expect(html).toContain("Excluded: anti-PD-1 (prior)");
    expect(html).not.toContain('<span class="v3-chip is-plain">exclusion</span>');
    expect(html).not.toContain('<span class="v3-chip is-plain">inclusion</span>');
  });
});
