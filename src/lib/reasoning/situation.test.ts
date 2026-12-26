import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  ancestorsOf, cancerAncestors, cancerRelation, CANCER_PARENTS, DIMENSIONS, DIMENSION_META,
  DIMENSION_NAMES, dimensionInScope, isSubtypeOf, parentOf, SituationOrUnionSchema, SituationSchema,
} from "./situation";
import { dimensionModules } from "./situation/dimensions";

const digest = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");

describe("flat Situation compatibility", () => {
  it("preserves the ordered tuples, scopes and complete strict schema from 99ae95f2a", () => {
    expect(DIMENSION_NAMES).toHaveLength(376);
    expect(Object.keys(DIMENSIONS)).toEqual(DIMENSION_NAMES);
    expect(Object.keys(SituationSchema.shape)).toEqual(["cancer", ...DIMENSION_NAMES]);
    expect(digest(DIMENSIONS)).toBe("1a9acea0df6afc736bd5c261930d7ff8bcdb66ba7e59d973503fa5cbddbedf0f");
    expect(digest(DIMENSION_META)).toBe("cc64b3f1381295f019e25989809ee02b0bf377548c217f8663b67d821cccba21");
    expect(digest(z.toJSONSchema(SituationSchema))).toBe("c36be9c202e971f106784673ddd1928fe1b85efd876c0823b8b6445ed47dc663");
  });

  it("assigns each field to precisely one module", () => {
    const keys = Object.values(dimensionModules).flatMap(module => Object.keys(module));
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys.sort()).toEqual([...DIMENSION_NAMES].sort());
  });

  it("accepts exactly the declared values as optional, nonempty readonly arrays", () => {
    for (const d of DIMENSION_NAMES) {
      const field = SituationSchema.shape[d];
      expect(field.parse(undefined), d).toBeUndefined();
      const values = field.parse([...DIMENSIONS[d]]);
      expect(values, d).toEqual(DIMENSIONS[d]);
      expect(Object.isFrozen(values), d).toBe(true);
      for (const invalid of [[], ["invalid-value"], DIMENSIONS[d][0], null]) {
        expect(field.safeParse(invalid).success, d).toBe(false);
      }
    }
  });

  it("retains slug validation, strict keys and nonempty unions without closing the cancer vocabulary", () => {
    const branch = { cancer: "future-id" };
    expect(SituationSchema.parse(branch)).toEqual(branch);
    expect(SituationOrUnionSchema.parse([branch])).toEqual([branch]);
    for (const invalid of [[], {}, { cancer: "Not a slug" }, { ...branch, extra: [] }, [branch, {}]]) {
      expect(SituationOrUnionSchema.safeParse(invalid).success).toBe(false);
    }
  });
});

describe("corpus cancer hierarchy", () => {
  it("has no dangling parents, self links or cycles, even outside the reasoning slices", () => {
    for (const id of Object.keys(CANCER_PARENTS)) {
      const seen = new Set([id]);
      for (let p = parentOf(id); p !== undefined; p = parentOf(p)) {
        expect(Object.hasOwn(CANCER_PARENTS, p), p).toBe(true);
        expect(seen.has(p), id).toBe(false);
        seen.add(p);
      }
      expect(ancestorsOf(id), id).toEqual([...seen].slice(1));
    }
  });

  it("walks nearest first and distinguishes strict ancestry from equality or siblings", () => {
    expect(parentOf("tnbc")).toBe("breast-cancer");
    expect(ancestorsOf("lung-adenocarcinoma")).toEqual(["nsclc", "lung-cancer"]);
    expect(isSubtypeOf("lung-adenocarcinoma", "lung-cancer")).toBe(true);
    expect(isSubtypeOf("colon-cancer", "colorectal")).toBe(true);
    expect(isSubtypeOf("colorectal", "colon-cancer")).toBe(false);
    expect(isSubtypeOf("tnbc", "tnbc")).toBe(false);
    expect(isSubtypeOf("colon-cancer", "rectal-cancer")).toBe(false);
    for (const id of ["breast-cancer", "unknown-id", "constructor"]) {
      expect(parentOf(id)).toBeUndefined();
      expect(ancestorsOf(id)).toEqual([]);
    }
  });

  it("preserves the caller-supplied hierarchy contract, including absent and cyclic maps", () => {
    expect(cancerAncestors("tnbc")).toEqual([]);
    expect(cancerRelation("tnbc", "breast-cancer")).toBe("differs");
    expect(dimensionInScope("receptorStatus", "tnbc")).toBe(false);
    const custom = new Map([["tnbc", "custom"], ["custom", "tnbc"]]);
    expect(cancerAncestors("tnbc", custom)).toEqual(["custom"]);
    expect(cancerRelation("tnbc", "custom", custom)).toBe("broader");
  });
});
