import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
// The hosted skill itself, read at build time: /docs/skill renders the same file agents fetch from /skill.md.
import skillSource from "../../public/skill.md?raw";
import type { DocSectionHeading } from "./docsHtml";

// Drop the YAML front matter and the H1: the docs page supplies its own title.
const body = skillSource.replace(/^---\n[\s\S]*?\n---\n/, "");
const title = body.match(/^# (.+)$/m)?.[1]?.trim() ?? "OnCo skill";
const markdown = body.replace(/^# .+\n/m, "");

export function skillHeadingId(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export const SKILL_DOC_TITLE = title;
export const SKILL_HEADINGS: readonly DocSectionHeading[] = [...markdown.matchAll(/^## (.+)$/gm)].map(m => {
  const label = m[1]!.trim();
  return { id: skillHeadingId(label), label };
});

function textOf(node: unknown): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (node && typeof node === "object" && "props" in node)
    return textOf((node as { props: { children?: unknown } }).props.children);
  return "";
}

export function SkillDoc() {
  return (
    <div className="cd-skill">
      <p>
        This is the skill agents load from <a href="/skill.md">onco.jlast.io/skill.md</a>, rendered as it is
        served.
      </p>
      <DocMarkdown markdown={markdown} />
    </div>
  );
}

/** Markdown rendered with the docs page's heading ids and tables. */
export function DocMarkdown({ markdown }: { markdown: string }) {
  return (
    <Markdown
      remarkPlugins={[remarkGfm]}
      components={{
        h2: ({ children }) => <h2 id={skillHeadingId(textOf(children))}>{children}</h2>,
        table: ({ children }) => (
          <div className="cd-table">
            <table>{children}</table>
          </div>
        ),
        a: ({ href, children }) =>
          href && /^https?:\/\//.test(href) ? (
            <a href={href} target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          ) : (
            <a href={href}>{children}</a>
          ),
      }}
    >
      {markdown}
    </Markdown>
  );
}
