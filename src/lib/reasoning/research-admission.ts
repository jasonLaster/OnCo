import {
  endOfPeriod, ResearchClock, ResearchNodeSchema, sourceOf, type Bet, type Hypothesis, type Observation,
  type ResearchClaim, type ResearchGate, type ResearchNode, type ResearchRow, type ResearchSource,
} from "./research-schema";

const requireThat: (condition: unknown, message: string) => asserts condition = (condition, message) => {
  if (!condition) throw Error(message);
};
export type ResearchTarget = { root: Bet; claim: ResearchGate } | { root: Hypothesis; claim: ResearchClaim };
export function researchTargets(nodes: ResearchNode[]) {
  const targets = new Map<string, ResearchTarget>();
  for (const root of nodes) {
    if (root.kind === "bet") for (const claim of root.gates) targets.set(claim.id, { root, claim });
    if (root.kind === "hypothesis") for (const claim of root.claims) targets.set(claim.id, { root, claim });
  }
  return targets;
}

/** This is a separate reverse index. Resolving a ref never creates a catalogue backlink. */
export function researchByEntity(nodes: ResearchNode[], lookup: (id: string) => { name: string; kind: string } | undefined) {
  const index = new Map<string, string[]>();
  for (const n of nodes) if ("refs" in n) for (const ref of n.refs) {
    const owner = lookup(ref.id);
    requireThat(owner && owner.kind === ref.kind && owner.name === ref.name, "Unknown catalogue reference " + ref.id);
    index.set(ref.id, [...(index.get(ref.id) ?? []), n.id]);
  }
  return index;
}

export async function researchDigest(bytes: Uint8Array | string): Promise<string> {
  const data = typeof bytes === "string" ? new TextEncoder().encode(bytes) : new Uint8Array(bytes);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash), n => n.toString(16).padStart(2, "0")).join("");
}

/** Visual transcriptions pin the image and the recorded text separately. Never claim OCR verified it. */
export async function verifyResearchCapture(s: ResearchSource, bytes: Uint8Array, byline?: string) {
  requireThat(await researchDigest(bytes) === s.artifactSha256, "Source bytes changed");
  requireThat(await researchDigest(s.span) === s.spanSha256, "Source span changed");
  if (s.method === "verbatim") {
    const raw = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    // A quoted post, a linked abstract and a search result may appear in the same response.
    // Bind the span to the named field for each structured capture format we admit.
    const { hostname, pathname } = new URL(s.url);
    if (s.format === "substack-post") {
      const post = JSON.parse(raw);
      // Formatting can split one sentence. Remove emphasis alone, preserving every printed
      // character. Never join paragraphs or match a link target, script or preview metadata.
      const inBody = typeof post.body_html === "string" && post.body_html
        .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "<br>")
        .replace(/<\/?(?:strong|em|i|b)>/gi, "")
        .split(/<[^>]+>/).some((part: string) => part.includes(s.span));
      requireThat(post.audience === "everyone" && post.canonical_url === s.url && post.title === s.title &&
        post.post_date === s.published && inBody &&
        (s.medium === "release" || (byline && Array.isArray(post.publishedBylines) &&
          post.publishedBylines.some((person: { name?: string }) => person?.name === byline))),
      "Wrong publisher post, date, byline or body text");
    } else if (s.medium === "post" && /(^|\.)(x|twitter)\.com$/.test(hostname)) {
      const { tweet } = JSON.parse(raw);
      requireThat(tweet?.url === s.url && typeof tweet.text === "string" && tweet.text.includes(s.span) &&
        s.published && Date.parse(tweet.created_at) === Date.parse(s.published), "Wrong post, date or author text");
    } else if (hostname === "pubmed.ncbi.nlm.nih.gov" && s.access === "abstract-only") {
      const records = JSON.parse(raw).resultList?.result;
      const article = records?.length === 1 && records[0];
      requireThat(article?.source === "MED" && pathname === "/" + article.id + "/" &&
        article.firstPublicationDate === s.published && article.abstractText?.includes(s.span),
      "Wrong abstract, identifier or date");
    } else requireThat(raw.includes(s.span), "Span not present in source bytes");
  } else {
    const magic = (prefix: number[]) => prefix.every((byte, i) => bytes[i] === byte);
    requireThat(magic([0xff, 0xd8, 0xff]) || magic([137, 80, 78, 71, 13, 10, 26, 10]), "Expected slide image");
  }
}

