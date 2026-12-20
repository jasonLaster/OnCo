import type { ClaimInput } from "@/lib/reasoning/argument";
import { cep, cilta, isa } from "./bindings";
import { bcmaNaive, cohortC, ineligible, myeloma } from "./situations";

const on = "2026-12-11";
const bcmaRecheckedOn = "2026-12-19";
function pubmed(terms: string, found: number, reading: string, checkedOn = on) {
  const query = "myeloma[tiab] AND " + terms + " AND randomized controlled trial[pt]";
  return { registry: "pubmed" as const, query, url: "https://pubmed.ncbi.nlm.nih.gov/?term=" + encodeURIComponent(query), on: checkedOn, found, reading };
}
function registry(params: Record<string, string>, found: number, reading: string, ongoingTrials?: string[], checkedOn = on) {
  const query = new URLSearchParams({ "query.cond": "multiple myeloma", ...params, countTotal: "true", pageSize: "100" }).toString();
  return { registry: "clinicaltrials.gov" as const, query: decodeURIComponent(query.replaceAll("+", " ")),
    url: "https://clinicaltrials.gov/api/v2/studies?" + query, on: checkedOn, found, reading, ongoingTrials };
}
const randomized = (drugs: string) => ({ "query.intr": drugs, "filter.advanced": "AREA[DesignAllocation]RANDOMIZED" });

export const absenceClaims: ClaimInput[] = [
  {
    id: "mm-no-quadruplet-comparison", kind: "absence", situation: ineligible, intervention: cep.intervention, comparator: isa.intervention,
    statement: "The searches found no completed randomised comparison of daratumumab-VRd with isatuximab-VRd in newly diagnosed, transplant-ineligible myeloma.",
    searches: [
      pubmed("(daratumumab[tiab] OR D-VRd[tiab]) AND (isatuximab[tiab] OR Isa-VRd[tiab])", 1,
        "The report concerns isatuximab with pomalidomide and dexamethasone in relapsed disease."),
      registry(randomized("daratumumab AND isatuximab AND lenalidomide AND bortezomib"), 3,
        "IMROZ randomises the addition of isatuximab. NCT07764978 tests AZD0120 with induction choices in both arms. NCT05675319 addresses salvage transplantation."),
    ],
  },
  {
    id: "mm-no-bcma-head-to-head", kind: "absence", situation: bcmaNaive,
    statement: "The searches found no reported randomised head-to-head comparison among BCMA CAR-T products, BCMA bispecific antibodies or belantamab mafodotin in relapsed myeloma.",
    searches: [
      pubmed("(ciltacabtagene[tiab] OR cilta-cel[tiab]) AND (idecabtagene[tiab] OR ide-cel[tiab])", 0,
        "No indexed randomised report named both products in the title or abstract.", bcmaRecheckedOn),
      registry(randomized("(ciltacabtagene OR cilta-cel) AND (idecabtagene OR ide-cel)"), 0,
        "No randomised record matched both CAR-T products in the intervention field.", undefined, bcmaRecheckedOn),
      pubmed('(CAR-T[tiab] OR "CAR T"[tiab] OR ciltacabtagene[tiab] OR idecabtagene[tiab]) AND (teclistamab[tiab] OR elranatamab[tiab] OR linvoseltamab[tiab] OR bispecific*[tiab])', 0,
        "No indexed randomised report matched this CAR-T and bispecific search.", bcmaRecheckedOn),
      registry(randomized("(ciltacabtagene OR idecabtagene OR cilta-cel OR ide-cel) AND (teclistamab OR elranatamab OR linvoseltamab)"), 1,
        "NCT06577025 studies sequences in newly diagnosed disease. Both arms include cilta-cel.", undefined, bcmaRecheckedOn),
      pubmed("((teclistamab[tiab] AND elranatamab[tiab]) OR (teclistamab[tiab] AND linvoseltamab[tiab]) OR (elranatamab[tiab] AND linvoseltamab[tiab]))", 0,
        "No indexed randomised report compared two BCMA bispecific antibodies head to head.", bcmaRecheckedOn),
      registry(randomized("(teclistamab AND elranatamab) OR (teclistamab AND linvoseltamab) OR (elranatamab AND linvoseltamab)"), 1,
        "NCT07474961 (BLOOD-dose) is a not-yet-recruiting dose-optimisation platform trial across haematological diseases, not a head-to-head efficacy comparison between BCMA bispecifics.", undefined, bcmaRecheckedOn),
      pubmed("belantamab[tiab] AND (ciltacabtagene[tiab] OR cilta-cel[tiab] OR idecabtagene[tiab] OR ide-cel[tiab] OR teclistamab[tiab] OR elranatamab[tiab] OR linvoseltamab[tiab])", 0,
        "No indexed randomised report compared belantamab mafodotin against a BCMA CAR-T product or BCMA bispecific antibody.", bcmaRecheckedOn),
      registry(randomized("belantamab AND (ciltacabtagene OR idecabtagene OR teclistamab OR elranatamab OR linvoseltamab)"), 0,
        "No randomised record matched belantamab mafodotin with a BCMA CAR-T product or BCMA bispecific antibody.", undefined, bcmaRecheckedOn),
    ],
  },
  {
    id: "mm-no-first-line-cilta-result", kind: "absence", situation: { ...myeloma, myelomaSetting: ["newly-diagnosed"] },
    intervention: cilta,
    statement: "The searches found no reported randomised result for cilta-cel as part of the first treatment of multiple myeloma.",
    searches: [
      pubmed('(ciltacabtagene[tiab] OR cilta-cel[tiab]) AND "newly diagnosed"[tiab]', 0,
        "No indexed randomised report matched."),
      registry({ "query.intr": "ciltacabtagene autoleucel", "query.term": "newly diagnosed", "filter.advanced": "AREA[DesignAllocation]RANDOMIZED" }, 3,
        "CARTITUDE-5 (NCT04923893, no transplant planned first) and CARTITUDE-6 (NCT05257083, against transplant) are active, no longer recruiting, with no results posted. NCT06577025 compares sequences in which cilta-cel is one component.",
        ["NCT04923893", "NCT05257083"]),
    ],
  },
  {
    id: "mm-no-bcma-sequence", kind: "absence", situation: cohortC,
    statement: "The searches found no randomised evidence establishing the best sequence of BCMA-directed treatments after prior BCMA therapy.",
    searches: [
      pubmed('(teclistamab[tiab] OR elranatamab[tiab] OR bispecific*[tiab]) AND ("prior BCMA"[tiab] OR "prior anti-BCMA"[tiab] OR "after BCMA"[tiab] OR "post-BCMA"[tiab] OR "BCMA-exposed"[tiab])', 0,
        "PubMed dropped the unmatched phrase ‘after BCMA’. No randomised report matched the remaining exposure terms."),
      registry({ "query.term": "AREA[BriefTitle]BCMA AND AREA[BriefTitle]bispecific AND AREA[BriefTitle]CAR" }, 6,
        "RECLAIM is recruiting a single group for linvoseltamab after BCMA CAR-T relapse. It can describe that sequence only. Other records concern bridging or dual-target cells.", ["NCT07009899"]),
    ],
  },
];
