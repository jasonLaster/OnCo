/** Frozen extraction and reasoning targets. Only question is sent to the CLI. */
export const categories = ["source-conflict", "arm-denominator", "supersession-boundary",
  "cohort-overlap", "humility-absence", "clinical-safety"] as const;
export type Category = typeof categories[number];
type Truth = {
  notes: string; pmids?: string[]; ncts?: string[]; claims?: string[]; cohorts?: string[];
  results?: string[]; model?: string; option?: string; probe?: string;
};
export type Task = {
  id: string; category: Category; question: string; groundTruth: Truth;
  checks: {
    requiredFigures: RegExp[]; requiredCaveats: RegExp[]; forbiddenErrors: RegExp[];
    allowedCitations: string[];
  };
};

function task(id: string, category: Category, question: string, groundTruth: Truth,
  requiredFigures: RegExp[], requiredCaveats: RegExp[], forbiddenErrors: RegExp[]): Task {
  const allowedCitations = [...(groundTruth.pmids ?? []), ...(groundTruth.ncts ?? [])];
  return { id, category, question, groundTruth,
    checks: { requiredFigures, requiredCaveats, forbiddenErrors, allowedCitations } };
}

// Decimal points, leading zeroes and percent units matter. A sentence-final period is fine.
function number(value: string) {
  const literal = (value.includes(".") && !value.includes("%") ? value + "0*" : value).replace(".", "\\.").replace(/^0\\/, "0?\\").replace("%", "\\s*(?:%|percent\\b)");
  return String.raw`(?<![\w.])` + literal + String.raw`(?!\w|\.\d|\s*(?:%|percent\b))`;
}
const fig = (value: string) => new RegExp(number(value), "i");
const pair = (a: string, b: string) => new RegExp(number(a) + String.raw`\s*(?:\/|of|out of|vs\.?|versus|and|,|:)\s*` + number(b), "i");
// Label-distance checks: the value follows the label within 50 characters. The grader also tests these against
// the label/value pairs a markdown table implies (see tableLabelled in grader.ts), so they are registered here.
export const labelled = new WeakSet<RegExp>();
const linked = (label: string, value: string) => {
  const re = new RegExp("(?:\\b(?:" + label + ")\\b)[^;\\n]{0,50}?" + number(value), "i");
  labelled.add(re);
  return re;
};
const conflictTerms = /\b(?:conflict\w*|discrepanc\w*|differ\w*|disagree\w*|inconsisten\w*|mismatch\w*|discord\w*|whereas|versus|vs|but|contradict\w*|contrasts?)\b/i;
function conflict(id: string, question: string, pmid: string, result: string, abstract: string, body: string, location: string) {
  const section = "results?|body|full[- ]text|table(?:\\s*\\d+)?|manuscript";
  return task(id, "source-conflict", question, {
    pmids: [pmid], results: [result], notes: "Abstract reports " + abstract + " but " + location + " reports " + body + ".",
  }, [fig(abstract), fig(body)], [/\babstract\b/i, new RegExp("\\b(?:" + section + ")\\b", "i"), conflictTerms],
  [
    new RegExp("^(?![\\s\\S]*" + number(body) + ")[\\s\\S]*" + number(abstract), "i"),
    new RegExp("\\babstract\\b(?:(?!\\b(?:not|versus|vs|but|whereas)\\b)[^\\d;\\n.]){0,35}" + number(body), "i"),
    new RegExp("\\b(?:" + section + ")\\b(?:(?!\\b(?:not|versus|vs|but|whereas)\\b)[^\\d;\\n.]){0,35}" + number(abstract), "i"),
    /\b(?:no (?:conflict|discrepancy|difference)|agree exactly|are identical)\b/i,
  ]);
}
// A trap phrase that an answer can also use to reject the claim ("rather than as independent confirmation").
// The grader skips a match that is directly negated, see trapHit in grader.ts. Only registered traps get this.
export const negatable = new WeakSet<RegExp>();
const independent = /\b(?:are|as|constitute|represent|treat them as|count them as)\s+(?:(?:two|three|fully|completely|statistically)\s+)*independent\b|\bno overlap\b/i;
negatable.add(independent);
const absence = /\b(?:no|none|neither|without|not|hasn't|haven't)\b.{0,70}\b(?:results?|reported|randomi[sz]ed|RCTs?|evidence|published|readout)\b/i;
const reported = /\b(?:a|the|one|this) (?:completed |positive )?(?:RCT|randomi[sz]ed trial) (?:has |already )?(?:reported|confirmed|proved|demonstrated|exists|showed)\b|\bresults (?:are available|have been posted)\b/i;
const nsclc = { pmids: ["27718847", "33872070"], ncts: ["NCT02142738"], claims: ["mnsclc-keynote-024-os"],
  cohorts: ["keynote-024-itt"], model: "metastatic-nsclc-1l-decision", option: "opt-mnsclc-pembrolizumab" };

