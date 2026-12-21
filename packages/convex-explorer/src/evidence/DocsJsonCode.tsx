import { Fragment, useEffect, useId, useState, type ReactNode } from "react";
import type { DocRefMeta } from "./docsData";

type TokenKind = "key" | "str" | "num" | "bool" | "null" | "comment" | "punct" | "plain";

interface JsonToken {
  kind: TokenKind;
  text: string;
  start: number;
}

const NUM_RE = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?(?=$|[\s,}\]])/;
const KW_RE = /^(true|false|null)(?=$|[\s,}\]])/;

function readStringEnd(src: string, start: number): number {
  let i = start + 1;
  while (i < src.length) {
    const ch = src[i];
    if (ch === "\\") {
      i += 2;
    } else if (ch === '"') {
      return i + 1;
    } else if (ch === "\n") {
      return i;
    } else {
      i += 1;
    }
  }
  return src.length;
}

function isPropertyKey(src: string, afterQuote: number): boolean {
  let i = afterQuote;
  while (i < src.length) {
    const ch = src[i];
    if (ch === " " || ch === "\t" || ch === "\r" || ch === "\n") i += 1;
    else return ch === ":";
  }
  return false;
}

function tokenizeJson(src: string): JsonToken[] {
  const tokens: JsonToken[] = [];
  let i = 0;

  const push = (kind: TokenKind, text: string, start: number) => {
    if (!text) return;
    const prev = tokens[tokens.length - 1];
    if (kind === "plain" && prev?.kind === "plain") prev.text += text;
    else tokens.push({ kind, text, start });
  };

  while (i < src.length) {
    const ch = src[i]!;
    if (ch === "/" && src[i + 1] === "/") {
      const nl = src.indexOf("\n", i + 2);
      const end = nl === -1 ? src.length : nl;
      push("comment", src.slice(i, end), i);
      i = end;
    } else if (ch === "/" && src[i + 1] === "*") {
      const close = src.indexOf("*/", i + 2);
      const end = close === -1 ? src.length : close + 2;
      push("comment", src.slice(i, end), i);
      i = end;
    } else if (ch === '"') {
      const end = readStringEnd(src, i);
      push(isPropertyKey(src, end) ? "key" : "str", src.slice(i, end), i);
      i = end;
    } else if (ch === "{" || ch === "}" || ch === "[" || ch === "]" || ch === ":" || ch === ",") {
      push("punct", ch, i);
      i += 1;
    } else {
      if (ch === "-" || (ch >= "0" && ch <= "9")) {
        const prev = i > 0 ? src[i - 1]! : "";
        if (!/[A-Za-z0-9_$]/.test(prev)) {
          const match = NUM_RE.exec(src.slice(i));
          if (match) {
            push("num", match[0], i);
            i += match[0].length;
            continue;
          }
        }
      }
      if (ch === "t" || ch === "f" || ch === "n") {
        const prev = i > 0 ? src[i - 1]! : "";
        if (!/[A-Za-z0-9_$]/.test(prev)) {
          const match = KW_RE.exec(src.slice(i));
          if (match) {
            const kw = match[1]!;
            push(kw === "null" ? "null" : "bool", kw, i);
            i += kw.length;
            continue;
          }
        }
      }
      push("plain", ch, i);
      i += 1;
    }
  }
  return tokens;
}

function prettyJson(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed || (trimmed[0] !== "{" && trimmed[0] !== "[")) return raw;
  try {
    return JSON.stringify(JSON.parse(trimmed), null, 2);
  } catch {
    return raw;
  }
}

interface TooltipPosition {
  left: number;
  top: number;
  above: boolean;
}

function computeTooltipPosition(el: HTMLElement): TooltipPosition {
  const rect = el.getBoundingClientRect();
  const width = Math.min(320, window.innerWidth - 24);
  const left = Math.min(Math.max(12, rect.left), window.innerWidth - width - 12);
  const above = rect.top > 168;
  return { left, top: above ? rect.top - 8 : rect.bottom + 8, above };
}

