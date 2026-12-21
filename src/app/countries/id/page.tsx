import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const ID_DIVE = getCountryDive("id");

export const metadata: Metadata = pageMeta({ title: ID_DIVE.title, description: ID_DIVE.description, path: "/countries/id/" });

export default function IndonesiaPage() {
  return <CountryDeepDive dive={ID_DIVE} />;
}
