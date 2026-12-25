import { defineConfig } from "vitest/config";
import path from "node:path";
import { evalReporter } from "./scripts/evals/reporter";
import { ciVitestTelemetryReporter } from "./scripts/ci-vitest-telemetry";
import { prepareLocalVitestRun } from "./scripts/vitest-local-guard";
import {
  BUILD_EVAL_TEST_FILES,
  classifyVitestPools,
  ROOT_TEST_EXCLUDE,
  ROOT_TEST_INCLUDE,
} from "./scripts/vitest-pools";

// Broad/heavy runs on the laptop go to Modal, and concurrent local runs share a global worker cap:
// see scripts/vitest-local-guard.ts and scripts/local-worker-guard.ts.
const localRun = prepareLocalVitestRun();
const forceIsolate = process.env.ONCO_VITEST_ISOLATE === "1";
const excludeBuildEvalTests = process.env.ONCO_EXCLUDE_BUILD_EVAL_TESTS === "1";
const pools = forceIsolate ? null : classifyVitestPools(__dirname, { excludeBuildEvalTests });

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  test: {
    ...(localRun.maxWorkers ? { maxWorkers: localRun.maxWorkers } : {}),
    fsModuleCache: true,
    reporters: [
      "default",
      evalReporter(),
      ...(process.env.ONCO_CI_TELEMETRY_FILE ? [ciVitestTelemetryReporter(process.env.ONCO_CI_TELEMETRY_FILE)] : []),
    ],
    // A larger young generation for every worker. The whole-page renders and the reasoning eval allocate a graph per
    // mutation, and garbage collection took 30% of a nested-anchors run. Measured on Modal, each pair in one sandbox:
    // eval-v4-bias 328 -> 255 s, record-sections 168 -> 129 s, a11y 223 -> 204 s. It changes speed, not results.
    execArgv: ["--max-semi-space-size=128"],
    // The machine is shared and often loaded; whole-corpus tests need more than the 5 s default.
    // convex-mirror runs as a package under Bun in CI, including its cutover tests.
    exclude: [
      ...ROOT_TEST_EXCLUDE,
      ...(excludeBuildEvalTests ? BUILD_EVAL_TEST_FILES : []),
    ],
    testTimeout: 30_000,
    ...(pools
      ? {
          projects: [
            {
              extends: true,
              test: {
                name: "shared",
                isolate: false,
                include: pools.shared,
              },
            },
            {
              extends: true,
              test: {
                name: "isolated",
                isolate: true,
                include: pools.isolated,
              },
            },
          ],
        }
      : {
          include: [...ROOT_TEST_INCLUDE],
        }),
  },
});
