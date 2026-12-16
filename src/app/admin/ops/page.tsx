import type { Metadata } from "next";
import Link from "next/link";
import { Container, PageHeader } from "@/components/ui";
import { OpsDashboard } from "@/components/OpsDashboard";
import { pageMeta } from "@/lib/seo";

/**
 * What building OnCo costs, for the owner: Modal compute against the daily budget, model tokens, what both buy in
 * verified results, and the improvements agents have filed against the process.
 *
 * Asked for on 15 December 2026. Like /admin/ it is a public reading surface on a static export
 * (docs/PRODUCT-APPROVAL.md), so it carries only aggregates. The figures are read in the browser when the page
 * opens (src/components/OpsDashboard.tsx, src/lib/ops-dashboard.ts), and the page passes nothing to the client
 * component, so its hydration payload is the furniture below and not the data.
 */

export const metadata: Metadata = pageMeta({
  title: "What building OnCo costs",
  description: "Compute and model spend behind OnCo, against its daily budget, with the improvements filed to bring it down.",
  path: "/admin/ops/",
  noindex: true,
});

export default function OpsPage() {
  return (
    <>
      <PageHeader
        kicker={<Link href="/admin/" className="underline">Admin</Link>}
        title="What building OnCo costs"
        lede="Compute and model spend behind the site, against a $10 a day budget for Modal, with what it bought and the changes filed to bring it down."
      />
      <Container className="pb-16">
        <OpsDashboard />
      </Container>
    </>
  );
}
