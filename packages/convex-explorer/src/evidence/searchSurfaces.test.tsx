import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { Slice } from "../api";
import { DecisionsContent } from "./DecisionsView";
import { entityDirectoryQueryArgs } from "./EntitiesDirectory";
import { parseEntitiesParams } from "./entityModel";

const SAMPLE_SLICES: Slice[] = [
  {
    id: "tnbc-residual",
    title: "Adjuvant therapy for triple-negative breast cancer after neoadjuvant chemo-immunotherapy",
    claims: 1641,
    defeaters: 1634,
    openDefeaters: 669,
    bindings: 1730,
    cohorts: 512,
    decisions: 2,
    inputs: 9,
    consumers: 8,
  },
  {
    id: "oesophageal-treatment",
    title: "Treatment around surgery for locally advanced oesophageal cancer",
    claims: 1124,
    defeaters: 1233,
    openDefeaters: 194,
    bindings: 1161,
    cohorts: 207,
    decisions: 1,
    inputs: 21,
    consumers: 0,
  },
];

describe("Explorer search surfaces", () => {
  it("canonicalizes drug shorthands and prefixed NCT/PMID queries in EntitiesDirectory query args", () => {
    const tdxd = entityDirectoryQueryArgs("drug", parseEntitiesParams(new URLSearchParams("q=tdxd")));
    expect(tdxd.listArgs).not.toBe("skip");
    if (tdxd.listArgs !== "skip") {
      expect(tdxd.listArgs.q).toBe("trastuzumab deruxtecan");
      expect(tdxd.listArgs.kind).toBe("drug");
    }

    const nct = entityDirectoryQueryArgs("trial", parseEntitiesParams(new URLSearchParams("q=NCT+02972840")));
    if (nct.listArgs !== "skip") {
      expect(nct.listArgs.q).toBe("NCT02972840");
    }

    const pmid = entityDirectoryQueryArgs("paper", parseEntitiesParams(new URLSearchParams("q=PMID+28564564")));
    if (pmid.listArgs !== "skip") {
      expect(pmid.listArgs.q).toBe("28564564");
    }
  });

  it("initializes DecisionsContent from ?q=, matches punctuation/US-spelling variants, and preserves ?q= on links", () => {
    const tnbcHtml = renderToStaticMarkup(
      <DecisionsContent
        slices={SAMPLE_SLICES}
        activeSlice={SAMPLE_SLICES[0]}
        decisionRows={[]}
        loading={false}
        decisionId=""
        traceClaimId=""
        initialQ="triple negative"
      />,
    );
    expect(tnbcHtml).toContain('value="triple negative"');
    expect(tnbcHtml).toContain("1 of 2");
    expect(tnbcHtml).toContain("Adjuvant therapy for triple-negative breast cancer");
    expect(tnbcHtml).not.toContain("locally advanced oesophageal cancer");
    expect(tnbcHtml).toContain('href="/decisions/tnbc-residual?q=triple+negative"');

    const esophHtml = renderToStaticMarkup(
      <DecisionsContent
        slices={SAMPLE_SLICES}
        activeSlice={SAMPLE_SLICES[0]}
        decisionRows={[]}
        loading={false}
        decisionId=""
        traceClaimId=""
        initialQ="esophageal"
      />,
    );
    expect(esophHtml).toContain("locally advanced oesophageal cancer");
    expect(esophHtml).toContain("1 of 2");
  });

  it("renders a clear empty state with a reset button when Decisions search has no matches", () => {
    const emptyHtml = renderToStaticMarkup(
      <DecisionsContent
        slices={SAMPLE_SLICES}
        activeSlice={SAMPLE_SLICES[0]}
        decisionRows={[]}
        loading={false}
        decisionId=""
        traceClaimId=""
        initialQ="nonexistent-xyz"
      />,
    );
    expect(emptyHtml).toContain("nonexistent-xyz");
    expect(emptyHtml).toContain("Reset filters");
  });
});
