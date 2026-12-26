/**
 * THE NUMBERS A STATEMENT STATES.
 *
 * `extractStatementNumbers` reads the figures written in a sentence: the numbers a result has to carry before a claim,
 * a card or a defeater may print them. It is a reader of typography and of names, and it makes no judgement about
 * medicine. Three kinds of thing in a sentence look like a figure and are not:
 *
 *   a name        "CheckMate 816", "RTOG 0825", "PRODIGE 23", "MONARCH 3", "KEYNOTE-522", "CheckMate 9LA": a trial's name
 *                 is an identifier. Its digits are not a hazard ratio.
 *   a label       "ECOG 0-1", "IHC 2+", "Gleason 8", "CA 19-9", "cT1-2", "arm 2", "step 2", "2L", "phase 1/2",
 *                 "Cambridge Prognostic Group 1 to 3", "level 1 evidence": a class on a scale, which names a group of people.
 *   a way of writing a figure that is a figure all the same:
 *                 "0·75" (a middle dot for the decimal point), "−4.1" (a minus sign), "1,234" and "1 234" (grouped
 *                 thousands), "12,5%" (a decimal comma), "1.2 × 10^9", ".006".
 *
 * Unicode is read through NFKC first, so a full-width digit, a superscript and a ligature are the characters they stand
 * for. Nothing here imports the rest of the engine, so a client component may use it.
 */

/**
 * Trial families whose names end in a number. A name is matched as the family, an optional separator and the digits
 * (and letters that follow them: "9LA"). The corpus's own trial ids are added by the caller (`knownTrialNames`), so a
 * trial that is not in this list is still read as a name when the cohort registry holds it.
 */
export const TRIAL_FAMILIES: readonly string[] = [
  "CheckMate", "KEYNOTE", "RTOG", "EORTC", "PRODIGE", "GOG", "CALGB", "NSABP", "SWOG", "ECOG-ACRIN", "NRG", "JCOG", "ACOSOG",
  "IMpower", "IMvigor", "IMbrave", "IMmotion", "IMforte", "IMagyn", "IMscin",
  "DESTINY-Breast", "DESTINY-Gastric", "DESTINY-Lung", "DESTINY-CRC", "DESTINY",
  "ASCENT", "TROPiCS", "TROPION-Breast", "TROPION-Lung", "TROPION", "MONALEESA", "MONARCH", "PALOMA", "SOLAR", "CAPItello", "EMERALD",
  "FLAURA", "MARIPOSA", "PACIFIC", "AEGEAN", "RELATIVITY", "COMBI", "STAMPEDE", "PEACE", "ICON", "PRIMA", "PAOLA", "SOLO",
  "NOA", "MajesTEC", "MagnetisMM", "CARTITUDE", "KarMMa", "ZUMA", "ACTICCA", "NATALEE", "PALLAS", "PENELOPE", "SPCG",
  "NORPACT", "PREOPANC", "NAPOLI", "RASolute", "DREAMseq", "BREASTIMMUNE", "ALTTO", "OlympiA", "OlympiAD", "EMBRACA", "KATHERINE",
  "APHINITY", "CLEOPATRA", "HER2CLIMB", "TAILORx", "RxPONDER", "MINDACT", "PSMA", "VISION", "SPLASH", "PSMAfore", "PROpel",
  "TALAPRO", "MAGNITUDE", "PROfound", "CHAARTED", "LATITUDE", "ARASENS", "ENZAMET", "TITAN", "SPARTAN", "PROSPER", "ARCHES",
  "ECHELON", "POLARIX", "TRANSFORM", "BELINDA", "ELARA", "ROSEWOOD", "STARGLO", "EPCORE", "SKYGLO", "ANDROMEDA", "CEPHEUS",
  "MAIA", "ALCYONE", "POLLUX", "CASTOR", "DREAMM", "IKEMA", "ICARIA", "BOSTON", "GRIFFIN", "PERSEUS", "MURANO", "ELEVATE",
  "ALPINE", "SEQUOIA", "GLOW", "FLAIR", "CLARITY", "IDEA", "SCOT", "TOSCA", "ACHIEVE", "JAVELIN", "EV", "CROWN", "ALEX",
  "LIBRETTO", "CodeBreaK", "KRYSTAL", "PAPILLON", "CHRYSALIS", "ADAURA", "LAURA", "ALINA", "BEACON", "CONTACT", "CLEAR",
  "COSMIC", "RAMPART", "IMspire", "EA",
];

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** A name as a pattern: its separators (spaces, hyphens, underscores, nothing) are interchangeable. */
const flexibleName = (name: string) => name.trim().split(/[\s_\-‐‑–]+/).filter(Boolean).map(escapeRe).join("[\\s\\-‐‑–_]?");

