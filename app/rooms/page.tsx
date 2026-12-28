"use client";

import { useEffect, useState } from "react";
import { RoomCard } from "@/components/RoomCard";
import { RoomCardV2 } from "@/components/RoomCardV2";
import { FilterBar } from "@/components/FilterBar";
import { getAllRooms, filterRooms } from "@/lib/rooms";
import { trackPageView } from "@/lib/analytics";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { pluralize } from "@/lib/format";
import type { Room, RoomFilters } from "@/types";

const PRIORITY_CARD_COUNT = 3;

export default function RoomsPage() {
  const isV2 = isFeatureEnabled("room-listing-v2");
  const [rooms, setRooms] = useState<Room[]>(getAllRooms());

  useEffect(() => {
    trackPageView("room_listing");
  }, []);

  function handleFilterChange(filters: RoomFilters) {
    const hasActiveFilters = Object.values(filters).some((v) => v !== undefined);
    if (hasActiveFilters) {
      setRooms(filterRooms(filters));
    } else {
      setRooms(getAllRooms());
    }
  }

  if (isV2) {
    return (
      <div className="container-page py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-heading mb-2">Our Rooms & Suites</h1>
          <p className="text-neutral-600 text-lg">
            Find your perfect room from our collection of {getAllRooms().length} carefully appointed accommodations.
          </p>
        </div>

        <FilterBar onFilterChange={handleFilterChange} showAmenities />

        <div className="flex items-baseline justify-between gap-4 mb-6">
          <h2 className="text-2xl font-semibold font-body text-neutral-850">Rooms that feel like yours</h2>
          <p className="text-sm text-neutral-500">
            {rooms.length} {pluralize(rooms.length, "stay")}
          </p>
        </div>

        {rooms.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-neutral-500 text-lg">No rooms match your filters.</p>
            <button
              onClick={() => {
                setRooms(getAllRooms());
              }}
              className="btn-secondary mt-4"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {rooms.map((room, index) => (
              <RoomCardV2 key={room.id} room={room} priority={index < PRIORITY_CARD_COUNT} />
            ))}
          </div>
        )}

        <div className="mt-8 text-center text-sm text-neutral-500">
          Showing {rooms.length} of {getAllRooms().length} rooms
        </div>
      </div>
    );
  }

  return (
    <div className="container-page py-8">
      <div className="mb-8">
        <h1 className="text-4xl font-heading mb-2">Our Rooms & Suites</h1>
        <p className="text-neutral-600 text-lg">
          Find your perfect room from our collection of {getAllRooms().length} carefully appointed accommodations.
        </p>
      </div>

      <FilterBar onFilterChange={handleFilterChange} />

      {rooms.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-neutral-500 text-lg">No rooms match your filters.</p>
          <button
            onClick={() => {
              setRooms(getAllRooms());
            }}
            className="btn-secondary mt-4"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {rooms.map((room) => (
            <RoomCard key={room.id} room={room} />
          ))}
        </div>
      )}

      <div className="mt-8 text-center text-sm text-neutral-500">
        Showing {rooms.length} of {getAllRooms().length} rooms
      </div>
    </div>
  );
}
