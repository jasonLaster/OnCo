import { defineConfig } from "vitest/config";
import path from "node:path";
import { evalReporter } from "./scripts/evals/reporter";
import { assertLocalRunAllowed } from "./scripts/vitest-local-guard";

// Broad runs on the laptop go to Modal: see scripts/vitest-local-guard.ts.
assertLocalRunAllowed();
export default defineConfig({ resolve: { alias: { "@": path.resolve(__dirname, "src") } }, test: {
    fsModuleCache: true,
    reporters: ["default", evalReporter()],
    // A larger young generation for every worker. The whole-page renders and the reasoning eval allocate a graph per
    // mutation, and garbage collection took 30% of a nested-anchors run. Measured on Modal, each pair in one sandbox:
    // eval-v4-bias 328 -> 255 s, record-sections 168 -> 129 s, a11y 223 -> 204 s. It changes speed, not results.
    execArgv: ["--max-semi-space-size=128"],
    // The machine is shared and often loaded; whole-corpus tests need more than the 5 s default.
    testTimeout: 30_000, include: ["src/**/*.test.ts", "scripts/**/*.test.ts", "packages/*/src/**/*.test.ts"] } });
