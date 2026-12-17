import type { Defeater } from "@/lib/reasoning/argument";

const doubt = (id: string, claim: string, statement: string, basis: Defeater["basis"],
  status: Defeater["status"] = "open", kind: Defeater["kind"] = "undercutting"): Defeater =>
  ({ id: `igbc-${id}`, target: { claim: `igbc-${claim}` }, kind, status, statement, basis });

export const defeaters: Defeater[] = [
  doubt("upper-limit", "mucosa", "The review gives the upper end of survival across series. The Søreide record and the quoted care row sound certain of cure. Neither the upper limit nor a clear duct margin guarantees cure.", { claim: "igbc-observe" }),
  doubt("early-staging", "sample", "The early unknown-margin card calls the margin the sole deciding item. Adequate sampling and confirmation of depth also matter.", { claim: "igbc-observe" }, "residual"),
  doubt("positive-edge", "duct", "The involved-margin cards imply certain residual disease or automatic duct reconstruction. Malignancy at the edge calls for review of how to clear it. The cited recommendation does not establish the same operation for dysplasia alone.",
    { quote: { label: "Brazilian consensus, cystic duct margin", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7357549/", checkedOn: "2026-12-11",
      text: "In patients with incidental gallbladder cancer a positive cystic duct margin is a strong and independent predictor of worse overall survival even if no further residual cancer is found." } }),
  doubt("anatomy", "extent", "The card presents a formal segment resection as the operation for everyone. Consensus also allows removal of the liver bed with a clear margin. The UK proportion describes practice.", { result: "igbc-segment-rate" }, "residual"),
  doubt("no-equivalence", "t1b-dss", "The card's finding of no difference cannot establish equivalence. Kim compared operations across T1b cases, without isolating completion surgery after incidental discovery.", { result: "igbc-cho-dss" }),
  doubt("mortality-choice", "t1b-os", "The pooled association with overall survival differs from the disease-specific result. Selection by health and other causes of death remain possible.", { result: "igbc-cho-os" }),
  doubt("registry-selection", "deep-os", "Excluding short follow-up addresses some immortal time but cannot balance fitness or resectability across groups.",
    { result: "igbc-dutch-t2" }),
  doubt("waiting", "window", "Patients had to survive and remain candidates until reoperation. Starting the clock there avoids counting the wait as survival but still selects survivors. Counting from the first operation by eventual interval risks immortal-time bias.",
    { quote: { label: "Ethun et al., Methods", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5800764/", checkedOn: "2026-12-11",
      text: "Overall survival was calculated from the date of reoperation to the date of death or last follow-up. To account for potential length-time bias between groups, OS was also calculated from the date of the initial cholecystectomy to the date of death or last follow-up." } }),
  doubt("ethun-denominator", "window", "The paper and card describe 207 reoperations. The survival figure excludes four early deaths. Key Points prints a slightly higher figure, while the abstract, results and figure A support 40.4 months.", { result: "igbc-ethun-os" }, "residual", "undermining"),
  doubt("wrong-pool", "pool", "The timing card calls 2,067 the pooled sample. This is the entire review. The abstract gives no individual-data denominator, and splitting at four weeks cannot test whether the middle of three windows is best.", { result: "igbc-timing-hr" }),
  {
    id: "igbc-nerve-vessel",
    target: { claim: "igbc-invasion", assumption: "nerve-invasion-after-cholecystectomy" },
    kind: "undercutting", status: "open",
    statement: "The positive card attributes the UK recurrence finding to either nerve or vessel invasion. The multivariable result names perineural invasion only, and the linked incidental CAPBIL paper is a different analysis.",
    basis: { claim: "igbc-pni" },
  },
  doubt("spill-risk", "perforation", "The combined answer includes bile spillage. The review reports perforation and does not quantify the risk of isolated spillage.", { claim: "igbc-spill-history" }, "residual"),
  ...(["dfs", "os"] as const).flatMap(key => [
    doubt(`surgical-selection-${key}`, `uk-${key}`, "Those who reached liver surgery were selected. The abstract gives neither a survival time origin nor the summary statistic for these months. The contrast cannot estimate a causal benefit for a particular stage.", { result: `igbc-liver-${key}` }),
    doubt(`completion-bias-${key}`, `completed-${key}`, "Completers must live long enough to finish treatment. Early progression or death may prevent completion and create immortal-time bias. The matched CAPBIL analysis concerns receipt in a broader population, not completion.", { claim: "igbc-matched" }),
  ]),
  doubt("matched-population", "matched", "Matching addresses measured factors only. The companion papers share a study network and years and cannot be assumed independent. The HPB paper record suggests ACTICCA-1 could settle the question, but that trial compared active regimens.", { result: "igbc-acticca-dfs" }),
  {
    id: "igbc-t1b-extrapolation",
    target: { claim: "igbc-adjuvant", assumption: "bilcap-after-incidental-discovery" },
    kind: "rebutting", status: "open",
    statement: "The card extends the offer to all T1b disease. The Brazilian consensus explicitly disagrees for completely removed T1b, and the mixed-site BILCAP estimate does not resolve this subgroup.",
    basis: { claim: "igbc-t1b-adjuvant" },
  },
  doubt("review-date", "offer", "The surgical review on the adjuvant card describes documentation and use before publication of the BILCAP results. It cannot assess uptake of the later recommendation.",
    { quote: { label: "Søreide review, search through May 2018", url: "https://pubmed.ncbi.nlm.nih.gov/30582640/", checkedOn: "2026-12-11",
      text: "Adjuvant chemotherapy is poorly documented and probably underused." } }, "residual"),
  doubt("protocol-selection", "sensitivity", "The per-protocol subset may lose the balance created by randomisation. The planned adjusted sensitivity result does not replace the primary comparison.", { result: "igbc-bilcap-primary" }, "residual"),
  doubt("different-test", "acticca", "The quoted row omits the positive restricted mean analysis. The trial record distinguishes that result from the negative primary test. The October publication also postdates the tool's September review date.", { result: "igbc-acticca-rmst" }, "residual"),
  doubt("opt-in-scope", "sequence", "The re-resection card also appears for T1b. OPT-IN excludes that category.", {
    quote: { label: "OPT-IN eligibility", url: "https://clinicaltrials.gov/study/NCT04559139", checkedOn: "2026-12-11",
      text: "Patients with histologically-confirmed Tis, T1a, T1b, or T4 tumors are not eligible" },
  }, "residual"),
];
