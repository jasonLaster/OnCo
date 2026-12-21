import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const MR_DIVE = getCountryDive("mr");

export const metadata: Metadata = pageMeta({ title: MR_DIVE.title, description: MR_DIVE.description, path: "/countries/mr/" });

export default function MauritaniaPage() {
  return <CountryDeepDive dive={MR_DIVE} />;
}
