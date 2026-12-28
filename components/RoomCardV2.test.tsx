import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RoomCardV2 } from "./RoomCardV2";
import { trackClick, trackHover } from "@/lib/analytics";
import { getRoomBySlug } from "@/lib/rooms";
import type { Room } from "@/types";

vi.mock("@/lib/analytics", () => ({
  trackClick: vi.fn(),
  trackHover: vi.fn(),
  trackPageView: vi.fn(),
  trackEvent: vi.fn(),
}));

function roomBySlug(slug: string): Room {
  const room = getRoomBySlug(slug);
  if (room === undefined) throw new Error(`Fixture room "${slug}" not found`);
  return room;
}

describe("RoomCardV2 — available room", () => {
  const room = roomBySlug("harbor-view-king");

  beforeEach(() => {
    vi.mocked(trackClick).mockClear();
    vi.mocked(trackHover).mockClear();
  });

  it("shows the room name as a heading and the starting price", () => {
    render(<RoomCardV2 room={room} />);
    expect(screen.getByRole("heading", { name: "Harbor View King" })).toBeInTheDocument();
    expect(screen.getByText("₹4,200")).toBeInTheDocument();
  });

  it("shows the loyalty badge as pricePerNight × 10", () => {
    render(<RoomCardV2 room={room} />);
    expect(screen.getByText("Earn ~42,000 pts")).toBeInTheDocument();
  });

  it("links to the room detail page", () => {
    render(<RoomCardV2 room={room} />);
    expect(screen.getByRole("link", { name: /Harbor View King/ })).toHaveAttribute("href", "/rooms/harbor-view-king");
  });

  it("tracks a room_card click with the room details", () => {
    render(<RoomCardV2 room={room} />);
    fireEvent.click(screen.getByRole("link", { name: /Harbor View King/ }));
    expect(trackClick).toHaveBeenCalledTimes(1);
    expect(trackClick).toHaveBeenCalledWith("room_listing", "room_card", {
      room_id: "rm-001",
      room_name: "Harbor View King",
      room_category: "deluxe",
      price: 4200,
    });
  });

  it("tracks the loyalty badge hover at most once per mount", () => {
    render(<RoomCardV2 room={room} />);
    const badge = screen.getByText("Earn ~42,000 pts");
    fireEvent.mouseEnter(badge);
    fireEvent.mouseLeave(badge);
    fireEvent.mouseEnter(badge);
    expect(trackHover).toHaveBeenCalledTimes(1);
    expect(trackHover).toHaveBeenCalledWith("room_listing", "loyalty_badge", { room_id: "rm-001", points: 42000 });
  });
});

describe("RoomCardV2 — amenity icon row", () => {
  const penthouse = roomBySlug("presidential-penthouse");

  it("shows at most 5 amenity icons for a room with 8 amenities", () => {
    expect(penthouse.amenities).toHaveLength(8);
    render(<RoomCardV2 room={penthouse} />);
    const amenityList = screen.getByRole("list", { name: "Amenities" });
    const icons = within(amenityList).getAllByRole("img");
    expect(icons).toHaveLength(5);
    for (const name of ["WiFi", "Minibar", "Room Service", "Concierge", "Balcony"]) {
      expect(within(amenityList).getByRole("img", { name })).toBeInTheDocument();
    }
    for (const name of ["Spa", "Kitchen", "Bar"]) {
      expect(within(amenityList).queryByRole("img", { name })).not.toBeInTheDocument();
    }
  });

  it("does not render text amenity chips or a +N more label", () => {
    render(<RoomCardV2 room={penthouse} />);
    expect(screen.queryByText("WiFi")).not.toBeInTheDocument();
    expect(screen.queryByText("Minibar")).not.toBeInTheDocument();
    expect(screen.queryByText(/\+\d+ more/)).not.toBeInTheDocument();
  });
});

describe("RoomCardV2 — sold-out room", () => {
  const soldOut = roomBySlug("deluxe-ocean-double");

  beforeEach(() => {
    vi.mocked(trackClick).mockClear();
    vi.mocked(trackHover).mockClear();
  });

  it("still renders the card with a Sold Out label", () => {
    expect(soldOut.available).toBe(false);
    render(<RoomCardV2 room={soldOut} />);
    expect(screen.getByRole("heading", { name: "Deluxe Ocean Double" })).toBeInTheDocument();
    expect(screen.getByText("Sold Out")).toBeInTheDocument();
    expect(screen.getByText("₹4,800")).toBeInTheDocument();
  });

  it("has no detail link and no loyalty badge", () => {
    render(<RoomCardV2 room={soldOut} />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByText(/Earn ~/)).not.toBeInTheDocument();
  });

  it("tracks a waitlist click and shows the confirmation", () => {
    render(<RoomCardV2 room={soldOut} />);
    fireEvent.click(screen.getByRole("button", { name: "Join Waitlist" }));
    expect(trackClick).toHaveBeenCalledTimes(1);
    expect(trackClick).toHaveBeenCalledWith("room_listing", "waitlist", {
      room_id: "rm-006",
      room_name: "Deluxe Ocean Double",
    });
    expect(screen.getByText("You're on the waitlist")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Join Waitlist" })).not.toBeInTheDocument();
  });
});
