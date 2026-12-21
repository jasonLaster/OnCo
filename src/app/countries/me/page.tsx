import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const ME_DIVE = getCountryDive("me");

export const metadata: Metadata = pageMeta({ title: ME_DIVE.title, description: ME_DIVE.description, path: "/countries/me/" });

export default function MontenegroPage() {
  return <CountryDeepDive dive={ME_DIVE} />;
}
