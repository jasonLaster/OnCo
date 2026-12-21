import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const TW_DIVE = getCountryDive("tw");

export const metadata: Metadata = pageMeta({ title: TW_DIVE.title, description: TW_DIVE.description, path: "/countries/tw/" });

export default function TaiwanPage() {
  return <CountryDeepDive dive={TW_DIVE} />;
}
