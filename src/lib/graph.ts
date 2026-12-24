import { convexEdition, convexParsedEntities } from "./convex-edition";
import { deepFreeze, shouldFreezeSharedCorpus } from "./freeze";
import { EntitySchema, KINDS, REL_FIELDS, type Entity, type Kind, type RelField } from "./schema";

export type Backlink = { from: Entity; via: RelField | "pairing" | "roadmap" | "history" | "pipeline" | "standardOfCare" | "pathway-node" | "investors" | "acquiredBy" | "parent" | "upgrades" | "composition-delivery" | "payload-component" | "payload-class" | "payload-target" | "released-species" | "chemical-species" | "chemical-conjugate" | "regulatory-use" };

class Graph {
  readonly entities: Entity[];
  readonly byId: Map<string, Entity>;
  readonly byKind: Map<Kind, Entity[]>;
  private backlinks: Map<string, Backlink[]>;
  private incomingCache = new Map<string, Map<Kind, Entity[]>>();
  private neighboursCache = new Map<string, Map<Kind, Entity[]>>();
  private forCancerCache = new Map<string, Map<Kind, Entity[]>>();

  constructor(inputs: unknown[], preValidated = false) {
    let parsed: Entity[];
    if (preValidated) {
      parsed = inputs as Entity[];
    } else {
      parsed = [];
      const errors: string[] = [];
      for (const raw of inputs) {
        const r = EntitySchema.safeParse(raw);
        if (r.success) parsed.push(r.data);
        else {
          const name = (raw as { id?: string })?.id ?? "<no id>";
          errors.push(`${name}: ${r.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
        }
      }
      if (errors.length) throw new Error(`Invalid entities:\n${errors.join("\n")}`);
    }

    this.entities = parsed;
    this.byId = new Map();
    for (const e of parsed) {
      if (this.byId.has(e.id)) throw new Error(`Duplicate id: ${e.id}`);
      this.byId.set(e.id, e);
    }
    this.byKind = new Map(KINDS.map((k) => [k, parsed.filter((e) => e.kind === k).sort((a, b) => a.name.localeCompare(b.name))]));
    this.backlinks = new Map();
    const dangling: string[] = [];
    for (const e of parsed) {
      for (const [to, via] of outgoing(e)) {
        if (!this.byId.has(to)) { dangling.push(`${e.id} (${e.kind}) -> "${to}" via ${via}`); continue; }
        if (to === e.id) continue;
        const list = this.backlinks.get(to) ?? [];
        list.push({ from: e, via });
        this.backlinks.set(to, list);
      }
    }
    if (dangling.length) throw new Error(`Dangling references:\n${dangling.join("\n")}`);
  }

  get(id: string): Entity | undefined {
    return this.byId.get(id);
  }

  must(id: string): Entity {
    const e = this.byId.get(id);
    if (!e) throw new Error(`Unknown entity ${id}`);
    return e;
  }

  kind<K extends Kind>(k: K): Extract<Entity, { kind: K }>[] {
    return (this.byKind.get(k) ?? []) as Extract<Entity, { kind: K }>[];
  }

  /** Everything that links to `id`, grouped by the kind of the linking entity. */
  incoming(id: string): Map<Kind, Entity[]> {
    let cached = this.incomingCache.get(id);
    if (!cached) {
      const seen = new Set<string>();
      cached = new Map<Kind, Entity[]>();
      for (const b of this.backlinks.get(id) ?? []) {
        if (seen.has(b.from.id)) continue;
        seen.add(b.from.id);
        const list = cached.get(b.from.kind) ?? [];
        list.push(b.from);
        cached.set(b.from.kind, list);
      }
      for (const list of cached.values()) list.sort((a, b) => a.name.localeCompare(b.name));
      this.incomingCache.set(id, cached);
    }
    return new Map(cached);
  }

  /** Outgoing + incoming neighbours, grouped by kind, de-duplicated. */
  neighbours(id: string): Map<Kind, Entity[]> {
    let cached = this.neighboursCache.get(id);
    if (!cached) {
      const e = this.must(id);
      const seen = new Set<string>([id]);
      cached = new Map<Kind, Entity[]>();
      const add = (n: Entity) => {
        if (seen.has(n.id)) return;
        seen.add(n.id);
        const list = cached!.get(n.kind) ?? [];
        list.push(n);
        cached!.set(n.kind, list);
      };
      for (const [to] of outgoing(e)) {
        const n = this.byId.get(to);
        if (n) add(n);
      }
      for (const b of this.backlinks.get(id) ?? []) add(b.from);
      for (const list of cached.values()) list.sort((a, b) => a.name.localeCompare(b.name));
      this.neighboursCache.set(id, cached);
    }
    return new Map(cached);
  }

  /** Everything relevant to a cancer: direct links plus things linked to its drugs/targets. */
  forCancer(cancerId: string): Map<Kind, Entity[]> {
    let cached = this.forCancerCache.get(cancerId);
    if (!cached) {
      const direct = this.neighbours(cancerId);
      const out = new Map<Kind, Set<Entity>>();
      const add = (n: Entity) => {
        if (n.id === cancerId) return;
        const s = out.get(n.kind) ?? new Set();
        s.add(n);
        out.set(n.kind, s);
      };
      for (const list of direct.values()) list.forEach(add);
      for (const d of direct.get("drug") ?? []) {
        for (const t of d.targets) add(this.must(t));
        for (const c of d.companies) add(this.must(c));
        for (const t of d.technologies) add(this.must(t));
      }
      cached = new Map<Kind, Entity[]>();
      for (const [k, s] of out) cached.set(k, [...s].sort((a, b) => a.name.localeCompare(b.name)));
      this.forCancerCache.set(cancerId, cached);
    }
    return new Map(cached);
  }

  degree(id: string): number {
    return (this.backlinks.get(id)?.length ?? 0) + outgoing(this.must(id)).length;
  }
}

/** Every id `e` links to, with the field or structure it links through; duplicates and self-links are left to the caller. */
export function outgoing(e: Entity): Array<[string, Backlink["via"]]> {
  const out: Array<[string, Backlink["via"]]> = [];
  for (const f of REL_FIELDS) for (const to of e[f]) out.push([to, f]);
  if (e.kind === "drug") for (const claim of e.regulatoryClaims ?? []) {
    for (const to of [...(claim.intendedUse?.diseaseIds ?? []), ...(claim.intendedUse?.therapyIds ?? [])]) out.push([to, "regulatory-use"]);
  }
  if (e.kind === "term") {
    for (const observation of e.chemicalObservations ?? []) {
      if (observation.species.entityId) out.push([observation.species.entityId, "chemical-species"]);
      if (observation.conjugate?.entityId) out.push([observation.conjugate.entityId, "chemical-conjugate"]);
    }
  }
  if (e.kind === "drug" && e.conjugateComposition) {
    for (const target of e.conjugateComposition.deliveryTargetIds ?? []) out.push([target, "composition-delivery"]);
    for (const component of e.conjugateComposition.payloads) {
      if (component.chemical.entityId) out.push([component.chemical.entityId, "payload-component"]);
      for (const cls of component.classIds ?? []) out.push([cls, "payload-class"]);
      for (const target of component.molecularTargets ?? []) if (target.entityId) out.push([target.entityId, "payload-target"]);
      for (const species of component.releasedSpecies ?? []) if (species.chemical.entityId) out.push([species.chemical.entityId, "released-species"]);
    }
  }
  if (e.kind === "pairing") {
    out.push([e.a, "pairing"], [e.b, "pairing"]);
  }
  if (e.kind === "roadmap") for (const s of e.steps) for (const r of s.refs) out.push([r, "roadmap"]);
  if (e.kind === "cancer") {
    for (const h of e.history) for (const r of h.refs) out.push([r, "history"]);
    for (const p of e.pipeline) out.push([p, "pipeline"]);
    for (const s of e.standardOfCare) for (const r of s.refs) out.push([r, "standardOfCare"]);
    if (e.parent) out.push([e.parent, "parent"]);
  }
  if (e.kind === "pathway") for (const n of e.nodes) if (n.targetId) out.push([n.targetId, "pathway-node"]);
  // A biomarker readout hangs off its parent gene or protein; the target page lists its readouts by this backlink.
  if (e.kind === "biomarker" && e.target) out.push([e.target, "parent"]);
  // A protocol names the protocol-upgrade ideas that would change it; the idea page lists the protocol by backlink.
  if (e.kind === "protocol") for (const u of e.upgrades) out.push([u, "upgrades"]);
  if (e.kind === "company") {
    // Startup graph: a company names its investors and its acquirer; investors get their portfolio by backlink.
    for (const inv of e.investors) out.push([inv, "investors"]);
    if (e.acquiredBy) out.push([e.acquiredBy, "acquiredBy"]);
  }
  return out;
}

let cached: Graph | undefined;
export function graph(): Graph {
  if (!cached) {
    const preValidated = convexParsedEntities();
    if (preValidated) {
      cached = new Graph(preValidated, true);
    } else {
      const edition = convexEdition();
      if (!edition) {
        throw new Error("Convex edition is unavailable. Run: bun run convex:materialize");
      }
      cached = new Graph(edition.entities);
    }
    if (shouldFreezeSharedCorpus()) {
      deepFreeze(cached.entities);
      for (const list of cached.byKind.values()) Object.freeze(list);
    }
  }
  return cached;
}

export type { Graph };
