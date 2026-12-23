import { describe, expect, it } from "vitest";
import { droppedQualifiers } from "./tldr-qualifiers";

describe("dropped TL;DR qualifiers", () => {
  it("catches a population that widened", () => {
    expect(droppedQualifiers("People with advanced non-small-cell lung cancer", "People with advanced lung cancer")).toEqual(["non-small-cell"]);
    expect(droppedQualifiers("Among RAS wild-type tumours only CMS4 differed", "Only CMS4 differed")).toEqual(["wild-type"]);
    expect(droppedQualifiers("Grade 3 or higher diarrhoea (20%)", "Diarrhoea (20%)")).toEqual(["grade 3 or higher"]);
  });
  it("accepts plain-language equivalents", () => {
    expect(droppedQualifiers("Metastatic disease with grade 3 toxicity", "Cancer that had spread, with serious side effects")).toEqual([]);
  });
});
