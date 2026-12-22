// Canonicalise only for identity. Export the original line, including the original key order.
export function canonical(value) {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value && typeof value === "object") {
    return "{" + Object.keys(value).sort().map(k => JSON.stringify(k) + ":" + canonical(value[k])).join(",") + "}";
  }
  return JSON.stringify(value);
}

const fields = {
  assign: "at wave pool pmids base requested briefHash sources leaseUntil reconstructed",
  run: "at pool branch commit base pmids resultsAdded resultsChanged filesChanged verification gateJobs firstBatchPassed firstBatchFailures usage modalRuns modalSeconds kind sinks trajectory reconstructed",
  merge: "at pool commit dropped noCancerResults reconstructed",
  improve: "at hypothesis change metric",
  trajectory: "pool commit trajectory",
  disposition: "at pool pmids reason failedAttempt reconstructed",
  "brief-replay": "pool briefHash renderedHash",
  // An audit overturned an exclusion. pool is the pool that excluded the paper. Append-only: it never edits that event.
  reopen: "at pool pmid exclusion reason audit reconstructed",
};

// Reject accidental transcript or credential fields and absolute local paths even inside aggregates.
export function checkPublic(value) {
  if (typeof value === "string" && /(?:^\/|\/(?:Users|home|private|tmp|Volumes|var|root)\/|[A-Z]:\\|~\/|\S+@\S+\.\w+|Bearer\s+|[\r\n])/i.test(value)) {
    throw Error("Private data in ledger");
  }
  if (value && typeof value === "object") for (const [key, item] of Object.entries(value)) {
    if (/^(?:account(?:Id)?|email|token|secret|apiKey|transcripts?|messages|cwd|worktree|path|command|payload|prompt|text)$/i.test(key)) {
      throw Error("Unexpected private field");
    }
    checkPublic(key);
    checkPublic(item);
  }
}

export function parseLine(json) {
  if (new TextEncoder().encode(json).length > 65536 || /[\r\n]/.test(json)) throw Error("Invalid ledger line");
  const e = JSON.parse(json);
  const allowed = Object.hasOwn(fields, e.event) && fields[e.event].split(" ");
  if (!allowed || Object.keys(e).some(k => k !== "event" && !allowed.includes(k)) ||
      (e.event !== "improve" && (typeof e.pool !== "string" || !e.pool)) ||
      (e.event === "assign" && (typeof e.wave !== "string" || !e.wave || !e.pmids?.length ||
        (e.leaseUntil !== undefined && !Number.isFinite(Date.parse(e.leaseUntil))))) ||
      (["assign", "run", "disposition"].includes(e.event) && (!Array.isArray(e.pmids) ||
        e.pmids.length > 256 || e.pmids.some(p => typeof p !== "string" || !/^[1-9]\d*$/.test(p)))) ||
      (e.event === "reopen" && (typeof e.pmid !== "string" || !/^[1-9]\d*$/.test(e.pmid) ||
        !["merge", "disposition"].includes(e.exclusion?.event) || typeof e.reason !== "string" || !e.reason.trim() ||
        typeof e.audit !== "string" || !e.audit.trim()))) {
    throw Error("Invalid ledger event");
  }
  checkPublic(e);
  return e;
}
