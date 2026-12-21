import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const BA_DIVE = getCountryDive("ba");

export const metadata: Metadata = pageMeta({ title: BA_DIVE.title, description: BA_DIVE.description, path: "/countries/ba/" });

export default function BosniaAndHerzegovinaPage() {
  return <CountryDeepDive dive={BA_DIVE} />;
}
