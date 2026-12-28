import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FilterBar } from "./FilterBar";
import { trackClick } from "@/lib/analytics";

vi.mock("@/lib/analytics", () => ({
  trackClick: vi.fn(),
  trackHover: vi.fn(),
  trackPageView: vi.fn(),
  trackEvent: vi.fn(),
}));

const SELECT_LABELS = ["Category", "Bed Type", "Price Range", "Guests"];

describe("FilterBar without showAmenities (V1 parity, flag off)", () => {
  beforeEach(() => {
    vi.mocked(trackClick).mockClear();
  });

  it("renders the four labelled selects and no amenity group", () => {
    render(<FilterBar onFilterChange={vi.fn()} />);
    for (const label of SELECT_LABELS) {
      expect(screen.getByRole("combobox", { name: label })).toBeInTheDocument();
    }
    expect(screen.getAllByRole("combobox")).toHaveLength(4);
    expect(screen.queryByRole("group", { name: "Refine by amenities" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("still fires filter_* events and emits filters on select changes", () => {
    const onFilterChange = vi.fn();
    render(<FilterBar onFilterChange={onFilterChange} />);

    fireEvent.change(screen.getByRole("combobox", { name: "Category" }), { target: { value: "suite" } });
    expect(trackClick).toHaveBeenLastCalledWith("room_listing", "filter_category", { value: "suite" });
    expect(onFilterChange).toHaveBeenLastCalledWith({ category: "suite" });

    fireEvent.change(screen.getByRole("combobox", { name: "Bed Type" }), { target: { value: "king" } });
    expect(trackClick).toHaveBeenLastCalledWith("room_listing", "filter_bed_type", { value: "king" });

    fireEvent.change(screen.getByRole("combobox", { name: "Price Range" }), { target: { value: "3500-4500" } });
    expect(trackClick).toHaveBeenLastCalledWith("room_listing", "filter_price", { value: "3500-4500" });

    fireEvent.change(screen.getByRole("combobox", { name: "Guests" }), { target: { value: "2" } });
    expect(trackClick).toHaveBeenLastCalledWith("room_listing", "filter_guests", { value: 2 });
    expect(onFilterChange).toHaveBeenLastCalledWith({
      category: "suite",
      bedType: "king",
      minPrice: 3500,
      maxPrice: 4500,
      guests: 2,
    });
  });
});

describe("FilterBar with showAmenities (V2, flag on)", () => {
  beforeEach(() => {
    vi.mocked(trackClick).mockClear();
  });

  it("renders the amenity group alongside the four selects", () => {
    render(<FilterBar onFilterChange={vi.fn()} showAmenities />);
    expect(screen.getByRole("group", { name: "Refine by amenities" })).toBeInTheDocument();
    expect(screen.getAllByRole("combobox")).toHaveLength(4);
  });

  it('emits amenities: ["pet-friendly"] when Pet Friendly is selected', () => {
    const onFilterChange = vi.fn();
    render(<FilterBar onFilterChange={onFilterChange} showAmenities />);
    fireEvent.click(screen.getByRole("button", { name: "Pet Friendly" }));
    expect(onFilterChange).toHaveBeenLastCalledWith({ amenities: ["pet-friendly"] });
    expect(trackClick).toHaveBeenLastCalledWith("room_listing", "amenity_filter", {
      amenity: "pet-friendly",
      selected: true,
      selected_count: 1,
    });
  });

  it("omits amenities once every chip is deselected", () => {
    const onFilterChange = vi.fn();
    render(<FilterBar onFilterChange={onFilterChange} showAmenities />);
    const petFriendly = screen.getByRole("button", { name: "Pet Friendly" });
    fireEvent.click(petFriendly);
    fireEvent.click(petFriendly);
    expect(onFilterChange).toHaveBeenLastCalledWith({});
  });

  it("combines amenities with select filters", () => {
    const onFilterChange = vi.fn();
    render(<FilterBar onFilterChange={onFilterChange} showAmenities />);
    fireEvent.change(screen.getByRole("combobox", { name: "Category" }), { target: { value: "suite" } });
    fireEvent.click(screen.getByRole("button", { name: "Pool" }));
    expect(onFilterChange).toHaveBeenLastCalledWith({ category: "suite", amenities: ["pool"] });

    fireEvent.change(screen.getByRole("combobox", { name: "Guests" }), { target: { value: "4" } });
    expect(trackClick).toHaveBeenLastCalledWith("room_listing", "filter_guests", { value: 4 });
    expect(onFilterChange).toHaveBeenLastCalledWith({ category: "suite", guests: 4, amenities: ["pool"] });
  });
});
