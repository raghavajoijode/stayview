import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { isFeatureEnabled, getAllFlags, getFlag } from "./feature-flags";

const ROOM_LISTING_V2_FLAG = "room-listing-v2";
const ROOM_LISTING_V2_ENV = "NEXT_PUBLIC_FF_ROOM_LISTING_V2";

describe(`${ROOM_LISTING_V2_FLAG} flag`, () => {
  let originalValue: string | undefined;

  beforeEach(() => {
    originalValue = process.env[ROOM_LISTING_V2_ENV];
    delete process.env[ROOM_LISTING_V2_ENV];
  });

  afterEach(() => {
    if (originalValue === undefined) {
      delete process.env[ROOM_LISTING_V2_ENV];
    } else {
      process.env[ROOM_LISTING_V2_ENV] = originalValue;
    }
  });

  it("is registered with enabled: false", () => {
    const flag = getFlag(ROOM_LISTING_V2_FLAG);
    expect(flag).toEqual({
      key: ROOM_LISTING_V2_FLAG,
      enabled: false,
      description: "Room listing page V2 redesign (STAY-4)",
    });
  });

  it("is off by default when the env var is unset (flag off)", () => {
    expect(process.env[ROOM_LISTING_V2_ENV]).toBeUndefined();
    expect(isFeatureEnabled(ROOM_LISTING_V2_FLAG)).toBe(false);
  });

  it(`is on when ${ROOM_LISTING_V2_ENV}="true" (flag on)`, () => {
    process.env[ROOM_LISTING_V2_ENV] = "true";
    expect(isFeatureEnabled(ROOM_LISTING_V2_FLAG)).toBe(true);
  });

  it(`is off when ${ROOM_LISTING_V2_ENV}="false" (flag off)`, () => {
    process.env[ROOM_LISTING_V2_ENV] = "false";
    expect(isFeatureEnabled(ROOM_LISTING_V2_FLAG)).toBe(false);
  });

  it.each(["yes", "1", "", "TRUE"])("falls back to the static default (off) when the env var is %j", (value) => {
    process.env[ROOM_LISTING_V2_ENV] = value;
    expect(isFeatureEnabled(ROOM_LISTING_V2_FLAG)).toBe(false);
  });

  it("reads the env var at call time, after the module is imported", () => {
    expect(isFeatureEnabled(ROOM_LISTING_V2_FLAG)).toBe(false);
    process.env[ROOM_LISTING_V2_ENV] = "true";
    expect(isFeatureEnabled(ROOM_LISTING_V2_FLAG)).toBe(true);
    delete process.env[ROOM_LISTING_V2_ENV];
    expect(isFeatureEnabled(ROOM_LISTING_V2_FLAG)).toBe(false);
  });
});

describe("isFeatureEnabled", () => {
  it("returns true for enabled flags", () => {
    expect(isFeatureEnabled("new-booking-flow")).toBe(true);
  });

  it("returns false for disabled flags", () => {
    expect(isFeatureEnabled("dynamic-pricing-badge")).toBe(false);
  });

  it("returns false for unknown flags", () => {
    expect(isFeatureEnabled("nonexistent-flag")).toBe(false);
  });

  it("respects NEXT_PUBLIC_FF_ environment variable override", () => {
    process.env.NEXT_PUBLIC_FF_DYNAMIC_PRICING_BADGE = "true";
    expect(isFeatureEnabled("dynamic-pricing-badge")).toBe(true);
    delete process.env.NEXT_PUBLIC_FF_DYNAMIC_PRICING_BADGE;
  });

  it("env override false takes precedence over static config", () => {
    process.env.NEXT_PUBLIC_FF_NEW_BOOKING_FLOW = "false";
    expect(isFeatureEnabled("new-booking-flow")).toBe(false);
    delete process.env.NEXT_PUBLIC_FF_NEW_BOOKING_FLOW;
  });
});

describe("getAllFlags", () => {
  it("returns all feature flags", () => {
    const flags = getAllFlags();
    expect(flags.length).toBeGreaterThan(0);
  });
});

describe("getFlag", () => {
  it("returns flag details", () => {
    const flag = getFlag("new-booking-flow");
    expect(flag?.key).toBe("new-booking-flow");
    expect(flag?.enabled).toBe(true);
  });

  it("returns undefined for unknown flag", () => {
    expect(getFlag("nonexistent")).toBeUndefined();
  });
});
