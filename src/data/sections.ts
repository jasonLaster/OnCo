import { graph } from "@/lib/graph";
import type { Section } from "@/lib/schema";

export const sections: Section[] = graph().kind("section");
