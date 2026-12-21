import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const GE_DIVE = getCountryDive("ge");

export const metadata: Metadata = pageMeta({ title: GE_DIVE.title, description: GE_DIVE.description, path: "/countries/ge/" });

export default function GeorgiaPage() {
  return <CountryDeepDive dive={GE_DIVE} />;
}
