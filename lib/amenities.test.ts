import { describe, it, expect } from "vitest";
import { AMENITY_META, FILTERABLE_AMENITIES, MAX_CARD_AMENITY_ICONS } from "./amenities";
import type { Amenity } from "@/types";

const ALL_AMENITIES: Record<Amenity, true> = {
  wifi: true,
  parking: true,
  pool: true,
  spa: true,
  gym: true,
  restaurant: true,
  bar: true,
  "room-service": true,
  concierge: true,
  "ocean-view": true,
  balcony: true,
  minibar: true,
  kitchen: true,
  "pet-friendly": true,
};

const amenityKeys = Object.keys(ALL_AMENITIES) as Amenity[];

describe("AMENITY_META", () => {
  it("has an entry for every Amenity and nothing else", () => {
    expect(Object.keys(AMENITY_META).sort()).toEqual([...amenityKeys].sort());
  });

  it.each(amenityKeys)("gives %s a non-empty label and icon", (amenity) => {
    expect(AMENITY_META[amenity].label.trim()).not.toBe("");
    expect(AMENITY_META[amenity].icon.trim()).not.toBe("");
  });
});

describe("FILTERABLE_AMENITIES", () => {
  it("matches the Figma chip order", () => {
    expect(FILTERABLE_AMENITIES).toEqual([
      "wifi",
      "pool",
      "spa",
      "gym",
      "ocean-view",
      "balcony",
      "pet-friendly",
      "restaurant",
      "room-service",
      "kitchen",
    ]);
  });
});

describe("MAX_CARD_AMENITY_ICONS", () => {
  it("caps the card icon row at 5", () => {
    expect(MAX_CARD_AMENITY_ICONS).toBe(5);
  });
});
