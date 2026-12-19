import { Fragment, type ReactNode } from "react";
import { buildUrl } from "./router";

type Block =
  | { kind: "heading"; level: 1 | 2 | 3 | 4; text: string; startLine: number; endLine: number }
  | { kind: "hr"; startLine: number; endLine: number }
  | { kind: "code"; lang: string; text: string; startLine: number; endLine: number }
  | { kind: "table"; headers: string[]; rows: Array<{ cells: string[]; line: number }>; startLine: number; endLine: number }
  | { kind: "list"; ordered: boolean; items: Array<{ text: string; line: number; indent: number }>; startLine: number; endLine: number }
  | { kind: "paragraph"; lines: Array<{ text: string; line: number }>; startLine: number; endLine: number };

const INLINE_RE = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*|\bPMID[:\s]*\d{7,9}\b|\bNCT\d{8}\b|\bISRCTN\d{8}\b)/g;

function renderInlineText(text: string, keyPrefix: string): ReactNode[] {
  const parts = text.split(/<br\s*\/?>/i);
  if (parts.length > 1) {
    return parts.flatMap((part, i) => [
      ...(i > 0 ? [<br key={`${keyPrefix}-br-${i}`} />] : []),
      ...renderInlineText(part, `${keyPrefix}-p${i}`),
    ]);
  }
  const nodes: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(INLINE_RE)) {
    const idx = match.index ?? 0;
    if (idx > last) nodes.push(text.slice(last, idx));
    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(<strong key={`${keyPrefix}-${idx}`}>{renderInlineText(token.slice(2, -2), `${keyPrefix}-b${idx}`)}</strong>);
    } else if (token.startsWith("`") && token.endsWith("`")) {
      const inner = token.slice(1, -1);
      const idMatch = inner.match(/^(?:PMID[:\s]*)?(\d{7,9})$|^(NCT\d{8})$/i);
      if (idMatch) {
        const q = idMatch[1] ?? idMatch[2]!;
        nodes.push(
          <a key={`${keyPrefix}-${idx}`} className="ev-md-ref" href={buildUrl("catalog", "", { q })} title={"Open " + inner + " in Explorer"}>
            <code>{inner}</code>
          </a>,
        );
      } else {
        nodes.push(<code key={`${keyPrefix}-${idx}`}>{inner}</code>);
      }
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(<em key={`${keyPrefix}-${idx}`}>{token.slice(1, -1)}</em>);
    } else {
      const pmid = token.match(/\bPMID[:\s]*(\d{7,9})\b/i);
      const nct = token.match(/\b(NCT\d{8}|ISRCTN\d{8})\b/i);
      const q = pmid?.[1] ?? nct?.[1];
      if (q) {
        nodes.push(
          <a key={`${keyPrefix}-${idx}`} className="ev-md-ref" href={buildUrl("catalog", "", { q })} title={"Search " + token + " in Explorer"}>
            {token}
          </a>,
        );
      } else {
        nodes.push(token);
      }
    }
    last = idx + token.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map(cell => cell.trim());
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  return /^\|?[\s:-]+\|[\s|:-]+$/.test(trimmed);
}

export function parseMarkdownBlocks(source: string): Block[] {
  const trimmed = source.trim();
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    try {
      const pretty = JSON.stringify(JSON.parse(trimmed), null, 2);
      return [{ kind: "code", lang: "json", text: pretty, startLine: 1, endLine: source.split("\n").length }];
    } catch {
      /* Not pure JSON; parse as markdown. */
    }
  }

  const rawLines = source.split("\n");
  const blocks: Block[] = [];
  let i = 0;

  while (i < rawLines.length) {
    const line = rawLines[i]!;
    const trimmedLine = line.trim();
    const lineNo = i + 1;

    if (!trimmedLine) {
      i++;
      continue;
    }

    // Fenced code block
    const fence = trimmedLine.match(/^```([a-zA-Z0-9_-]*)/);
    if (fence) {
      const start = lineNo;
      const buf: string[] = [];
      i++;
      while (i < rawLines.length && !rawLines[i]!.trim().startsWith("```")) {
        buf.push(rawLines[i]!);
        i++;
      }
      if (i < rawLines.length) i++;
      blocks.push({ kind: "code", lang: fence[1] ?? "", text: buf.join("\n"), startLine: start, endLine: i });
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmedLine)) {
      blocks.push({ kind: "hr", startLine: lineNo, endLine: lineNo });
      i++;
      continue;
    }

    // Heading
    const heading = trimmedLine.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      blocks.push({
        kind: "heading",
        level: Math.min(4, heading[1]!.length) as 1 | 2 | 3 | 4,
        text: heading[2]!.trim(),
        startLine: lineNo,
        endLine: lineNo,
      });
      i++;
      continue;
    }

    // Markdown table
    if (trimmedLine.includes("|") && i + 1 < rawLines.length && isTableSeparator(rawLines[i + 1]!)) {
      const start = lineNo;
      const headers = splitTableRow(trimmedLine);
      const rows: Array<{ cells: string[]; line: number }> = [];
      i += 2;
      while (i < rawLines.length && rawLines[i]!.trim().includes("|")) {
        rows.push({ cells: splitTableRow(rawLines[i]!), line: i + 1 });
        i++;
      }
      blocks.push({ kind: "table", headers, rows, startLine: start, endLine: i });
      continue;
    }

    // Bullet or ordered list
    const listMatch = line.match(/^(\s*)([-*+]|\d+\.)\s+(.+)$/);
    if (listMatch) {
      const start = lineNo;
      const ordered = /^\d+\.$/.test(listMatch[2]!);
      const items: Array<{ text: string; line: number; indent: number }> = [];
      while (i < rawLines.length) {
        const m = rawLines[i]!.match(/^(\s*)([-*+]|\d+\.)\s+(.+)$/);
        if (!m) break;
        const itemOrdered = /^\d+\.$/.test(m[2]!);
        if (items.length > 0 && itemOrdered !== ordered && m[1]!.length === 0) break;
        items.push({ text: m[3]!.trim(), line: i + 1, indent: Math.min(2, Math.floor(m[1]!.length / 2)) });
        i++;
      }
      blocks.push({ kind: "list", ordered, items, startLine: start, endLine: i });
      continue;
    }

    // Paragraph (consecutive plain lines)
    const start = lineNo;
    const pLines: Array<{ text: string; line: number }> = [];
    while (i < rawLines.length) {
      const l = rawLines[i]!;
      const t = l.trim();
      if (
        !t ||
        t.startsWith("```") ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(t) ||
        /^#{1,4}\s+/.test(t) ||
        /^(\s*)([-*+]|\d+\.)\s+/.test(l) ||
        (t.includes("|") && i + 1 < rawLines.length && isTableSeparator(rawLines[i + 1]!))
      ) {
        break;
      }
      pLines.push({ text: t, line: i + 1 });
      i++;
    }
    blocks.push({ kind: "paragraph", lines: pLines, startLine: start, endLine: i });
  }

  return blocks;
}

