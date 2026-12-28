"use client";

import { useId, useState, type JSX } from "react";
import { clsx } from "clsx";
import { trackClick } from "@/lib/analytics";
import { AMENITY_META, FILTERABLE_AMENITIES } from "@/lib/amenities";
import type { Amenity } from "@/types";

interface AmenityFilterProps {
  onChange: (amenities: Amenity[]) => void;
  initialSelected?: Amenity[];
}

export function AmenityFilter({ onChange, initialSelected = [] }: AmenityFilterProps): JSX.Element {
  const [selected, setSelected] = useState<Amenity[]>(initialSelected);
  const headingId = useId();

  function toggle(amenity: Amenity): void {
    const isSelected = !selected.includes(amenity);
    const next = isSelected
      ? [...selected, amenity]
      : selected.filter((a) => a !== amenity);

    setSelected(next);
    trackClick("room_listing", "amenity_filter", {
      amenity,
      selected: isSelected,
      selected_count: next.length,
    });
    onChange(next);
  }

  return (
    <div role="group" aria-labelledby={headingId} className="mt-4 pt-4 border-t border-neutral-100">
      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1 mb-3">
        <p id={headingId} className="text-sm font-semibold text-neutral-800">
          Refine by amenities
        </p>
        <p className="text-sm text-neutral-500">Choose what matters to you</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {FILTERABLE_AMENITIES.map((amenity) => {
          const pressed = selected.includes(amenity);
          return (
            <button
              key={amenity}
              type="button"
              aria-pressed={pressed}
              onClick={() => toggle(amenity)}
              className={clsx(
                "h-8 px-4 rounded-full border text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500",
                pressed
                  ? "bg-brand-50 border-brand-300 text-brand-700"
                  : "bg-white border-neutral-200 text-neutral-600 hover:bg-neutral-50"
              )}
            >
              {AMENITY_META[amenity].label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
