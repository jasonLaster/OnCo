/** Thin Convex-backed facade for the extragonadal germ cell compiled config (`compiled-tool/extragonadal-germ-cell-decision`). */
import type { CompileConfig } from "@/lib/reasoning/decision-compiler";
import { loadCompiledToolConfig } from "./_convex";

export const extragonadalGermCellConfig: CompileConfig = loadCompiledToolConfig("extragonadal-germ-cell-decision");
