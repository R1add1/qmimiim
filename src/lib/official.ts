import "server-only";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export type OfficialBranch = { city: string; address: string; phone: string | null; note?: string | null };
export type OfficialChain = { slug: string; name: string; source: string; officialCount: number | string | null; branches: OfficialBranch[] };

/** Lista nga faqet zyrtare të marketeve (data/official-locations.json). Pa koordinata. */
export function getOfficialLocations(): { chains: OfficialChain[]; fetchedAt: string } {
  const f = join(process.cwd(), "data", "official-locations.json");
  if (!existsSync(f)) return { chains: [], fetchedAt: "" };
  return JSON.parse(readFileSync(f, "utf8"));
}