export function checkResearchBook(node: ResearchNode, book: "editorial" | "sandbox") {
  const s = sourceOf(node);
  const urls = s ? [s.url] : [];
  if (node.kind === "hypothesis" && node.contract) urls.push(node.contract.resolver);
  for (const url of urls) {
    const example = new URL(url).hostname.endsWith(".example");
    requireThat((book === "sandbox") === example, "Keep simulated and editorial sources separate");
  }
}

const directKinds: Record<ResearchGate["dimension"] | ResearchClaim["test"], string[]> = {
  technical: ["clinical"], "clinical-efficacy": ["clinical"], "clinical-safety": ["clinical"],
  "manufacturing-access": ["manufacturing"], "commercial-adoption": ["capital"],
  descriptive: ["clinical"], causal: ["clinical"], mechanism: ["preclinical", "clinical"],
  inventory: ["inventory"], benchmark: ["benchmark"], commercial: ["capital"], access: ["manufacturing"],
  forecast: ["regulatory", "inventory", "clinical", "benchmark", "manufacturing", "capital"],
};

function validateLine(o: Observation, line: Observation["lines"][number], { root, claim }: ResearchTarget) {
  const { kind } = o.design;
  const test = "dimension" in claim ? claim.dimension : claim.test;
  const direct = line.relation !== "indirect" && line.relation !== "context";
  requireThat((line.relation === "indirect") === Boolean(line.bridge), "Indirect evidence needs exactly one bridge");
  requireThat(kind !== "search" || line.relation === "context", "Search coverage is context only");
  if (kind === "capital") requireThat(["commercial-adoption", "commercial", "forecast"].includes(test), "Capital cannot support biology");
  if (root.kind === "bet") {
    requireThat(root.routes.some(r => r.id === line.route) && o.product && o.indication, "A bet line needs a route, product and indication");
    requireThat(direct ? root.indication === o.indication : true, "Wrong indication for direct evidence");
    if (line.bridge && o.indication !== root.indication) requireThat(line.bridge.gaps.includes("indication"), "Missing indication gap");
  } else {
    requireThat(!line.route && line.relation !== "stop", "A hypothesis has no route");
    requireThat(!direct || root.modality !== "hypothetical" || ("role" in claim && claim.role === "premise"),
      "A hypothetical scenario cannot be treated as an observed result");
    if (direct && "subject" in claim) requireThat(claim.subject === o.subject, "Different subjects require a bridge");
  }
  if (!direct) return;
  requireThat(directKinds[test].includes(kind), "Design cannot answer this test");
  if (["clinical-efficacy", "causal"].includes(test)) {
    requireThat(o.design.kind === "clinical" && o.design.design === "randomized" && o.design.comparator,
      "Comparative effect needs a randomized comparator");
  }
  if (line.relation === "stop") requireThat(test === "clinical-safety", "A safety stop applies to safety only");
  if ("expected" in claim && claim.expected) {
    const a = claim.expected, b = o.measure;
    requireThat(b && a.metric === b.metric && a.unit === b.unit && a.analysis === b.analysis &&
      a.population === b.population && a.timeOrigin === b.timeOrigin, "Different estimand, unit or analysis");
    requireThat((a.value === b.value) === (line.relation === "supports"), "Numeric direction disagrees with measure");
  }
}

