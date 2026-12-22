// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import type { ApiClaim } from "@/lib/reasoning/api-export";
import { CLAIM_INDEX_FILE, packClaims } from "@/lib/reasoning/claim-index";
import { ReasoningWorkbench } from "./ReasoningWorkbench";

it("loads the exact trial from a record link and clears the filter without another download", async () => {
  const claims = ["other", "shared"].map((id): ApiClaim => ({
    id, slice: "s", cancer: "c", kind: "effect", statement: `Fixture ${id}`, tier: "moderate",
    downgrades: [], openDefeaters: [], citedPmids: [], ongoingTrials: [], premises: [],
  }));
  const wire = packClaims({ version: 1, count: 2, claims, attribution: "", disclaimer: "" },
    id => id === "shared" ? ["trial-a", "trial-b"] : ["trial-ab"]);
  const fetchIndex = vi.fn(async () => Response.json(wire));
  const original = location.href;
  const host = document.createElement("div");
  const root = createRoot(host);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("fetch", fetchIndex);
  vi.useFakeTimers();
  try {
    history.replaceState(null, "", "/reasoning/?tab=claims&trial=trial-a");
    await act(async () => root.render(createElement(ReasoningWorkbench, { decisions: [], cancers: [] })));
    await act(async () => { vi.advanceTimersToNextFrame(); });
    expect(fetchIndex).toHaveBeenCalledWith(expect.stringContaining(CLAIM_INDEX_FILE));
    expect(host.textContent).toContain("Fixture shared");
    expect(host.textContent).not.toContain("Fixture other");
    const clear = Array.from(host.querySelectorAll("button")).find(b => b.textContent === "Clear trial filter");
    await act(async () => clear!.click());
    expect(host.textContent).toContain("Fixture other");
    expect(fetchIndex).toHaveBeenCalledTimes(1);
  } finally {
    await act(async () => root.unmount());
    history.replaceState(null, "", original);
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