function useDismissOnEscapeOrScroll(open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const onEvent = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== "Escape") return;
      close();
    };
    window.addEventListener("keydown", onEvent);
    window.addEventListener("scroll", onEvent, true);
    return () => {
      window.removeEventListener("keydown", onEvent);
      window.removeEventListener("scroll", onEvent, true);
    };
  }, [open, close]);
}

function RefTooltip({
  id,
  refData,
  pos,
}: {
  id: string;
  refData: DocRefMeta;
  pos: TooltipPosition;
}) {
  return (
    <span
      id={id}
      role="tooltip"
      className="jh-tooltip"
      data-above={pos.above || undefined}
      style={{ left: `${pos.left}px`, top: `${pos.top}px` }}
    >
      <span className="jh-tooltip-kind">{refData.kind}</span>
      <strong>{refData.title}</strong>
      <span className="jh-tooltip-detail">{refData.detail}</span>
      <span className="jh-tooltip-dest">
        {refData.dest ?? (/^https?:/.test(refData.href) ? "Open source in OnCo ↗" : "Read doc →")}
      </span>
    </span>
  );
}

export function DocsRefLink({
  refData,
  children,
  className = "ca-ref-link",
}: {
  refData: DocRefMeta;
  children: ReactNode;
  className?: string;
}) {
  const tooltipId = useId();
  const [pos, setPos] = useState<TooltipPosition | null>(null);
  const close = () => setPos(null);
  useDismissOnEscapeOrScroll(pos !== null, close);
  const external = /^https?:/.test(refData.href);

  return (
    <>
      <a
        href={refData.href}
        className={className}
        aria-describedby={pos ? tooltipId : undefined}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        onMouseEnter={e => setPos(computeTooltipPosition(e.currentTarget))}
        onMouseLeave={close}
        onFocus={e => setPos(computeTooltipPosition(e.currentTarget))}
        onBlur={close}
      >
        {children}
      </a>
      {pos && <RefTooltip id={tooltipId} refData={refData} pos={pos} />}
    </>
  );
}

export function DocsJsonCode({
  code,
  emphasizeKeys,
  valueRefs,
}: {
  code: string;
  emphasizeKeys?: ReadonlySet<string>;
  valueRefs?: Readonly<Record<string, DocRefMeta>>;
}) {
  const tooltipId = useId();
  const [active, setActive] = useState<(TooltipPosition & { ref: DocRefMeta; tokenStart: number }) | null>(
    null,
  );
  const tokens = tokenizeJson(prettyJson(code));
  useDismissOnEscapeOrScroll(active !== null, () => setActive(null));

  const openTip = (refData: DocRefMeta, tokenStart: number, el: HTMLElement) => {
    setActive({ ref: refData, tokenStart, ...computeTooltipPosition(el) });
  };

  return (
    <>
      {tokens.map(tok => {
        if (tok.kind === "plain") {
          return <Fragment key={tok.start}>{tok.text}</Fragment>;
        }
        if (tok.kind === "str" && valueRefs) {
          const refData = valueRefs[tok.text.slice(1, -1)];
          if (refData) {
            const external = /^https?:/.test(refData.href);
            const isOpen = active?.tokenStart === tok.start;
            return (
              <a
                key={tok.start}
                href={refData.href}
                className="jh-str jh-link"
                aria-describedby={isOpen ? tooltipId : undefined}
                {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                onMouseEnter={e => openTip(refData, tok.start, e.currentTarget)}
                onMouseLeave={() => setActive(cur => (cur?.tokenStart === tok.start ? null : cur))}
                onFocus={e => openTip(refData, tok.start, e.currentTarget)}
                onBlur={() => setActive(cur => (cur?.tokenStart === tok.start ? null : cur))}
              >
                {tok.text}
              </a>
            );
          }
        }
        const isEmph = tok.kind === "key" && emphasizeKeys?.has(tok.text.slice(1, -1));
        return (
          <span key={tok.start} className={isEmph ? "jh-key ce-key" : `jh-${tok.kind}`}>
            {tok.text}
          </span>
        );
      })}
      {active && <RefTooltip id={tooltipId} refData={active.ref} pos={active} />}
    </>
  );
}
