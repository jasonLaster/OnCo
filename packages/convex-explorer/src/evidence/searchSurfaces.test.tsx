import { describe, expect, it } from "vitest";
import { entityDirectoryQueryArgs } from "./EntitiesDirectory";
import { parseEntitiesParams } from "./entityModel";

describe("Explorer search surfaces", () => {
  it("canonicalizes drug shorthands and prefixed NCT/PMID queries in EntitiesDirectory query args", () => {
    const tdxd = entityDirectoryQueryArgs("drug", parseEntitiesParams(new URLSearchParams("q=tdxd")));
    expect(tdxd.listArgs).not.toBe("skip");
    if (tdxd.listArgs !== "skip") {
      expect(tdxd.listArgs.q).toBe("trastuzumab deruxtecan");
      expect(tdxd.listArgs.kind).toBe("drug");
    }

    const nct = entityDirectoryQueryArgs("trial", parseEntitiesParams(new URLSearchParams("q=NCT+02972840")));
    if (nct.listArgs !== "skip") {
      expect(nct.listArgs.q).toBe("NCT02972840");
    }

    const pmid = entityDirectoryQueryArgs("paper", parseEntitiesParams(new URLSearchParams("q=PMID+28564564")));
    if (pmid.listArgs !== "skip") {
      expect(pmid.listArgs.q).toBe("28564564");
    }
  });
});