function checkObservation(o: Observation) {
  const { design: d, source: s } = o;
  const publisher = new URL(s.url).hostname;
  requireThat(!["post", "essay"].includes(s.medium) && !/(^|\.)(x|twitter|fxtwitter)\.com$/.test(publisher) &&
    !["secondary-summary", "preview-excerpt"].includes(s.access), "Commentary is not independent evidence");
  requireThat(!o.effective || !s.published || endOfPeriod(o.effective) <= endOfPeriod(s.published),
    "Event follows its report");
  if (d.kind === "search") {
    requireThat(s.medium === "search" && (d.coverage === "complete" ? d.pages > 0 : true), "Search needs a coverage record");
    if (publisher === "www.ebi.ac.uk") requireThat(new URL(s.url).searchParams.get("query") === d.query &&
      s.span === '"hitCount":' + d.hits, "Wrong search or hit count");
  } else requireThat(s.medium !== "search", "A search cannot be relabelled as a finding");
  if (d.kind === "clinical" || d.kind === "preclinical") {
    requireThat(["paper", "slide", "register"].includes(s.medium), "Clinical and preclinical evidence needs an independent record");
  }
  if (d.kind === "capital") {
    requireThat(["release", "filing"].includes(s.medium), "Capital needs a release or filing");
    if (d.upfrontUsdBn !== undefined || d.maximumUsdBn !== undefined) {
      const amount = (n: number) => "\\$" + n.toFixed(2).replace(".", "\\.") + " billion\\b";
      requireThat(d.upfrontUsdBn !== undefined && d.maximumUsdBn !== undefined && d.maximumUsdBn >= d.upfrontUsdBn &&
        new RegExp("\\bupfront (?:payment of )?" + amount(d.upfrontUsdBn), "i").test(s.span) &&
        new RegExp("\\bup to " + amount(d.maximumUsdBn), "i").test(s.span), "Upfront and contingent amounts differ");
    }
  }
  if (o.measure) {
    const token = String(o.measure.value).replace(/[.+]/g, "\\$&");
    const percent = o.measure.unit === "percent";
    requireThat(new RegExp("(^|[^\\w.\\-])" + token + (percent ? "%" : "(?!%)") + "(?!\\w|\\.\\d)").test(s.span),
      "Numeric measure missing from source span");
    if (percent) requireThat(o.measure.value >= 0 && o.measure.value <= 100, "Invalid percentage");
    if (d.kind === "inventory") requireThat(d.unit === o.measure.unit, "Wrong inventory unit");
    if (d.kind === "clinical") {
      requireThat(d.timeOrigin === o.measure.timeOrigin, "Wrong clinical time origin");
      if (["primary", "post-hoc"].includes(o.measure.analysis)) {
        requireThat(d.analysis === o.measure.analysis, "Wrong clinical analysis");
        const method = o.measure.analysis.replace("-", "[ -]");
        requireThat(new RegExp("\\b" + token + "%? using the " + method + "\\b", "i").test(s.span) ||
          (s.span.match(/\d+(?:\.\d+)?%/g)?.length ?? 0) < 2, "Ambiguous analysis for reported value");
      }
    }
  }
  requireThat(new Set(o.lines.map(l => [l.target, l.route].join("/"))).size === o.lines.length, "Duplicate evidence link");
}

