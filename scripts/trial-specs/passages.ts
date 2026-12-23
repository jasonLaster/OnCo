/**
 * Code-copied registry passages for withheld trial-spec classes (schedules, conditional CNS policies,
 * operable surgery, and biomarker testing-required).
 *
 * The model's value is used ONLY as a pointer to locate the registry text to copy verbatim.
 * Never truncates; omits (and reports a reason) whenever the text or its governing headings cannot
 * be located unambiguously.
 */
import type { ProtocolSpec } from "../../src/lib/reasoning/protocol-spec";
import type { Value } from "./assemble";
import { unescaped, type Arm, type Input } from "./inputs";

export type PassageTopic = "schedule" | "cns" | "surgery" | "testing";

export type TrialSpecPassage = {
  topic: PassageTopic;
  heading: string;
  section?: "inclusion" | "exclusion";
  leadIns: string[];
  text: string;
  sourceLabel: string;
  sourceUrl: string;
  checkedOn: string;
};

export type PassageOmissionReason =
  | "no-registry-input"
  | "arm-not-found"
  | "no-arm-description"
  | "no-eligibility-section"
  | "quote-not-found"
  | "ambiguous-quote-location"
  | "no-section-heading"
  | "section-conflict"
  | "ambiguous-structure";

export type PassageExtractionResult =
  | { ok: true; passage: TrialSpecPassage }
  | { ok: false; reason: PassageOmissionReason };

const flat = (s: string) => unescaped(s).replace(/\s+/g, " ").trim();