function citedInRange(highlighted: Set<number>, start: number, end: number): number[] {
  if (!highlighted.size) return [];
  const hits: number[] = [];
  for (let n = start; n <= end; n++) if (highlighted.has(n)) hits.push(n);
  return hits;
}

export function MarkdownResponse({
  content,
  highlightedLines,
  ariaLabel,
}: {
  content: string;
  highlightedLines: Set<number>;
  ariaLabel: string;
}) {
  const blocks = parseMarkdownBlocks(content);
  return (
    <div className="ev-md-body" role="region" aria-label={ariaLabel}>
      {blocks.map((block, idx) => {
        const key = `b-${idx}`;
        if (block.kind === "hr") return <hr key={key} />;
        if (block.kind === "code") {
          const hits = citedInRange(highlightedLines, block.startLine, block.endLine);
          return (
            <pre key={key} className={"ev-md-code" + (hits.length ? " is-cited" : "")}>
              <code>{block.text}</code>
            </pre>
          );
        }
        if (block.kind === "heading") {
          const hits = citedInRange(highlightedLines, block.startLine, block.endLine);
          const Tag = block.level === 1 ? "h2" : block.level === 2 ? "h3" : "h4";
          return (
            <Tag key={key} className={"ev-md-h" + block.level + (hits.length ? " is-cited" : "")}>
              {renderInlineText(block.text, key)}
              {hits.length > 0 && <span className="ev-md-ltag">L{hits[0]}</span>}
            </Tag>
          );
        }
        if (block.kind === "table") {
          return (
            <div key={key} className="ev-report-table-wrap ev-md-table-wrap">
              <table className="ev-md-table">
                <thead>
                  <tr>
                    {block.headers.map((h, hIdx) => (
                      <th key={hIdx} scope="col">{renderInlineText(h, `${key}-h${hIdx}`)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row, rIdx) => {
                    const hit = highlightedLines.has(row.line);
                    return (
                      <tr key={rIdx} className={hit ? "is-cited" : undefined}>
                        {row.cells.map((cell, cIdx) => (
                          <td key={cIdx}>
                            {cIdx === 0 && hit && <span className="ev-md-ltag">L{row.line}</span>}
                            {renderInlineText(cell, `${key}-r${rIdx}-c${cIdx}`)}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          );
        }
        if (block.kind === "list") {
          const ListTag = block.ordered ? "ol" : "ul";
          return (
            <ListTag key={key} className="ev-md-list">
              {block.items.map((item, iIdx) => {
                const hit = highlightedLines.has(item.line);
                return (
                  <li
                    key={iIdx}
                    className={(item.indent ? `is-indent-${item.indent}` : "") + (hit ? " is-cited" : "")}
                  >
                    {hit && <span className="ev-md-ltag">L{item.line}</span>}
                    {renderInlineText(item.text, `${key}-i${iIdx}`)}
                  </li>
                );
              })}
            </ListTag>
          );
        }
        const hits = citedInRange(highlightedLines, block.startLine, block.endLine);
        return (
          <p key={key} className={hits.length ? "is-cited" : undefined}>
            {hits.length > 0 && <span className="ev-md-ltag">L{hits.join(",")}</span>}
            {block.lines.map((l, lIdx) => (
              <Fragment key={l.line}>
                {lIdx > 0 && " "}
                {renderInlineText(l.text, `${key}-l${l.line}`)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
