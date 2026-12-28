import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AmenityFilter } from "./AmenityFilter";
import { trackClick } from "@/lib/analytics";

vi.mock("@/lib/analytics", () => ({
  trackClick: vi.fn(),
  trackHover: vi.fn(),
  trackPageView: vi.fn(),
  trackEvent: vi.fn(),
}));

const CHIP_LABELS = [
  "WiFi",
  "Pool",
  "Spa",
  "Gym",
  "Ocean View",
  "Balcony",
  "Pet Friendly",
  "Restaurant",
  "Room Service",
  "Kitchen",
];

describe("AmenityFilter", () => {
  beforeEach(() => {
    vi.mocked(trackClick).mockClear();
  });

  it('renders the "Refine by amenities" group with 10 toggle buttons in order', () => {
    render(<AmenityFilter onChange={vi.fn()} />);
    const group = screen.getByRole("group", { name: "Refine by amenities" });
    const buttons = within(group).getAllByRole("button");
    expect(buttons.map((b) => b.textContent)).toEqual(CHIP_LABELS);
    for (const button of buttons) {
      expect(button).toHaveAttribute("aria-pressed", "false");
    }
  });

  it("selects WiFi on click and emits the selection", () => {
    const onChange = vi.fn();
    render(<AmenityFilter onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "WiFi" }));
    expect(screen.getByRole("button", { name: "WiFi" })).toHaveAttribute("aria-pressed", "true");
    expect(onChange).toHaveBeenLastCalledWith(["wifi"]);
    expect(trackClick).toHaveBeenLastCalledWith("room_listing", "amenity_filter", {
      amenity: "wifi",
      selected: true,
      selected_count: 1,
    });
  });

  it("deselects on a second click", () => {
    const onChange = vi.fn();
    render(<AmenityFilter onChange={onChange} />);
    const wifi = screen.getByRole("button", { name: "WiFi" });
    fireEvent.click(wifi);
    fireEvent.click(wifi);
    expect(wifi).toHaveAttribute("aria-pressed", "false");
    expect(onChange).toHaveBeenLastCalledWith([]);
    expect(trackClick).toHaveBeenLastCalledWith("room_listing", "amenity_filter", {
      amenity: "wifi",
      selected: false,
      selected_count: 0,
    });
  });

  it("accumulates multiple selections", () => {
    const onChange = vi.fn();
    render(<AmenityFilter onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "WiFi" }));
    fireEvent.click(screen.getByRole("button", { name: "Pool" }));
    expect(screen.getByRole("button", { name: "WiFi" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Pool" })).toHaveAttribute("aria-pressed", "true");
    expect(onChange).toHaveBeenLastCalledWith(["wifi", "pool"]);
    expect(trackClick).toHaveBeenLastCalledWith("room_listing", "amenity_filter", {
      amenity: "pool",
      selected: true,
      selected_count: 2,
    });
  });

  it("fires one amenity_filter event per toggle", () => {
    render(<AmenityFilter onChange={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Spa" }));
    fireEvent.click(screen.getByRole("button", { name: "Gym" }));
    fireEvent.click(screen.getByRole("button", { name: "Spa" }));
    expect(trackClick).toHaveBeenCalledTimes(3);
    for (const call of vi.mocked(trackClick).mock.calls) {
      expect(call[0]).toBe("room_listing");
      expect(call[1]).toBe("amenity_filter");
    }
  });
});
