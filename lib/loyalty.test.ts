import { describe, it, expect } from "vitest";
import { calculateLoyaltyPoints, formatLoyaltyPoints, LOYALTY_POINTS_PER_UNIT_PRICE } from "./loyalty";

describe("calculateLoyaltyPoints", () => {
  it("earns 10 points per unit of nightly price", () => {
    expect(LOYALTY_POINTS_PER_UNIT_PRICE).toBe(10);
  });

  it("returns 30000 for a 3000 nightly price", () => {
    expect(calculateLoyaltyPoints(3000)).toBe(30000);
  });

  it("returns 42000 for a 4200 nightly price", () => {
    expect(calculateLoyaltyPoints(4200)).toBe(42000);
  });

  it("returns 0 for a zero price", () => {
    expect(calculateLoyaltyPoints(0)).toBe(0);
  });

  it("rounds a non-integer price to whole points", () => {
    expect(calculateLoyaltyPoints(3000.04)).toBe(30000);
    expect(calculateLoyaltyPoints(3000.06)).toBe(30001);
  });
});

describe("formatLoyaltyPoints", () => {
  it('formats 42000 as "Earn ~42,000 pts"', () => {
    expect(formatLoyaltyPoints(42000)).toBe("Earn ~42,000 pts");
  });

  it("uses en-IN digit grouping", () => {
    expect(formatLoyaltyPoints(150000)).toBe("Earn ~1,50,000 pts");
  });
});
