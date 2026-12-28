import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import RoomsPage from "./page";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { trackPageView } from "@/lib/analytics";

vi.mock("@/lib/feature-flags", () => ({
  isFeatureEnabled: vi.fn(),
}));

vi.mock("@/lib/analytics", () => ({
  trackClick: vi.fn(),
  trackHover: vi.fn(),
  trackPageView: vi.fn(),
  trackEvent: vi.fn(),
}));

const ROOM_LISTING_V2_FLAG = "room-listing-v2";

function setRoomListingV2(enabled: boolean): void {
  vi.mocked(isFeatureEnabled).mockImplementation((key: string) => (key === ROOM_LISTING_V2_FLAG ? enabled : false));
}

function roomCardHeadings(): string[] {
  return screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent ?? "");
}

describe("RoomsPage", () => {
  beforeEach(() => {
    vi.mocked(isFeatureEnabled).mockReset();
    vi.mocked(trackPageView).mockClear();
  });

  describe(`with ${ROOM_LISTING_V2_FLAG} off`, () => {
    beforeEach(() => {
      setRoomListingV2(false);
    });

    it("renders the V1 listing", () => {
      render(<RoomsPage />);
      expect(isFeatureEnabled).toHaveBeenCalledWith(ROOM_LISTING_V2_FLAG);
      expect(screen.getByRole("heading", { level: 1, name: "Our Rooms & Suites" })).toBeInTheDocument();
      expect(screen.getByText("Panoramic waterfront views with king bed")).toBeInTheDocument();
      expect(screen.getAllByText("Up to 2 guests").length).toBeGreaterThan(0);
      expect(screen.getAllByRole("combobox")).toHaveLength(4);
      expect(screen.getByText("Showing 8 of 8 rooms")).toBeInTheDocument();
      expect(roomCardHeadings()).toHaveLength(8);
    });

    it("shows no V2 elements", () => {
      render(<RoomsPage />);
      expect(screen.queryByRole("group", { name: "Refine by amenities" })).not.toBeInTheDocument();
      expect(screen.queryByText(/Earn ~/)).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Join Waitlist" })).not.toBeInTheDocument();
      expect(screen.queryByText(/\d+ stays?$/)).not.toBeInTheDocument();
    });

    it('tracks the page view exactly once with "room_listing"', () => {
      render(<RoomsPage />);
      expect(trackPageView).toHaveBeenCalledTimes(1);
      expect(trackPageView).toHaveBeenCalledWith("room_listing");
    });
  });

  describe(`with ${ROOM_LISTING_V2_FLAG} on`, () => {
    beforeEach(() => {
      setRoomListingV2(true);
    });

    it("renders the V2 listing with amenity filter, loyalty badge, and stay count", () => {
      render(<RoomsPage />);
      expect(isFeatureEnabled).toHaveBeenCalledWith(ROOM_LISTING_V2_FLAG);
      expect(screen.getByRole("heading", { level: 1, name: "Our Rooms & Suites" })).toBeInTheDocument();
      expect(screen.getByRole("group", { name: "Refine by amenities" })).toBeInTheDocument();
      expect(screen.getByText("Earn ~42,000 pts")).toBeInTheDocument();
      expect(screen.getByText("8 stays")).toBeInTheDocument();
      expect(roomCardHeadings()).toHaveLength(8);
      expect(screen.queryByText("Panoramic waterfront views with king bed")).not.toBeInTheDocument();
    });

    it("keeps the sold-out room visible with a Join Waitlist button", () => {
      render(<RoomsPage />);
      expect(screen.getByRole("heading", { level: 3, name: "Deluxe Ocean Double" })).toBeInTheDocument();
      expect(screen.getByText("Sold Out")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Join Waitlist" })).toBeInTheDocument();
    });

    it('tracks the page view exactly once with "room_listing"', () => {
      render(<RoomsPage />);
      expect(trackPageView).toHaveBeenCalledTimes(1);
      expect(trackPageView).toHaveBeenCalledWith("room_listing");
    });

    it("narrows the list when amenities are selected", () => {
      render(<RoomsPage />);
      fireEvent.click(screen.getByRole("button", { name: "Pet Friendly" }));
      expect(roomCardHeadings()).toEqual(["Deluxe Ocean Double", "Family Grand Suite"]);
      expect(screen.getByText("2 stays")).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Ocean View" }));
      expect(roomCardHeadings()).toEqual(["Deluxe Ocean Double"]);
      expect(screen.getByText("1 stay")).toBeInTheDocument();
    });

    it("shows the empty state when no room matches the amenities", () => {
      render(<RoomsPage />);
      fireEvent.click(screen.getByRole("button", { name: "Kitchen" }));
      fireEvent.click(screen.getByRole("button", { name: "Ocean View" }));
      expect(screen.getByText("No rooms match your filters.")).toBeInTheDocument();
      expect(screen.getByText("0 stays")).toBeInTheDocument();
      expect(screen.queryAllByRole("heading", { level: 3 })).toHaveLength(0);
    });
  });
});
