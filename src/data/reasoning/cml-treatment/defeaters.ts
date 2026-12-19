import type { Defeater } from "@/lib/reasoning/argument";
import { id } from "./cohorts";

function limit(target: string, key: string, statement: string, basis: Defeater["basis"], status: Defeater["status"] = "open"): Defeater {
  return { id: id(key), target: { claim: id(target) }, status, kind: "undercutting", statement, basis };
}
function uncontrolled(key: string, statement: string) {
  return limit(key, key + "-no-control", statement, { result: id(key) });
}

export const defeaters: Defeater[] = [
  uncontrolled("iris-os", "IRIS was randomised, but most people assigned interferon crossed over. This estimate describes the imatinib arm alone."),
  limit("dasision-mmr", "dasision-survival", "The higher cumulative response rate did not establish longer survival.", { claim: id("dasision-os") }, "residual"),
  limit("enestnd-deep-10y", "enestnd-survival", "Deeper responses did not establish a survival advantage.", { claim: id("enestnd-os") }, "residual"),
  limit("bfore-mmr", "bfore-survival", "The survival comparison could not be formally tested under the trial’s testing plan.", { claim: id("bfore-os") }, "residual"),
  limit("asc4first-mmr", "asc4first-os-maturity",
    "Molecular response is a surrogate. Follow-up in this report cannot establish longer overall survival with asciminib.",
    { quote: { label: "ASC4FIRST follow-up", url: "https://pubmed.ncbi.nlm.nih.gov/38820078/", checkedOn: "2026-12-12",
      text: "The median follow-up was 16.3 months in the asciminib group and 15.7 months in the investigator-selected TKI group." } }),
  limit("asc4first-mmr", "asc4first-comparator",
    "The pooled comparison cannot establish superiority over each second-generation drug.",
    { quote: { label: "ASC4FIRST study objectives", url: "https://pubmed.ncbi.nlm.nih.gov/38820078/", checkedOn: "2026-12-12",
      text: "Direct comparison between asciminib and second-generation TKIs was not a primary objective." } }, "residual"),
  limit("asc4first-imatinib", "asc4first-imatinib-os-maturity", "The imatinib stratum measured molecular response. Longer survival remains unproven.", { result: id("asc4first-imatinib") }),
  limit("asc4first-second-generation", "asc4first-second-generation-os-maturity", "This secondary molecular endpoint cannot establish a survival benefit.", { result: id("asc4first-second-generation") }),
  limit("ascembl-stop", "ascembl-stop-limit", "These counts include everyone who stopped because of an adverse event, even if the main reason recorded for stopping was different.",
    { result: "40334072-ae-stop" }, "residual"),
  limit("ascembl-severe", "ascembl-severe-limit", "Median treatment duration was longer with asciminib. The counts do not adjust for time on treatment.",
    { result: "40334072-severe" }, "residual"),
  limit("ascembl-24w", "ascembl-24w-os-maturity", "The early molecular response difference cannot establish a survival gain.",
    { claim: id("ascembl-os") }),
  limit("ascembl-96w", "ascembl-os-maturity", "The later response difference is still a surrogate. The available survival estimates do not show longer life with asciminib.",
    { claim: id("ascembl-os") }),
  limit("ascembl-96w", "ascembl-mutations", "The comparison excludes people known to have T315I or V299L.",
    { quote: { label: "ASCEMBL exclusion criteria", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9991909/", checkedOn: "2026-12-12",
      text: "Those harboring T315I or V299L BCR::ABL1 mutations prior to study entry were ineligible." } }, "residual"),
  uncontrolled("pace-mmr", "PACE had no control arm. Its response rate cannot establish benefit over another inhibitor."),
  uncontrolled("pace-os", "Without a control arm the observed survival cannot show how much ponatinib prolonged life."),
  uncontrolled("pace-aoe", "There was no control arm. The cumulative rate includes different exposure durations and cannot measure excess risk versus another drug."),
  limit("optic-response", "optic-dose", "Each dose group was assessed against a response threshold. The trial cannot isolate the effect of reducing the dose from that of the starting dose.",
    { result: id("optic-response") }, "residual"),
  limit("optic-t315i", "optic-subgroup", "Small mutation subgroups limit precision. The cumulative response by a visit differs from response at that visit.",
    { result: id("optic-t315i") }),
  uncontrolled("asciminib-t315i", "The asciminib cohort had no control arm. Prior ponatinib exposure does not provide a randomised comparison."),
  uncontrolled("asciminib-t315i-prior-ponatinib", "There was no control group. Prior ponatinib use was not randomised, so these response rates cannot show that ponatinib caused the difference."),
  uncontrolled("stim1-remission", "No group continued imatinib for comparison. Only patients with sustained undetectable disease stopped."),
  uncontrolled("euro-ski-24m", "This was an interim analysis without a control group continuing treatment."),
  uncontrolled("euro-ski-36m", "There was no continuing-treatment control. Participants had already maintained a deep response and had molecular follow-up."),
];
