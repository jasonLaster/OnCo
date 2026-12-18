import type { Metadata } from "next";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import Link from "next/link";
import { Container, PageHeader } from "@/components/ui";
import { ProductQueue, type Queued } from "@/components/ProductQueue";
import { pageMeta } from "@/lib/seo";

// The static export is public. GitHub supplies current proposals. The build snapshot is a fallback.
export const metadata: Metadata = pageMeta({
  title: "Product proposals",
  description: "Open proposals for changes to OnCo, with links to the discussion and available previews.",
  path: "/admin/",
});

function queue(): Queued[] {
  const f = join(process.cwd(), "public", "product-queue.json");
  if (!existsSync(f)) return [];
  try {
    return (JSON.parse(readFileSync(f, "utf8")) as Queued[]).filter((c) => c.state === "waiting");
  } catch {
    return [];
  }
}

export default function Admin() {
  const proposals = queue();
  return (
    <>
      <PageHeader
        title="Product proposals"
        lede="Read proposed changes on GitHub and open a preview when one is available."
      />
      <Container className="pb-16">
        <section className="card p-5">
          <h2 className="text-lg font-semibold tracking-tight">How changes go live</h2>
          <p className="mt-2 text-sm leading-relaxed">
            Product changes and data updates can publish automatically once they pass the release checks.
            The release script validates the data, checks the code and runs the tests. After deployment,
            it checks the live version and the affected pages.
          </p>
          <p className="mt-2 text-sm text-muted leading-relaxed">
            This public list covers changes submitted for review. It does not include every release.
          </p>
        </section>

        <ProductQueue built={proposals} />

        <p className="mt-10 text-sm">
          <Link href="/admin/ops/" className="underline">What building OnCo costs</Link> shows spending
          against the daily budget and improvements agents have suggested.
        </p>
      </Container>
    </>
  );
}
