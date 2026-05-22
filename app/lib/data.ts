import "server-only";

import seedJson from "@/public/data/seed.json";
import type { Seed } from "./types";

// Static JSON is pre-computed by scripts/build_seed.py at build time.
export const seed: Seed = seedJson as unknown as Seed;
