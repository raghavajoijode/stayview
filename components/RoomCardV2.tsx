"use client";

import { useRef, useState, type JSX } from "react";
import Image from "next/image";
import Link from "next/link";
import { clsx } from "clsx";
import { trackClick, trackHover } from "@/lib/analytics";
import { AMENITY_META, MAX_CARD_AMENITY_ICONS } from "@/lib/amenities";
import { pluralize } from "@/lib/format";
import { calculateLoyaltyPoints, formatLoyaltyPoints } from "@/lib/loyalty";
import { StarRating } from "./StarRating";
import { PriceTag } from "./PriceTag";
import type { Room } from "@/types";

interface RoomCardV2Props {
  room: Room;
  priority?: boolean;
}

const HERO_SIZES = "(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw";

const CARD_CLASSES = "flex flex-col h-full bg-white rounded-[14px] border border-neutral-200 overflow-hidden";

export function RoomCardV2({ room, priority = false }: RoomCardV2Props): JSX.Element {
  return room.available ? (
    <AvailableRoomCard room={room} priority={priority} />
  ) : (
    <SoldOutRoomCard room={room} />
  );
}

function AvailableRoomCard({ room, priority }: { room: Room; priority: boolean }): JSX.Element {
  const [imageFailed, setImageFailed] = useState(false);
  const hoverTracked = useRef(false);
  const points = calculateLoyaltyPoints(room.pricePerNight);
  const heroSrc = room.images.length > 0 ? room.images[0] : undefined;

  const handleClick = (): void => {
    trackClick("room_listing", "room_card", {
      room_id: room.id,
      room_name: room.name,
      room_category: room.category,
      price: room.pricePerNight,
    });
  };

  const handleBadgeHover = (): void => {
    if (hoverTracked.current) return;
    hoverTracked.current = true;
    trackHover("room_listing", "loyalty_badge", { room_id: room.id, points });
  };

  return (
    <Link
      href={`/rooms/${room.slug}`}
      onClick={handleClick}
      className={clsx(CARD_CLASSES, "group hover:shadow-lg transition-shadow")}
    >
      <div className="relative aspect-video bg-gradient-to-br from-brand-50 to-neutral-200">
        {heroSrc !== undefined && !imageFailed && (
          <Image
            src={heroSrc}
            alt={room.name}
            fill
            sizes={HERO_SIZES}
            priority={priority}
            className="object-cover"
            onError={() => setImageFailed(true)}
          />
        )}

        <HeroOverlay room={room} />

        <CategoryBadge category={room.category} />

        <span
          onMouseEnter={handleBadgeHover}
          className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-brand-400 px-2.5 py-1 text-[11px] font-semibold text-neutral-900"
        >
          <span aria-hidden="true">✦</span>
          <span>{formatLoyaltyPoints(points)}</span>
        </span>
      </div>

      <RoomCardBody room={room} />

      <div className="px-4 pb-4 mt-auto">
        <span className="text-sm font-medium text-brand-700 group-hover:text-brand-800">
          View room details <span aria-hidden="true">→</span>
        </span>
      </div>
    </Link>
  );
}

function SoldOutRoomCard({ room }: { room: Room }): JSX.Element {
  const [joined, setJoined] = useState(false);

  const handleJoinWaitlist = (): void => {
    trackClick("room_listing", "waitlist", { room_id: room.id, room_name: room.name });
    setJoined(true);
  };

  return (
    <article className={CARD_CLASSES}>
      <div className="relative aspect-video bg-neutral-100">
        <div className="absolute inset-x-0 top-0 bottom-16 z-10 flex flex-col items-center justify-center gap-2">
          <p className="text-xl font-semibold text-neutral-500">Sold Out</p>
          <div aria-live="polite" className="h-9 flex items-center">
            {joined ? (
              <p className="text-sm font-medium text-neutral-700">You&apos;re on the waitlist</p>
            ) : (
              <button
                type="button"
                onClick={handleJoinWaitlist}
                className="h-8 px-4 rounded-full border border-brand-600 bg-white text-sm font-medium text-brand-700 hover:bg-brand-50 focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                Join Waitlist
              </button>
            )}
          </div>
        </div>

        <div className="opacity-60">
          <HeroOverlay room={room} />
          <CategoryBadge category={room.category} />
        </div>
      </div>

      <div className="opacity-60">
        <RoomCardBody room={room} />
      </div>

      <p className="px-4 pb-4 mt-auto text-sm text-neutral-500">Get notified when available</p>
    </article>
  );
}

function HeroOverlay({ room }: { room: Room }): JSX.Element {
  return (
    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-[#17343c] via-[#17343c]/85 to-transparent px-4 pb-3 pt-10">
      <h3 className="font-body text-xl font-semibold text-white leading-tight">{room.name}</h3>
      <PriceTag
        amount={room.pricePerNight}
        currency={room.currency}
        size="sm"
        className="shrink-0 [&_span]:text-white"
      />
    </div>
  );
}

function CategoryBadge({ category }: { category: Room["category"] }): JSX.Element {
  return (
    <span className="absolute top-3 left-3 rounded-full bg-white px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-neutral-800">
      {category}
    </span>
  );
}

function RoomCardBody({ room }: { room: Room }): JSX.Element {
  const amenities = room.amenities.slice(0, MAX_CARD_AMENITY_ICONS);

  return (
    <div className="p-4">
      <div className="flex items-center gap-2 text-sm">
        <StarRating rating={room.rating} size="sm" />
        <span className="font-semibold text-neutral-800">{room.rating.toFixed(1)}</span>
        <span className="text-neutral-500">({room.reviewCount} reviews)</span>
      </div>

      <ul aria-label="Amenities" className="mt-3 flex gap-2">
        {amenities.map((amenity) => (
          <li key={amenity}>
            <span
              role="img"
              aria-label={AMENITY_META[amenity].label}
              title={AMENITY_META[amenity].label}
              className="flex h-[30px] w-[34px] items-center justify-center rounded-lg bg-neutral-50 text-sm"
            >
              {AMENITY_META[amenity].icon}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-3 pt-3 border-t border-neutral-100 flex items-center gap-4 text-sm text-neutral-500">
        <span>{room.sqft} sq ft</span>
        <span className="capitalize">{room.bedType} bed</span>
        <span>
          {room.maxGuests} {pluralize(room.maxGuests, "guest")}
        </span>
      </div>
    </div>
  );
}
