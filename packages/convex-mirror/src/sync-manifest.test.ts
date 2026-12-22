import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MAX_AGE_MS, openSyncManifest } from "./sync-manifest";

describe("explorer sync manifest", () => {
  let dir: string;
  beforeEach(() => { dir = mkdtempSync(join(tmpdir(), "onco-sync-")); });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));
  const read = async () => [{ entityId: "server" }];
  const saved = () => openSyncManifest("site", null, dir).save("t1", { e: [{ entityId: "local" }] });
  const rows = (live: string | null, now = Date.now(), env: Record<string, string> = {}) =>
    openSyncManifest("site", live, dir, now, env).rows("e", read);

  test("is used only while the deployment still shows the sync that wrote it", async () => {
    saved();
    expect(await rows("t1")).toEqual([{ entityId: "local" }]);
    saved();
    expect(await rows("t2")).toEqual([{ entityId: "server" }]);
  });

  test("expires, can be overridden, and is gone once a sync has started", async () => {
    saved();
    expect(await rows("t1", Date.now() + MAX_AGE_MS + 1)).toEqual([{ entityId: "server" }]);
    saved();
    expect(await rows("t1", Date.now(), { ONCO_SYNC_FULL_HASHES: "1" })).toEqual([{ entityId: "server" }]);
    saved();
    openSyncManifest("site", "t1", dir); // interrupted: never saved
    expect(await rows("t1")).toEqual([{ entityId: "server" }]);
  });
});
