/**
 * Deterministic merge-conflict resolver and registry consistency checker for the 5 shared additive
 * reasoning and corpus registry files touched by parallel slice and backfill branches:
 *
 *   - src/data/paper-results.ts       (JSON batch imports + `batches` array; --check also follows `batches.push`
 *                                      lines and the pools in src/data/reasoning/ingestion-pools.ts)
 *   - src/data/reasoning/index.ts     (slice/backfill imports + `rawSlices` / `namedSlices` tuples)
 *   - src/data/spikes/index.ts        (spike imports + `spikes` array)
 *   - scripts/spike-sources.ts        (spike imports + single-line/multi-line `SPIKE_FILES` map + `NON_SPIKE_FILES`)
 *   - src/lib/reasoning/argument-schema.ts   (`ENDPOINTS` array + `ENDPOINT_FAMILY` map)
 *
 * Usage:
 *   npx tsx scripts/reasoning/resolve-slice-merge.ts --check [--root <dir>]
 *   npx tsx scripts/reasoning/resolve-slice-merge.ts --resolve <file> [...]
 */
import { existsSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export type RegistryKind =
  | "paper-results"
  | "reasoning-index"
  | "spikes-index"
  | "spike-sources"
  | "argument";

export type ConflictHunk = {
  head: string[];
  base?: string[];
  other: string[];
};

export type ParsedConflicts = {
  hunks: ConflictHunk[];
  headText: string;
  otherText: string;
  baseText?: string;
  eol: "\n" | "\r\n";
};

export type ResolveResult = {
  kind: RegistryKind;
  resolved: string;
  hunks: number;
  added: string[];
};

export type RegistryCheckReport = {
  ok: boolean;
  problems: string[];
  summary: {
    paperResultsBatches: number;
    paperResultsOnDisk: number;
    reasoningSlices: number;
    reasoningDirsOnDisk: number;
    spikesEntries: number;
    spikeFilesMapped: number;
    spikeFilesOnDisk: number;
    endpoints: number;
    endpointFamilies: number;
  };
};

const IDENT_RE = /^[A-Za-z_$][\w$]*$/;

// ---------------------------------------------------------------------------------------------------------------------
// CONFLICT MARKER PARSER (standard 2-way and diff3/zdiff3)
// ---------------------------------------------------------------------------------------------------------------------

export function parseConflictMarkers(text: string): ParsedConflicts {
  const eol: "\n" | "\r\n" = text.includes("\r\n") ? "\r\n" : "\n";
  const normalized = eol === "\r\n" ? text.replace(/\r\n/g, "\n") : text;
  const hasTrailingNewline = normalized.endsWith("\n");
  const rawLines = normalized.length === 0 ? [] : (hasTrailingNewline ? normalized.slice(0, -1) : normalized).split("\n");

  type Segment = { type: "common"; lines: string[] } | { type: "hunk"; hunk: ConflictHunk };
  const segments: Segment[] = [];
  const hunks: ConflictHunk[] = [];

  let common: string[] = [];
  let phase: "none" | "head" | "base" | "other" = "none";
  let head: string[] = [];
  let base: string[] | undefined;
  let other: string[] = [];

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];
    const lineNo = i + 1;
    const isStart = /^<{7}(?: .*)?$/.test(line);
    const isBase = /^\|{7}(?: .*)?$/.test(line);
    const isSep = /^={7}$/.test(line);
    const isEnd = /^>{7}(?: .*)?$/.test(line);

    if (phase === "none") {
      if (isStart) {
        if (common.length) {
          segments.push({ type: "common", lines: common });
          common = [];
        }
        phase = "head";
        head = [];
        base = undefined;
        other = [];
      } else if (isBase || isSep || isEnd) {
        throw new Error(`Unexpected conflict marker at line ${lineNo}: ${line}`);
      } else {
        common.push(line);
      }
    } else if (phase === "head") {
      if (isBase) {
        phase = "base";
        base = [];
      } else if (isSep) {
        phase = "other";
      } else if (isStart || isEnd) {
        throw new Error(`Malformed conflict marker inside HEAD block at line ${lineNo}: ${line}`);
      } else {
        head.push(line);
      }
    } else if (phase === "base") {
      if (isSep) {
        phase = "other";
      } else if (isStart || isBase || isEnd) {
        throw new Error(`Malformed conflict marker inside base block at line ${lineNo}: ${line}`);
      } else {
        base!.push(line);
      }
    } else {
      if (isEnd) {
        const hunk: ConflictHunk = { head, ...(base !== undefined ? { base } : {}), other };
        hunks.push(hunk);
        segments.push({ type: "hunk", hunk });
        phase = "none";
      } else if (isStart || isBase || isSep) {
        throw new Error(`Malformed conflict marker inside incoming block at line ${lineNo}: ${line}`);
      } else {
        other.push(line);
      }
    }
  }

  if (phase !== "none") {
    throw new Error("Unclosed conflict marker at end of file");
  }
  if (common.length) {
    segments.push({ type: "common", lines: common });
  }

  const buildSide = (pick: (h: ConflictHunk) => string[]): string => {
    const lines: string[] = [];
    for (const seg of segments) {
      lines.push(...(seg.type === "common" ? seg.lines : pick(seg.hunk)));
    }
    if (lines.length === 0) return "";
    return lines.join(eol) + (hasTrailingNewline ? eol : "");
  };

  const allHaveBase = hunks.length > 0 && hunks.every((h) => h.base !== undefined);
  return {
    hunks,
    headText: buildSide((h) => h.head),
    otherText: buildSide((h) => h.other),
    ...(allHaveBase ? { baseText: buildSide((h) => h.base!) } : {}),
    eol,
  };
}

export function hasConflictMarkers(text: string): boolean {
  return /^(?:<{7}(?: .*)?|\|{7}(?: .*)?|={7}|>{7}(?: .*)?)$/m.test(text.replace(/\r\n/g, "\n"));
}

// ---------------------------------------------------------------------------------------------------------------------
// LEXICAL & BALANCED TYPESCRIPT SCANNERS
// ---------------------------------------------------------------------------------------------------------------------

function skipStringLiteral(src: string, start: number): number {
  const quote = src[start];
  let i = start + 1;
  while (i < src.length) {
    const ch = src[i];
    if (ch === "\\") {
      i += 2;
      continue;
    }
    if (ch === quote) return i + 1;
    i++;
  }
  throw new Error(`Unterminated string literal starting at offset ${start}`);
}

function skipTrivia(src: string, start: number): number {
  let i = start;
  while (i < src.length) {
    const ch = src[i];
    if (ch === " " || ch === "\t" || ch === "\n" || ch === "\r") {
      i++;
    } else if (ch === "/" && src[i + 1] === "/") {
      i += 2;
      while (i < src.length && src[i] !== "\n") i++;
    } else if (ch === "/" && src[i + 1] === "*") {
      const end = src.indexOf("*/", i + 2);
      if (end === -1) throw new Error(`Unterminated block comment at offset ${i}`);
      i = end + 2;
    } else {
      break;
    }
  }
  return i;
}

function findMatchingBracket(src: string, openIdx: number, openChar: "[" | "{", closeChar: "]" | "}"): number {
  if (src[openIdx] !== openChar) {
    throw new Error(`Expected "${openChar}" at offset ${openIdx}, found "${src[openIdx]}"`);
  }
  const stack: string[] = [closeChar];
  let i = openIdx + 1;
  while (i < src.length) {
    const ch = src[i];
    if (ch === '"' || ch === "'" || ch === "`") {
      i = skipStringLiteral(src, i);
      continue;
    }
    if (ch === "/" && src[i + 1] === "/") {
      i += 2;
      while (i < src.length && src[i] !== "\n") i++;
      continue;
    }
    if (ch === "/" && src[i + 1] === "*") {
      const end = src.indexOf("*/", i + 2);
      if (end === -1) throw new Error(`Unterminated block comment at offset ${i}`);
      i = end + 2;
      continue;
    }
    if (ch === "[") stack.push("]");
    else if (ch === "{") stack.push("}");
    else if (ch === "(") stack.push(")");
    else if (ch === "]" || ch === "}" || ch === ")") {
      const expected = stack.pop();
      if (ch !== expected) {
        throw new Error(`Mismatched bracket "${ch}" at offset ${i} (expected "${expected ?? "none"}")`);
      }
      if (stack.length === 0) return i;
    }
    i++;
  }
  throw new Error(`Unclosed "${openChar}" starting at offset ${openIdx}`);
}

type TopLevelItem = {
  leadingTrivia: string;
  code: string;
  trailingTrivia: string;
  lineIndex: number;
};

/** Split the body inside `[...]` or `{...}` on depth-0 commas, preserving comments and line grouping. */
function splitTopLevel(inner: string): { items: TopLevelItem[]; trailingTrivia: string } {
  const rawSegments: { text: string; startOffset: number }[] = [];
  let depth = 0;
  let segStart = 0;
  let i = 0;

  while (i < inner.length) {
    const ch = inner[i];
    if (ch === '"' || ch === "'" || ch === "`") {
      i = skipStringLiteral(inner, i);
      continue;
    }
    if (ch === "/" && inner[i + 1] === "/") {
      i += 2;
      while (i < inner.length && inner[i] !== "\n") i++;
      continue;
    }
    if (ch === "/" && inner[i + 1] === "*") {
      const end = inner.indexOf("*/", i + 2);
      if (end === -1) throw new Error("Unterminated block comment");
      i = end + 2;
      continue;
    }
    if (ch === "[" || ch === "{" || ch === "(") depth++;
    else if (ch === "]" || ch === "}" || ch === ")") depth--;
    else if (ch === "," && depth === 0) {
      rawSegments.push({ text: inner.slice(segStart, i), startOffset: segStart });
      segStart = i + 1;
    }
    i++;
  }
  rawSegments.push({ text: inner.slice(segStart), startOffset: segStart });

  const items: TopLevelItem[] = [];
  let trailingTrivia = "";

  for (let idx = 0; idx < rawSegments.length; idx++) {
    const { text: seg, startOffset } = rawSegments[idx];
    const codeStart = skipTrivia(seg, 0);
    if (codeStart >= seg.length) {
      if (idx === rawSegments.length - 1) {
        trailingTrivia = seg;
        continue;
      }
      throw new Error("Empty comma-separated slot in registry collection");
    }
    // Find end of code (before trailing whitespace/comments)
    let lastCodeEnd = codeStart;
    let j = codeStart;
    while (j < seg.length) {
      const nextCode = skipTrivia(seg, j);
      if (nextCode >= seg.length) break;
      const ch = seg[nextCode];
      if (ch === '"' || ch === "'" || ch === "`") {
        j = skipStringLiteral(seg, nextCode);
      } else {
        j = nextCode + 1;
      }
      lastCodeEnd = j;
    }
    const codeAbsOffset = startOffset + codeStart;
    let lineIndex = 0;
    for (let k = 0; k < codeAbsOffset; k++) {
      if (inner[k] === "\n") lineIndex++;
    }
    items.push({
      leadingTrivia: seg.slice(0, codeStart),
      code: seg.slice(codeStart, lastCodeEnd),
      trailingTrivia: seg.slice(lastCodeEnd),
      lineIndex,
    });
  }

  return { items, trailingTrivia };
}

