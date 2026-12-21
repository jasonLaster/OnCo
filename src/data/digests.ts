import { siteContentData } from "@/lib/convex-site";

/**
 * Conference digests: what changed at each congress, with every item tied to a source and to
 * the objects it affects. Only findings we could source are included.
 */
export type DigestItem = { title: string; finding: string; refs: string[]; source: string };

export type Digest = { id: string; congress: string; dates: string; location: string; tldr: string; items: DigestItem[]; sources: Array<{ label: string; url: string }> };

const _data = siteContentData<{
  digests: Digest[];
}>("catalog/digests");

export const digests: Digest[] = _data.digests;