/** Classify a trial-spec value into a withheld passage topic, or undefined if not withheld. */
export function withheldTopic(path: string, value: unknown): PassageTopic | undefined {
  if (/^arms\[\d+\]\.schedules\[/.test(path)) return "schedule";
  if (path === "cns.policy") return value !== "excluded" ? "cns" : undefined;
  if (path === "diseaseGates.operability") {
    return value === "operable" || (value as { requirement?: unknown } | null)?.requirement === "operable"
      ? "surgery"
      : undefined;
  }
  if (path.startsWith("biomarkerGates[") && (value as { requirement?: unknown } | null)?.requirement === "testing-required") {
    return "testing";
  }
  return undefined;
}

/** Neutral topic-only heading — never carries a verdict word. */
export function passageHeading(topic: PassageTopic, armLabel?: string): string {
  switch (topic) {
    case "schedule":
      return `Registry description of arm ${armLabel ?? ""}`.trim();
    case "cns":
      return "Registry text about brain or CNS metastases";
    case "surgery":
      return "Registry text about surgery";
    case "testing":
      return "Registry text about biomarker testing";
  }
}

const ARM_TYPE_LABELS: Record<string, string> = {
  EXPERIMENTAL: "Experimental",
  ACTIVE_COMPARATOR: "Active comparator",
  PLACEBO_COMPARATOR: "Placebo comparator",
  SHAM_COMPARATOR: "Sham comparator",
  NO_INTERVENTION: "No intervention",
  OTHER: "Other",
};

function formatArmType(type: string | undefined): string | undefined {
  if (!type) return undefined;
  return ARM_TYPE_LABELS[type] ?? type.toLowerCase().replace(/_/g, " ");
}

/** Pure inclusion/exclusion section heading with no extra cohort/phase/drug scope. */
const PLAIN_SECTION_HEADING =
  /^[\s#*_]*(?:(?:key|main|general|major|select)\s+)?(?:(inclusion|exclusion)(?:\s+criteria)?|criteria\s+for\s+(inclusion|exclusion))(?:\s*\(all\s+(?:patients|subjects|participants)\))?(?:\s*:\s*(?:inclusion|exclusion)\s+criteria)?\s*:?[\s*_]*$/i;

/** Boilerplate preamble that switches section without scoping to a subgroup. */
const SECTION_PREAMBLE =
  /^(?:["'“]?\s*(?:inclusion|exclusion)\s+criteria\b[^.\n]{0,40})?(?:the\s+main\s+(inclusion|exclusion)\s+criteria\s+include\b|to\s+be\s+eligible\s+for\s+(inclusion)\b|for\s+(inclusion)\s+in\s+(?:the\s+)?study\b|(?:a\s+|any\s+)?(?:patient|subject|participant)s?\s+(?:(?:who\s+)?(?:must\s+meet|meets?|fulfills?|may\s+be\s+entered|will\s+be\s+eligible)\b[^:\n]*\b(?:following|below)\b|(?:will\s+not\s+be\s+eligible|should\s+not\s+enter|will\s+not\s+qualify|are\s+not\s+eligible)\b))/i;

/** Footer, disclaimer, or sponsor promo boilerplate that is never a governing cohort/criterion heading. */
const BOTH_FOOTER = /\binclusion\s*\/\s*exclusion\b/i;
const PROMO_BOILERPLATE =
  /\bfor\s+more\s+information\b|\bplease\s+visit\b|https?:\/\/|www\.|\bnot\s+intended\s+to\s+contain\s+all\s+considerations\b/i;

/** Scoped inclusion/exclusion heading (e.g. "Cohort A specific inclusion criteria:", "Exclusion Criteria Related to Chemotherapy:"). */
const SCOPED_SECTION_HEADING =
  /^[\s#*_]*(?!\d+[.)]\s)([^.\n]{0,120}?\b(inclusion|exclusion)s?\b[^.\n]{0,120}?)(?::|\.)?[\s*_]*$/i;

/** Detect whether a margin line (not a bullet) is a section heading, and whether it also carries a governing scope. */
function classifySectionHeading(trimmed: string): { section: "inclusion" | "exclusion"; leadIn?: string } | undefined {
  if (!trimmed || trimmed.length > 160 || BOTH_FOOTER.test(trimmed) || PROMO_BOILERPLATE.test(trimmed)) return undefined;

  const plain = PLAIN_SECTION_HEADING.exec(trimmed);
  if (plain) {
    const sec = (plain[1] ?? plain[2]).toLowerCase() as "inclusion" | "exclusion";
    return { section: sec };
  }

  const pre = SECTION_PREAMBLE.exec(trimmed);
  if (pre) {
    if (/\b(?:not\s+be\s+eligible|should\s+not\s+enter|not\s+qualify|are\s+not\s+eligible|exclusion|(?:be|are|is)\s+excluded)\b/i.test(trimmed)) {
      return { section: "exclusion" };
    }
    return { section: "inclusion" };
  }

  // Must look like a heading (short, not a full sentence with multiple clauses, and explicitly says criteria/exclusions/inclusions)
  if (
    /\b(?:inclusion|exclusion)\s+criteria\b|\b(?:specific|medical|cancer-related|cancer-specific|other|general)\s+exclusions?\b|\bexclusions?\s+(?:to|for)\b/i.test(
      trimmed,
    ) &&
    !/\b(?:other\s+protocol[- ]defined)\b/i.test(trimmed)
  ) {
    const m = SCOPED_SECTION_HEADING.exec(trimmed);
    if (m) {
      const hasInc = /\binclusion/i.test(trimmed);
      const hasExc = /\bexclusion/i.test(trimmed);
      if (hasInc && hasExc) return undefined;
      const section: "inclusion" | "exclusion" = hasExc ? "exclusion" : "inclusion";
      const cleanLead = trimmed.replace(/^[\s#*_]+|[\s*_]+$/g, "").trim();
      return { section, leadIn: cleanLead };
    }
  }

  return undefined;
}

/** A generic all-patients preamble line that does not add any cohort/condition scope. */
const GENERIC_PREAMBLE =
  /^(?:["'“]?\s*(?:inclusion|exclusion)\s+criteria\s+)?(?:to be (?:eligible|included|excluded)[^,:]{0,80},\s*)?(?:each |all |any |eligible |a )?(?:patients?|subjects?|participants?|an individual)\s+(?:(?:who\s+(?:meet|meets|fulfill|fulfills)\s+)?(?:any|all|each)(?: one)?(?: of)?(?: the)?\s+following[^:]*|(?:must|will|should|are|is|may)\s+(?:be\s+)?(?:meet|satisfy|fulfil+|eligible|excluded|included|not\s+eligible|not\s+qualify|entered)[^:]{0,90}\b(?:all|any|each)(?: one)?(?: of)?(?: the)? (?:following|criteria)\b[^:]{0,60}):?$/i;

/** A top-level eligibility super-heading without explicit inclusion/exclusion (e.g. "ELIGIBILITY CRITERIA FOR RANDOMIZATION (STEP 1):"). */
const ELIGIBILITY_RESET_HEADING = /\beligibility\s+criteria\b/i;

/** A non-colon short margin line that looks like a section/cohort/category heading rather than an unbulleted criterion. */
const HEADING_KEYWORD =
  /\b(?:cohort|arm|part|phase|step|group|stratum|module|sub-?study|stage|segment|period|setting|criteria|exclusions?|inclusions?|related|specific|characteristics|general|medical|disease|cardiac|ocular|prior|concurrent|additional|screening|registration|randomi[sz]ation|surveillance|maintenance|treatment|adjuvant|neoadjuvant|tnm\d?)\b/i;

type MarkerKind = "bullet" | "num" | "alpha" | "roman" | "subo";

type BulletMatch = {
  indent: number;
  kind: MarkerKind;
  marker: string;
};

const RE_STD_BULLET = /^(\s*)([*•-])\s+/;
const RE_SUB_O = /^(\s+)(o)\s+/;
const RE_NUM = /^(\s*)([IE]-\d+(?:-\d+)*[.)]?|\d+(?:\.\d+)*[.)]|\d+\.\d+)\s+/;
const RE_ROMAN = /^(\s*)((?:i{1,3}|iv|v|vi{0,3}|ix|x)[.)])\s+/i;
const RE_ALPHA = /^(\s*)([a-z][.)])\s+/i;

function matchBullet(line: string, inList: boolean): BulletMatch | undefined {
  let m = RE_STD_BULLET.exec(line);
  if (m) return { indent: m[1].length, kind: "bullet", marker: m[2] };
  m = RE_SUB_O.exec(line);
  if (m) return { indent: m[1].length, kind: "subo", marker: m[2] };
  m = RE_NUM.exec(line);
  if (m) return { indent: m[1].length, kind: "num", marker: m[2] };
  if (inList) {
    m = RE_ROMAN.exec(line);
    if (m && (m[1].length > 0 || /^[ivx]+[.)]$/i.test(m[2]))) {
      // Avoid matching "i." if it's clearly "a." -> handled by alpha; roman is mainly indented or ii./iii./iv.
      if (m[1].length > 0 || /^(?:ii|iii|iv|vi|vii|viii|ix)[.)]$/i.test(m[2])) {
        return { indent: m[1].length, kind: "roman", marker: m[2] };
      }
    }
    m = RE_ALPHA.exec(line);
    if (m) return { indent: m[1].length, kind: "alpha", marker: m[2] };
  }
  return undefined;
}

type EligItem = {
  startLine: number;
  endLine: number;
  indent: number;
  kind: MarkerKind | "para";
  section?: "inclusion" | "exclusion";
  /** Governing headings active when this top-level item started (super-heading, scoped section heading, sub-heading). */
  headings: string[];
  parent?: EligItem;
  children: EligItem[];
};

/**
 * Determine if `line` at column 0 (non-bullet) looks like a governing heading/lead-in rather than
 * a standalone paragraph item or continuation line.
 */
function isGoverningHeading(line: string, nextNonEmpty: string | undefined, hadBlankBefore: boolean, hasActiveItem: boolean): boolean {
  const t = line.trim();
  if (!t || /^\s/.test(line)) return false;
  if (GENERIC_PREAMBLE.test(t) || BOTH_FOOTER.test(t) || PROMO_BOILERPLATE.test(t)) return false;
  // Continuation line starting with lowercase letter or closing punctuation belongs to previous item
  if (hasActiveItem && !hadBlankBefore && /^[a-z,;.)\]]/.test(t)) return false;
  const nextIsBullet = nextNonEmpty ? Boolean(matchBullet(nextNonEmpty, true)) : false;
  const nextIsSection = nextNonEmpty ? Boolean(classifySectionHeading(nextNonEmpty.trim())) : false;
  if (nextIsSection && t.length <= 160) return true;
  if (nextIsBullet && t.length <= 180 && t.endsWith(":")) return true;
  if (nextIsBullet && t.length <= 100 && /^[A-Z0-9(]/.test(t) && !/[.;]$/.test(t) && HEADING_KEYWORD.test(t)) return true;
  return false;
}

/** Parse `## Eligibility criteria` lines into a structured forest of items with governing headings. */
function parseEligibility(rawLines: string[]): { items: EligItem[]; lineToItem: Map<number, EligItem> } {
  const items: EligItem[] = [];
  const lineToItem = new Map<number, EligItem>();

  let superHeading: string | undefined;
  let section: "inclusion" | "exclusion" | undefined;
  let sectionLeadIn: string | undefined;
  let subHeading: string | undefined;
  const stack: EligItem[] = [];

  const currentHeadings = () => {
    const out: string[] = [];
    if (superHeading) out.push(superHeading);
    if (sectionLeadIn) out.push(sectionLeadIn);
    if (subHeading) out.push(subHeading);
    return out;
  };

  const nextNonEmptyAfter = (idx: number): string | undefined => {
    for (let j = idx + 1; j < rawLines.length; j++) {
      if (rawLines[j].trim()) return rawLines[j];
    }
    return undefined;
  };

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];
    const trimmed = line.trim();
    if (!trimmed) continue;

    const hadBlankBefore = i === 0 || !rawLines[i - 1].trim();
    const secHead = !/^\s/.test(line) ? classifySectionHeading(trimmed) : undefined;
    if (secHead) {
      section = secHead.section;
      sectionLeadIn = secHead.leadIn;
      subHeading = undefined;
      stack.length = 0;
      continue;
    }

    // Ignore footer boilerplate like "Note: Other protocol-defined inclusion/exclusion criteria apply"
    if (!/^\s/.test(line) && BOTH_FOOTER.test(trimmed)) {
      stack.length = 0;
      continue;
    }

    const bullet = matchBullet(line, stack.length > 0 || section !== undefined);
    const nextNonEmpty = nextNonEmptyAfter(i);

    if (!bullet) {
      // Check if this is a governing heading (either before any section, before a new section, or over a bullet list)
      if (isGoverningHeading(line, nextNonEmpty, hadBlankBefore, stack.length > 0)) {
        const clean = trimmed.replace(/^#+\s*/, "").trim();
        if (
          (nextNonEmpty && classifySectionHeading(nextNonEmpty.trim())) ||
          ELIGIBILITY_RESET_HEADING.test(clean)
        ) {
          // Super-heading introducing a new eligibility block (e.g. "Eligibility Criteria using TNM7:", "ELIGIBILITY CRITERIA FOR RANDOMIZATION (STEP 1):").
          // Resets `section` so an earlier step's Exclusion heading never leaks into the next step.
          superHeading = clean;
          section = undefined;
          sectionLeadIn = undefined;
          subHeading = undefined;
        } else if (!section) {
          superHeading = clean;
        } else {
          subHeading = clean;
        }
        stack.length = 0;
        continue;
      }

      // Generic preamble line right after Inclusion/Exclusion heading: skip without creating an item
      if (!/^\s/.test(line) && GENERIC_PREAMBLE.test(trimmed) && stack.length === 0) {
        continue;
      }

      // Continuation of the current open item (indented text, wrapped line, or paragraph under an item)
      const top = stack[stack.length - 1];
      if (top && (/^\s/.test(line) || !hadBlankBefore || /^[a-z,;.)\]]/.test(trimmed))) {
        top.endLine = i;
        // Also extend ancestors' endLine
        let anc = top.parent;
        while (anc) {
          anc.endLine = i;
          anc = anc.parent;
        }
        lineToItem.set(i, top);
        continue;
      }

      // Standalone paragraph item inside a section
      stack.length = 0;
      const item: EligItem = {
        startLine: i,
        endLine: i,
        indent: 0,
        kind: "para",
        section,
        headings: currentHeadings(),
        children: [],
      };
      items.push(item);
      stack.push(item);
      lineToItem.set(i, item);
      continue;
    }

    // Bullet item: find parent in stack
    const { indent, kind } = bullet;
    while (stack.length > 0) {
      const top = stack[stack.length - 1];
      if (indent > top.indent) break;
      // Same indent: only nest if parent ended with ':' and child has a distinct sub-marker (e.g., num -> alpha/bullet, bullet -> subo/alpha)
      const topFirstLine = rawLines[top.startLine].trim();
      if (
        indent === top.indent &&
        topFirstLine.endsWith(":") &&
        top.kind !== kind &&
        (kind === "alpha" || kind === "roman" || kind === "subo" || (top.kind === "num" && kind === "bullet"))
      ) {
        break;
      }
      stack.pop();
    }

    const parent = stack[stack.length - 1];
    const item: EligItem = {
      startLine: i,
      endLine: i,
      indent,
      kind,
      section,
      headings: parent ? parent.headings : currentHeadings(),
      parent,
      children: [],
    };
    if (parent) {
      parent.children.push(item);
      let anc: EligItem | undefined = parent;
      while (anc) {
        anc.endLine = i;
        anc = anc.parent;
      }
    } else {
      items.push(item);
    }
    stack.push(item);
    lineToItem.set(i, item);
  }

  return { items, lineToItem };
}

