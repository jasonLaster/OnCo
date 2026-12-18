import type { Defeater } from "@/lib/reasoning/argument";

const checkedOn = "2026-12-11";
export const defeaters: Defeater[] = [
  {
    id: "mm-maia-age-limit", target: { claim: "mm-maia-age" }, kind: "undercutting", status: "residual",
    statement: "The age groups overlap. Separate estimates cannot establish whether benefit varies by age.",
    basis: { result: "p174-maia-age" },
  },
  {
    id: "mm-imroz-control", target: { claim: "mm-imroz-pfs" }, kind: "undercutting", status: "residual",
    statement: "IMROZ compared adding isatuximab to VRd with VRd alone. It cannot establish an advantage over another anti-CD38 regimen such as VRd with daratumumab.",
    basis: { quote: { label: "IMROZ, Methods", checkedOn, url: "https://pubmed.ncbi.nlm.nih.gov/38832972/",
      text: "to receive either isatuximab plus VRd or VRd alone." } },
  },
  {
    id: "mm-perseus-strategy", target: { claim: "mm-perseus-pfs" }, kind: "undercutting", status: "residual",
    statement: "Daratumumab differed during induction, consolidation and maintenance. PERSEUS cannot isolate the effect of adding it during maintenance alone.",
    basis: { quote: { checkedOn, label: "PERSEUS, Methods", url: "https://pubmed.ncbi.nlm.nih.gov/38084760/",
      text: "In this phase 3 trial, we randomly assigned 709 transplantation-eligible patients with newly diagnosed multiple myeloma to receive either subcutaneous daratumumab combined with VRd induction and consolidation therapy and with lenalidomide maintenance therapy (D-VRd group) or VRd induction and consolidation therapy and lenalidomide maintenance therapy alone (VRd group)." } },
  },
  {
    id: "mm-different-backbone", target: { claim: "mm-cassiopeia-response" }, kind: "undercutting", status: "residual",
    statement: "CASSIOPEIA used thalidomide and measured stringent response after transplant. The PERSEUS lenalidomide strategy and its complete response endpoint differ.",
    basis: { result: "mm-perseus-cr" },
  },
  {
    id: "mm-cepheus-mix", target: { claim: "mm-cepheus-pfs" }, kind: "undercutting", status: "residual",
    statement: "The combined result cannot establish the size of benefit in people who chose to defer transplant.",
    basis: { quote: { checkedOn, label: "CEPHEUS, abstract", url: "https://pubmed.ncbi.nlm.nih.gov/39910273/",
      text: "Some 395 patients with transplant-ineligible or transplant-deferred NDMM were randomly assigned to eight cycles of D-VRd or VRd followed by D-Rd or Rd until progression." } },
  },
  {
    id: "mm-quadruplet-ranking", target: { claim: "mm-quadruplet-choice" }, kind: "undercutting", status: "open",
    statement: "The two trials provide no direct estimate of which quadruplet delays progression longer.",
    basis: { claim: "mm-no-quadruplet-comparison" },
  },
  {
    id: "mm-infusion-selection", target: { claim: "mm-cartitude-harms" }, kind: "undercutting", status: "residual",
    statement: "The toxicity denominator excludes people assigned cilta-cel who never reached infusion. It cannot capture all risks from the time of assignment.",
    basis: { result: "mm-cartitude-crs" },
  },
  {
    id: "mm-delayed-neurotoxicity", target: { claim: "mm-cartitude-neurology" }, kind: "undercutting", status: "residual",
    statement: "Cranial nerve palsy may appear after the usual ICANS window. The onset estimate pools CARTITUDE-1, -2 and -4 and cannot be assigned to CARTITUDE-4 alone.",
    basis: { quote: { checkedOn, label: "Rodríguez-Otero et al., pooled CARTITUDE cranial nerve palsy analysis, Results", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12658040/",
      text: "Median time to onset was 22 days (range, 17–101) after cilta-cel." } },
  },
  {
    id: "mm-karmma-crossover", target: { claim: "mm-karmma-os" }, kind: "undercutting", status: "residual",
    statement: "Later ide-cel in the control arm limits what survival by assignment can say about never receiving ide-cel. Estimates adjusted for crossover favoured ide-cel and depend on modelling assumptions.",
    basis: { quote: { checkedOn, label: "Updated KarMMa-3, abstract", url: "https://pubmed.ncbi.nlm.nih.gov/39197072/",
      text: "Two prespecified analyses adjusting for crossover showed OS favoring ide-cel." } },
  },
  {
    id: "mm-magnetismm-lines", target: { claim: "mm-magnetismm-response" }, kind: "undercutting", status: "residual",
    statement: "The trial summary describes at least three previous lines. The paper includes patients with two and reports a pooled response rate.",
    basis: { quote: { checkedOn, label: "MagnetisMM-3, baseline characteristics", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10504075/",
      text: "Patients had received a median of 5 (range: 2–22) prior lines of therapy, 96.7% had triple-class refractory disease and 42.3% had penta-drug refractory disease (refractory to at least two proteasome inhibitors, two immunomodulatory drugs and one anti-CD38 antibody)." } },
  },
  {
    id: "mm-cohort-c-mix", target: { claim: "mm-majestec-c-response" }, kind: "undercutting", status: "residual",
    statement: "The cohort includes overlapping prior therapies. Its pooled rate cannot predict response specifically after CAR-T or after a previous bispecific.",
    basis: { quote: { checkedOn, label: "MajesTEC-1 cohort C, abstract", url: "https://pubmed.ncbi.nlm.nih.gov/39172760/",
      text: "Prior anti-BCMA therapy included ADC (n = 29), CAR-T (n = 15), or both (n = 4)." } },
  },
  {
    id: "mm-bcma-ranking", target: { claim: "mm-bcma-choice", assumption: "separate-studies-read-side-by-side" }, kind: "undercutting", status: "open",
    statement: "The CAR-T trials have different controls and entry criteria. The single-arm bispecific studies cannot resolve which treatment gives better outcomes.",
    basis: { claim: "mm-no-bcma-head-to-head" },
  },
  {
    id: "mm-majestec-response-no-control", kind: "undercutting", status: "open", target: { claim: "mm-majestec-response" },
    statement: "Every participant received teclistamab. The response rate has no concurrent comparison, so it cannot rank teclistamab against CAR-T or another bispecific antibody.",
    basis: { result: "mm-majestec-orr" },
  },
  {
    id: "mm-majestec-duration-no-control", kind: "undercutting", status: "open", target: { claim: "mm-majestec-duration" },
    statement: "The time without progression has no concurrent comparison. It cannot show how long the same people would have gone without progression on another treatment.",
    basis: { result: "mm-majestec-pfs" },
  },
  {
    id: "mm-magnetismm-duration-no-control", kind: "undercutting", status: "open", target: { claim: "mm-magnetismm-duration" },
    statement: "The time without progression has no concurrent comparison. It cannot show how long the same people would have gone without progression on another treatment.",
    basis: { result: "mm-magnetismm-pfs" },
  },
];
