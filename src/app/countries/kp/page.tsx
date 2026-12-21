import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const KP_DIVE = getCountryDive("kp");

export const metadata: Metadata = pageMeta({ title: KP_DIVE.title, description: KP_DIVE.description, path: "/countries/kp/" });

export default function NorthKoreaPage() {
  return <CountryDeepDive dive={KP_DIVE} />;
}