/**
 * A second, cruder reading of which list a passage stands in: the last non-bullet line at or above it that speaks of
 * inclusion or exclusion. Where it disagrees with the parsed section the passage is omitted, never relabelled
 * (audit 23 Dec: "will be excluded" lead-ins, indented headings and a heading fused to its first bullet).
 */
function crudeSection(lines: string[]): "inclusion" | "exclusion" | undefined {
  let section: "inclusion" | "exclusion" | undefined;
  for (const raw of lines) {
    const line = unescaped(raw).trim();
    if (/^([*•-]|\d+[.)])\s/.test(line) || line.length >= 220 && !/^(inclusion|exclusion) criteria\s*:/i.test(line)) continue;
    if (/exclusion|excluded|not (be )?eligible|ineligible/i.test(line)) section = "exclusion";
    else if (/inclusion|to be (eligible|included)|eligible if/i.test(line)) section = "inclusion";
  }
  return section;
}

/** Locate a quote unambiguously in `rawLines` (after unescaping and collapsing whitespace). */
function locateQuoteLines(
  rawLines: string[],
  quote: string,
): { ok: true; startLine: number; endLine: number } | { ok: false; reason: "quote-not-found" | "ambiguous-quote-location" } {
  const q = flat(quote);
  if (!q) return { ok: false, reason: "quote-not-found" };

  // Build normalized string with a parallel array mapping each character to its source line index
  const chars: string[] = [];
  const lineOf: number[] = [];
  for (let i = 0; i < rawLines.length; i++) {
    const norm = flat(rawLines[i]);
    if (!norm) continue;
    if (chars.length > 0) {
      chars.push(" ");
      lineOf.push(i);
    }
    for (let c = 0; c < norm.length; c++) {
      chars.push(norm[c]);
      lineOf.push(i);
    }
  }
  const whole = chars.join("");
  const first = whole.indexOf(q);
  if (first < 0) return { ok: false, reason: "quote-not-found" };
  if (whole.indexOf(q, first + 1) >= 0) return { ok: false, reason: "ambiguous-quote-location" };

  const startLine = lineOf[first];
  const endLine = lineOf[first + q.length - 1];
  return { ok: true, startLine, endLine };
}