function checkContract(h: Hypothesis, basis: Observation, result: string, knownAt: string, reviewedAt: string) {
  const c = h.contract, source = basis.source, m = basis.measure;
  requireThat(c && Date.parse(reviewedAt) > endOfPeriod(c.deadline), "Adjudication requires an elapsed deadline");
  requireThat(source.published && source.published.length >= 10 && source.access === "full-primary" &&
    source.url === c.resolver && source.artifactSha256 !== h.attribution.source.artifactSha256 &&
    Date.parse(knownAt) < endOfPeriod(source.published) && endOfPeriod(source.published) > endOfPeriod(c.deadline),
    "Adjudication needs the frozen independent source after the deadline");
  const target = h.claims.find(a => a.test === "forecast" && a.role === "attributed")!;
  requireThat(basis.lines.some(l => l.target === target.id && l.relation === (result === "met" ? "supports" :
    result === "missed" ? "disputes" : "context")), "Adjudication needs a matching observation");
  if (result === "expired-unresolved") return;
  requireThat(m && m.metric === c.metric && m.unit === c.unit && basis.effective === c.deadline, "Wrong forecast metric or window");
  const met = c.comparison === "at-least" ? m.value >= c.threshold : c.comparison === "at-most" ? m.value <= c.threshold : m.value === c.threshold;
  requireThat(met === (result === "met"), "Verdict disagrees with original contract");
}

