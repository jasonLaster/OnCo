import { siteContentData } from "@/lib/convex-site";

/**
 * Reading paths: curated sequences of OnCo pages for a purpose and an audience.
 * Every entityId is validated against the graph at build time (src/app/paths).
 */
export type ReadingPath = {
  id: string;
  title: string;
  audience: string;
  minutes: number;
  tldr: string;
  steps: Array<{ entityId: string; why: string }>;
};

const _data = siteContentData<{
  paths: ReadingPath[];
}>("clinical-guide/paths");

export const paths: ReadingPath[] = _data.paths;
