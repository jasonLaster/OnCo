import type { ClaimInput } from "@/lib/reasoning/argument";
import { NODE_POSITIVE, RESIDUAL_GBRCA } from "./situations";

/**
 * What has not been tested, with the searches that looked. Run on 11 December 2026 against the ClinicalTrials.gov v2
 * API and PubMed; every record returned was read by title, status and arms.
 */
const ON = "2026-12-11";
const ctgov = (cond: string, intr: string, term: string | undefined, randomized: boolean) => {
  const q = [`query.cond=${encodeURIComponent(cond)}`, `query.intr=${encodeURIComponent(intr)}`, "pageSize=100"];
  if (term) q.push(`query.term=${encodeURIComponent(term)}`);
  if (randomized) q.push(`filter.advanced=${encodeURIComponent("AREA[DesignAllocation]RANDOMIZED")}`);
  return `https://clinicaltrials.gov/api/v2/studies?${q.join("&")}`;
};
const pubmed = (term: string) => `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(term)}`;
const H2H_PUBMED = "(abemaciclib[tiab] AND ribociclib[tiab]) AND (adjuvant[tiab] OR \"early breast cancer\"[tiab]) AND randomized controlled trial[pt]";
const OLAPARIB_PUBMED = "olaparib[tiab] AND (abemaciclib[tiab] OR ribociclib[tiab] OR palbociclib[tiab] OR \"CDK4/6\"[tiab]) AND (adjuvant[tiab] OR \"early breast cancer\"[tiab])";

export const absenceClaims: ClaimInput[] = [
  {
    id: "hrpos-no-cdk46-head-to-head",
    statement: "No randomized trial has compared abemaciclib with ribociclib, or either with palbociclib, for recurrence after surgery; the choice between them rests on separate trials against endocrine therapy alone, with different populations, schedules and durations.",
    kind: "absence",
    situation: NODE_POSITIVE,
    intervention: ["abemaciclib", "ribociclib"],
    searches: [
      { registry: "clinicaltrials.gov", query: "condition: early breast cancer; intervention: abemaciclib AND ribociclib; randomized allocation",
        url: ctgov("early breast cancer", "abemaciclib AND ribociclib", undefined, true), on: ON, found: 4,
        reading: "None compares the drugs' effect on recurrence after surgery. NCT05826964 and SERENA-6 are metastatic trials; ORACLE-RIPA (NCT05766410) is a 60-patient phase 2 neoadjuvant study of immune changes with all three drugs, status unknown; NCT07706933 (not yet recruiting) compares dalpiciclib with abemaciclib or ribociclib for tolerability." },
      { registry: "clinicaltrials.gov", query: "condition: breast cancer; intervention: abemaciclib AND ribociclib; terms: adjuvant; randomized allocation",
        url: ctgov("breast cancer", "abemaciclib AND ribociclib", "adjuvant", true), on: ON, found: 5,
        reading: "NAVIGATE (NCT07984769), SENIOR (NCT07005557), NCT06065748 and NCT04802759 do not randomize the choice of adjuvant CDK4/6 inhibitor. NCT07706933 lists invasive disease-free survival as a secondary outcome but groups abemaciclib and ribociclib in the same arm, with the choice left to the investigator." },
      { registry: "pubmed", query: H2H_PUBMED, url: pubmed(H2H_PUBMED), on: ON, found: 2,
        reading: "A risk-group analysis (PMID 42185928) and a metastatic trial (PMID 31464525); neither is a head-to-head comparison in early disease." },
    ],
  },
  {
    id: "hrpos-no-cdk46-after-olaparib-gbrca",
    statement: "No randomized trial has tested abemaciclib, ribociclib or palbociclib after or with olaparib in germline BRCA carriers with early hormone-receptor-positive disease; the only registered study giving both is observational.",
    kind: "absence",
    situation: RESIDUAL_GBRCA,
    intervention: ["abemaciclib", "olaparib"],
    searches: [
      { registry: "clinicaltrials.gov", query: "condition: breast cancer; intervention: olaparib AND (abemaciclib OR ribociclib OR palbociclib); terms: adjuvant; any allocation",
        url: ctgov("breast cancer", "olaparib AND (abemaciclib OR ribociclib OR palbociclib)", "adjuvant", false), on: ON, found: 5,
        ongoingTrials: ["NCT07151911"],
        reading: "ROYAL (NCT07151911, recruiting) is observational: patients receiving abemaciclib, olaparib and endocrine therapy. NCT07475923 was withdrawn. AMENDER (NCT05345860), I-SPY (NCT01042379) and PETREMAC (NCT02624973) do not randomize the sequence or the combination." },
      { registry: "pubmed", query: OLAPARIB_PUBMED, url: pubmed(OLAPARIB_PUBMED), on: ON, found: 26,
        reading: "Reviews and commentaries, a real-world study of men (PMID 38472501) and a policy analysis (PMID 40064292); no trial of the sequence or the combination." },
    ],
  },
];
