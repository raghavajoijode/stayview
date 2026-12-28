import { test, expect, type Page } from "@playwright/test";

function roomCardHeadings(page: Page) {
  return page.getByRole("main").getByRole("heading", { level: 3 });
}

test.describe("Room Listing Page V2 (room-listing-v2 on)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/rooms");
  });

  test("serves the V2 listing (fails loudly if the flag is off)", async ({ page }) => {
    await expect(page.getByRole("group", { name: "Refine by amenities" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: "Our Rooms & Suites" })).toBeVisible();
    await expect(page.getByText("8 stays")).toBeVisible();
  });

  test("Harbor View King card shows the loyalty badge and price", async ({ page }) => {
    const card = page.getByRole("link", { name: /Harbor View King/ });
    await expect(card).toBeVisible();
    await expect(card.getByText("Earn ~42,000 pts")).toBeVisible();
    await expect(card.getByText("₹4,200")).toBeVisible();
  });

  test("amenity chips narrow the list with AND semantics", async ({ page }) => {
    await page.getByRole("button", { name: "Pet Friendly" }).click();
    await expect(page.getByRole("button", { name: "Pet Friendly" })).toHaveAttribute("aria-pressed", "true");
    await expect(roomCardHeadings(page)).toHaveText(["Deluxe Ocean Double", "Family Grand Suite"]);

    await page.getByRole("button", { name: "Ocean View" }).click();
    await expect(roomCardHeadings(page)).toHaveText(["Deluxe Ocean Double"]);
  });

  test("sold-out room stays visible with a working waitlist CTA", async ({ page }) => {
    const soldOutCard = page
      .getByRole("article")
      .filter({ has: page.getByRole("heading", { name: "Deluxe Ocean Double" }) });
    await expect(soldOutCard).toBeVisible();
    await expect(soldOutCard.getByText("Sold Out")).toBeVisible();
    await expect(page.locator('a[href="/rooms/deluxe-ocean-double"]')).toHaveCount(0);

    await soldOutCard.getByRole("button", { name: "Join Waitlist" }).click();
    await expect(soldOutCard.getByText("You're on the waitlist")).toBeVisible();
    await expect(soldOutCard.getByRole("button", { name: "Join Waitlist" })).toHaveCount(0);
  });

  test("an available card navigates to its detail page", async ({ page }) => {
    await page.getByRole("link", { name: /Harbor View King/ }).click();
    await page.waitForURL("**/rooms/harbor-view-king");
    await expect(page.getByRole("heading", { level: 1, name: "Harbor View King" })).toBeVisible();
  });

  test("card hero renders at 16:9", async ({ page }) => {
    const card = page.getByRole("link", { name: /Harbor View King/ });
    // The hero box is the overlay's parent; source has no test id to target it directly.
    const hero = card.getByRole("heading", { name: "Harbor View King" }).locator("xpath=../..");
    const box = await hero.boundingBox();
    expect(box).not.toBeNull();
    if (box === null) return;
    expect(box.width).toBeGreaterThan(0);
    expect(box.width / box.height).toBeCloseTo(16 / 9, 2);
  });
});
