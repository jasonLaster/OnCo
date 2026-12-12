import type { ClaimInput } from "@/lib/reasoning/argument";
import { fgfr, high } from "./situations";

// Labels quoted as DailyMed prints them, read on 2026-12-11. Both biliary indications are accelerated approvals.
export const regulatoryClaims: ClaimInput[] = [
  {
    id: "btc-us-label-pemigatinib", kind: "practice", situation: fgfr,
    statement: "The US approval of pemigatinib for cholangiocarcinoma with an FGFR2 fusion or rearrangement is an accelerated approval based on response rate and duration of response, and continued approval may depend on a confirmatory trial.",
    intervention: ["pemigatinib"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "FDA, Pemazyre label (DailyMed)", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=9e1f2222-1d89-4e63-989c-ccebe2ab1eb4", checkedOn: "2026-12-11", text: "PEMAZYRE is indicated for the treatment of adults with previously treated, unresectable locally advanced or metastatic cholangiocarcinoma with a fibroblast growth factor receptor 2 (FGFR2) fusion or other rearrangement as detected by an FDA-approved test [see Dosage and Administration ( 2.1 )] . This indication is approved under accelerated approval based on overall response rate and duration of response [see Clinical Studies ( 14.1 )]. Continued approval for this indication may be contingent upon verification and description of clinical benefit in a confirmatory trial(s)" } },
    ],
  },
  {
    id: "btc-us-label-zanidatamab", kind: "practice", situation: high,
    statement: "The US approval of zanidatamab for HER2-positive (IHC 3+) biliary tract cancer after earlier treatment is an accelerated approval based on response rate and duration of response, and continued approval may depend on a confirmatory trial.",
    intervention: ["zanidatamab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "FDA, Ziihera label (DailyMed)", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=ae5d9425-fae5-4541-a158-150998343348", checkedOn: "2026-12-11", text: "ZIIHERA, as a single agent, is indicated for the treatment of adults with previously treated, unresectable or metastatic HER2-positive (IHC 3+) biliary tract cancer (BTC), as detected by an FDA-authorized test [see Dosage and Administration ( 2.1 )] . This indication is approved under accelerated approval based on overall response rate and duration of response [see Clinical Studies ( 14.2 )] . Continued approval for this indication may be contingent upon verification and description of clinical benefit in a confirmatory trial(s)" } },
    ],
  },
];
