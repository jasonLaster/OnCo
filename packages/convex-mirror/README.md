# OnCo Convex mirror

Git is authoritative. Convex holds a shadow edition of the evidence graph, the read model for the
[Explorer](../convex-explorer/README.md), a mirror of the ingestion ledger and operational measurements.
The public site's content pages build from Git. Publishing a shadow edition does not update those pages.

## Where to start

- [Convex overview](../../docs/convex/README.md) explains what the mirror holds and what the phase runs tested.
- [Storage](../../docs/convex/STORAGE.md) describes the tables, changesets and editions.
- [Operations](../../docs/convex/OPERATIONS.md) covers configuration, access and checks. Use Bun for Explorer
  sync. Use the Python mirror commands for Git snapshots.
- [The Explorer query guide](../../docs/convex/EXPLORER.md) maps each view to the tables it reads and the rows it can show.

## Package layout

| Path | Contents |
| --- | --- |
| `convex/` | Table definitions, public queries, internal functions and the authenticated HTTP routes. Shared rules live in `convex/lib/`. |
| `src/` | The Bun TypeScript entry point `explorer-sync.ts`, its HTTP client, evidence writer and unit tests. |
| `mirror.py`, `ops.py` | Python tools for Git snapshots, feedback and operational measurements. |
| `evidence.py`, `shadow_sync.py` | Python tools for changesets, editions, shadow integration and recovery. |
| `phase0.py`, `phase3.py`, `phase3b.py`, `fingerprint.mjs` | Python measurement runs on disposable deployments and a Node helper for comparing JSON. |
| `test/*.test.mjs`, `test_*.py` | JavaScript checks for authorisation, canonical JSON and graph schemas, plus Python tests. The live evidence and ledger tests write to disposable deployments. |
| `.convex/` | Ignored local state, including private configuration. Keep it out of Git. |
