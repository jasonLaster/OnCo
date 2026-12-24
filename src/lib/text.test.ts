import { describe, expect, it } from "vitest";
import { KIND_COLOR, kindTone, refChipClass } from "./text";
import { KINDS } from "./kinds";

describe("kind tone classes", () => {
  it("names one tone class per kind in KIND_COLOR", () => {
    for (const kind of Object.keys(KIND_COLOR)) {
      expect(kindTone(kind)).toBe(`k-${kind}`);
    }
  });

  it("covers every kind a record can link to", () => {
    for (const k of KINDS) expect(KIND_COLOR[k], k).toBeTruthy();
  });

  it("builds a pill's whole class from the pill, the hairline and the tone", () => {
    expect(refChipClass("paper")).toBe("chip chip-ref k-paper");
  });
});
