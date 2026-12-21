import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const TZ_DIVE = getCountryDive("tz");

export const metadata: Metadata = pageMeta({ title: TZ_DIVE.title, description: TZ_DIVE.description, path: "/countries/tz/" });

export default function TanzaniaPage() {
  return <CountryDeepDive dive={TZ_DIVE} />;
}
