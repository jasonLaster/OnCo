import type { ProtocolSpec } from "@/lib/reasoning/protocol-spec";
import { protocolSpecsFlagship } from "./protocol-specs-flagship";
import { protocolSpecsPilot } from "./protocol-specs-pilot";

/**
 * Every hand-authored ProtocolSpec the retrieval tools may serve: the ten-study pilot, then the Wave 3C flagship
 * backfill. The two lists stay separate files (the pilot's test pins its ten studies); this is the one place a
 * retrieval path reads both, so a spec added to either is reachable without a second edit.
 */
export const protocolSpecsAuthored: readonly ProtocolSpec[] = [...protocolSpecsPilot, ...protocolSpecsFlagship];
