/** Opt-in repository history import. Verify the GitHub ZIP digest, open only the audited
 * JSON entry in memory, and derive public rows from the same fields as a native audit.
 * Never extract paths from the archive or execute a workflow's code. */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { unzipSync } from "fflate";
import { bundle, digest, type Bundle } from "./model";
import { list, project } from "./score";

type Artifact = {
  id: number; name: string; digest: string; expired: boolean; size_in_bytes: number;
  workflow_run: { id: number; head_sha: string };
};
const sha = (data: Uint8Array) => "sha256:" + createHash("sha256").update(data).digest("hex");
export function accessReport(repo: string, artifact: Artifact, zip: Uint8Array) {
  const { id, workflow_run: workflow } = artifact;
  if (artifact.name !== "a11y-report" || !Number.isSafeInteger(id) || !Number.isSafeInteger(workflow.id) ||
    !/^[a-f0-9]{40}$/.test(workflow.head_sha) || zip.byteLength !== artifact.size_in_bytes || sha(zip) !== artifact.digest) {
    throw Error("Accessibility artifact identity or checksum mismatch");
  }
  const file = "a11y-report.json";
  let entries = 0;
  const json = unzipSync(zip, { filter: info => {
    entries++;
    return info.name === file && info.originalSize <= 4000000;
  } })[file];
  if (entries !== 1 || !json) throw Error("Expected one accessibility report");
  const data = JSON.parse(new TextDecoder().decode(json));
  if (!data.ran || !Number.isFinite(Date.parse(data.ran)) || !Number.isSafeInteger(data.failing) || data.failing < 0 ||
    data.runs !== list(data.report).length || !data.runs || data.runs > 1000 ||
    list(data.report).some(row => typeof row.url !== "string" || !/^\/[\w./-]*$/.test(row.url) ||
      !["light", "dark", "contrast"].includes(String(row.theme)) || !Array.isArray(row.violations))) {
    throw Error("Unexpected accessibility report structure");
  }
  // New workflows have a native receipt. Re-importing their old-format mirror would
  // turn a single invocation into two evaluations with different IDs.
  if (/^[a-f0-9]{64}$/.test(data.evalKey)) return;
  const score = project("a11y", data);
  return bundle({ key: digest(["github", repo, id].join("\n")), suite: "a11y", source: "github",
    status: "complete", at: new Date(data.ran).toISOString(), commit: workflow.head_sha,
    reference: repo + " · Run " + workflow.id + " · Artifact " + id }, score,
    { artifact: id, checksum: artifact.digest, run: workflow.id, report: data });
}

function request(endpoint: string) {
  return execFileSync("gh", ["api", endpoint], { stdio: ["ignore", "pipe", "ignore"], maxBuffer: 6000000, timeout: 60000 });
}
export function* github(repo: string, since: string, cache?: string): Generator<Bundle> {
  if (!/^[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+$/.test(repo)) throw Error("Supply a public GitHub owner/repository");
  const base = "repos/" + repo + "/actions/artifacts";
  let expired = 0, unavailable = 0, mirrored = 0;
  for (let page = 1; ; page++) {
    const result = JSON.parse(request(base + "?name=a11y-report&per_page=100&page=" + page).toString("utf8"));
    const artifacts: Artifact[] = result.artifacts;
    for (const item of artifacts) {
      if (item.expired) { expired++; continue; }
      if (!Number.isSafeInteger(item.id) || !item.digest || item.size_in_bytes > 4000000) { unavailable++; continue; }
      const path = cache && join(cache, String(item.id) + ".zip");
      const zip = path && existsSync(path) ? readFileSync(path) : request(base + "/" + item.id + "/zip");
      const report = accessReport(repo, item, zip);
      if (!report) { mirrored++; continue; }
      if (report.run.at >= since) yield report;
    }
    if (artifacts.length < 100 || page * 100 >= result.total_count) break;
  }
  console.log("GitHub accessibility history", { expired, unavailable, mirrored });
}
