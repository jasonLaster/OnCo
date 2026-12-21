import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const AZ_DIVE = getCountryDive("az");

export const metadata: Metadata = pageMeta({ title: AZ_DIVE.title, description: AZ_DIVE.description, path: "/countries/az/" });

export default function AzerbaijanPage() {
  return <CountryDeepDive dive={AZ_DIVE} />;
}
