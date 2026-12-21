import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const CM_DIVE = getCountryDive("cm");

export const metadata: Metadata = pageMeta({ title: CM_DIVE.title, description: CM_DIVE.description, path: "/countries/cm/" });

export default function CameroonPage() {
  return <CountryDeepDive dive={CM_DIVE} />;
}
