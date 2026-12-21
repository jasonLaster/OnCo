import { expect, it } from "vitest";
import { argumentData, decisionModels } from "@/data/reasoning";
import { graph } from "@/lib/graph";
import { cancerParentsFrom } from "./argument";
import {
  CANCER_PARENTS, SituationOrUnionSchema, situationBranches, validateSituationScope, type SituationOrUnion,
} from "./situation";

const corpus = graph();
const cancers = corpus.kind("cancer");

it("matches every cancer id, root and direct parent in the pinned corpus", () => {
  expect(CANCER_PARENTS).toEqual(Object.fromEntries(cancers.map(c => [c.id, c.parent ?? null])));
});

it("admits every claim, population, decision, option and composed estimand in scope", () => {
  const parents = cancerParentsFrom(cancers);
  const errors: string[] = [];
  // The legacy field also holds section and term ids. Resolve them without turning them into cancers.
  const nonCancerIds = new Map<string, string>();
  let records = 0;
  let branches = 0;
  function check(id: string, value: SituationOrUnion) {
    records++;
    const parsed = SituationOrUnionSchema.safeParse(value);
    if (!parsed.success) {
      errors.push(`${id} ${parsed.error.message}`);
      return;
    }
    for (const branch of situationBranches(parsed.data)) {
      branches++;
      const entity = corpus.get(branch.cancer);
      if (!entity) errors.push(`${id} unknown entity ${branch.cancer}`);
      else if (entity.kind !== "cancer") nonCancerIds.set(entity.id, entity.kind);
    }
    for (const v of validateSituationScope(parsed.data, parents)) errors.push(`${id} ${v.cancer} ${v.dimension}`);
  }
  for (const c of argumentData.claims) check(c.id, c.situation);
  for (const b of argumentData.bindings) check(b.result, b.population);
  for (const m of decisionModels) {
    check(m.id, m.situation);
    for (const o of m.options) check(o.id, o.appliesTo);
  }
  for (const input of argumentData.inputs) {
    if (input.composition) check(input.id, input.composition.estimand.situation);
  }
  expect(Object.fromEntries(nonCancerIds)).toEqual({
    anaemia: "term", "basket-trial": "term", gvhd: "term",
    "early-detection": "section", prevention: "section", "supportive-care": "section",
  });
  expect(records).toBeGreaterThan(0);
  expect(errors, `${records} situations, ${branches} branches`).toEqual([]);
});
