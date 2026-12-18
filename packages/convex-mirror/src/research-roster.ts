import type { ResearchRelease } from "../../../src/lib/reasoning/research-release";
import type { Observation, ResearchRow } from "../../../src/lib/reasoning/research-schema";
import { verifyResearchCapture } from "../../../src/lib/reasoning/research-admission";
import { z } from "zod";

// Start and completion estimates can have month precision, including for excluded records.
const date = z.strictObject({ date: z.union([z.iso.date(), z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/)]), type: z.string().optional() });
const search = z.object({
  totalCount: z.int(),
  studies: z.array(z.object({ protocolSection: z.object({
    identificationModule: z.object({ nctId: z.string() }),
    statusModule: z.object({
      overallStatus: z.string(), studyFirstPostDateStruct: date, lastUpdatePostDateStruct: date,
      startDateStruct: date.optional(), completionDateStruct: date.optional(), resultsFirstPostDateStruct: date.optional(),
    }),
    sponsorCollaboratorsModule: z.object({ leadSponsor: z.object({ name: z.string() }) }),
    designModule: z.object({ studyType: z.string() }),
    conditionsModule: z.object({ conditions: z.array(z.string()) }).optional(),
    armsInterventionsModule: z.object({ interventions: z.array(z.object({ name: z.string() })).optional() }).optional(),
  }) })),
});

/** Recheck every published row against the frozen registry response and filing covers,
 * never against today's mutable search results. The choice of indications is editorial. */
export async function checkRoster(release: ResearchRelease, rows: ResearchRow[], read: (hash: string) => Uint8Array) {
  const roster = release.analysis?.roster;
  if (!roster) return;
  const records = new Map(rows.flatMap(({ node }) =>
    node.kind === "observation" ? [[node.id, node] as const] : []));
  async function capture(key: string) {
    const o: Observation | undefined = records.get("research:" + key);
    if (!o) throw Error("Roster needs an observation");
    const bytes = read(o.source.artifactSha256);
    await verifyResearchCapture(o.source, bytes);
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  }
  const result = search.parse(JSON.parse(await capture(roster.ref)));
  const entries = new Map(result.studies.map(({ protocolSection: s }) => [s.identificationModule.nctId, s]));
  if (entries.size !== result.totalCount || result.studies.length !== entries.size) throw Error("Incomplete registry snapshot");
  const sponsors = new Map(roster.issuers.map(i => [i.id, i]));
  for (const { id, filing } of roster.issuers) {
    const cover = await capture(filing);
    if (!cover.includes(id.toUpperCase()) || !cover.includes("NASDAQ")) throw Error("Listing mismatch for " + id);
  }
  for (const r of roster.rows) {
    const record = entries.get(r.nct);
    const status = record?.statusModule;
    if (!record || !status || record.designModule.studyType !== "INTERVENTIONAL" ||
        status.overallStatus !== (r.enrolling ? "RECRUITING" : "ACTIVE_NOT_RECRUITING") ||
        status.startDateStruct?.type !== "ACTUAL" || status.startDateStruct.date > roster.asOf ||
        !status.completionDateStruct || status.completionDateStruct.date < roster.asOf ||
        status.studyFirstPostDateStruct.date > r.date || status.lastUpdatePostDateStruct.date !== r.date ||
        status.resultsFirstPostDateStruct?.date !== r.firstResult || !record.conditionsModule?.conditions.length ||
        record.sponsorCollaboratorsModule.leadSponsor.name !== sponsors.get(r.sponsor)?.lead ||
        !record.armsInterventionsModule?.interventions?.some(i => i.name === r.product))
      throw Error("Unverified trial in roster " + r.nct);
  }
}