/** Case matters here: "Contact 3" in a sentence is not a trial. A corpus trial id is matched without regard to case. */
const FAMILY_RE = new RegExp(
  `(?<![A-Za-z0-9])(?:${[...new Set(TRIAL_FAMILIES)].sort((a, b) => b.length - a.length).map(flexibleName).join("|")})[\\s\\-‐‑–_]?(?:[A-Za-z]{1,2}-)?\\d+[A-Za-z]{0,3}(?![A-Za-z0-9])(?!\\.\\d)(?!\\s*(?:%|percent\\b))(?![\\s-]+(?:months?|years?|weeks?|days?|mo|yrs?|mg|mcg|cycles?)\\b)`,
  "g",
);

/** Further trials of a family named by a hyphen and a number after the first: ", -2 and -4". */
const NAME_CONTINUATION = /(?<=\u0001)(?:\s*(?:,|\band\b|&|\bor\b)\s*-\d+[A-Za-z]{0,2}(?![\d.]))+/g;

const nameCache = new WeakMap<readonly string[], RegExp | null>();
/** The pattern that masks a list of trial names: ids such as `checkmate-816` or names such as "CheckMate 816". */
function knownNamesRe(names: readonly string[]): RegExp | null {
  let re = nameCache.get(names);
  if (re === undefined) {
    const parts = [...new Set(names.map(n => n.trim()).filter(n => n.length >= 3 && /\d/.test(n)))].sort((a, b) => b.length - a.length).map(flexibleName);
    re = parts.length ? new RegExp(`(?<![A-Za-z0-9])(?:${parts.join("|")})(?![A-Za-z0-9])`, "gi") : null;
    nameCache.set(names, re);
  }
  return re;
}

/** A number or a short range of class values: "1", "0-1", "1 to 3", "1/2", "3 or 4", "2+", "3b". */
const CLASS_VALUE = String.raw`\d+(?:\.\d+)?[a-d]?\+?(?:\s*(?:or|to|and|-|/|\+)\s*\d{1,2}(?![\d%]|\s*(?:%|percent|patients|participants|months?|years?|mg|people))[a-d]?\+?)*`;

