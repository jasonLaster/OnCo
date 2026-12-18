/** Explicitly collect the primary full-corpus measurements. Determinism replays,
 * injected failures and synthetic scorer unit tests are not additional product runs.
 * The test's assertions and its timers are independent of archive uploads. */
import { afterAll } from "vitest";
import { startMeasurement } from "./capture";

const pending = new Set<ReturnType<typeof startMeasurement>>();
const uploads: Promise<void>[] = [];

export function testMeasurement(id: string, variant?: string) {
  const record = startMeasurement(id, "Vitest", variant);
  pending.add(record);
  return (report: unknown, gate?: boolean) => {
    pending.delete(record);
    uploads.push(record(report, gate));
  };
}
afterAll(async () => {
  // A scorer that threw before returning data is a failed invocation, never a zero.
  await Promise.all([...uploads, ...Array.from(pending, record => record())]);
}, 30000);