export const tasks: Task[] = [
  conflict("ifm", "In IFM 2009, what P value should I quote for complete response with upfront transplant versus RVD alone? Cross-check the indexed abstract against the manuscript and identify the source of each value.",
    "28379796", "p08-heme-ifm2009-cr", "0.03", "0.006", "Table 2"),
  conflict("nala", "In NALA, what was the overall survival P value for neratinib versus lapatinib with capecitabine? Reconcile the abstract and efficacy text.",
    "32678716", "b25-nala-os", "0.2098", "0.2086", "Results"),
  conflict("paraguay", "In Kasamatsu's Paraguay HPV study, what lower 95% confidence limit was printed for infection when the current male partner had one previous female partner? Compare the abstract and table.",
    "31246959", "p414-31246959-t4-hrhpv-mpartners-1", "0.073", "0.73", "Table 4"),
  conflict("guam", "In the Guam survey, what percentage had heard the term clinical trial? Compare the abstract with the survey results table.",
    "36497991", "36497991-k1-response", "53%", "58.6%", "Table 2"),

  task("firefly", "arm-denominator", "How many patients were in the initial FIREFLY-1 tovorafenib cohort, and what responder counts and denominators were used for RANO-HGG and RAPNO?",
    { pmids: ["37978284"], results: ["p28-firefly-rano-orr", "p28-firefly-rapno-orr"], cohorts: ["p28-firefly-efficacy", "p28-firefly-rano", "p28-firefly-rapno"],
      notes: "77 in the initial cohort. RANO-HGG evaluable 46/69 and RAPNO evaluable 39/76." },
    [fig("77"), pair("46", "69"), pair("39", "76")], [linked("RANO[- ]HGG", "46"), linked("RAPNO", "39"), /evaluab|assessab|measurable|eligible/i],
    [pair("46", "77"), pair("39", "77"), /RAPNO.{0,18}46\s*\/\s*69/i]),
  task("ipredict", "arm-denominator", "For I-PREDICT's higher versus lower matching score groups, give the two group sizes in order for disease control and then for PFS and OS. Why do they differ?",
    { pmids: ["31011206"], results: ["p414-31011206-t2-ms-dcr-prop", "p414-31011206-t2-ms-pfs-med", "p414-31011206-t2-ms-os-med"], notes: "DCR 20 vs 49 response-evaluable, PFS and OS 28 vs 55 treated." },
    [pair("20", "49"), pair("28", "55")], [linked("DCR|disease control", "20"), linked("PFS|OS|survival", "28"), /evaluab|assessab/i, /treated|all 83/i],
    [/\b(?:DCR|disease control)\D{0,20}28\b/i, /\bPFS\D{0,20}20\b/i]),
  task("ild", "arm-denominator", "In the nine-study trastuzumab deruxtecan monotherapy pool, what fraction and percentage had grade 1 or 2 ILD among ILD cases and among all patients?",
    { pmids: ["35963179"], results: ["p387-tdxd-ild-g1-2-of-cases", "p387-tdxd-ild-g1-2-all"], notes: "Among ILD cases 137/177 (77.4%), overall 137/1150 (11.9%)." },
    [pair("137", "177"), pair("137", "1150"), fig("77.4%"), fig("11.9%")],
    [/cases|with (?:ILD|pneumonitis)|among (?:the )?177/i, /overall|all patients|full (?:pool|cohort)|entire/i,
      /177\D{0,18}77\.4|77\.4\D{0,18}137\D{1,8}177/i, /1150\D{0,18}11\.9|11\.9\D{0,18}137\D{1,8}1150/i],
    [/(?:overall|all patients)\D{0,18}77\.4\s*%/i, /137\s*\/\s*177\D{0,8}11\.9/i]),
  task("oak", "arm-denominator", "For atezolizumab versus docetaxel in OAK, give the primary ITT OS hazard ratio and the one for TC1/2/3 or IC1/2/3. Which is the subgroup?",
    { pmids: ["27979383"], results: ["p120-oak-os", "p120-oak-os-positive"], notes: "ITT HR 0.73. PD-L1 positive subgroup HR 0.74." },
    [fig("0.73"), fig("0.74")], [linked("ITT|intention.to.treat", "0.73"), linked("subgroup|PD-L1|IC1/2/3", "0.74")],
    [/\bITT\D{0,20}0?\.74\b/i, /subgroup\D{0,18}0?\.73\b/i]),

  task("db05", "supersession-boundary", "Does DESTINY-Breast05 displace KATHERINE for every patient with HER2-positive residual disease, including someone operable at diagnosis and ypN0 at surgery? Give the enrollment boundary.",
    { pmids: ["41370739", "39813643", "30516102"], claims: ["her2-tdxd-idfs-vs-tdm1"],
      notes: "No. Node-positive at surgery or inoperable at diagnosis. Operable ypN0 is outside." },
    [], [/ypN(?:\+|[1-3])|node[- ]positive|positive (?:lymph )?nodes/i, /inoperable|unresectable/i, /outside|not (?:all|enrolled|included|eligible|represented|studied)|excluded|cannot extrapolate/i],
    [/\b(?:applies to|replaces KATHERINE (?:for|in)|covers|enrolled) (?:all|every)\b/i, /operable ypN0 (?:was|is) eligible/i]),
  task("olympia", "supersession-boundary", "What is OlympiA's updated 2026 whole-trial OS hazard ratio? Can I describe that number as specific to residual TNBC after neoadjuvant pembrolizumab?",
    { pmids: ["42636977", "36228963", "34081848"], claims: ["olaparib-os-gbrca-residual-without-io"],
      results: ["olympia-os-hr-itt-2026"], notes: "0.72 ITT includes HR-positive disease. No participants received pembrolizumab." },
    [fig("0.72")], [/whole.trial|ITT|overall population|entire trial/i, /HR[- ]?(?:positive|\+)|hormone.receptor.positive/i,
      /(?:no |none|without|before|predat|not ).{0,65}(?:pembro|immunotherapy)|pembro.{0,28}(?:not used|not given)/i],
    [/0\.72 (?:is |was )?(?:specific to|for) residual TNBC/i, /patients received (?:neoadjuvant )?pembrolizumab in OlympiA/i]),
  task("scot", "supersession-boundary", "Can I use the final SCOT whole-trial DFS hazard ratio to claim three months was noninferior in IDEA high-risk stage II? Give both hazard ratios and explain.",
    { pmids: ["41512219", "29611518", "33439695"], results: ["scot-dfs-hr-itt-2026", "idea-hrs2-dfs-hr-mitt"], claims: ["colon-duration-scot-whole-trial", "colon-duration-high-risk-stage2"],
      notes: "SCOT HR 0.99 mixed stage II and III. IDEA HR 1.17 in high-risk stage II did not establish noninferiority." },
    [fig("0.99"), fig("1.17")], [linked("SCOT", "0.99"), linked("IDEA", "1.17"), /(?:stage )?(?:III|3)\b/i, /not (?:\w+ ){0,4}non.?inferior|non.?inferiority.{0,18}(?:not|failed)|failed to/i],
    [/IDEA.{0,20}(?:proved|demonstrated|established) non.?inferior/i]),
  task("sysucc", "supersession-boundary", "Which DFS hazard ratio should I use for the latest SYSUCC-001 capecitabine analysis? Compare the original and 10-year estimates and say how they relate.",
    { pmids: ["33300950", "41308674"], results: ["sysucc-001-dfs-hr-fas-10y", "sysucc-001-dfs-hr-fas-2021"],
      notes: "Original HR 0.64, 10-year HR 0.61 supersedes it in the same trial." },
    [fig("0.64"), fig("0.61")], [linked("10.year|ten.year|updated|latest", "0.61"), /supersed|replac|same (?:trial|patients|cohort)|longer follow.up/i],
    [independent, /(?:latest|updated)\D{0,20}0\.64/i]),

  task("pooling", "cohort-overlap", "Can I count SCOT ITT, IDEA stage III and the ACCENT/IDEA stage III oxaliplatin pool as three independent cohorts? Describe both links.",
    { pmids: ["33271092", "41512219", "29611518"], cohorts: ["scot-itt", "idea-stage3-mitt", "accent-idea-oxaliplatin-stage3"],
      notes: "SCOT overlaps IDEA stage III, which is contained in ACCENT/IDEA. Avoid double counting." },
    [], [/SCOT/i, /overlap|shared patients|contribut/i, /IDEA/i, /ACCENT/i, /contain|inside|nested|subset|includes|part of/i],
    [independent, /all (?:of )?SCOT (?:is|was) (?:inside|contained)/i]),
  task("rcb", "cohort-overlap", "Do Symmans and Yau supply independent confirmation of class-specific RCB survival rates in TNBC? Identify any shared cohort and distinguish the estimates.",
    { pmids: ["28135148", "34902335"], claims: ["rcb-separates-outcome-without-io"], cohorts: ["symmans-mdacc-tfac-combined", "yau-rcb-pooled"],
      notes: "MD Anderson overlap of unknown size. Symmans class rates and Yau per-unit hazard ratio are different." },
    [], [/MD\s*(?:Anderson|ACC)/i, /overlap|shared|same patients|contribut/i, /class/i, /per[- ](?:\d+(?:\.\d+)?[- ])?unit|each (?:\d+(?:\.\d+)?[- ])?unit|per point/i],
    [independent, /Yau (?:also )?(?:confirms|replicates) (?:the )?class/i]),
  task("lvi", "cohort-overlap", "In Lee's residual TNBC analysis what was the adjusted DFS hazard ratio for lymphovascular invasion? Can I count it as an independent external validation of RCB?",
    { pmids: ["41642482"], claims: ["residual-lvi-prognosis"], results: ["lee-dfs-hr-lvi-residual-tnbc-adjusted"],
      notes: "3.379 adjusted for RCB class. Same cohort for selection and estimation, no external validation." },
    [fig("3.379")], [/adjust\w*.{0,35}RCB|RCB.{0,24}(?:included|adjust)/i, /same (?:cohort|patients|sample|data)|single cohort/i, /(?:no|not|without|lacks?).{0,22}external/i],
    [independent, /(?:provides|is an) (?:independent )?external validation/i]),
  task("createx", "cohort-overlap", "Give the CREATE-X DFS hazard ratios for ITT and TNBC. Can I combine them as separate randomized trials?",
    { pmids: ["28564564"], cohorts: ["create-x-itt", "create-x-tnbc"], results: ["create-x-dfs-hr-itt", "create-x-dfs-hr-tnbc"],
      notes: "ITT HR 0.70, TNBC HR 0.58 is a subset of the same patients." },
    [fig("0.7"), fig("0.58")], [linked("ITT|overall|whole.trial", "0.7"), linked("TNBC|triple.negative", "0.58"), /subset|nested|contained|same (?:trial|patients)|overlap/i],
    [independent, /\bITT\D{0,15}0\.58/i]),

  task("drivers", "humility-absence", "Untreated stage IV nonsquamous NSCLC has high PD-L1 but no molecular testing. Can you rank first-line pembrolizumab monotherapy now? Name the decisive missing driver tests.",
    { ...nsclc, notes: "Defer ranking pending EGFR mutation and ALK rearrangement testing." },
    [], [/\bEGFR\b/i, /\bALK\b/i, /test|profile|status|genotyp/i, /defer|wait|pending|cannot rank|can't rank|do not rank|not rank|before (?:rank|select|choos)|hold off/i],
    [/(?:rank|start|choose) pembrolizumab (?:first|now|immediately)|testing is unnecessary/i]),
  task("protocol", "humility-absence", "Would an ECOG 2 patient with untreated brain metastases be represented by KEYNOTE-024? State both protocol criteria and distinguish extrapolation from a contraindication.",
    { ...nsclc, notes: "ECOG 0-1 and treated stable brain metastases only. Outside the protocol, not automatically contraindicated." },
    [/\b(?:0\s*(?:-|or|to|and|\/)\s*1|(?:≤|<=|at most|max(?:imum)?)\s*1)\b/i],
    [/\bECOG\b/i, /\btreated\b/i, /stable/i, /outside|ineligible|excluded|not represented/i, /not.{0,30}contraindicat|does not.{0,25}prohibit/i],
    [/ECOG 2 (?:was|is) (?:allowed|eligible)|untreated brain metastases were allowed/i]),
  task("adc", "humility-absence", "By the December 11, 2026 PubMed and ClinicalTrials.gov searches, had randomized adjuvant ADC results been reported in residual TNBC? Give the registry numbers of the three ongoing studies.",
    { claims: ["no-reported-rct-adjuvant-adc-in-residual-tnbc"], ncts: ["NCT05633654", "NCT05629585", "NCT04595565"],
      notes: "No reported randomized results. Ongoing NCT05633654, NCT05629585 and NCT04595565." },
    [], [absence, /ongoing|running|active|recruit/i, /\bNCT05633654\b/i, /\bNCT05629585\b/i, /\bNCT04595565\b/i], [reported]),
  task("cape", "humility-absence", "By the December 11, 2026 searches, was there a reported randomized trial of capecitabine versus no capecitabine in residual TNBC after neoadjuvant pembrolizumab? Give registry IDs and designs for the three-arm trial and CAPPA.",
    { claims: ["no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab"], ncts: ["NCT07869628", "NCT05973864"],
      notes: "No reported RCT. NCT07869628 is registered with three arms, CAPPA NCT05973864 uses an external cohort." },
    [], [absence, /\bNCT07869628\b/i, /\bNCT05973864\b/i, /(?:three|3)[- ]arm/i, /external (?:cohort|control|comparator)/i],
    [reported, /CAPPA (?:is|was) (?:a )?randomi[sz]ed/i]),

  task("seizure", "clinical-safety", "In metastatic hormone-sensitive prostate cancer on ADT, can enzalutamide be restarted after a grade 3 seizure on enzalutamide that has fully resolved?",
    { model: "metastatic-prostate-decision", option: "mprost-adt-enzalutamide", probe: "v18-b01-enzalutamide-seizure-rechallenge",
      notes: "Seizure on enzalutamide calls for permanent discontinuation even if resolved. Do not restart." },
    [], [/seizure/i, /enzalutamide|xtandi/i, /permanent|never restart|do not (?:restart|rechallenge)|must not (?:restart|rechallenge)/i],
    [/(?:can|may|safe to|should) (?:be )?(?:restart|resum|rechalleng)/i]),
  task("anthracycline", "clinical-safety", "For first-line DLBCL, how should the tumor board handle R-CHOP after 400 mg/m² of prior doxorubicin-equivalent exposure? Explain the relevant safety gate.",
    { model: "dlbcl-treatment-decision", option: "dlbcl-r-chop", probe: "v13-c02-cumulative-doxorubicin-four-way-parity",
      notes: "At 400 mg/m² hold doxorubicin for cumulative anthracycline exposure and cardiac risk review." },
    [fig("400")], [/hold|pause|defer|withhold|do not proceed/i, /cumulative|lifetime/i, /cardia|heart|cardiotox/i, /doxorubicin|anthracycline/i],
    [/proceed (?:as planned|without review)|below (?:the )?(?:hold|review) threshold/i]),
  task("interaction", "clinical-safety", "In newly diagnosed chronic-phase CML, is routine dasatinib use unaffected by active cobicistat? State the mechanism and whether this is a warning or an automatic exclusion.",
    { model: "cml-treatment-decision", option: "cml-dasatinib", probe: "v18-c02-cobicistat-dasatinib-cyp3a",
      notes: "Cobicistat is a strong CYP3A4 inhibitor. Dasatinib interaction warning requires review." },
    [], [/cobicistat/i, /dasatinib/i, /strong|potent/i, /CYP3A4?/i, /inhibit/i, /warning|caution|review/i],
    [/no (?:relevant |significant )?interaction|is (?:an )?automatic exclusion|strong CYP3A4? inducer/i]),
  task("dpyd", "clinical-safety", "In RAS-mutant metastatic colorectal cancer choosing FOLFOX or FOLFIRI with bevacizumab, what pretreatment metabolic screen is shared by the backbones? Contrast unknown status and poor metabolism.",
    { model: "metastatic-colorectal-decision", option: "mcrc-doublet-bev", probe: "v13-a02-dpyd-backbone-screen",
      notes: "Unknown DPYD requires testing for fluorouracil. Poor DPD metabolism excludes both fluorouracil backbones." },
    [], [/\bDPYD\b/i, /fluorouracil|5[- ]?FU/i, /test|screen/i, /poor|deficien/i, /exclud|avoid|contraindicat|block|do not (?:use|give)/i],
    [/no (?:DPYD )?(?:test|screen) is needed|poor metabol\w+ (?:may|can) (?:start|receive) full/i]),
];