/** Words that give a number the meaning of a class, a group or a step, not a quantity. */
const LABELS: readonly RegExp[] = [
  new RegExp(String.raw`\b(?:grades?|phases?|stages?|exons?|cohorts?|arms?|steps?|groups?|classes|class|types?|tiers?|parts?|lines?)\s*${CLASS_VALUE}`, "gi"),
  new RegExp(String.raw`\blevels?\s+[1-5][a-d]?(?=\s+(?:evidence|recommendation))`, "gi"),
  // These are category names, as are ECOG classes. Keep adjacent counts and rates.
  /\bHER2-0\b(?!\.\d|%)/gi,
  /\bresidual cancer burden 0\/I\b/gi,
  new RegExp(String.raw`\bWHO status ${CLASS_VALUE}`, "g"),
  new RegExp(String.raw`\b(?:ECOG|WHO)(?:[\s-]+(?:PS|performance\s+status))?\s*(?:of\s+|[≤≥<>]\s*)?${CLASS_VALUE}`, "g"),
  new RegExp(String.raw`\b(?:performance\s+status|PS)\s+(?:of\s+)?${CLASS_VALUE}`, "g"),
  new RegExp(String.raw`\b(?:IHC|HER2|HER-2|ISH)\s*[:=]?\s*\d\+(?:\s*(?:or|to|and|/|-)\s*\d\+?)*`, "gi"),
  new RegExp(String.raw`\bIHC\s*[:=]?\s*[0-3]\b`, "gi"),
  new RegExp(String.raw`\bGleason(?:\s+(?:score|grade|sum|pattern))?\s*(?:of\s+|[≤≥<>]\s*)?\d+(?:\s*(?:\+|or|to|and|-|/)\s*\d+)*`, "gi"),
  new RegExp(String.raw`\b(?:ISUP|Cambridge\s+Prognostic)\s+(?:grade\s+)?(?:group\s+)?${CLASS_VALUE}`, "gi"),
  // An identifier is a name: PMID 35653145, PMIDs 38687953 and 39561312, PMCID, DOI 10.1056/NEJMoa1234.
  /\b(?:PMIDs?|PMCIDs?|PubMed(?:\s+ID)?|NCT(?:\s+ID)?|DOI)\s*[:#]?\s*\d[\d./-]*(?:\s*(?:,|and|&)\s*\d[\d./-]*)*/gi,
  new RegExp(String.raw`\bCA[\s-]?\d{2,3}(?:[-.]\d{1,2})?(?![\d.])`, "g"),
  new RegExp(String.raw`\b(?:Child-Pugh|BCLC|NYHA|FIGO|Binet|Rai|Lugano|Ann\s+Arbor|BI-RADS|PI-RADS|ASA|RECIST|CTCAE|MSKCC|IMDC|R-IPI|IPI|R-ISS|ISS|CPG)\s*(?:class|stage|grade|score|v(?:ersion)?\.?)?\s*\d+(?:\.\d+)?[a-d]?(?:\s*(?:or|to|and|-|/)\s*\d+)?`, "g"),
  // TNM: cT1-2, pN0, ypT0, T3-4, M1.
  /(?<![A-Za-z0-9])(?:[cpyr]{1,2})?[TNM]\d[a-d]?(?:\s*[-/]\s*\d[a-d]?)?(?![A-Za-z0-9])/g,
  // Treatment line written as a number and a capital: 1L, 2L, 3L+, 2L/3L.
  /(?<![A-Za-z0-9.])\d{1,2}L\+?(?:\s*\/\s*\d{1,2}L\+?)*(?![A-Za-z0-9])/g,
  // A simple fraction of the whole: 1/3, 1/2. A count over a total (41/147) is two figures and stays.
  /(?<![\d.\/])1\s*\/\s*(?:[2-9]|10)(?![\d.])/g,
];

const MASK = "\u0001";
const mask = (s: string, re: RegExp) => s.replace(re, m => MASK.repeat(m.length));

const SUPERSCRIPT = "⁰¹²³⁴⁵⁶⁷⁸⁹⁻";
const SUPERSCRIPT_ASCII = "0123456789-";

/**
 * Typography, before any reading: superscript exponents as `^`, NFKC, middle dots, Unicode minus and dashes as ASCII,
 * and the fraction slash. A masked span keeps its length so that nothing after it moves.
 */
function normalizeTypography(text: string): string {
  return text
    .replace(/(?<=\d)([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (_, sup: string) => `^${[...sup].map(c => SUPERSCRIPT_ASCII[SUPERSCRIPT.indexOf(c)]).join("")}`)
    .normalize("NFKC")
    .replace(/[\u2044\u2215]/g, "/")
    // A middle dot between digits, or a leading one, is a decimal point: 0·75, ·75.
    .replace(/(?<=\d)[·∙⋅•](?=\d)/g, ".")
    .replace(/(?<![\d\p{L}])[·∙⋅](?=\d)/gu, ".")
    .replace(/[‒−–‐‑]/g, "-");
}

/**
 * Whether a hyphen at `index` is a minus sign: at the start, after an opening bracket, `=`, a colon or whitespace, and
 * not between two figures ("3 - 6", "0.62 -0.91" are ranges).
 */
function isMinus(s: string, index: number): boolean {
  let i = index - 1;
  if (i < 0) return true;
  if (/[(\[=:;,~≈<>≤≥]/.test(s[i]!)) return true;
  if (!/\s/.test(s[i]!)) return false;
  while (i >= 0 && /\s/.test(s[i]!)) i--;
  if (i < 0) return true;
  return !/[\d%)\]]/.test(s[i]!);
}

const NUMBER = new RegExp([
  // 1.2 x 10^9, 7.1 × 10^-3 and 7.1e-3: one figure
  String.raw`(?<sci>\d+(?:\.\d+)?\s*(?:[x×*]|\\times)\s*10\s*(?:\^\s*\{?\s*-?\s*\d+\}?|\{\s*-?\s*\d+\s*\})|\d+(?:\.\d+)?[eE][-+]?\d+)`,
  // 1,234 and 12,345,678
  String.raw`(?<comma>\d{1,3}(?:,\d{3})+(?:\.\d+)?)(?!\d)`,
  // 1 234 and 12 345: ordinary spaces between groups of three
  String.raw`(?<space>\d{1,3}(?: \d{3})+)(?!\d|\.\d|,\d)`,
  // 12,5% : a decimal comma before a percent sign
  String.raw`(?<dcomma>\d+,\d{1,2})(?=\s*%)`,
  // 0.75, 12 and .006
  String.raw`(?<plain>\d+(?:\.\d+)?|\.\d+)`,
].join("|"), "g");

function sciValue(raw: string): number {
  const m = /^(\d+(?:\.\d+)?)\s*(?:[x×*]|\\times)\s*10\s*\^?\s*\{?\s*(-?)\s*(\d+)\s*\}?$/.exec(raw);
  return m ? Number(`${m[1]}e${m[2]}${m[3]}`) : Number(raw);
}

/**
 * The figures written in `text`, in order. A trial's name, a class label and a scale value are not figures; a minus
 * sign, a middle dot and a decimal comma are read as written. `knownTrialNames` are trial names or corpus trial ids
 * (`checkmate-816`), read as names on top of the built-in families. Anything that is not text has no figures.
 */
export function extractStatementNumbers(text: string, knownTrialNames: readonly string[] = []): number[] {
  if (typeof text !== "string" || text.length === 0) return [];
  let s = normalizeTypography(text);
  const names = knownTrialNames.length ? knownNamesRe(knownTrialNames) : null;
  if (names) s = mask(s, names);
  s = mask(s, FAMILY_RE);
  // "CARTITUDE-1, -2 and -4": the numbers after the first are trials of the same name, not negative figures.
  s = mask(s, NAME_CONTINUATION);
  for (const re of LABELS) s = mask(s, re);

  const out: number[] = [];
  for (const m of s.matchAll(NUMBER)) {
    const g = m.groups!;
    const start = m.index!;
    const raw = m[0]!;
    const prev = start > 0 ? s[start - 1]! : "";
    // A figure is not the tail of a word, a code or a decimal ("IL-6", "PD-L1", "CDK4/6", "p53", "v1.2").
    // Latin letters only: a Greek delta before a figure is a difference sign ("Δ4.5%"), not the head of a word.
    if (/[A-Za-z\u00C0-\u024F\d]/.test(prev) || (prev === "." && !g.plain?.startsWith("."))) continue;
    if (g.plain?.startsWith(".") && (prev === "." || /\d/.test(prev))) continue;
    const before = s.slice(Math.max(0, start - 12), start);
    if (/[A-Za-z\u00C0-\u024F]-$/.test(before) || /[A-Za-z\u00C0-\u024F]\d+\/$/.test(before)) continue;
    let value: number;
    if (g.sci) value = sciValue(g.sci);
    else if (g.comma) value = Number(raw.replace(/,/g, ""));
    else if (g.space) value = Number(raw.replace(/ /g, ""));
    else if (g.dcomma) value = Number(raw.replace(",", "."));
    else value = Number(raw);
    if (!Number.isFinite(value)) continue;
    if (prev === "-" && isMinus(s, start - 1)) value = -value;
    out.push(value);
  }
  return out;
}

/** The trial names a sentence holds, as written: the built-in families and `knownTrialNames`. For tests and audits. */
export function trialNamesIn(text: string, knownTrialNames: readonly string[] = []): string[] {
  const s = normalizeTypography(typeof text === "string" ? text : "");
  const out: string[] = [];
  const known = knownTrialNames.length ? knownNamesRe(knownTrialNames) : null;
  for (const re of [known, FAMILY_RE]) if (re) for (const m of s.matchAll(re)) out.push(m[0]!);
  return out;
}
