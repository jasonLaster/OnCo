import type { Defeater } from "@/lib/reasoning/argument";

const checkedOn = "2026-12-11";

export const defeaters: Defeater[] = [
  { id: "stopcap-arpi-os-context", kind: "undercutting", status: "residual",
    target: { claim: "mprost-stopcap-arpi-os", result: "stopcap-arpi-os" }, basis: { result: "stopcap-arpi-os" },
    statement: "Individual participant data were available for only part of the eligible population. The pooled analysis includes trials also reported separately." },
  {
    id: "mprost-stopcap-availability", target: { claim: "mprost-stopcap-arpi-os" }, kind: "undermining", status: "residual",
    statement: "Some eligible trials did not contribute participant data. The pooled estimate may not represent all trials, particularly those testing receptor inhibitors.",
    basis: { result: "stopcap-arpi-os" },
  },
  {
    id: "mprost-arches-follow-up", target: { claim: "mprost-arches-os" }, kind: "undermining", status: "residual",
    statement: "The five-year survival analysis was post hoc. Its nominal significance does not provide an independent confirmatory test.",
    basis: { result: "arches-os-5y" },
  },
  {
    id: "mprost-psmafore-follow-up", target: { claim: "mprost-psmafore-rpfs" }, kind: "undermining", status: "residual",
    statement: "The updated estimate follows the same randomized patients beyond the primary analysis. The two analyses cannot count as independent tests.",
    basis: { result: "psmafore-rpfs-updated" },
  },
  {
    id: "mprost-arasens-control", target: { claim: "mprost-arasens-os" }, kind: "undercutting", status: "residual",
    statement: "The control group received androgen deprivation and docetaxel without an androgen receptor pathway inhibitor (ARPI). ARASENS cannot tell us whether adding docetaxel to androgen deprivation plus an ARPI prolongs life.",
    basis: { quote: { label: "ARASENS, Methods", checkedOn, url: "https://pubmed.ncbi.nlm.nih.gov/35179323/",
      text: "or matching placebo, both in combination with androgen-deprivation therapy and docetaxel." } },
  },
  {
    id: "mprost-chaarted-volume", target: { claim: "mprost-chaarted-os" }, kind: "undercutting", status: "residual",
    statement: "The whole-trial CHAARTED benefit came from high-volume disease. In low-volume disease the estimate was centred on no effect, and leaned towards harm once metastases had followed earlier local treatment.",
    basis: { claim: "mprost-chaarted-low-volume" },
  },
  {
    id: "mprost-latitude-high-risk", target: { claim: "mprost-latitude-os" }, kind: "undercutting", status: "residual",
    statement: "LATITUDE enrolled only newly diagnosed disease with at least two high-risk features. Its estimate does not extend to lower-risk or metachronous disease.",
    basis: { quote: { label: "Fizazi et al., Lancet Oncol 2019, abstract", checkedOn, url: "https://doi.org/10.1016/s1470-2045(19)30082-8",
      text: "Eligible patients (men aged ≥18 years) had newly diagnosed, histologically or cytologically confirmed prostate cancer with metastases, Eastern Cooperative Oncology Group (ECOG) performance status of 0-2, and at least two of the three high-risk prognostic factors (Gleason score of ≥8, presence of three or more lesions on bone scan, or presence of measurable visceral metastasis except lymph node metastasis)." } },
  },
  {
    id: "mprost-enzamet-docetaxel", target: { claim: "mprost-enzamet-os" }, kind: "undercutting", status: "residual",
    statement: "ENZAMET allowed concurrent docetaxel at the doctor's and patient's choice, so for some men the comparison added enzalutamide to docetaxel rather than to hormone therapy alone. Docetaxel itself was not randomised.",
    basis: { quote: { label: "Sweeney et al., Lancet Oncol 2023, abstract", checkedOn, url: "https://doi.org/10.1016/s1470-2045(23)00063-3",
      text: "Concurrent docetaxel (75 mg/m 2 intravenously) was allowed for up to six cycles once every 3 weeks, at the discretion of participants and physicians." } },
  },
  {
    id: "mprost-peace1-de-novo", target: { claim: "mprost-peace1-os" }, kind: "undercutting", status: "residual",
    statement: "PEACE-1 enrolled only de novo metastatic disease. It gives no estimate for an abiraterone triplet after earlier local treatment.",
    basis: { quote: { label: "Fizazi et al., Lancet 2022, abstract", checkedOn, url: "https://doi.org/10.1016/s0140-6736(22)00367-1",
      text: "Eligible patients were male, aged 18 years or older, with histologically confirmed or cytologically confirmed de novo metastatic prostate adenocarcinoma, and an Eastern Cooperative Oncology Group performance status of 0-1 (or 2 due to bone pain)." } },
  },
  {
    id: "mprost-arasens-de-novo", target: { claim: "mprost-arasens-os" }, kind: "undercutting", status: "residual",
    statement: "Most ARASENS patients had metastases at diagnosis, so the trial says little about a triplet when metastases follow earlier local treatment.",
    basis: { quote: { label: "Smith et al., NEJM 2022, abstract", checkedOn, url: "https://doi.org/10.1056/nejmoa2119115",
      text: "The primary analysis involved 1306 patients (651 in the darolutamide group and 655 in the placebo group); 86.1% of the patients had disease that was metastatic at the time of the initial diagnosis." } },
  },
  {
    id: "mprost-triplet-control", target: { claim: "mprost-triplet-bridge", assumption: "docetaxel-still-helps-on-modern-hormone-therapy" }, kind: "undercutting", status: "open",
    statement: "Both triplet trials gave docetaxel to every patient and randomised the hormone-pathway drug. Whether docetaxel adds anything to hormone therapy plus a hormone-pathway drug is the open question, and the recruiting trials that test it have not reported.",
    basis: { claim: "mprost-no-triplet-vs-arpi-doublet" },
  },
  {
    id: "mprost-card-early-progression", target: { claim: "mprost-cross-resistance", assumption: "switch-shortfall-generalises-across-the-class" }, kind: "undercutting", status: "open",
    statement: "CARD selected men whose disease progressed within a year on the first hormone-pathway drug, after docetaxel. Whether a switch does as poorly after a long first response is not tested.",
    basis: { quote: { label: "de Wit et al., NEJM 2019, abstract", checkedOn, url: "https://doi.org/10.1056/nejmoa1911206",
      text: "The efficacy and safety of cabazitaxel, as compared with an androgen-signaling-targeted inhibitor (abiraterone or enzalutamide), in patients with metastatic castration-resistant prostate cancer who were previously treated with docetaxel and had progression within 12 months while receiving the alternative inhibitor (abiraterone or enzalutamide) are unclear." } },
  },
  {
    id: "mprost-vision-no-chemotherapy", target: { claim: "mprost-vision-os" }, kind: "undercutting", status: "residual",
    statement: "VISION's standard care could not include chemotherapy. It shows Lu-PSMA-617 beats care without chemotherapy, not that it beats cabazitaxel.",
    basis: { quote: { label: "Sartor et al., NEJM 2021, abstract", checkedOn, url: "https://doi.org/10.1056/nejmoa2107322",
      text: "Protocol-permitted standard care excluded chemotherapy, immunotherapy, radium-223 ( 223 Ra), and investigational drugs." } },
  },
  {
    id: "mprost-psmafore-crossover", target: { claim: "mprost-psmafore-os" }, kind: "undercutting", status: "residual",
    statement: "Most men assigned to switch hormone-pathway drug later received Lu-PSMA-617, so the intention-to-treat survival comparison is a comparison of timing, not of treatment against none.",
    basis: { quote: { label: "Fizazi et al., Ann Oncol 2025, abstract", checkedOn, url: "https://doi.org/10.1016/j.annonc.2025.07.003",
      text: "Patients were randomized to 177 Lu-PSMA-617 or ARPI change (n = 234 each): 141/234 participants (60.3%) randomized to ARPI change crossed over (75.4% of those with centrally confirmed radiographic progression)." } },
  },
  {
    id: "mprost-therap-not-equivalence", target: { claim: "mprost-therap-os" }, kind: "undercutting", status: "residual",
    statement: "TheraP was a phase 2 trial built around PSA response. Similar restricted mean survival is not evidence that the two treatments are equivalent.",
    basis: { claim: "mprost-no-lu-vs-cabazitaxel-os-rct" },
  },
];