/** Validate the entire bounded pilot journal atomically, including cross-row identities. */
export function validateResearch(rows: ResearchRow[]) {
  const nodes = rows.map(row => ResearchNodeSchema.parse(row.node));
  const byId = new Map(nodes.map((n, i) => [n.id, { node: n, knownAt: rows[i].knownAt, i }]));
  const targets = researchTargets(nodes);
  const ids = new Set(nodes.filter(n => n.kind === "hypothesis").map(h => h.caseId));
  const replaced = new Set<string>(), withdrawn = new Set<string>(), adjudicated = new Map<string, string>();
  const identities = new Map<string, string>(), families = new Map<string, string>(), products = new Map<string, string>();
  const remember = (map: Map<string, string>, key: string, value: string, reason: string) => {
    requireThat(!map.has(key) || map.get(key) === value, reason);
    map.set(key, value);
  };
  const reserve = (key: string) => { requireThat(!ids.has(key), "Duplicate research ID " + key); ids.add(key); };
  const forecasts = new Set<string>();
  for (const [i, node] of nodes.entries()) {
    const { knownAt } = rows[i], s = sourceOf(node);
    requireThat(ResearchClock.safeParse(knownAt).success &&
      (!s || Date.parse(s.fetchedAt) <= Date.parse(knownAt)), "Invalid review clock");
    const prior = (key: string) => {
      const ref = byId.get(key);
      requireThat(ref && ref.i < i && Date.parse(ref.knownAt) <= Date.parse(knownAt), "Missing or forward reference " + key);
      return ref;
    };
    reserve(node.id);
    const attribution = "attribution" in node ? node.attribution :
      node.kind === "bet" && node.owner.role === "attributed" ? node.owner.attribution : undefined;
    if (attribution) {
      for (const p of [attribution.speaker, attribution.reportedBy]) if (p) remember(identities, p.id, p.name, "Ambiguous speaker");
      requireThat(attribution.speaker.id !== attribution.reportedBy?.id, "Reporter and speaker must be distinct");
      requireThat(attribution.source.access !== "secondary-summary" || attribution.reportedBy, "Name the reporter");
    }
    if ("supersedes" in node && node.supersedes) {
      const old = prior(node.supersedes).node;
      const date = sourceOf(old)?.published;
      requireThat(s?.published && date && endOfPeriod(s.published) >= endOfPeriod(date), "Backdated replacement");
      requireThat(!replaced.has(old.id) && (node.kind === "hypothesis" ? old.kind === "hypothesis" &&
        node.attribution.speaker.id === old.attribution.speaker.id && node.caseId === old.caseId :
        old.kind === "observation" && old.group === node.group && old.subject === node.subject &&
        old.product === node.product && old.indication === node.indication),
      "Invalid supersession");
      replaced.add(old.id);
    }
    if (node.kind === "bet") {
      for (const r of node.routes) reserve(r.id);
      for (const g of node.gates) reserve(g.id);
      requireThat(new Set(node.gates.map(g => g.dimension)).size === node.gates.length, "Duplicate dimension");
    } else if (node.kind === "hypothesis") {
      const preceding = new Set<string>();
      for (const claim of node.claims) {
        reserve(claim.id);
        requireThat(claim.premises?.every(p => preceding.has(p)) ?? true, "Premises must precede the claim");
        preceding.add(claim.id);
      }
      if (node.contract) {
        const subject = node.claims.find(c => c.test === "forecast" && c.role === "attributed")!.subject;
        const key = JSON.stringify([node.attribution.speaker.id, subject, node.contract.metric, node.contract.deadline]);
        requireThat(!forecasts.has(key), "A repeated forecast is not a second prediction");
        requireThat(Date.parse(knownAt) < endOfPeriod(node.contract.deadline), "Cannot backfill expired contracts");
        forecasts.add(key);
      }
    } else if (node.kind === "observation") {
      checkObservation(node);
      requireThat(!withdrawn.has(node.source.artifactSha256), "Capture was withdrawn");
      remember(families, node.source.artifactSha256, node.group, "One artifact cannot count twice");
      remember(families, node.source.url, node.group, "One source cannot count twice");
      for (const line of node.lines) {
        const target = targets.get(line.target);
        requireThat(target, "Unknown research claim " + line.target);
        prior(target.root.id);
        if (node.product && line.route) remember(products, node.product, line.route, "Product moved across routes");
        if (target.root.kind === "hypothesis") {
          const a = target.root.attribution.source;
          requireThat(a.url !== node.source.url && a.artifactSha256 !== node.source.artifactSha256, "Attribution cannot be its own evidence");
        }
        validateLine(node, line, target);
      }
    } else {
      const target = targets.get(node.target);
      const original = prior(target?.root.id ?? node.target);
      const root = original.node;
      if ("attribution" in node) {
        const date = sourceOf(root)?.published;
        requireThat(!target && root.kind === "hypothesis" && root.attribution.speaker.id === node.attribution.speaker.id &&
          date && s?.published && endOfPeriod(s.published) >= endOfPeriod(date) &&
          !node.attribution.reportedBy && node.attribution.source.access !== "secondary-summary", "Only the original speaker can revise");
      } else if (node.action === "evidence-withdrawn") {
        requireThat(root.kind === "observation" && !replaced.has(root.id) && (!root.source.published ||
          (s?.published && endOfPeriod(s.published) >= endOfPeriod(root.source.published))), "Withdraw an active observation");
        // A capture may have been split into several endpoints or readings. A withdrawn
        // source takes all of them with it, without invalidating other cuts from the study.
        const hash = root.source.artifactSha256;
        withdrawn.add(hash);
        for (const other of nodes.slice(0, i)) {
          if (other.kind === "observation" && other.source.artifactSha256 === hash) replaced.add(other.id);
        }
      } else {
        const basis = prior(node.basis).node;
        requireThat(basis.kind === "observation" && !replaced.has(basis.id), "A review needs active evidence");
        if (node.action === "adjudicated") {
          remember(identities, node.reviewer.id, node.reviewer.name, "Ambiguous reviewer");
          const previous = adjudicated.get(root.id);
          requireThat(!target && root.kind === "hypothesis" && node.reviewer.id !== root.attribution.speaker.id &&
            node.reviewer.name.toLowerCase() !== root.attribution.speaker.name.toLowerCase() &&
            (!previous || replaced.has(previous)), "Require an independent, unique adjudication");
          checkContract(root, basis, node.result, original.knownAt, knownAt);
          adjudicated.set(root.id, basis.id);
        } else {
          const claimId = node.action === "defeater-resolved" && root.kind === "update" && root.action === "defeater-opened"
            ? root.target : target && node.action !== "defeater-resolved" ? node.target : undefined;
          requireThat(claimId && basis.lines.some(l => l.target === claimId && (node.action !== "defeater-resolved" ||
            l.relation === "supports" || l.relation === "disputes")), "Doubt or qualification must concern the cited claim");
        }
      }
    }
  }
  return nodes;
}
