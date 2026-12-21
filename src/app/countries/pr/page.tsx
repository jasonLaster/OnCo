import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const PR_DIVE = getCountryDive("pr");

export const metadata: Metadata = pageMeta({ title: PR_DIVE.title, description: PR_DIVE.description, path: "/countries/pr/" });

export default function PuertoRicoPage() {
  return <CountryDeepDive dive={PR_DIVE} />;
}
