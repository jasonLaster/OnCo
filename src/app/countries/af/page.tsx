import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const AF_DIVE = getCountryDive("af");

export const metadata: Metadata = pageMeta({ title: AF_DIVE.title, description: AF_DIVE.description, path: "/countries/af/" });

export default function AfghanistanPage() {
  return <CountryDeepDive dive={AF_DIVE} />;
}