function unquoteStringLiteral(raw: string): string {
  const trimmed = raw.trim();
  if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
    if (trimmed.startsWith('"')) return JSON.parse(trimmed) as string;
    const inner = trimmed.slice(1, -1).replace(/\\'/g, "'").replace(/\\"/g, '\\"');
    return JSON.parse(`"${inner}"`) as string;
  }
  throw new Error(`Expected string literal, got: ${raw}`);
}

function parseObjectProperty(code: string): { key: string; value: string; shorthand: boolean } {
  let depth = 0;
  let colonIdx = -1;
  let i = 0;
  while (i < code.length) {
    const ch = code[i];
    if (ch === '"' || ch === "'" || ch === "`") {
      i = skipStringLiteral(code, i);
      continue;
    }
    if (ch === "/" && code[i + 1] === "/") {
      i += 2;
      while (i < code.length && code[i] !== "\n") i++;
      continue;
    }
    if (ch === "/" && code[i + 1] === "*") {
      const end = code.indexOf("*/", i + 2);
      if (end === -1) throw new Error("Unterminated block comment");
      i = end + 2;
      continue;
    }
    if (ch === "[" || ch === "{" || ch === "(") depth++;
    else if (ch === "]" || ch === "}" || ch === ")") depth--;
    else if (ch === ":" && depth === 0) {
      colonIdx = i;
      break;
    }
    i++;
  }

  if (colonIdx === -1) {
    const ident = code.trim();
    if (!IDENT_RE.test(ident)) {
      throw new Error(`Unsupported shorthand or spread property in registry object: ${code}`);
    }
    return { key: ident, value: ident, shorthand: true };
  }

  const rawKey = code.slice(0, colonIdx).trim();
  const value = code.slice(colonIdx + 1).trim();
  const key = rawKey.startsWith('"') || rawKey.startsWith("'")
    ? unquoteStringLiteral(rawKey)
    : IDENT_RE.test(rawKey)
      ? rawKey
      : (() => { throw new Error(`Unsupported object key in registry map: ${rawKey}`); })();
  if (!value) throw new Error(`Missing value for key "${key}"`);
  return { key, value, shorthand: false };
}

function stripCommentsAndNormalizeWs(src: string): string {
  let out = "";
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (ch === '"' || ch === "'" || ch === "`") {
      const next = skipStringLiteral(src, i);
      out += src.slice(i, next);
      i = next;
      continue;
    }
    if (ch === "/" && src[i + 1] === "/") {
      i += 2;
      while (i < src.length && src[i] !== "\n") i++;
      out += " ";
      continue;
    }
    if (ch === "/" && src[i + 1] === "*") {
      const end = src.indexOf("*/", i + 2);
      if (end === -1) throw new Error("Unterminated block comment");
      i = end + 2;
      out += " ";
      continue;
    }
    out += ch;
    i++;
  }
  return out.replace(/\s+/g, " ").trim();
}

function extractLineComments(trivia: string): string[] {
  return trivia
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.startsWith("//"));
}

// ---------------------------------------------------------------------------------------------------------------------
// BRACKETED DECLARATION LOCATOR
// ---------------------------------------------------------------------------------------------------------------------

type BracketedDecl = {
  start: number;
  end: number;
  header: string;
  openChar: "[" | "{";
  inner: string;
  closeChar: "]" | "}";
  footer: string;
  raw: string;
};

