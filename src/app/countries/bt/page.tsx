import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const BT_DIVE = getCountryDive("bt");

export const metadata: Metadata = pageMeta({ title: BT_DIVE.title, description: BT_DIVE.description, path: "/countries/bt/" });

export default function BhutanPage() {
  return <CountryDeepDive dive={BT_DIVE} />;
}
