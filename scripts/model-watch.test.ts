import { describe, expect, it } from "vitest";
import { isCopy, worthListing } from "./model-watch";

const none = new Set<string>();
describe("model watch", () => {
  it("would have put CellGemma forward as soon as two people had liked it", () => {
    expect(worthListing({ id: "google/cellgemma-e4b", likes: 2, createdAt: "2026-09-27", tags: ["base_model:finetune:google/gemma-4-E4B-it"] }, ["single-cell", "biology"], none)).toBe(true);
  });
  it("leaves out copies, what is held, and hobby models under a broad tag", () => {
    expect(isCopy({ id: "someone/cellgemma-e4b-GGUF", tags: [] })).toBe(true);
    expect(isCopy({ id: "someone/x", tags: ["base_model:quantized:google/cellgemma-e4b"] })).toBe(true);
    expect(worthListing({ id: "google/cellgemma-e4b", likes: 900 }, ["single-cell"], new Set(["google/cellgemma-e4b"]))).toBe(false);
    expect(worthListing({ id: "someone/bird-classifier", likes: 29 }, ["biology"], none)).toBe(false);
  });
});
