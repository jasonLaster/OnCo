/** Offline leads for source review. Never use a pattern match to rewrite a quotation.
 * Run on Modal with npx tsx scripts/reasoning/quote-debris.ts > findings.json.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { paperResults } from "@/data/paper-results";
import { argumentData, decisionModels } from "@/data/reasoning";

const rules = {
  markup: [
    /&(?:#(?:x[\da-f]+|\d+)|[a-z]\w+);|<\/?[a-z][\w:-]*(?:\s+[^<>]*)?\/?>/i,
    /\$(?!\s*\d[\d,.]*\s*[\s(–-])[^$|]{1,110}\$(?!\d)|\\(?:[a-z]+|[%()[\]])|[_^]\{/i,
    /!\[.*?\]\(|(?<!\*)\*\*[a-z][^*|]{2,}\*\*(?!\*)|\|\s*:?-{3,}:?\s*\|/i,
  ],
  unicode: [
    /\uFFFD|Ã.|Â[\u0080-\u00bf\s]|â€|âˆ|â‰|Î[^\s]|ï¬|[\u0080-\u009f\u200b\ufeff]/,
    /(?:^|[^\p{L}])\p{M}/u,
  ],
  split: [
    // Suspended hyphens ("pre- and post-treatment") and negative markers such as ctDNA- are common.
    /\u00ad|[A-Za-z]-\r?\n[A-Za-z]|Kaplan- Meier|Wil- coxon/,
    /[a-z]{2,}-\s+(?!(?:and|or|nor|vs|versus|plus|to|in|at|of|is|patients|cancers|population)\b)[a-z]{2,}\b(?!-)/,
    /\b(?:signi fi|signifi can|effi cac|effi cien|confi den|confi rm|differ ence|ef fi|ef fec|dif fer|pro fi|identi fi|bene fi|con fi|survi val)/,
    /[a-z]{2,} (?:fi|fl|ffi|ff) [a-z]|\b[a-z]+ [ﬁﬂ][a-z]+|[ﬁﬂ] [a-z]/,
  ],
  cells: [
    /\d\)\d+[·.]\d|\d\)\d+ \(|\d%\d+[.·]\d|\d\.\d{1,4}0\.\d/,
    /(?<!ARIMA )(?:\bCI[:,]? |–|-|\()[−-]?\d{1,3}\.\d{1,3}\.\d+[% )]/,
    /\d\)(?:Placebo|[A-Z][a-z]+ \()|\b(?:month|year|week)\d+\.\d|\d%\)\d|\d\)\d+\s*\(\d/,
    /(?:\bCI|\bHR|\bOR|\bSD)\)\d[·.]|\d\.\d+\s*\(\d+\.\d+[-–]\d+\.\d+\)\d/,
  ],
  sign: [
    /[=|(<]\s*\?\s*\d|±\s*\?|\d\s*\?\s*[%\d]|\?\d+\.|\d\s*[+]\s*[-–]\s*\d/,
    /(?:mean|SD)[^|.;]{0,24}\d\s+-\s+\d|\b(?:change|difference|reduction)\b[^|;]{0,30}\s-\d/i,
  ],
  superscript: [
    /\d%[¹²³⁰⁴-⁹]|\d%\d+(?![\d.·])|\d\)\d+(?=[,;–]|\.(?!\d)|\s+[a-z]|\s*\||$)/u,
    /\d\.\d{1,2}\[\d+\]|(?:\d%|\d\.\d+)\.\d+\s+[A-Z]/,
  ],
  spacing: [
    // Compact CI labels also occur in the original tables.
    /\d%(?!CIs?\b)[a-z]{2,}|\d(?:and|vs|to)\d/i,
    /\d(?:patients?|months?|years?|weeks?|days?|cases?|events?|with|were|and|versus|vs|of|in|for|to)\b/i,
    /\d(?:women|men|subjects|participants|respectively|had|out|received|deaths|hours|cycles|tumou?rs|times|compared|responders)\b/i,
    /\b(?:in|of|for|was|were|and|versus|vs|to|from|at|by|after|between|among|than|with|every|included|about|over|during|enrolled|randomized|observed|received|followed|total|within)\d/i,
  ],
};

export function debris(text: string) {
  return Object.entries(rules).flatMap(([kind, patterns]) => {
    for (const pattern of patterns) {
      const match = pattern.exec(text);
      if (match) return [{ kind, match: match[0] }];
    }
    return [];
  });
}

type Finding = {
  file: string; pmid: string; path: string; section: string; url: string;
  text: string; kind: string; match: string;
};

// A reviewed exception applies only to the same quote, owner and diagnostic.
// Array positions in the assembled reasoning graph shift when unrelated claims are added.
export function fingerprint(f: Finding) {
  const owner = f.file === "reasoning" ? f.url : f.file + "#" + f.path;
  return createHash("sha256").update(JSON.stringify([owner, f.kind, f.text])).digest("hex").slice(0, 24);
}

export function scanQuotes() {
  const findings: Finding[] = [];
  let scanned = 0;
  function visit(value: unknown, file: string, pmid: string, path: string, section = "", url = "") {
    if (!value || typeof value !== "object") return;
    const obj = value as Record<string, unknown>;
    if (typeof obj.pmid === "string") pmid = obj.pmid;
    const source = obj.source as { section?: string; url?: string } | undefined;
    section = source?.section ?? section;
    url = String(obj.url ?? source?.url ?? url);
    const quoted = typeof obj.checkedOn === "string" || /(?:^|\.)(source|context|sourceConflict|contextHeader|quote)$/i.test(path);
    for (const [key, child] of Object.entries(obj)) {
      const field = path ? path + "." + key : key;
      if (typeof child === "string" && (key === "tableHeader" || /quote$/i.test(key) || (key === "text" && quoted))) {
        scanned++;
        const id = pmid || url.match(/pubmed\.ncbi\.nlm\.nih\.gov\/(\d+)/)?.[1] || "";
        for (const hit of debris(child)) findings.push({ file, pmid: id, path: field, section, url, text: child, ...hit });
      } else if (typeof child === "object") visit(child, file, pmid, field, section, url);
    }
  }
  const diskFiles = existsSync("src/data")
    ? readdirSync("src/data").filter(file => /^((?:.*-)?paper-results.*|papers-fulltext-.*)\.json$/.test(file)).sort()
    : [];
  if (diskFiles.length) {
    for (const file of diskFiles) {
      const data = JSON.parse(readFileSync("src/data/" + file, "utf8"));
      if (file.includes("paper-results")) {
        for (const [pmid, rows] of Object.entries(data)) visit(rows, file, pmid, pmid);
      } else visit(data, file, "", "");
    }
  } else {
    for (const [pmid, rows] of Object.entries(paperResults)) visit(rows, "paper-results", pmid, pmid);
  }
  // Include helpers that build quotes and enrolment sources from separate arguments.
  visit({ ...argumentData, decisionModels }, "reasoning", "", "");
  return { scanned, findings };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(scanQuotes()));
}
