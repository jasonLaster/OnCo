import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ProductQueue } from "@/components/ProductQueue";
import Admin from "./page";

describe("public product proposals", () => {
  it("describes automatic releases and keeps the operations link", () => {
    const html = renderToStaticMarkup(createElement(Admin));
    expect(html).toContain("Product proposals");
    expect(html).toContain("release checks");
    // Next's Link normalises the trailing slash outside the static export.
    expect(html).toMatch(/href="\/admin\/ops\/?"/);
    expect(html).not.toMatch(/waiting for approval|owner approves|refuses to deploy|0 open proposals/i);
  });

  it("links optional reviews and previews without presenting a merge as an approval", () => {
    const proposal = {
      branch: "product/example", why: "Check the labels", files: 2, proposed: "2026-12-18",
      pr: "https://example.invalid/pull/1", preview: "https://example.invalid/preview", state: "waiting",
    };
    const html = renderToStaticMarkup(createElement(ProductQueue, { built: [proposal] }));
    expect(html).toContain("Showing the last build");
    expect(html).toContain(proposal.why);
    expect(html).toContain(proposal.pr);
    expect(html).toContain(proposal.preview);
    expect(html).not.toMatch(/approve|approval/i);
  });
});