function locateBracketedDecl(
  src: string,
  anchorRe: RegExp,
  openChar: "[" | "{",
  closeChar: "]" | "}",
): BracketedDecl | undefined {
  const m = anchorRe.exec(src);
  if (!m) return undefined;
  const leadNewline = m[0].startsWith("\n") ? 1 : 0;
  const start = m.index + leadNewline;
  const openIdx = m.index + m[0].length - 1;
  const closeIdx = findMatchingBracket(src, openIdx, openChar, closeChar);
  let end = closeIdx + 1;
  const tailMatch = /^(\s*as\s+const)?[ \t]*;/.exec(src.slice(end));
  if (tailMatch) end += tailMatch[0].length;
  return {
    start,
    end,
    header: src.slice(start, openIdx),
    openChar,
    inner: src.slice(openIdx + 1, closeIdx),
    closeChar,
    footer: src.slice(closeIdx + 1, end),
    raw: src.slice(start, end),
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// IMPORT BLOCK LOCATOR, PARSER & UNION MERGER
// ---------------------------------------------------------------------------------------------------------------------

type NamedBinding = {
  imported: string;
  local: string;
  isType: boolean;
};

type ParsedImport = {
  raw: string;
  moduleSpecifier: string;
  isTypeOnly: boolean;
  defaultBinding?: string;
  namespaceBinding?: string;
  namedBindings: NamedBinding[];
  quote: '"' | "'";
};

type ImportBlock = {
  start: number;
  end: number;
  statements: ParsedImport[];
  raw: string;
};

export function parseImportStatement(raw: string): ParsedImport {
  const cleaned = stripCommentsAndNormalizeWs(raw).replace(/;$/, "").trim();
  const fromMatch = /^import\s+([\s\S]+?)\s+from\s+(['"])([^'"]+)\2$/.exec(cleaned);
  if (!fromMatch) {
    throw new Error(`Unrecognised import statement: ${raw.trim()}`);
  }
  let clause = fromMatch[1].trim();
  const quote = fromMatch[2] as '"' | "'";
  const moduleSpecifier = fromMatch[3];

  let isTypeOnly = false;
  if (/^type\s+(?:\{|\*|[A-Za-z_$])/.test(clause) && !/^type\s*,/.test(clause)) {
    isTypeOnly = true;
    clause = clause.replace(/^type\s+/, "").trim();
  }

  let defaultBinding: string | undefined;
  let namespaceBinding: string | undefined;
  const namedBindings: NamedBinding[] = [];

  const parseNamed = (braceText: string) => {
    const inner = braceText.trim().replace(/^\{/, "").replace(/\}$/, "");
    for (const part of inner.split(",")) {
      let spec = part.trim();
      if (!spec) continue;
      let specType = false;
      if (/^type\s+/.test(spec)) {
        specType = true;
        spec = spec.replace(/^type\s+/, "").trim();
      }
      const asMatch = /^([A-Za-z_$][\w$]*)\s+as\s+([A-Za-z_$][\w$]*)$/.exec(spec);
      if (asMatch) {
        namedBindings.push({ imported: asMatch[1], local: asMatch[2], isType: specType });
      } else if (IDENT_RE.test(spec)) {
        namedBindings.push({ imported: spec, local: spec, isType: specType });
      } else {
        throw new Error(`Unrecognised named import specifier "${part.trim()}" in: ${raw.trim()}`);
      }
    }
  };

  if (clause.startsWith("{")) {
    parseNamed(clause);
  } else if (clause.startsWith("*")) {
    const nsMatch = /^\*\s+as\s+([A-Za-z_$][\w$]*)$/.exec(clause);
    if (!nsMatch) throw new Error(`Unrecognised namespace import in: ${raw.trim()}`);
    namespaceBinding = nsMatch[1];
  } else {
    const commaIdx = clause.indexOf(",");
    if (commaIdx === -1) {
      if (!IDENT_RE.test(clause)) throw new Error(`Unrecognised default import "${clause}" in: ${raw.trim()}`);
      defaultBinding = clause;
    } else {
      const def = clause.slice(0, commaIdx).trim();
      if (!IDENT_RE.test(def)) throw new Error(`Unrecognised default import "${def}" in: ${raw.trim()}`);
      defaultBinding = def;
      const rest = clause.slice(commaIdx + 1).trim();
      if (rest.startsWith("{")) {
        parseNamed(rest);
      } else if (rest.startsWith("*")) {
        const nsMatch = /^\*\s+as\s+([A-Za-z_$][\w$]*)$/.exec(rest);
        if (!nsMatch) throw new Error(`Unrecognised namespace import in: ${raw.trim()}`);
        namespaceBinding = nsMatch[1];
      } else {
        throw new Error(`Unrecognised compound import clause in: ${raw.trim()}`);
      }
    }
  }

  return {
    raw: raw.trim(),
    moduleSpecifier,
    isTypeOnly,
    ...(defaultBinding ? { defaultBinding } : {}),
    ...(namespaceBinding ? { namespaceBinding } : {}),
    namedBindings,
    quote,
  };
}

function formatImportStatement(imp: ParsedImport): string {
  const parts: string[] = [];
  if (imp.defaultBinding) parts.push(imp.defaultBinding);
  if (imp.namespaceBinding) parts.push(`* as ${imp.namespaceBinding}`);
  if (imp.namedBindings.length) {
    const specs = imp.namedBindings.map((b) => {
      const prefix = b.isType && !imp.isTypeOnly ? "type " : "";
      return b.imported === b.local ? `${prefix}${b.local}` : `${prefix}${b.imported} as ${b.local}`;
    });
    parts.push(`{ ${specs.join(", ")} }`);
  }
  const typeKw = imp.isTypeOnly ? "type " : "";
  return `import ${typeKw}${parts.join(", ")} from ${imp.quote}${imp.moduleSpecifier}${imp.quote};`;
}

function isLineStart(src: string, idx: number): boolean {
  let k = idx - 1;
  while (k >= 0 && (src[k] === " " || src[k] === "\t")) k--;
  return k < 0 || src[k] === "\n";
}

function locateImportBlocks(src: string): ImportBlock[] {
  const rawStmts: { start: number; end: number; parsed: ParsedImport }[] = [];
  let depth = 0;
  let i = 0;

  while (i < src.length) {
    const ch = src[i];
    if (ch === '"' || ch === "'" || ch === "`") {
      i = skipStringLiteral(src, i);
      continue;
    }
    if (ch === "/" && src[i + 1] === "/") {
      i += 2;
      while (i < src.length && src[i] !== "\n") i++;
      continue;
    }
    if (ch === "/" && src[i + 1] === "*") {
      const end = src.indexOf("*/", i + 2);
      if (end === -1) throw new Error("Unterminated block comment");
      i = end + 2;
      continue;
    }
    if (ch === "[" || ch === "{" || ch === "(") {
      depth++;
      i++;
      continue;
    }
    if (ch === "]" || ch === "}" || ch === ")") {
      depth--;
      i++;
      continue;
    }

    if (
      depth === 0 &&
      isLineStart(src, i) &&
      src.startsWith("import", i) &&
      /[\s{*"']/.test(src[i + 6] ?? "")
    ) {
      // Capture leading indentation on the line
      let stmtStart = i;
      while (stmtStart > 0 && (src[stmtStart - 1] === " " || src[stmtStart - 1] === "\t")) stmtStart--;
      let j = i + 6;
      let stmtDepth = 0;
      let stmtEnd = -1;
      while (j < src.length) {
        const c = src[j];
        if (c === '"' || c === "'" || c === "`") {
          j = skipStringLiteral(src, j);
          continue;
        }
        if (c === "/" && src[j + 1] === "/") {
          j += 2;
          while (j < src.length && src[j] !== "\n") j++;
          continue;
        }
        if (c === "/" && src[j + 1] === "*") {
          const end = src.indexOf("*/", j + 2);
          if (end === -1) throw new Error("Unterminated block comment");
          j = end + 2;
          continue;
        }
        if (c === "{" || c === "(" || c === "[") stmtDepth++;
        else if (c === "}" || c === ")" || c === "]") stmtDepth--;
        else if (c === ";" && stmtDepth === 0) {
          stmtEnd = j + 1;
          break;
        }
        j++;
      }
      if (stmtEnd === -1) throw new Error(`Import statement missing semicolon near offset ${i}`);
      rawStmts.push({
        start: stmtStart,
        end: stmtEnd,
        parsed: parseImportStatement(src.slice(stmtStart, stmtEnd)),
      });
      i = stmtEnd;
      continue;
    }
    i++;
  }

  const blocks: ImportBlock[] = [];
  for (const st of rawStmts) {
    const prev = blocks[blocks.length - 1];
    if (prev && skipTrivia(src, prev.end) === st.start) {
      prev.end = st.end;
      prev.statements.push(st.parsed);
      prev.raw = src.slice(prev.start, prev.end);
    } else {
      blocks.push({
        start: st.start,
        end: st.end,
        statements: [st.parsed],
        raw: src.slice(st.start, st.end),
      });
    }
  }
  return blocks;
}

function localsOfImport(imp: ParsedImport): string[] {
  const out: string[] = [];
  if (imp.defaultBinding) out.push(imp.defaultBinding);
  if (imp.namespaceBinding) out.push(imp.namespaceBinding);
  for (const nb of imp.namedBindings) out.push(nb.local);
  return out;
}

function mergeImportBlockLists(
  headBlocks: ImportBlock[],
  otherBlocks: ImportBlock[],
  baseBlocks?: ImportBlock[],
): { mergedTexts: string[]; added: string[] } {
  if (headBlocks.length !== otherBlocks.length) {
    throw new Error(`Import block structure differs between branches (${headBlocks.length} vs ${otherBlocks.length} blocks); resolve by hand`);
  }
  if (baseBlocks) {
    const baseModules = new Set(baseBlocks.flatMap((b) => b.statements.map((s) => s.moduleSpecifier)));
    const headModules = new Set(headBlocks.flatMap((b) => b.statements.map((s) => s.moduleSpecifier)));
    const otherModules = new Set(otherBlocks.flatMap((b) => b.statements.map((s) => s.moduleSpecifier)));
    for (const mod of baseModules) {
      if (!headModules.has(mod) || !otherModules.has(mod)) {
        throw new Error(`Non-additive import conflict: module "${mod}" was removed on one side`);
      }
    }
  }

  type TrackedImport = { blockIdx: number; stmtIdx: number; imp: ParsedImport; modified: boolean };
  const byModule = new Map<string, TrackedImport>();
  const localToModule = new Map<string, string>();
  const blockStmts: TrackedImport[][] = headBlocks.map(() => []);
  const blockDeduped: boolean[] = headBlocks.map(() => false);
  const added: string[] = [];

  const registerLocals = (imp: ParsedImport) => {
    for (const local of localsOfImport(imp)) {
      const prev = localToModule.get(local);
      if (prev !== undefined && prev !== imp.moduleSpecifier) {
        throw new Error(`Conflicting import binding "${local}": "${prev}" vs "${imp.moduleSpecifier}"`);
      }
      localToModule.set(local, imp.moduleSpecifier);
    }
  };

  const mergeIntoExisting = (target: TrackedImport, incoming: ParsedImport, recordAdded: boolean) => {
    const cur = target.imp;
    if (incoming.defaultBinding) {
      if (cur.defaultBinding && cur.defaultBinding !== incoming.defaultBinding) {
        throw new Error(
          `Conflicting default import name for "${cur.moduleSpecifier}": "${cur.defaultBinding}" vs "${incoming.defaultBinding}"`,
        );
      }
      if (!cur.defaultBinding) {
        const prev = localToModule.get(incoming.defaultBinding);
        if (prev && prev !== cur.moduleSpecifier) {
          throw new Error(`Conflicting import binding "${incoming.defaultBinding}": "${prev}" vs "${cur.moduleSpecifier}"`);
        }
        cur.defaultBinding = incoming.defaultBinding;
        localToModule.set(incoming.defaultBinding, cur.moduleSpecifier);
        target.modified = true;
        if (recordAdded) added.push(`import ${incoming.defaultBinding}`);
      }
    }
    if (incoming.namespaceBinding) {
      if (cur.namespaceBinding && cur.namespaceBinding !== incoming.namespaceBinding) {
        throw new Error(
          `Conflicting namespace import for "${cur.moduleSpecifier}": "${cur.namespaceBinding}" vs "${incoming.namespaceBinding}"`,
        );
      }
      if (!cur.namespaceBinding) {
        cur.namespaceBinding = incoming.namespaceBinding;
        registerLocals(incoming);
        target.modified = true;
        if (recordAdded) added.push(`import * as ${incoming.namespaceBinding}`);
      }
    }
    if (cur.isTypeOnly && !incoming.isTypeOnly) {
      // Promote `import type { A }` to value import `import { type A, b }`
      cur.namedBindings = cur.namedBindings.map((nb) => ({ ...nb, isType: true }));
      cur.isTypeOnly = false;
      target.modified = true;
    }
    for (const nb of incoming.namedBindings) {
      const incomingIsType = incoming.isTypeOnly || nb.isType;
      const existingNb = cur.namedBindings.find((x) => x.local === nb.local);
      if (existingNb) {
        if (existingNb.imported !== nb.imported) {
          throw new Error(
            `Conflicting named import alias "${nb.local}" from "${cur.moduleSpecifier}": "${existingNb.imported}" vs "${nb.imported}"`,
          );
        }
        if (existingNb.isType && !incomingIsType) {
          existingNb.isType = false;
          target.modified = true;
        }
        continue;
      }
      const prev = localToModule.get(nb.local);
      if (prev && prev !== cur.moduleSpecifier) {
        throw new Error(`Conflicting import binding "${nb.local}": "${prev}" vs "${cur.moduleSpecifier}"`);
      }
      cur.namedBindings.push({ ...nb, isType: incomingIsType });
      localToModule.set(nb.local, cur.moduleSpecifier);
      target.modified = true;
      if (recordAdded) added.push(`import { ${nb.local} }`);
    }
  };

  for (let b = 0; b < headBlocks.length; b++) {
    for (const stmt of headBlocks[b].statements) {
      const cloned: ParsedImport = {
        ...stmt,
        namedBindings: stmt.namedBindings.map((nb) => ({ ...nb })),
      };
      const existing = byModule.get(cloned.moduleSpecifier);
      if (existing) {
        blockDeduped[b] = true;
        mergeIntoExisting(existing, cloned, false);
        continue;
      }
      registerLocals(cloned);
      const tracked: TrackedImport = { blockIdx: b, stmtIdx: blockStmts[b].length, imp: cloned, modified: false };
      blockStmts[b].push(tracked);
      byModule.set(cloned.moduleSpecifier, tracked);
    }
  }

  const blockAppended: boolean[] = headBlocks.map(() => false);
  for (let b = 0; b < otherBlocks.length; b++) {
    for (const stmt of otherBlocks[b].statements) {
      const existing = byModule.get(stmt.moduleSpecifier);
      if (existing) {
        mergeIntoExisting(existing, stmt, true);
        continue;
      }
      registerLocals(stmt);
      const cloned: ParsedImport = {
        ...stmt,
        namedBindings: stmt.namedBindings.map((nb) => ({ ...nb })),
      };
      const tracked: TrackedImport = { blockIdx: b, stmtIdx: blockStmts[b].length, imp: cloned, modified: false };
      blockStmts[b].push(tracked);
      byModule.set(cloned.moduleSpecifier, tracked);
      blockAppended[b] = true;
      added.push(`import "${cloned.moduleSpecifier}"`);
    }
  }

  const mergedTexts = headBlocks.map((hb, b) => {
    const list = blockStmts[b];
    if (!blockDeduped[b] && !blockAppended[b] && list.every((t) => !t.modified)) {
      return hb.raw;
    }
    return list.map((t) => (t.modified ? formatImportStatement(t.imp) : t.imp.raw)).join("\n");
  });

  return { mergedTexts, added };
}

// ---------------------------------------------------------------------------------------------------------------------
// COLLECTION UNION MERGERS
// ---------------------------------------------------------------------------------------------------------------------

function mergeIdentifierArray(
  label: string,
  head: BracketedDecl,
  other: BracketedDecl,
  base?: BracketedDecl,
): { merged: string; added: string[] } {
  const parseIds = (decl: BracketedDecl) =>
    splitTopLevel(decl.inner).items.map((it) => {
      const id = it.code.trim();
      if (!IDENT_RE.test(id)) {
        throw new Error(`Unrecognised entry in ${label}: ${it.code}`);
      }
      return { id, item: it };
    });

  const headEntries = parseIds(head);
  const otherEntries = parseIds(other);

  if (base) {
    const baseIds = parseIds(base).map((e) => e.id);
    const headSet = new Set(headEntries.map((e) => e.id));
    const otherSet = new Set(otherEntries.map((e) => e.id));
    for (const id of baseIds) {
      if (!headSet.has(id) || !otherSet.has(id)) {
        throw new Error(`Non-additive conflict in ${label}: "${id}" was removed on one side`);
      }
    }
  }

  const seen = new Set<string>();
  const ordered: string[] = [];
  let headHadDuplicates = false;
  for (const { id } of headEntries) {
    if (seen.has(id)) {
      headHadDuplicates = true;
      continue;
    }
    seen.add(id);
    ordered.push(id);
  }

  const added: string[] = [];
  const addedItems: TopLevelItem[] = [];
  for (const { id, item } of otherEntries) {
    if (!seen.has(id)) {
      seen.add(id);
      ordered.push(id);
      added.push(id);
      addedItems.push(item);
    }
  }

  if (!headHadDuplicates && added.length === 0) {
    return { merged: head.raw, added: [] };
  }

  const otherHasComments = addedItems.some((it) => extractLineComments(it.leadingTrivia).length > 0);
  if (!head.inner.includes("\n") && !otherHasComments) {
    return {
      merged: `${head.header}[${ordered.join(", ")}]${head.footer}`,
      added,
    };
  }

  // Multi-line or commented additions
  const lines: string[] = [];
  const emittedComments = new Set<string>(extractLineComments(head.inner));
  let idx = 0;
  while (idx < addedItems.length) {
    const lineNo = addedItems[idx].lineIndex;
    const group: TopLevelItem[] = [];
    while (idx < addedItems.length && addedItems[idx].lineIndex === lineNo) {
      group.push(addedItems[idx]);
      idx++;
    }
    for (const c of extractLineComments(group[0].leadingTrivia)) {
      if (!emittedComments.has(c)) {
        emittedComments.add(c);
        lines.push(`  ${c}`);
      }
    }
    lines.push(`  ${group.map((g) => g.code.trim()).join(", ")},`);
  }

  if (!head.inner.includes("\n")) {
    const baseIds = ordered.slice(0, ordered.length - added.length);
    const lastLine = lines[lines.length - 1].replace(/,$/, "");
    const tail = [...lines.slice(0, -1), lastLine].join("\n");
    return {
      merged: `${head.header}[${baseIds.join(", ")},\n${tail}]${head.footer}`,
      added,
    };
  }

  const headBody = headHadDuplicates
    ? ordered
      .slice(0, ordered.length - added.length)
      .map((id) => `  ${id},`)
      .join("\n")
    : head.inner.replace(/\s+$/, "").replace(/,?$/, ",");
  return {
    merged: `${head.header}[\n${headBody.replace(/^\n+/, "")}\n${lines.join("\n")}\n]${head.footer}`,
    added,
  };
}

function mergeStringArray(
  label: string,
  head: BracketedDecl,
  other: BracketedDecl,
  base?: BracketedDecl,
): { merged: string; added: string[]; values: string[] } {
  const parseStrings = (decl: BracketedDecl) =>
    splitTopLevel(decl.inner).items.map((it) => ({
      value: unquoteStringLiteral(it.code),
      item: it,
    }));

  const headEntries = parseStrings(head);
  const otherEntries = parseStrings(other);

  if (base) {
    const baseVals = parseStrings(base).map((e) => e.value);
    const headSet = new Set(headEntries.map((e) => e.value));
    const otherSet = new Set(otherEntries.map((e) => e.value));
    for (const v of baseVals) {
      if (!headSet.has(v) || !otherSet.has(v)) {
        throw new Error(`Non-additive conflict in ${label}: "${v}" was removed on one side`);
      }
    }
  }

  const seen = new Set<string>();
  const headKept: { value: string; item: TopLevelItem }[] = [];
  let headHadDuplicates = false;
  for (const entry of headEntries) {
    if (seen.has(entry.value)) {
      headHadDuplicates = true;
      continue;
    }
    seen.add(entry.value);
    headKept.push(entry);
  }

  // Group `other` entries by lineIndex, preserving comments attached to the first item of each line
  const otherLines = new Map<number, { comments: string[]; entries: { value: string; item: TopLevelItem }[] }>();
  for (const entry of otherEntries) {
    const comments = extractLineComments(entry.item.leadingTrivia);
    const existing = otherLines.get(entry.item.lineIndex);
    if (existing) {
      existing.comments.push(...comments);
      existing.entries.push(entry);
    } else {
      otherLines.set(entry.item.lineIndex, { comments: [...comments], entries: [entry] });
    }
  }

  const added: string[] = [];
  const addedLines: string[] = [];
  const existingComments = new Set<string>(extractLineComments(head.inner));

  for (const group of otherLines.values()) {
    const surviving: string[] = [];
    for (const entry of group.entries) {
      if (!seen.has(entry.value)) {
        seen.add(entry.value);
        added.push(entry.value);
        surviving.push(entry.value);
      }
    }
    if (surviving.length > 0) {
      for (const c of group.comments) {
        if (!existingComments.has(c)) {
          existingComments.add(c);
          addedLines.push(`  ${c}`);
        }
      }
      addedLines.push(`  ${surviving.map((s) => JSON.stringify(s)).join(", ")},`);
    }
  }

  const allValues = [...headKept.map((e) => e.value), ...added];
  if (!headHadDuplicates && added.length === 0) {
    return { merged: head.raw, added: [], values: allValues };
  }

  if (!head.inner.includes("\n") && !other.inner.includes("\n")) {
    return {
      merged: `${head.header}[${allValues.map((v) => JSON.stringify(v)).join(", ")}]${head.footer}`,
      added,
      values: allValues,
    };
  }

  let headBody: string;
  if (!headHadDuplicates) {
    const trimmedRight = head.inner.replace(/[ \t\r\n]+$/, "");
    headBody = trimmedRight.endsWith(",") ? trimmedRight : `${trimmedRight},`;
  } else {
    // Rebuild head lines without duplicate literals, keeping comments
    const headLineGroups = new Map<number, { comments: string[]; values: string[] }>();
    for (const entry of headKept) {
      const comments = extractLineComments(entry.item.leadingTrivia);
      const g = headLineGroups.get(entry.item.lineIndex);
      if (g) {
        g.comments.push(...comments);
        g.values.push(entry.value);
      } else {
        headLineGroups.set(entry.item.lineIndex, { comments: [...comments], values: [entry.value] });
      }
    }
    const rebuilt: string[] = [];
    for (const g of headLineGroups.values()) {
      for (const c of g.comments) rebuilt.push(`  ${c}`);
      rebuilt.push(`  ${g.values.map((v) => JSON.stringify(v)).join(", ")},`);
    }
    headBody = `\n${rebuilt.join("\n")}`;
  }

  const suffix = addedLines.length ? `\n${addedLines.join("\n")}` : "";
  return {
    merged: `${head.header}[${headBody.startsWith("\n") ? headBody : `\n${headBody}`}${suffix}\n]${head.footer}`,
    added,
    values: allValues,
  };
}

function mergeSliceTupleArray(
  head: BracketedDecl,
  other: BracketedDecl,
  base?: BracketedDecl,
): { merged: string; added: string[] } {
  type SliceEntry = { sliceId: string; normExpr: string; rawCode: string; item: TopLevelItem };

  const parseSlices = (decl: BracketedDecl): SliceEntry[] =>
    splitTopLevel(decl.inner).items.map((it) => {
      const code = it.code.trim();
      if (!code.startsWith("[") || !code.endsWith("]")) {
        throw new Error(`Expected [sliceId, sliceExpr] tuple in reasoning index, got: ${code}`);
      }
      const tupleClose = findMatchingBracket(code, 0, "[", "]");
      if (tupleClose !== code.length - 1) {
        throw new Error(`Malformed slice tuple in reasoning index: ${code}`);
      }
      const parts = splitTopLevel(code.slice(1, -1)).items;
      if (parts.length !== 2) {
        throw new Error(`Expected 2-element slice tuple in reasoning index, got ${parts.length} in: ${code}`);
      }
      const sliceId = unquoteStringLiteral(parts[0].code);
      const normExpr = stripCommentsAndNormalizeWs(parts[1].code);
      return { sliceId, normExpr, rawCode: code, item: it };
    });

  const headSlices = parseSlices(head);
  const otherSlices = parseSlices(other);

  if (base) {
    const baseIds = parseSlices(base).map((s) => s.sliceId);
    const headSet = new Set(headSlices.map((s) => s.sliceId));
    const otherSet = new Set(otherSlices.map((s) => s.sliceId));
    for (const id of baseIds) {
      if (!headSet.has(id) || !otherSet.has(id)) {
        throw new Error(`Non-additive conflict in reasoning index: slice "${id}" was removed on one side`);
      }
    }
  }

  const seen = new Map<string, string>();
  const headKept: SliceEntry[] = [];
  let headHadDuplicates = false;
  for (const s of headSlices) {
    const prev = seen.get(s.sliceId);
    if (prev !== undefined) {
      if (prev !== s.normExpr) {
        throw new Error(`Conflicting duplicate registration for slice "${s.sliceId}": ${prev} vs ${s.normExpr}`);
      }
      headHadDuplicates = true;
      continue;
    }
    seen.set(s.sliceId, s.normExpr);
    headKept.push(s);
  }

  const added: string[] = [];
  const addedLines: string[] = [];
  const existingComments = new Set<string>(extractLineComments(head.inner));

  for (const s of otherSlices) {
    const prev = seen.get(s.sliceId);
    if (prev !== undefined) {
      if (prev !== s.normExpr) {
        throw new Error(`Conflicting registration for slice "${s.sliceId}": ${prev} vs ${s.normExpr}`);
      }
      continue;
    }
    seen.set(s.sliceId, s.normExpr);
    added.push(s.sliceId);
    for (const c of extractLineComments(s.item.leadingTrivia)) {
      if (!existingComments.has(c)) {
        existingComments.add(c);
        addedLines.push(`  ${c}`);
      }
    }
    addedLines.push(`  ${s.rawCode},`);
  }

  if (!headHadDuplicates && added.length === 0) {
    return { merged: head.raw, added: [] };
  }

  const headBody = headHadDuplicates
    ? headKept.map((s) => `  ${s.rawCode},`).join("\n")
    : head.inner.replace(/[ \t\r\n]+$/, "").replace(/^\n+/, "").replace(/,?$/, ",");
  const suffix = addedLines.length ? `\n${addedLines.join("\n")}` : "";
  return {
    merged: `${head.header}[\n${headBody}${suffix}\n]${head.footer}`,
    added,
  };
}

type ParsedMapEntry = {
  key: string;
  value: string;
  normValue: string;
  rawProp: string;
  lineIndex: number;
  comments: string[];
};

function parseMapEntries(decl: BracketedDecl, valueKind: "identifier" | "string"): ParsedMapEntry[] {
  return splitTopLevel(decl.inner).items.map((it) => {
    const prop = parseObjectProperty(it.code);
    let normValue: string;
    if (valueKind === "identifier") {
      if (!IDENT_RE.test(prop.value)) {
        throw new Error(`Expected identifier value for "${prop.key}", got: ${prop.value}`);
      }
      normValue = prop.value;
    } else {
      normValue = unquoteStringLiteral(prop.value);
    }
    return {
      key: prop.key,
      value: prop.value,
      normValue,
      rawProp: it.code.trim(),
      lineIndex: it.lineIndex,
      comments: extractLineComments(it.leadingTrivia),
    };
  });
}

function mergeObjectMap(
  label: string,
  valueKind: "identifier" | "string",
  head: BracketedDecl,
  other: BracketedDecl,
  base?: BracketedDecl,
): { merged: string; added: string[]; entries: Map<string, string> } {
  const headEntries = parseMapEntries(head, valueKind);
  const otherEntries = parseMapEntries(other, valueKind);

  if (base) {
    const baseEntries = parseMapEntries(base, valueKind);
    const headKeys = new Set(headEntries.map((e) => e.key));
    const otherKeys = new Set(otherEntries.map((e) => e.key));
    for (const b of baseEntries) {
      if (!headKeys.has(b.key) || !otherKeys.has(b.key)) {
        throw new Error(`Non-additive conflict in ${label}: key "${b.key}" was removed on one side`);
      }
    }
  }

  const seen = new Map<string, string>();
  const headKept: ParsedMapEntry[] = [];
  let headHadDuplicates = false;
  for (const e of headEntries) {
    const prev = seen.get(e.key);
    if (prev !== undefined) {
      if (prev !== e.normValue) {
        throw new Error(`Conflicting duplicate key "${e.key}" in ${label}: "${prev}" vs "${e.normValue}"`);
      }
      headHadDuplicates = true;
      continue;
    }
    seen.set(e.key, e.normValue);
    headKept.push(e);
  }

  // Group other entries by line so we know which keys lived on the same line in `other`
  const otherByLine = new Map<number, ParsedMapEntry[]>();
  for (const e of otherEntries) {
    const list = otherByLine.get(e.lineIndex);
    if (list) list.push(e);
    else otherByLine.set(e.lineIndex, [e]);
  }

  const added: string[] = [];
  const newEntries: { entry: ParsedMapEntry; siblingKeys: string[] }[] = [];
  for (const e of otherEntries) {
    const prev = seen.get(e.key);
    if (prev !== undefined) {
      if (prev !== e.normValue) {
        throw new Error(`Conflicting value for key "${e.key}" in ${label}: "${prev}" vs "${e.normValue}"`);
      }
      continue;
    }
    seen.set(e.key, e.normValue);
    added.push(e.key);
    const siblings = (otherByLine.get(e.lineIndex) ?? []).map((s) => s.key).filter((k) => k !== e.key);
    newEntries.push({ entry: e, siblingKeys: siblings });
  }

  if (!headHadDuplicates && added.length === 0) {
    return { merged: head.raw, added: [], entries: seen };
  }

  const isSingleLine = !head.inner.includes("\n") && !other.inner.includes("\n");
  if (isSingleLine) {
    const allProps = [...headKept.map((e) => e.rawProp), ...newEntries.map((n) => n.entry.rawProp)];
    const trailingComma = /,\s*$/.test(head.inner) ? "," : "";
    return {
      merged: `${head.header}{ ${allProps.join(", ")}${trailingComma} }${head.footer}`,
      added,
      entries: seen,
    };
  }

  // Group `headKept` by lineIndex to preserve exact line groupings (including long single-line rows in spike-sources.ts
  // and family-grouped rows in ENDPOINT_FAMILY).
  type OutputLine = { comments: string[]; props: string[]; keys: Set<string>; familyValues: Set<string> };
  const lines: OutputLine[] = [];
  const headLineIndexMap = new Map<number, OutputLine>();

  for (const e of headKept) {
    let line = headLineIndexMap.get(e.lineIndex);
    if (!line) {
      line = { comments: [...e.comments], props: [], keys: new Set(), familyValues: new Set() };
      headLineIndexMap.set(e.lineIndex, line);
      lines.push(line);
    }
    line.props.push(e.rawProp);
    line.keys.add(e.key);
    line.familyValues.add(e.normValue);
  }

  const standaloneLines: OutputLine[] = [];
  for (const { entry, siblingKeys } of newEntries) {
    if (valueKind === "identifier") {
      // SPIKE_FILES: if `other` added this entry onto a shared multi-entry line (e.g. the single-line map),
      // append it onto that matching line in `head`; otherwise give it its own clean line.
      let sharedLine: OutputLine | undefined;
      let bestOverlap = 0;
      for (const l of lines) {
        const overlap = siblingKeys.filter((k) => l.keys.has(k)).length;
        if (overlap > bestOverlap) {
          bestOverlap = overlap;
          sharedLine = l;
        }
      }
      if (sharedLine) {
        sharedLine.props.push(entry.rawProp);
        sharedLine.keys.add(entry.key);
      } else {
        standaloneLines.push({
          comments: entry.comments,
          props: [entry.rawProp],
          keys: new Set([entry.key]),
          familyValues: new Set([entry.normValue]),
        });
      }
    } else {
      // ENDPOINT_FAMILY: insert right after the last line holding the same endpoint family, or at the end.
      let lastFamilyIdx = -1;
      for (let idx = 0; idx < lines.length; idx++) {
        if (lines[idx].familyValues.has(entry.normValue)) lastFamilyIdx = idx;
      }
      const newLine: OutputLine = {
        comments: entry.comments,
        props: [entry.rawProp],
        keys: new Set([entry.key]),
        familyValues: new Set([entry.normValue]),
      };
      if (lastFamilyIdx >= 0) {
        // Group multiple new endpoints of the same family onto one clean line
        const prevInserted = lines[lastFamilyIdx];
        if (!headKept.some((h) => prevInserted.keys.has(h.key))) {
          prevInserted.props.push(entry.rawProp);
          prevInserted.keys.add(entry.key);
        } else {
          lines.splice(lastFamilyIdx + 1, 0, newLine);
        }
      } else {
        lines.push(newLine);
      }
    }
  }
  lines.push(...standaloneLines);

  const rendered: string[] = [];
  const emittedComments = new Set<string>();
  for (const l of lines) {
    for (const c of l.comments) {
      if (!emittedComments.has(c)) {
        emittedComments.add(c);
        rendered.push(`  ${c}`);
      }
    }
    rendered.push(`  ${l.props.join(", ")},`);
  }

  return {
    merged: `${head.header}{\n${rendered.join("\n")}\n}${head.footer}`,
    added,
    entries: seen,
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// REGION REPLACEMENT & SKELETON VERIFICATION
// ---------------------------------------------------------------------------------------------------------------------

type RegionReplacement = {
  headStart: number;
  headEnd: number;
  otherStart: number;
  otherEnd: number;
  replacement: string;
};

function applyRegionsAndVerifySkeleton(
  fileLabel: string,
  headText: string,
  otherText: string,
  regions: RegionReplacement[],
): string {
  const sortedHead = [...regions].sort((a, b) => a.headStart - b.headStart);
  const sortedOther = [...regions].sort((a, b) => a.otherStart - b.otherStart);

  for (let i = 1; i < sortedHead.length; i++) {
    if (sortedHead[i].headStart < sortedHead[i - 1].headEnd) {
      throw new Error(`Overlapping additive regions in ${fileLabel}`);
    }
  }
  for (let i = 1; i < sortedOther.length; i++) {
    if (sortedOther[i].otherStart < sortedOther[i - 1].otherEnd) {
      throw new Error(`Overlapping additive regions in ${fileLabel}`);
    }
  }

  const mask = (src: string, spans: { start: number; end: number; idx: number }[]): string => {
    let out = "";
    let cursor = 0;
    for (const sp of spans) {
      out += src.slice(cursor, sp.start).replace(/\n{2,}/g, "\n\n");
      out += `@@ADDITIVE_REGION_${sp.idx}@@`;
      cursor = sp.end;
    }
    out += src.slice(cursor).replace(/\n{2,}/g, "\n\n");
    return out.trim();
  };

  const headSkeleton = mask(
    headText,
    sortedHead.map((r, idx) => ({ start: r.headStart, end: r.headEnd, idx })),
  );
  const otherSkeleton = mask(
    otherText,
    sortedOther.map((r, idx) => ({ start: r.otherStart, end: r.otherEnd, idx })),
  );

  if (headSkeleton !== otherSkeleton) {
    throw new Error(`Conflict touches code outside additive registry regions in ${fileLabel}; resolve by hand`);
  }

  let resolved = "";
  let cursor = 0;
  for (const r of sortedHead) {
    resolved += headText.slice(cursor, r.headStart) + r.replacement;
    cursor = r.headEnd;
  }
  resolved += headText.slice(cursor);
  return resolved;
}

// ---------------------------------------------------------------------------------------------------------------------
// FILE KIND DETECTION & PER-FILE RESOLVERS
// ---------------------------------------------------------------------------------------------------------------------

export function detectRegistryKind(filePath: string, content?: string): RegistryKind {
  const norm = filePath.replace(/\\/g, "/");
  if (norm.endsWith("/paper-results.ts") || norm === "paper-results.ts") return "paper-results";
  if (norm.endsWith("/reasoning/index.ts") || norm === "reasoning/index.ts") return "reasoning-index";
  if (norm.endsWith("/spikes/index.ts") || norm === "spikes/index.ts") return "spikes-index";
  if (norm.endsWith("/spike-sources.ts") || norm === "spike-sources.ts") return "spike-sources";
  if (/(?:^|\/)argument(?:-schema)?\.ts$/.test(norm)) return "argument";

  if (content) {
    if (/export\s+const\s+SPIKE_FILES\b/.test(content)) return "spike-sources";
    if (/export\s+const\s+(?:ENDPOINTS|ENDPOINT_FAMILY)\b/.test(content)) return "argument";
    if (/const\s+batches\b/.test(content)) return "paper-results";
    if (/(?:export\s+)?const\s+(?:rawSlices|namedSlices)\b/.test(content)) return "reasoning-index";
    if (/const\s+spikes\s*:\s*Spike\[\]/.test(content)) return "spikes-index";
  }

  throw new Error(`Unsupported registry file for resolve-slice-merge: ${filePath}`);
}

const BATCHES_ANCHOR = /(?:^|\n)([ \t]*const\s+batches\b[^=\n]*=\s*)\[/;
const SLICES_ANCHOR = /(?:^|\n)([ \t]*(?:export\s+)?const\s+(?:rawSlices|namedSlices)\b[^=\n]*=\s*)\[/;
const SPIKES_ANCHOR = /(?:^|\n)([ \t]*const\s+spikes\s*:\s*Spike\[\]\s*=\s*)\[/;
const SPIKE_FILES_ANCHOR = /(?:^|\n)([ \t]*export\s+const\s+SPIKE_FILES\b[^=\n]*=\s*)\{/;
const NON_SPIKE_FILES_ANCHOR = /(?:^|\n)([ \t]*export\s+const\s+NON_SPIKE_FILES\b[^=\n]*=\s*)\[/;
const ENDPOINTS_ANCHOR = /(?:^|\n)([ \t]*export\s+const\s+ENDPOINTS\s*=\s*)\[/;
const ENDPOINT_FAMILY_ANCHOR = /(?:^|\n)([ \t]*export\s+const\s+ENDPOINT_FAMILY\b[^=\n]*=\s*)\{/;

export function resolveRegistryText(filePath: string, text: string, explicitKind?: RegistryKind): ResolveResult {
  const parsed = parseConflictMarkers(text);
  const kind = explicitKind ?? detectRegistryKind(filePath, parsed.headText);
  const { headText, otherText, baseText, eol } = parsed;
  const headLf = eol === "\r\n" ? headText.replace(/\r\n/g, "\n") : headText;
  const otherLf = eol === "\r\n" ? otherText.replace(/\r\n/g, "\n") : otherText;
  const baseLf = baseText !== undefined && eol === "\r\n" ? baseText.replace(/\r\n/g, "\n") : baseText;

  const regions: RegionReplacement[] = [];
  const added: string[] = [];

  const addImportRegions = () => {
    const hBlocks = locateImportBlocks(headLf);
    const oBlocks = locateImportBlocks(otherLf);
    const bBlocks = baseLf !== undefined ? locateImportBlocks(baseLf) : undefined;
    const mergedImports = mergeImportBlockLists(hBlocks, oBlocks, bBlocks);
    added.push(...mergedImports.added);
    for (let i = 0; i < hBlocks.length; i++) {
      regions.push({
        headStart: hBlocks[i].start,
        headEnd: hBlocks[i].end,
        otherStart: oBlocks[i].start,
        otherEnd: oBlocks[i].end,
        replacement: mergedImports.mergedTexts[i],
      });
    }
  };

  if (kind === "paper-results") {
    addImportRegions();
    const hBatches = locateBracketedDecl(headLf, BATCHES_ANCHOR, "[", "]");
    const oBatches = locateBracketedDecl(otherLf, BATCHES_ANCHOR, "[", "]");
    const bBatches = baseLf !== undefined ? locateBracketedDecl(baseLf, BATCHES_ANCHOR, "[", "]") : undefined;
    if (!hBatches || !oBatches) throw new Error(`Could not locate "const batches = [...]" in ${filePath}`);
    const merged = mergeIdentifierArray("batches", hBatches, oBatches, bBatches);
    added.push(...merged.added);
    regions.push({
      headStart: hBatches.start,
      headEnd: hBatches.end,
      otherStart: oBatches.start,
      otherEnd: oBatches.end,
      replacement: merged.merged,
    });
  } else if (kind === "reasoning-index") {
    addImportRegions();
    const hSlices = locateBracketedDecl(headLf, SLICES_ANCHOR, "[", "]");
    const oSlices = locateBracketedDecl(otherLf, SLICES_ANCHOR, "[", "]");
    const bSlices = baseLf !== undefined ? locateBracketedDecl(baseLf, SLICES_ANCHOR, "[", "]") : undefined;
    if (!hSlices || !oSlices) throw new Error(`Could not locate rawSlices/namedSlices array in ${filePath}`);
    if (hSlices.header.trim() !== oSlices.header.trim()) {
      throw new Error(`Slice registry declaration header differs ("${hSlices.header.trim()}" vs "${oSlices.header.trim()}"); resolve by hand`);
    }
    const merged = mergeSliceTupleArray(hSlices, oSlices, bSlices);
    added.push(...merged.added);
    regions.push({
      headStart: hSlices.start,
      headEnd: hSlices.end,
      otherStart: oSlices.start,
      otherEnd: oSlices.end,
      replacement: merged.merged,
    });
  } else if (kind === "spikes-index") {
    addImportRegions();
    const hSpikes = locateBracketedDecl(headLf, SPIKES_ANCHOR, "[", "]");
    const oSpikes = locateBracketedDecl(otherLf, SPIKES_ANCHOR, "[", "]");
    const bSpikes = baseLf !== undefined ? locateBracketedDecl(baseLf, SPIKES_ANCHOR, "[", "]") : undefined;
    if (!hSpikes || !oSpikes) throw new Error(`Could not locate "const spikes: Spike[] = [...]" in ${filePath}`);
    const merged = mergeIdentifierArray("spikes", hSpikes, oSpikes, bSpikes);
    added.push(...merged.added);
    regions.push({
      headStart: hSpikes.start,
      headEnd: hSpikes.end,
      otherStart: oSpikes.start,
      otherEnd: oSpikes.end,
      replacement: merged.merged,
    });
  } else if (kind === "spike-sources") {
    addImportRegions();
    const hMap = locateBracketedDecl(headLf, SPIKE_FILES_ANCHOR, "{", "}");
    const oMap = locateBracketedDecl(otherLf, SPIKE_FILES_ANCHOR, "{", "}");
    const bMap = baseLf !== undefined ? locateBracketedDecl(baseLf, SPIKE_FILES_ANCHOR, "{", "}") : undefined;
    if (!hMap || !oMap) throw new Error(`Could not locate "export const SPIKE_FILES = {...}" in ${filePath}`);
    const mergedMap = mergeObjectMap("SPIKE_FILES", "identifier", hMap, oMap, bMap);
    added.push(...mergedMap.added);
    regions.push({
      headStart: hMap.start,
      headEnd: hMap.end,
      otherStart: oMap.start,
      otherEnd: oMap.end,
      replacement: mergedMap.merged,
    });

    const hNon = locateBracketedDecl(headLf, NON_SPIKE_FILES_ANCHOR, "[", "]");
    const oNon = locateBracketedDecl(otherLf, NON_SPIKE_FILES_ANCHOR, "[", "]");
    const bNon = baseLf !== undefined ? locateBracketedDecl(baseLf, NON_SPIKE_FILES_ANCHOR, "[", "]") : undefined;
    if (hNon && oNon) {
      const mergedNon = mergeStringArray("NON_SPIKE_FILES", hNon, oNon, bNon);
      added.push(...mergedNon.added);
      regions.push({
        headStart: hNon.start,
        headEnd: hNon.end,
        otherStart: oNon.start,
        otherEnd: oNon.end,
        replacement: mergedNon.merged,
      });
    } else if (Boolean(hNon) !== Boolean(oNon)) {
      throw new Error(`NON_SPIKE_FILES declaration missing on one side in ${filePath}`);
    }
  } else if (kind === "argument") {
    const hEps = locateBracketedDecl(headLf, ENDPOINTS_ANCHOR, "[", "]");
    const oEps = locateBracketedDecl(otherLf, ENDPOINTS_ANCHOR, "[", "]");
    const bEps = baseLf !== undefined ? locateBracketedDecl(baseLf, ENDPOINTS_ANCHOR, "[", "]") : undefined;
    const hFam = locateBracketedDecl(headLf, ENDPOINT_FAMILY_ANCHOR, "{", "}");
    const oFam = locateBracketedDecl(otherLf, ENDPOINT_FAMILY_ANCHOR, "{", "}");
    const bFam = baseLf !== undefined ? locateBracketedDecl(baseLf, ENDPOINT_FAMILY_ANCHOR, "{", "}") : undefined;

    if (!hEps && !hFam) {
      throw new Error(`Could not locate ENDPOINTS or ENDPOINT_FAMILY in ${filePath}`);
    }
    if (Boolean(hEps) !== Boolean(oEps) || Boolean(hFam) !== Boolean(oFam)) {
      throw new Error(`ENDPOINTS / ENDPOINT_FAMILY declarations do not match across branches in ${filePath}`);
    }

    let endpointValues: string[] | undefined;
    let familyMap: Map<string, string> | undefined;

    if (hEps && oEps) {
      const mergedEps = mergeStringArray("ENDPOINTS", hEps, oEps, bEps);
      endpointValues = mergedEps.values;
      added.push(...mergedEps.added);
      regions.push({
        headStart: hEps.start,
        headEnd: hEps.end,
        otherStart: oEps.start,
        otherEnd: oEps.end,
        replacement: mergedEps.merged,
      });
    }
    if (hFam && oFam) {
      const mergedFam = mergeObjectMap("ENDPOINT_FAMILY", "string", hFam, oFam, bFam);
      familyMap = mergedFam.entries;
      for (const k of mergedFam.added) {
        if (!added.includes(k)) added.push(k);
      }
      regions.push({
        headStart: hFam.start,
        headEnd: hFam.end,
        otherStart: oFam.start,
        otherEnd: oFam.end,
        replacement: mergedFam.merged,
      });
    }

    if (endpointValues && familyMap) {
      const epSet = new Set(endpointValues);
      const missingFamily = endpointValues.filter((e) => !familyMap.has(e));
      const extraFamily = [...familyMap.keys()].filter((k) => !epSet.has(k));
      if (missingFamily.length > 0) {
        throw new Error(`Merged ENDPOINTS missing from ENDPOINT_FAMILY: ${missingFamily.join(", ")}`);
      }
      if (extraFamily.length > 0) {
        throw new Error(`Merged ENDPOINT_FAMILY keys missing from ENDPOINTS: ${extraFamily.join(", ")}`);
      }
    }
  }

  const resolvedLf = applyRegionsAndVerifySkeleton(filePath, headLf, otherLf, regions);
  if (hasConflictMarkers(resolvedLf)) {
    throw new Error(`Unresolved conflict markers remain in ${filePath}`);
  }
  const resolved = eol === "\r\n" ? resolvedLf.replace(/\n/g, "\r\n") : resolvedLf;
  return { kind, resolved, hunks: parsed.hunks.length, added };
}

export function resolveRegistryFile(filePath: string): ResolveResult {
  const abs = resolve(filePath);
  const content = readFileSync(abs, "utf8");
  const result = resolveRegistryText(abs, content);
  writeFileSync(abs, result.resolved, "utf8");
  return result;
}

// ---------------------------------------------------------------------------------------------------------------------
// `--check` REGISTRY AUDIT
// ---------------------------------------------------------------------------------------------------------------------

function findDuplicateStrings(items: readonly string[]): string[] {
  const seen = new Set<string>();
  const dupes = new Set<string>();
  for (const item of items) {
    if (seen.has(item)) dupes.add(item);
    else seen.add(item);
  }
  return [...dupes];
}

function checkImportsForDuplicates(label: string, src: string, problems: string[]): ParsedImport[] {
  const blocks = locateImportBlocks(src);
  const all = blocks.flatMap((b) => b.statements);
  const seenModules = new Set<string>();
  const seenLocals = new Map<string, string>();
  for (const imp of all) {
    if (seenModules.has(imp.moduleSpecifier)) {
      problems.push(`${label}: duplicate import from "${imp.moduleSpecifier}"`);
    } else {
      seenModules.add(imp.moduleSpecifier);
    }
    for (const local of localsOfImport(imp)) {
      const prev = seenLocals.get(local);
      if (prev) {
        problems.push(`${label}: duplicate imported identifier "${local}" ("${prev}" and "${imp.moduleSpecifier}")`);
      } else {
        seenLocals.set(local, imp.moduleSpecifier);
      }
    }
  }
  return all;
}

const INGESTION_POOLS = "src/data/reasoning/ingestion-pools.ts";

/**
 * The paper-results JSON files that reach `batches` through the ingestion-pool registry, by file name, each with the
 * pool binding that carries it. Empty when paper-results.ts does not merge the registry. Problems found on the way
 * (a pool pushed but not imported, imported but not pushed, pushed twice, or not passing a JSON batch as `results`)
 * are reported, and such a pool registers nothing.
 */
function collectRegistryPoolBatches(rootDir: string, paperResultsSrc: string, problems: string[]): Map<string, string> {
  const files = new Map<string, string>();
  const importsRegistry = /import\s*\{\s*ingestionPools\s*\}\s*from\s*["']\.\/reasoning\/ingestion-pools["']/.test(paperResultsSrc);
  const mergesRegistry = /for\s*\(\s*const\s+([A-Za-z_$][\w$]*)\s+of\s+ingestionPools\s*\)\s*\{?\s*batches\.push\(\s*\1\.results\s*\)/.test(paperResultsSrc);
  if (!importsRegistry || !mergesRegistry) return files;
  const registryPath = join(rootDir, INGESTION_POOLS);
  if (!existsSync(registryPath)) {
    problems.push(`${INGESTION_POOLS}: missing, but src/data/paper-results.ts merges it`);
    return files;
  }
  const registrySrc = stripCommentsAndNormalizeWs(readFileSync(registryPath, "utf8"));
  const imported = new Map<string, string>();
  for (const m of registrySrc.matchAll(/import\s*\{\s*([A-Za-z_$][\w$]*)\s*\}\s*from\s*["'](\.\/[^"']+)["']/g)) {
    imported.set(m[1], m[2]);
  }
  const pushed = [...registrySrc.matchAll(/\bingestionPools\.push\(\s*([A-Za-z_$][\w$]*)\s*\)/g)].map((m) => m[1]);
  for (const dup of findDuplicateStrings(pushed)) {
    problems.push(`${INGESTION_POOLS}: pool "${dup}" is pushed more than once`);
  }
  for (const binding of imported.keys()) {
    if (!pushed.includes(binding)) problems.push(`${INGESTION_POOLS}: pool "${binding}" is imported but never pushed`);
  }
  const dataDir = join(rootDir, "src/data");
  for (const binding of new Set(pushed)) {
    const specifier = imported.get(binding);
    if (!specifier) {
      problems.push(`${INGESTION_POOLS}: pool "${binding}" is pushed but not imported`);
      continue;
    }
    const modulePath = join(dirname(registryPath), `${specifier}.ts`);
    if (!existsSync(modulePath)) {
      problems.push(`${INGESTION_POOLS}: pool module ${specifier} does not exist`);
      continue;
    }
    const moduleSrc = stripCommentsAndNormalizeWs(readFileSync(modulePath, "utf8"));
    const json = [...moduleSrc.matchAll(/import\s+([A-Za-z_$][\w$]*)\s+from\s*["']([^"']*paper-results[^"']*\.json)["']/g)]
      .find((m) => new RegExp(`\\bresults\\s*:\\s*${m[1]}\\b`).test(moduleSrc));
    const jsonPath = json ? resolve(dirname(modulePath), json[2]) : undefined;
    if (!json || !jsonPath || dirname(jsonPath) !== resolve(dataDir)) {
      problems.push(`${INGESTION_POOLS}: pool "${binding}" (${specifier}) does not pass a src/data paper-results JSON as its results`);
      continue;
    }
    const file = basename(jsonPath);
    const other = files.get(file);
    if (other) problems.push(`${INGESTION_POOLS}: pools "${other}" and "${binding}" both carry src/data/${file}`);
    else files.set(file, binding);
  }
  return files;
}

export function checkRegistries(rootDir: string = resolve(dirname(fileURLToPath(import.meta.url)), "../..")): RegistryCheckReport {
  const problems: string[] = [];
  const summary: RegistryCheckReport["summary"] = {
    paperResultsBatches: 0,
    paperResultsOnDisk: 0,
    reasoningSlices: 0,
    reasoningDirsOnDisk: 0,
    spikesEntries: 0,
    spikeFilesMapped: 0,
    spikeFilesOnDisk: 0,
    endpoints: 0,
    endpointFamilies: 0,
  };

  const registryPaths: [string, RegistryKind][] = [
    ["src/data/paper-results.ts", "paper-results"],
    ["src/data/reasoning/index.ts", "reasoning-index"],
    ["src/data/spikes/index.ts", "spikes-index"],
    ["scripts/spike-sources.ts", "spike-sources"],
    ["src/lib/reasoning/argument-schema.ts", "argument"],
  ];

  const sources = new Map<RegistryKind, string>();
  for (const [rel, kind] of registryPaths) {
    const abs = join(rootDir, rel);
    if (!existsSync(abs)) {
      problems.push(`${rel}: missing registry file`);
      continue;
    }
    const text = readFileSync(abs, "utf8").replace(/\r\n/g, "\n");
    if (hasConflictMarkers(text)) {
      problems.push(`${rel}: contains unresolved git conflict markers`);
      continue;
    }
    sources.set(kind, text);
  }

  // 1. src/data/paper-results.ts vs src/data/*paper-results*.json on disk
  const paperResultsSrc = sources.get("paper-results");
  if (paperResultsSrc !== undefined) {
    const imports = checkImportsForDuplicates("src/data/paper-results.ts", paperResultsSrc, problems);
    const jsonImports = imports.filter((imp) => imp.moduleSpecifier.endsWith(".json"));
    const importedFiles = new Map<string, string>();
    for (const imp of jsonImports) {
      const base = basename(imp.moduleSpecifier);
      if (!imp.defaultBinding) {
        problems.push(`src/data/paper-results.ts: JSON import "${imp.moduleSpecifier}" must use a default binding`);
        continue;
      }
      importedFiles.set(base, imp.defaultBinding);
    }
    const dataDir = join(rootDir, "src/data");
    // Recognize thin TS wrapper modules (e.g., `./reasoning/metastatic-colorectal/legacy`) that attach ids/cohorts to a shared JSON batch.
    for (const imp of imports) {
      if (imp.moduleSpecifier.endsWith(".json") || !imp.moduleSpecifier.startsWith("./")) continue;
      const wrapperPath = join(dataDir, `${imp.moduleSpecifier}.ts`);
      if (!existsSync(wrapperPath)) continue;
      const wrapperSrc = readFileSync(wrapperPath, "utf8");
      const jsonMatch = wrapperSrc.match(/from\s+["']([^"']*paper-results[^"']*\.json)["']/);
      if (!jsonMatch) continue;
      const binding = imp.defaultBinding ?? imp.namedBindings[0]?.local;
      if (binding) importedFiles.set(basename(jsonMatch[1]), binding);
    }
    const onDiskJson = existsSync(dataDir)
      ? readdirSync(dataDir)
        .filter((f) => /^(?:paper-results(?:-[^/]+)?|.+-paper-results)\.json$/.test(f))
        .sort()
      : [];
    summary.paperResultsOnDisk = onDiskJson.length;

    // Since the pool generator (7f4e40dcf), a pool written with `definePool` is not imported here at all: it is one
    // line in src/data/reasoning/ingestion-pools.ts, and paper-results.ts merges every pool there with
    // `for (const pool of ingestionPools) batches.push(pool.results)`. Its JSON is registered only if that loop is
    // present and the registry both imports and pushes the pool, and the pool passes that JSON as `results`. A JSON
    // file reached neither way is still an unregistered batch.
    const registryFiles = collectRegistryPoolBatches(rootDir, paperResultsSrc, problems);
    for (const [file, pool] of registryFiles) {
      if (importedFiles.has(file)) {
        problems.push(`src/data/paper-results.ts: batch src/data/${file} is merged twice: imported here and by pool "${pool}" in src/data/reasoning/ingestion-pools.ts`);
      }
    }

    for (const file of onDiskJson) {
      if (!importedFiles.has(file) && !registryFiles.has(file)) {
        problems.push(`src/data/paper-results.ts: unregistered paper-results batch on disk: src/data/${file}`);
      }
    }
    for (const [file] of importedFiles) {
      if (!existsSync(join(dataDir, file))) {
        problems.push(`src/data/paper-results.ts: imported JSON batch does not exist on disk: src/data/${file}`);
      }
    }
    for (const [file] of registryFiles) {
      if (!existsSync(join(dataDir, file))) {
        problems.push(`src/data/reasoning/ingestion-pools.ts: pool JSON batch does not exist on disk: src/data/${file}`);
      }
    }

    const batchesDecl = locateBracketedDecl(paperResultsSrc, BATCHES_ANCHOR, "[", "]");
    if (!batchesDecl) {
      problems.push("src/data/paper-results.ts: could not locate `const batches = [...]`");
    } else {
      // A batch is registered by the `batches` literal (one line or many) or, since the literal stopped growing, by a
      // `batches.push(binding)` statement after it, where a TS wrapper may be called: `batches.push(pool177Results())`.
      // Both count; anything else that names `batches` (the registry loop's `pool.results`) is not a binding.
      const afterBatches = paperResultsSrc.slice(batchesDecl.end);
      const pushedIds = [...afterBatches.matchAll(/\bbatches\.push\(\s*([A-Za-z_$][\w$]*)\s*(?:\(\s*\))?\s*\)/g)].map((m) => m[1]);
      const batchIds = [...splitTopLevel(batchesDecl.inner).items.map((it) => it.code.trim()), ...pushedIds];
      summary.paperResultsBatches = batchIds.length + registryFiles.size;
      for (const dup of findDuplicateStrings(batchIds)) {
        problems.push(`src/data/paper-results.ts: duplicate identifier "${dup}" in batches array`);
      }
      const batchSet = new Set(batchIds);
      for (const [file, binding] of importedFiles) {
        // Some batches skip `batches` and are merged straight into `byPmid`: iterated with `Object.entries(binding)`,
        // a wrapper called on it (`appendPool77Results(byPmid)`), or passed to such a call alongside it
        // (`registerPool104(byPmid, pool104GuMelResults)`). Each is registered by that call and by nothing else.
        const customMerged =
          new RegExp(`Object\\.entries\\(\\s*${binding}\\s*\\)`).test(afterBatches) ||
          new RegExp(`\\b${binding}\\(\\s*byPmid\\b`).test(afterBatches) ||
          new RegExp(`\\b[A-Za-z_$][\\w$]*\\(\\s*byPmid\\s*,[^;)]*\\b${binding}\\b`).test(afterBatches);
        if (customMerged && !batchSet.has(binding)) {
          summary.paperResultsBatches += 1;
        } else if (!batchSet.has(binding)) {
          problems.push(`src/data/paper-results.ts: imported batch "${binding}" (${file}) is missing from batches array`);
        }
      }
      const importedBindings = new Set(importedFiles.values());
      for (const b of batchSet) {
        if (!importedBindings.has(b)) {
          problems.push(`src/data/paper-results.ts: batches entry "${b}" is not a JSON batch import`);
        }
      }
    }
  }

  // 2. src/data/reasoning/index.ts vs slice folders on disk
  const reasoningSrc = sources.get("reasoning-index");
  if (reasoningSrc !== undefined) {
    checkImportsForDuplicates("src/data/reasoning/index.ts", reasoningSrc, problems);
    const slicesDecl = locateBracketedDecl(reasoningSrc, SLICES_ANCHOR, "[", "]");
    if (!slicesDecl) {
      problems.push("src/data/reasoning/index.ts: could not locate rawSlices/namedSlices array");
    } else {
      const sliceIds = splitTopLevel(slicesDecl.inner).items.map((it) => {
        const inner = splitTopLevel(it.code.trim().slice(1, -1)).items;
        return unquoteStringLiteral(inner[0].code);
      });
      summary.reasoningSlices = sliceIds.length;
      for (const dup of findDuplicateStrings(sliceIds)) {
        problems.push(`src/data/reasoning/index.ts: duplicate slice "${dup}"`);
      }
      const reasoningDir = join(rootDir, "src/data/reasoning");
      if (existsSync(reasoningDir)) {
        const dirs = readdirSync(reasoningDir)
          .filter((d) => statSync(join(reasoningDir, d)).isDirectory() && existsSync(join(reasoningDir, d, "index.ts")))
          .sort();
        summary.reasoningDirsOnDisk = dirs.length;
        const registered = new Set(sliceIds);
        for (const d of dirs) {
          if (!registered.has(d)) {
            problems.push(`src/data/reasoning/index.ts: slice folder "src/data/reasoning/${d}" is not registered`);
          }
        }
      }
    }
  }

  // 3. src/data/spikes/index.ts
  const spikesIndexSrc = sources.get("spikes-index");
  if (spikesIndexSrc !== undefined) {
    checkImportsForDuplicates("src/data/spikes/index.ts", spikesIndexSrc, problems);
    const spikesDecl = locateBracketedDecl(spikesIndexSrc, SPIKES_ANCHOR, "[", "]");
    if (!spikesDecl) {
      problems.push("src/data/spikes/index.ts: could not locate `const spikes: Spike[] = [...]`");
    } else {
      const spikeIds = splitTopLevel(spikesDecl.inner).items.map((it) => it.code.trim());
      summary.spikesEntries = spikeIds.length;
      for (const dup of findDuplicateStrings(spikeIds)) {
        problems.push(`src/data/spikes/index.ts: duplicate entry "${dup}" in spikes array`);
      }
    }
  }

  // 4. scripts/spike-sources.ts (source-level duplicate key audit + disk coverage)
  const spikeSourcesSrc = sources.get("spike-sources");
  if (spikeSourcesSrc !== undefined) {
    checkImportsForDuplicates("scripts/spike-sources.ts", spikeSourcesSrc, problems);
    const mapDecl = locateBracketedDecl(spikeSourcesSrc, SPIKE_FILES_ANCHOR, "{", "}");
    if (!mapDecl) {
      problems.push("scripts/spike-sources.ts: could not locate `export const SPIKE_FILES = {...}`");
    } else {
      const entries = parseMapEntries(mapDecl, "identifier");
      const keys = entries.map((e) => e.key);
      summary.spikeFilesMapped = new Set(keys).size;
      for (const dup of findDuplicateStrings(keys)) {
        problems.push(`scripts/spike-sources.ts: duplicate key "${dup}" in SPIKE_FILES`);
      }

      const nonDecl = locateBracketedDecl(spikeSourcesSrc, NON_SPIKE_FILES_ANCHOR, "[", "]");
      const nonSpikes = nonDecl
        ? splitTopLevel(nonDecl.inner).items.map((it) => unquoteStringLiteral(it.code))
        : [];
      for (const dup of findDuplicateStrings(nonSpikes)) {
        problems.push(`scripts/spike-sources.ts: duplicate entry "${dup}" in NON_SPIKE_FILES`);
      }

      const spikesDir = join(rootDir, "src/data/spikes");
      if (existsSync(spikesDir)) {
        const nonSet = new Set(nonSpikes);
        const onDisk = readdirSync(spikesDir)
          .filter((f) => f.endsWith(".ts"))
          .map((f) => f.replace(/\.ts$/, ""))
          .filter((stem) => !nonSet.has(stem))
          .sort();
        summary.spikeFilesOnDisk = onDisk.length;
        const mappedSet = new Set(keys);
        for (const stem of onDisk) {
          if (!mappedSet.has(stem)) {
            problems.push(`scripts/spike-sources.ts: spike file "src/data/spikes/${stem}.ts" missing from SPIKE_FILES`);
          }
        }
        for (const stem of mappedSet) {
          if (nonSet.has(stem)) {
            problems.push(`scripts/spike-sources.ts: "${stem}" is listed in both SPIKE_FILES and NON_SPIKE_FILES`);
          } else if (!existsSync(join(spikesDir, `${stem}.ts`))) {
            problems.push(`scripts/spike-sources.ts: SPIKE_FILES key "${stem}" has no file at src/data/spikes/${stem}.ts`);
          }
        }
      }
    }
  }

  // 5. src/lib/reasoning/argument-schema.ts (ENDPOINTS vs ENDPOINT_FAMILY)
  const argumentSrc = sources.get("argument");
  if (argumentSrc !== undefined) {
    const epDecl = locateBracketedDecl(argumentSrc, ENDPOINTS_ANCHOR, "[", "]");
    const famDecl = locateBracketedDecl(argumentSrc, ENDPOINT_FAMILY_ANCHOR, "{", "}");
    if (!epDecl) problems.push("src/lib/reasoning/argument-schema.ts: could not locate `export const ENDPOINTS = [...]`");
    if (!famDecl) problems.push("src/lib/reasoning/argument-schema.ts: could not locate `export const ENDPOINT_FAMILY = {...}`");
    if (epDecl && famDecl) {
      const endpoints = splitTopLevel(epDecl.inner).items.map((it) => unquoteStringLiteral(it.code));
      const famEntries = parseMapEntries(famDecl, "string");
      const famKeys = famEntries.map((e) => e.key);
      summary.endpoints = new Set(endpoints).size;
      summary.endpointFamilies = new Set(famKeys).size;

      for (const dup of findDuplicateStrings(endpoints)) {
        problems.push(`src/lib/reasoning/argument-schema.ts: duplicate endpoint "${dup}" in ENDPOINTS`);
      }
      for (const dup of findDuplicateStrings(famKeys)) {
        problems.push(`src/lib/reasoning/argument-schema.ts: duplicate key "${dup}" in ENDPOINT_FAMILY`);
      }
      const famSet = new Set(famKeys);
      const epSet = new Set(endpoints);
      for (const ep of epSet) {
        if (!famSet.has(ep)) {
          problems.push(`src/lib/reasoning/argument-schema.ts: endpoint "${ep}" in ENDPOINTS has no ENDPOINT_FAMILY entry`);
        }
      }
      for (const fk of famSet) {
        if (!epSet.has(fk)) {
          problems.push(`src/lib/reasoning/argument-schema.ts: ENDPOINT_FAMILY key "${fk}" is not in ENDPOINTS`);
        }
      }
    }
  }

  return { ok: problems.length === 0, problems, summary };
}

// ---------------------------------------------------------------------------------------------------------------------
// CLI ENTRYPOINT
// ---------------------------------------------------------------------------------------------------------------------

function isCliEntrypoint(metaUrl: string): boolean {
  const arg1 = process.argv[1];
  if (!arg1) return false;
  try {
    return realpathSync(resolve(arg1)) === realpathSync(fileURLToPath(metaUrl));
  } catch {
    return metaUrl === pathToFileURL(resolve(arg1)).href;
  }
}

function usage(): never {
  console.error(
    "Usage:\n" +
      "  npx tsx scripts/reasoning/resolve-slice-merge.ts --check [--root <dir>]\n" +
      "  npx tsx scripts/reasoning/resolve-slice-merge.ts --resolve <file> [...]",
  );
  process.exit(1);
}

if (isCliEntrypoint(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.length === 0) usage();

  if (args.includes("--check")) {
    const rootIdx = args.indexOf("--root");
    const rootDir = rootIdx >= 0 && args[rootIdx + 1] ? resolve(args[rootIdx + 1]) : undefined;
    const report = checkRegistries(rootDir);
    if (args.includes("--json")) {
      console.log(JSON.stringify(report, null, 2));
    } else if (report.ok) {
      const s = report.summary;
      console.log(
        `Registry fan-in check ok:\n` +
          `  src/data/paper-results.ts:     ${s.paperResultsBatches}/${s.paperResultsOnDisk} JSON batches registered, 0 duplicates\n` +
          `  src/data/reasoning/index.ts:   ${s.reasoningSlices}/${s.reasoningDirsOnDisk} slices registered, 0 duplicates\n` +
          `  src/data/spikes/index.ts:      ${s.spikesEntries} spike entries, 0 duplicates\n` +
          `  scripts/spike-sources.ts:      ${s.spikeFilesMapped}/${s.spikeFilesOnDisk} spike files mapped, 0 duplicate keys\n` +
          `  src/lib/reasoning/argument-schema.ts: ${s.endpoints}/${s.endpointFamilies} ENDPOINTS matched in ENDPOINT_FAMILY, 0 duplicates`,
      );
    } else {
      console.error(`Registry fan-in check FAILED (${report.problems.length} problem(s)):`);
      for (const p of report.problems) console.error(`  - ${p}`);
    }
    process.exit(report.ok ? 0 : 1);
  }

  const resolveIdx = args.indexOf("--resolve");
  if (resolveIdx === -1) usage();
  const files = args.slice(resolveIdx + 1).filter((a) => !a.startsWith("--"));
  if (files.length === 0) usage();

  let failed = 0;
  for (const file of files) {
    try {
      const res = resolveRegistryFile(file);
      console.log(
        `${file} (${res.kind}): resolved ${res.hunks} hunk(s), added ${res.added.length}${
          res.added.length ? ` -> ${res.added.join(", ")}` : ""
        }`,
      );
    } catch (err) {
      failed++;
      console.error(`${file}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  process.exit(failed ? 1 : 0);
}
