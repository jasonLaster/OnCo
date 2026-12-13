"use client";

import { useEffect, useId, useState } from "react";
import type { ProofBundleV2, ReleaseManifestV2, SourceSnapshots, TrustedPublicKey, VerificationV2 } from "../lib/reasoning/proof-v2-format";

type Props = ({ bundle: ProofBundleV2; proofUrl?: never } | { proofUrl: string; bundle?: never }) & {
  /** Pinned independently of both downloads. */
  publicKey?: TrustedPublicKey;
  manifest?: ReleaseManifestV2;
  manifestUrl?: string;
  /** Independent raw passages keyed by locator. Never use the receipt itself as the reference copy. */
  snapshots?: SourceSnapshots;
};

async function readJson<T>(url: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal, cache: "no-store" });
  if (!response.ok) throw new Error("Download failed");
  return response.json();
}

async function checkProof({ bundle, proofUrl, manifest, manifestUrl, snapshots, publicKey = process.env.NEXT_PUBLIC_ONCO_PROOF_SPKI }: Props, signal: AbortSignal) {
  const [{ verifyProofBundleLite }, receipt, release] = await Promise.all([
    import("./ProofVerifierLite"),
    bundle ?? readJson<ProofBundleV2>(proofUrl!, signal),
    manifest ?? readJson<ReleaseManifestV2>(manifestUrl ?? "/api/v1/reasoning/proofs-v2/manifest.json", signal)
      .catch(() => undefined),
  ]);
  const verdict = await verifyProofBundleLite(receipt, release, snapshots, publicKey);
  // A different, valid card from the same release must not pass at this content address.
  const requestedRoot = proofUrl?.match(/\/([0-9a-f]{64})\.json(?:[?#]|$)/)?.[1];
  const wrongAddress = !!requestedRoot && receipt?.contentRoot !== requestedRoot;
  const internallyIntact = verdict.bundleIntegrity === "invalid" &&
    (await verifyProofBundleLite(receipt)).bundleIntegrity === "unverified-manifest";
  return { verdict, internallyIntact, wrongAddress, hasRelease: !!release };
}

type Result = Awaited<ReturnType<typeof checkProof>>;

function Verdicts({ verdict, internallyIntact, wrongAddress, hasRelease }: Result) {
  const rendering: Record<VerificationV2["renderingReproduced"], string> = {
    reproduced: "Reproduced. Text, numbers, units and caveats match in order.",
    mismatch: "Mismatch. The replay differs from the recorded rendering.",
    "not-checked": "Could not replay this receipt.",
  };
  const source: Record<VerificationV2["sourceMatched"], string> = {
    matched: "The supplied passages match the recorded hashes at every locator.",
    mismatch: "A supplied passage differs from its recorded hash.",
    "source-unavailable": "Source unavailable for live check",
  };
  const integrity = wrongAddress ? "Invalid. The file name and receipt hash differ."
    : !hasRelease && (internallyIntact || verdict.bundleIntegrity === "unverified-manifest") ? "Unverified manifest. Release unavailable."
    : verdict.bundleIntegrity === "invalid" ? "Invalid. The hashes or release signature could not be verified."
    : verdict.bundleIntegrity === "unverified-manifest" ? "Unverified manifest. No trusted public key was supplied."
    : "Valid. The hashes match the signed release.";
  const current = wrongAddress ? "Unknown. The requested receipt was not returned."
    : verdict.sourceCurrent === "superseded" ? "Superseded in this release."
    : hasRelease && internallyIntact ? "Stale receipt or invalid release manifest."
    : verdict.sourceCurrent === "current" ? "Current in this release."
    : hasRelease ? "Unknown for this release." : "Unknown. Release unavailable.";
  return (
    <dl>
      <dt>Bundle integrity</dt><dd>{integrity}</dd>
      <dt>Rendering reproduced</dt><dd>{rendering[verdict.renderingReproduced]}</dd>
      <dt>Source matched</dt><dd>{source[verdict.sourceMatched]}</dd>
      <dt>Source still current</dt><dd>{current}</dd>
    </dl>
  );
}

function Check({ input }: { input: Props }) {
  const [checked, setChecked] = useState<{ input: Props; result: Result | "error" }>();
  useEffect(() => {
    const controller = new AbortController();
    const finish = (result: Result | "error") => {
      if (!controller.signal.aborted) setChecked({ input, result });
    };
    checkProof(input, controller.signal).then(finish, () => finish("error"));
    return () => controller.abort();
  }, [input]);
  if (checked?.input !== input) return <p>Checking the receipt…</p>;
  if (checked.result === "error") return <p>Could not load the receipt. Close and reopen to try again.</p>;
  return <Verdicts {...checked.result} />;
}

/** Pass a URL to keep the receipt, release and Web Crypto verifier off the initial page. */
export function ProofVerificationDrawer(props: Props) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        {open ? "Close verification" : "Verify this card"}
      </button>
      <div id={id} aria-live="polite">
        {open && <Check input={props} />}
      </div>
    </div>
  );
}
