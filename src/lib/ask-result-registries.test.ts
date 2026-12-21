import { describe, expect, it } from "vitest";
import { paperResults } from "@/data/paper-results";
import { answerText, composeAnswer, recordFromEntity, setResultRegistrySource, type EntityLike } from "./ask";
import { expandRegistries } from "./ask-paper-results";
import { entityResultRegistries, installAskResultRegistries, paperResultRegistries } from "./ask-result-registries";
import { graph } from "./graph";
import { routeFor } from "./kinds";

const pmid = "38763153";
const paper = () => graph().kind("paper").find(p => p.pmid === pmid)! as unknown as EntityLike;

describe("registry views for Ask from the migrated corpus", () => {
  it("gives one view per stored row with the reviewed endpoint and no rule-made id", () => {
    const registries = paperResultRegistries(pmid)!;
    expect(registries.rows).toHaveLength(paperResults[pmid].length);
    const views = expandRegistries(registries);
    const i = paperResults[pmid].findIndex(r => "endpoint" in r && r.endpoint === "Any RTOG grade 3 or higher adverse event");
    expect(views[i].endpoint).toMatchObject({ code: "adverse-events", codeFrom: "review" });
    for (const v of views) expect(v.endpoint?.codeFrom === undefined || v.endpoint.codeFrom === "review" || v.endpoint.codeFrom === "label").toBe(true);
    expect(paperResultRegistries("0")).toBeUndefined();
  });

  it("attaches to the paper entity only for its own rows, and reaches server-side Ask through the injected source", () => {
    const e = paper();
    expect(entityResultRegistries(e)?.rows).toHaveLength(e.reportedResults!.length);
    expect(entityResultRegistries({ ...e, reportedResults: e.reportedResults!.slice(1) })).toBeUndefined();
    const route = routeFor(e as never);
    expect(recordFromEntity(e, route).registry).toBeUndefined();
    installAskResultRegistries();
    try {
      const record = recordFromEntity(e, route);
      const row = record.rows!.find(r => "endpoint" in r && r.endpoint === "Any RTOG grade 3 or higher adverse event")!;
      expect(record.registry?.(row)?.endpoint?.code).toBe("adverse-events");
      expect(answerText(composeAnswer("What was the rate of grade 3 or higher adverse events?", [record]))).toBeTypeOf("string");
    } finally {
      setResultRegistrySource(undefined);
    }
  });
});