/** Dedent a slice of lines by removing common leading whitespace while keeping relative indentation. */
function cleanBlock(rawLines: string[], startLine: number, endLine: number): string {
  const slice = rawLines.slice(startLine, endLine + 1).map(l => unescaped(l).replace(/\s+$/, ""));
  // Trim leading/trailing blank lines
  while (slice.length > 0 && !slice[0].trim()) slice.shift();
  while (slice.length > 0 && !slice[slice.length - 1].trim()) slice.pop();
  // Collapse runs of multiple blank lines into a single blank line
  const compact: string[] = [];
  for (const l of slice) {
    if (!l.trim() && compact.length > 0 && !compact[compact.length - 1].trim()) continue;
    compact.push(l);
  }
  const nonEmpty = compact.filter(l => l.trim().length > 0);
  const minIndent = nonEmpty.reduce((min, l) => {
    const m = /^(\s*)/.exec(l);
    return Math.min(min, m ? m[1].length : 0);
  }, Infinity);
  if (minIndent > 0 && Number.isFinite(minIndent)) {
    return compact.map(l => (l.trim() ? l.slice(minIndent) : "")).join("\n");
  }
  return compact.join("\n");
}

function rootOf(item: EligItem): EligItem {
  let cur = item;
  while (cur.parent) cur = cur.parent;
  return cur;
}

