// Compatibility for the Wave 1 parity test and the eval catalog.
import { protocolSpecsPilot } from "../../src/data/reasoning/protocol-specs-pilot";
import { methodsFromSpecs } from "../../src/lib/reasoning/protocol-spec";

export const methods = methodsFromSpecs(protocolSpecsPilot);
