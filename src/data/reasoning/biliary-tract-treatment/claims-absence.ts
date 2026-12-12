import type { ClaimInput } from "@/lib/reasoning/argument";
import { arms } from "./bindings";
import { first } from "./situations";

const on = "2026-12-11";
const pubmed = "(biliary[tiab] OR cholangiocarcinoma[tiab] OR gallbladder[tiab]) AND durvalumab[tiab] AND pembrolizumab[tiab] AND (randomized[tiab] OR randomised[tiab] OR randomized controlled trial[pt])";
const params = new URLSearchParams({
  "query.cond": "biliary OR cholangiocarcinoma OR gallbladder", "query.intr": "durvalumab AND pembrolizumab",
  "filter.advanced": "AREA[DesignAllocation]RANDOMIZED", countTotal: "true", pageSize: "100",
}).toString();

export const headToHead: ClaimInput = {
  id: "btc-no-head-to-head", kind: "absence", situation: first,
  intervention: arms.topaz.intervention, comparator: arms.keynote.intervention,
  statement: "The searches found no randomised trial directly comparing durvalumab with pembrolizumab alongside first-line gemcitabine and cisplatin for advanced biliary tract cancer.",
  searches: [
    { registry: "pubmed", on, query: pubmed, url: "https://pubmed.ncbi.nlm.nih.gov/?term=" + encodeURIComponent(pubmed), found: 9,
      reading: "The reviews, pooled analyses, case report, approval summary and maintenance trial did not randomise patients between the two first-line combinations." },
    { registry: "clinicaltrials.gov", on, query: decodeURIComponent(params.replaceAll("+", " ")),
      url: "https://clinicaltrials.gov/api/v2/studies?" + params, found: 5,
      reading: "NCT06502080 tests radiation, NCT06282575 adds zanidatamab and NCT07269158 tests maintenance combinations. NCT07710885 and NCT07765433 allow both checkpoint inhibitors in the control arm. None assigns patients between them." },
  ],
};
