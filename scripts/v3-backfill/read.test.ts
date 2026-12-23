import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { batch } from "./read";

afterEach(() => vi.unstubAllGlobals());

describe("batch", () => {
  it("throws when requests are refused for billing, so a wait loop stops", async () => {
    const work = mkdtempSync(join(tmpdir(), "batch-"));
    writeFileSync(join(work, "read-batch.json"), JSON.stringify({ id: "job" }));
    const refusal = { custom_id: "a", response: { status_code: 402, body: { type: "billing_customer_monthly_spending_limit_reached" } } };
    vi.stubGlobal("fetch", async (url: string) => new Response(JSON.stringify(url.endsWith("/content") ? refusal : { status: "SUCCESS", output_file: "f" })));
    await expect(batch(work, "m", "high", [], () => ({}), () => {}, () => {})).rejects.toThrow("billing error on 1 of 1");
  });
});
