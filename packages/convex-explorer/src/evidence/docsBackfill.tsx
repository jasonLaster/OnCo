// The backfill page is one markdown file, served at /backfill.md and rendered here.
import source from "../../public/backfill.md?raw";
import type { DocSectionHeading } from "./docsHtml";
import { DocMarkdown, skillHeadingId } from "./docsSkill";

const markdown = source.replace(/^# .+\n/, "");

export const BACKFILL_HEADINGS: readonly DocSectionHeading[] = [...markdown.matchAll(/^## (.+)$/gm)].map(m => ({
  id: skillHeadingId(m[1]!.trim()),
  label: m[1]!.trim(),
}));

export function BackfillDoc() {
  return (
    <div className="cd-skill">
      <DocMarkdown markdown={markdown} />
    </div>
  );
}
