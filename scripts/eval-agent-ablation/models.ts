/** The CLI and its receipt must agree even when --model was omitted. */
export const models = ["opus", "sonnet", "haiku"] as const;
export const defaultModel = "opus";

export function modelLabel(name: string) {
  return models.some(model => model === name) ? name[0].toUpperCase() + name.slice(1) : undefined;
}

// Store only version names supplied by the CLI. An alias alone does not identify a build.
export function reportedModels(usage: unknown) {
  if (!usage || typeof usage !== "object" || Array.isArray(usage)) return [];
  return Object.keys(usage).filter(id => /^claude-[a-z0-9.-]{1,80}(?:\[1m\])?$/.test(id));
}
