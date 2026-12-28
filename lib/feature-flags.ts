import type { FeatureFlag } from "@/types";

const FLAGS: Record<string, FeatureFlag> = {
  "new-booking-flow": {
    key: "new-booking-flow",
    enabled: true,
    description: "Redesigned multi-step booking form",
  },
  "loyalty-points-display": {
    key: "loyalty-points-display",
    enabled: true,
    description: "Show loyalty points earning estimate on room cards",
  },
  "dynamic-pricing-badge": {
    key: "dynamic-pricing-badge",
    enabled: false,
    description: "Show dynamic pricing indicator when rates fluctuate",
  },
  "room-listing-v2": {
    key: "room-listing-v2",
    enabled: false,
    description: "Room listing page V2 redesign (STAY-4)",
  },
};

// Next.js inlines NEXT_PUBLIC_ vars into client bundles only where they are
// referenced by literal name, so client-side flags need a literal getter here.
// Getters run at call time so overrides set after import are still honoured.
const LITERAL_ENV_OVERRIDES: Partial<Record<string, () => string | undefined>> = {
  "room-listing-v2": () => process.env.NEXT_PUBLIC_FF_ROOM_LISTING_V2,
};

function readEnvOverride(flagKey: string): string | undefined {
  const literalGetter = LITERAL_ENV_OVERRIDES[flagKey];
  if (literalGetter !== undefined) return literalGetter();

  if (typeof process !== "undefined" && process.env) {
    const envKey = `NEXT_PUBLIC_FF_${flagKey.toUpperCase().replace(/-/g, "_")}`;
    return process.env[envKey];
  }
  return undefined;
}

export function isFeatureEnabled(flagKey: string): boolean {
  const envVal = readEnvOverride(flagKey);
  if (envVal === "true") return true;
  if (envVal === "false") return false;
  const flag = FLAGS[flagKey];
  if (!flag) return false;
  return flag.enabled;
}

export function getAllFlags(): FeatureFlag[] {
  return Object.values(FLAGS);
}

export function getFlag(flagKey: string): FeatureFlag | undefined {
  return FLAGS[flagKey];
}