function findMatchingArm(spec: ProtocolSpec, path: string, arms: Arm[]): Arm | undefined {
  const m = /^arms\[(\d+)\]\.schedules\[/.exec(path);
  if (!m) return undefined;
  const specArm = spec.arms?.[Number(m[1])];
  if (!specArm) return undefined;
  return arms.find(a => a.key === specArm.key) ?? arms.find(a => a.label === specArm.label);
}

/**
 * Extract one code-copied registry passage for a withheld pointer value.
 * Never truncates; omits with a structured reason if ambiguous or missing.
 */
export function extractPassageForPointer(
  v: Pick<Value, "path" | "value" | "quote">,
  spec: ProtocolSpec,
  input: Input | undefined,
): PassageExtractionResult {
  const topic = withheldTopic(v.path, v.value);
  if (!topic) return { ok: false, reason: "ambiguous-structure" };
  if (!input?.registry) return { ok: false, reason: "no-registry-input" };

  const nct = input.registry.nct;
  const sourceLabel = `ClinicalTrials.gov ${nct}`;
  const sourceUrl = `https://clinicaltrials.gov/study/${nct}`;
  const checkedOn = input.checkedOn;

  if (topic === "schedule") {
    const arm = findMatchingArm(spec, v.path, input.registry.arms ?? []);
    if (!arm) return { ok: false, reason: "arm-not-found" };
    const desc = arm.description ? unescaped(arm.description).trim() : "";
    if (!desc) return { ok: false, reason: "no-arm-description" };
    const typeLabel = formatArmType(arm.type);
    return {
      ok: true,
      passage: {
        topic: "schedule",
        heading: passageHeading("schedule", arm.label),
        leadIns: [typeLabel ? `${arm.label} (${typeLabel})` : arm.label],
        text: desc,
        sourceLabel,
        sourceUrl,
        checkedOn,
      },
    };
  }

  // Eligibility passage (cns, surgery, testing)
  const regText = input.registry.text ?? "";
  const eligIdx = regText.indexOf("## Eligibility criteria");
  if (eligIdx < 0) return { ok: false, reason: "no-eligibility-section" };

  const rawLines = regText.slice(eligIdx).split("\n").slice(1);
  const located = locateQuoteLines(rawLines, v.quote);
  if (!located.ok) return located;

  const { lineToItem } = parseEligibility(rawLines);
  const touched: EligItem[] = [];
  for (let l = located.startLine; l <= located.endLine; l++) {
    const it = lineToItem.get(l);
    if (it && !touched.includes(it)) touched.push(it);
  }
  if (touched.length === 0) return { ok: false, reason: "ambiguous-structure" };

  // All touched items must belong to the same section (inclusion or exclusion)
  const sections = new Set(touched.map(t => t.section));
  if (sections.size !== 1) return { ok: false, reason: "ambiguous-structure" };
  const section = touched[0].section;
  if (!section) return { ok: false, reason: "no-section-heading" };
  const crude = crudeSection(rawLines.slice(0, located.startLine + 1));
  if (crude && crude !== section) return { ok: false, reason: "section-conflict" };

  // Climb to top-level parent items so sibling conditions under a compound parent (e.g. "Brain metastases unless:")
  // and all sub-items are preserved intact without dropping any governing parent condition.
  const roots = [...new Set(touched.map(rootOf))];
  const startLine = Math.min(...roots.map(r => r.startLine));
  const endLine = Math.max(...roots.map(r => r.endLine));
  const leadIns = roots[0].headings.map(h => unescaped(h).trim()).filter(Boolean);
  const text = cleanBlock(rawLines, startLine, endLine);
  if (!text) return { ok: false, reason: "ambiguous-structure" };

  return {
    ok: true,
    passage: {
      topic,
      heading: passageHeading(topic),
      section,
      leadIns,
      text,
      sourceLabel,
      sourceUrl,
      checkedOn,
    },
  };
}

/** Stable deduplication key for a passage within a single trial. */
export function passageDedupKey(p: TrialSpecPassage): string {
  return JSON.stringify([p.topic, p.heading, p.section ?? "", p.leadIns, p.text]);
}
