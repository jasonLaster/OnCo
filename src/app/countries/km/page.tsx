import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const KM_DIVE = getCountryDive("km");

export const metadata: Metadata = pageMeta({ title: KM_DIVE.title, description: KM_DIVE.description, path: "/countries/km/" });

export default function ComorosPage() {
  return <CountryDeepDive dive={KM_DIVE} />;
}
