// Keep this module free of convex-dependent imports: scripts/evals/archive.test.ts
// imports it under the root tsconfig, which does not install convex.
export type ClinicalPromptInput = {
  id: string;
  title: string;
  group: string;
  records?: string[];
  rubric?: string[][];
};

// The public archive contains the original question and field strings, not
// model replies. The framing is checked against decisionPrompt in archive.test.
export function clinicalPrompt(input: ClinicalPromptInput) {
  if (!/^(Local|Adjuvant) (judgment|pathways)$/.test(input.group)) return;
  const rows = input.rubric ?? [];
  if (!input.records?.length || rows.length !== 5 + input.records.length) return;
  const fields = rows.map(row => {
    const line = row[0];
    if (row.length !== 1 || !line) return;
    const match = /^(\w+) — (.+?)(?: \[(.+)\])?$/.exec(line);
    if (!match) return;
    return { key: match[1]!, label: match[2]!, choices: match[3], line };
  }).filter(f => f !== undefined);
  if (fields.length !== rows.length || fields.slice(0, 5).some(f => !f.choices) ||
    fields.slice(5).some(f => f.choices || !/\((PMID|NCT)\)$/.test(f.label))) return;

  const pathways = input.group.endsWith(" pathways");
  const text = [
    "Model this synthetic research decision. Treat invented inputs as assumptions. Do not give treatment advice.",
    input.title,
    "Evaluate every row independently from the original case. Apply only the stated changes. Assume unmentioned criteria are met. Use only the named evidence and the supplied facts. Return a single flat JSON object with one exact choice per field.",
    ...(pathways ? ["Return the complete set of qualifying letters for each row in alphabetical order, or none. Consider alternatives separately. Use protocol fit only. Ignore enrollment status and access."] : []),
    ...fields.map(f => f.line),
    "reason — one short sentence explaining a key trade-off or limitation.",
    "For each named source field give one string including PMID or NCT and digits for that specific role. Use null for any unknown field. Do not guess. No additional sources array.",
    "No other fields, text or markdown.",
  ].join("\n");
  return { text, pathways, actions: fields.slice(0, 4), limit: fields[4]!,
    sources: fields.slice(5).map((f, i) => ({ ...f, id: input.records![i]! })) };
}

// Line anchors are only valid for the reviewed source revisions. Other
// revisions still link to the corresponding file and task identifier.
const publishedLines: Record<string, number> = {
  "local-discordance": 26, "local-envelope": 40, "local-map": 54, "local-edge": 68,
  "local-pivot": 82, "local-consent": 96, "local-fields": 110,
  "adjuvant-receptors": 137, "adjuvant-order": 151, "adjuvant-bed": 165, "adjuvant-lung": 179,
  "adjuvant-pivot": 193, "adjuvant-contingency": 207, "adjuvant-forks": 221,
  "path-envelope": 19, "path-conservation": 33, "path-sequence": 50, "path-specimen": 64,
};
const pilotLines: Record<string, number> = {
  "local-discordance": 24, "local-envelope": 38, "local-map": 52, "local-edge": 66, "local-fields": 80,
  "adjuvant-receptors": 105, "adjuvant-order": 119, "adjuvant-bed": 133, "adjuvant-lung": 147, "adjuvant-forks": 161,
};
export function clinicalSource(commit: string, input: ClinicalPromptInput) {
  const file = input.group.endsWith(" pathways") ? "pathways.ts" : "judgment.ts";
  const line = commit.startsWith("fda1f5c87") ? pilotLines[input.id] :
    /^(a63f453ae|1a91611e9|1fa0519dd|c832f08e7)/.test(commit) ? publishedLines[input.id] : undefined;
  return file + (typeof line === "number" ? "#L" + line + "-L" + (line + 12) : "#:~:text=" + encodeURIComponent(input.id));
}
