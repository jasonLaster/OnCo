import { describe, expect, it } from "vitest";
import { siteContentCategory } from "./convex-site";
import { COUNTRY_DIVES } from "@/data/country-dives";

/** The deep dives that keep a drug list, held to the country pages in the published site content. */
describe("country drug lists", () => {
  it("names every country page that keeps a drug list, and no other", () => {
    const lists = siteContentCategory<Record<string, unknown>>("country")
      .filter((r) => /^country\/[a-z]{2}$/.test(r.slug))
      .filter((r) => {
        const iso = r.slug.slice(8).toUpperCase();
        return (typeof r.data.iso2 === "string" && Array.isArray(r.data.sections)) || Array.isArray(r.data[`${iso}_DRUGS`]);
      })
      .map((r) => r.slug.slice(8).toUpperCase())
      .sort();
    expect(COUNTRY_DIVES.map((c) => c.iso2).sort()).toEqual(lists);
  });
});
