export const LOYALTY_POINTS_PER_UNIT_PRICE = 10;

export function calculateLoyaltyPoints(pricePerNight: number): number {
  return Math.round(pricePerNight * LOYALTY_POINTS_PER_UNIT_PRICE);
}

export function formatLoyaltyPoints(points: number): string {
  return `Earn ~${new Intl.NumberFormat("en-IN").format(points)} pts`;
}
