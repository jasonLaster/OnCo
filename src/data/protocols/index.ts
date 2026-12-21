import { graph } from "@/lib/graph";
import type { Protocol } from "@/lib/schema";

export const protocols: Protocol[] = graph().kind("protocol");
