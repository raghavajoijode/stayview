import type { Amenity } from "@/types";

export interface AmenityMeta {
  label: string;
  icon: string;
}

export const AMENITY_META = {
  wifi: { label: "WiFi", icon: "📶" },
  parking: { label: "Parking", icon: "🅿️" },
  pool: { label: "Pool", icon: "🏊" },
  spa: { label: "Spa", icon: "💆" },
  gym: { label: "Gym", icon: "🏋️" },
  restaurant: { label: "Restaurant", icon: "🍽️" },
  bar: { label: "Bar", icon: "🍸" },
  "room-service": { label: "Room Service", icon: "🛎️" },
  concierge: { label: "Concierge", icon: "🔔" },
  "ocean-view": { label: "Ocean View", icon: "🌊" },
  balcony: { label: "Balcony", icon: "🌇" },
  minibar: { label: "Minibar", icon: "🧃" },
  kitchen: { label: "Kitchen", icon: "🍳" },
  "pet-friendly": { label: "Pet Friendly", icon: "🐾" },
} as const satisfies Record<Amenity, AmenityMeta>;

export const FILTERABLE_AMENITIES = [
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
] as const satisfies readonly Amenity[];

export const MAX_CARD_AMENITY_ICONS = 5;
