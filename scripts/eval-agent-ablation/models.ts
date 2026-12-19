/** The CLI and its receipt must agree even when --model was omitted. */
export const models = ["opus", "sonnet", "haiku", "neon-medium"] as const;
export type Model = typeof models[number];
export const defaultModel = "opus";

const agyModels: Partial<Record<Model, { id: string; label: string }>> = {
  "neon-medium": { id: "gemini-4-neon-medium", label: "Neon Medium" },
};
export const agyJudgeModel = "gemini-4-neon-high";

export function isAgyModel(name: string): boolean {
  return Object.hasOwn(agyModels, name);
}
export function agyModelId(name: string): string {
  return agyModels[name as Model]?.id ?? name;
}

export function modelLabel(name: string) {
  if (Object.hasOwn(agyModels, name)) return agyModels[name as Model]!.label;
  return models.some(model => model === name) ? name[0].toUpperCase() + name.slice(1) : undefined;
}

// Store only version names supplied by the CLI. An alias alone does not identify a build.
export function reportedModels(usage: unknown) {
  if (!usage || typeof usage !== "object" || Array.isArray(usage)) return [];
  return Object.keys(usage).filter(id => /^(?:claude|gemini)-[a-z0-9.-]{1,80}(?:\[1m\])?$/.test(id));
}
