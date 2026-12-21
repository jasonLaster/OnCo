/**
 * Shared Convex siteContent loader for compiled decision-tool configs (`compiled-tool/<modelId>`).
 * Re-attaches executable `derived[].derive` callbacks where a config has derived dimensions.
 */
import { siteContentData } from "@/lib/convex-site";
import type { Answers } from "@/lib/decision-tool-core";
import type { CompileConfig } from "@/lib/reasoning/decision-compiler";

type StoredCompiledTool = {
  modelId: string;
  toolId: string;
  config: CompileConfig;
};

type DeriveMap = Record<string, (answers: Answers) => string>;

export function loadCompiledToolConfig(modelId: string, deriveById?: DeriveMap): CompileConfig {
  const stored = siteContentData<StoredCompiledTool>(`compiled-tool/${modelId}`);
  const config = structuredClone(stored.config);
  if (config.derived) {
    config.derived = config.derived.map((d) => {
      const fn = deriveById?.[d.id];
      if (!fn) {
        throw new Error(`compiled-tool/${modelId}: missing derive callback for "${d.id}"`);
      }
      return { ...d, derive: fn };
    });
  }
  return config;
}
