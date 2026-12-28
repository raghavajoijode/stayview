# Plan: STAY-4 — Redesign Room Listing Page (/rooms)

## Sources
- Config read: `docs/workshop-config.json` (jiraIssueKey "STAY-4", featureFlagKey "room-listing-v2", figmaDesignUrl "https://www.figma.com/design/HCzgRtUCdKvOVooUu3PZNI/StayView-%E2%80%93-Workshop?node-id=111-2&t=KC9uhV7xKbS9ZXH5-0", figmaFrameName "Room Listing Page V2")
- Intake: run by this skill. No completed `stayview-story-intake` reply quoting "STAY-4" was present in the conversation, so intake was applied inline before planning.
- Story path: MCP (Atlassian: `getAccessibleAtlassianResources`, `getJiraIssue` with `view: "evidence"`). The issue has 0 comments, so `listJiraIssueComments` was not needed.
- Design path: MCP (Figma: `create_session`, `figma-design-to-code` skill resource, `get_design_context` on fileKey `HCzgRtUCdKvOVooUu3PZNI`, nodeId `111:2`, screenshot included). Returned frame name "Room Listing Page V2" matches `figmaFrameName`.
- MCP tools not used / files missing: `listJiraIssueComments`, `get_screenshot` (the screenshot came with `get_design_context`). No-MCP files in `docs/jira_figma_artifacts/` were not used. No required repo file is missing.

## Scope
Ship a V2 of `/rooms` behind the `room-listing-v2` flag: a new `RoomCardV2` (16:9 hero, gradient overlay with name and price, amenity icon row, loyalty badge, muted sold-out card with waitlist CTA), an amenity multi-select on `FilterBar`, and three new analytics events. With the flag off, V1 behaves exactly as today. Out of scope (per Jira): room detail redesign, backend API changes, custom mobile-only layouts. Also out of scope because no AC covers them: the redesigned global header, the help panel, the eyebrow and tagline copy, and restyling the existing four filter selects.

## Acceptance criteria
1. AC-1: New room cards: 16:9 hero images, gradient overlay, name + starting price on image
2. AC-2: Amenity icon row (max 5 icons) instead of text badges
3. AC-3: Amenities multi-select on FilterBar
4. AC-4: Loyalty badge "Earn ~{points} pts" where points = pricePerNight × 10
5. AC-5: Sold-out: muted card + waitlist CTA (not hidden)
6. AC-6: Behind `room-listing-v2` feature flag
7. AC-7: Analytics: keep existing + `room_listing_amenity_filter_click`, `room_listing_loyalty_badge_hover`, `room_listing_waitlist_click`
8. AC-8: E2E green for V1; new E2E for V2 behind flag
9. AC-9: Unit tests: RoomCardV2, amenity filter, loyalty math, flag toggle
10. AC-10: No CWV regression (LCP < 2.5s, CLS < 0.1, INP < 200ms)

Jira technical notes (binding): add `room-listing-v2` to `lib/feature-flags.ts`; new `components/RoomCardV2.tsx`, do not rewrite `RoomCard.tsx`; reuse `StarRating`, `PriceTag`; extend `filterRooms()` in `lib/rooms.ts`; analytics `{page}_{element}_{action}`.

## Design deltas (Figma "Room Listing Page V2" vs `components/RoomCard.tsx`)
| Element | Figma | RoomCard today | V2 decision | AC |
|---|---|---|---|---|
| Hero box | 384×216 (exactly 16:9), rounded-14 card, 1px `#e5eaf0` border | `aspect-[16/10]` grey placeholder with SVG icon | `aspect-video` box with reserved size and a tinted placeholder background behind `next/image` | AC-1, AC-10 |
| Overlay | Solid dark band `#17343c`, 62px, at bottom of hero | none | Bottom gradient (transparent → dark) per the story; Figma's solid band is the gradient's end color | AC-1 |
| Name + price | White name (20px semibold) left, white "₹3,000/night" (16px bold) right, on the band | Name below image; `PriceTag` in footer | Name (`h3`) and `PriceTag` inside the overlay. `PriceTag` is unchanged; white text comes from a parent arbitrary variant on its `className` (e.g. `[&_span]:text-white`), which outranks the inner `text-neutral-*` classes | AC-1 |
| Category badge | White pill top-left, uppercase 10px | White/90 pill top-left, capitalized | White pill, uppercase | AC-1 (layout) |
| Loyalty badge | Gold `#d69b2d` pill top-right, "✦ Earn ~2,890 pts" | none | Gold pill top-right, text "Earn ~{points} pts" from `pricePerNight × 10` with `en-IN` grouping; hidden on sold-out cards (as in Figma) | AC-4 |
| Rating | ★★★★★ gold, "4.8", "(234 reviews)" below hero | `StarRating` with "(234)" in footer | `StarRating` (no `reviewCount`) + numeric rating + "(N reviews)" text, below hero | AC-1 (layout) |
| Amenities | 5 icon tiles 34×30, `#f8fafc`, radius 8 | Up to 4 text chips + "+N more" | First 5 amenities as icon tiles with accessible names; no text chips | AC-2 |
| Meta row | "420 sq ft · King bed · 2 guests" after divider | "450 sq ft · king bed · Up to 2 guests" | "{sqft} sq ft", "{Bed} bed", "{n} guests" | — (layout) |
| Description | none | `shortDescription` (2 lines) | Dropped in V2 | — (design only) |
| Footer link | "View room details →" teal | Whole card is a link | Available: whole card stays a `Link` to `/rooms/{slug}` with "View room details →" text | AC-7 (room_card click kept) |
| Sold out | Card `opacity-60`, hero veiled `#f1f4f5`, "Sold Out" + "Join Waitlist" outlined button, footer "Get notified when available" | Red "Sold Out" badge, card still a link | Card rendered as `<article>` (not a link, so no button inside a link), muted content, "Sold Out" on the veil, "Join Waitlist" `<button>` kept at full contrast, footer copy as text | AC-5 |
| Amenity chips | "Refine by amenities" + 10 pill chips; selected = `#eaf5f8` bg / `#8bc3d1` border / teal text | none | `AmenityFilter` toggle-button group under the selects, rendered only in V2 | AC-3 |
| Section heading / count | "Rooms that feel like yours", "12 stays" | "Showing X of Y rooms" footer | V2 shows heading + "{n} stays" above the grid | — (design only) |
| Colors | Teal `#176b87` accent, `#172b3a` text, `#718096` muted | `brand-*` (amber) + `neutral-*` | Use existing `brand-*` / `neutral-*` tokens; no teal token exists (see open questions) | — |

## Feature flag
- Key: `room-listing-v2`, registered in `lib/feature-flags.ts` with `enabled: false` (default off), description "Room listing page V2 redesign (STAY-4)".
- Branching: only via `isFeatureEnabled("room-listing-v2")`. No component or page reads `process.env`, and no second flag helper is added.
- Env override: `process.env.NEXT_PUBLIC_FF_ROOM_LISTING_V2`, referenced by its literal name in `lib/feature-flags.ts`, because Next inlines `NEXT_PUBLIC_` vars into the client bundle only where they are referenced directly. The current dynamic `process.env[envKey]` resolves to `undefined` in the browser. `app/rooms/page.tsx` is a client component, so without the literal the override never reaches the client, and the server render (flag on) and client render (flag off) would also mismatch on hydration.
- The literal must be read at call time inside `isFeatureEnabled` (for example a per-key getter map `{ "room-listing-v2": () => process.env.NEXT_PUBLIC_FF_ROOM_LISTING_V2 }`), not captured in a module-level constant, so tests that set the env var after import still work. It must appear verbatim, not built from the dynamic key or hidden behind the `typeof process` guard, so the compiler can replace it. The existing dynamic lookup stays as the fallback for other flags so current tests keep passing.
- Precedence: env "true"/"false" > static default. Any other value (unset, "", "1", "yes") falls back to the static default (`false`).

## V1 when the flag is off
`/rooms` renders exactly as today: `h1` "Our Rooms & Suites", the same subtitle copy with the room count, `FilterBar` with only the four selects (`#category-filter`, `#bed-filter`, `#price-filter`, `#guests-filter`) and no amenity group, the `RoomCard` grid, the same "No rooms match your filters." empty state with "Clear Filters", the "Showing X of Y rooms" footer, and exactly one `trackPageView("room_listing")`. `components/RoomCard.tsx` and `e2e/rooms.spec.ts` are untouched. Proof: `npm run test:e2e` with no env var set (runs `e2e/rooms.spec.ts`), plus the flag-off cases in `app/rooms/page.test.tsx` and `components/FilterBar.test.tsx`.

V2 deliberately keeps the same `h1`, select IDs, empty-state copy, and detail links for available rooms, so `e2e/rooms.spec.ts` is also expected to pass with the flag on. That is a bonus check, not a requirement.

## Files
### Add
| File | Purpose | AC | Owner |
|---|---|---|---|
| `components/RoomCardV2.tsx` | `'use client'` V2 card: 16:9 hero with `next/image` (`fill`, `sizes`, `priority` prop for the first row), gradient overlay with `h3` name + `PriceTag`, category badge, loyalty badge with hover tracking, rating row (reuses `StarRating`), amenity icon row (max 5), meta row. Available → `Link` + `room_card` click. Sold out → muted `<article>` + "Join Waitlist" button + `waitlist` click + local "On the waitlist" confirmation (`aria-live="polite"`) | AC-1, AC-2, AC-4, AC-5, AC-7 | implementer |
| `components/AmenityFilter.tsx` | `'use client'` chip group: `role="group"` labelled "Refine by amenities", one `<button aria-pressed>` per filterable amenity, emits the selected `Amenity[]`, fires `amenity_filter` click | AC-3, AC-7 | implementer |
| `lib/loyalty.ts` | `calculateLoyaltyPoints(pricePerNight: number): number` (= `Math.round(pricePerNight * 10)`, 10 as a named constant) and `formatLoyaltyPoints(points: number): string` → "Earn ~30,000 pts" (`en-IN` grouping) | AC-4 | implementer |
| `lib/amenities.ts` | Shared `AMENITY_META` (`satisfies Record<Amenity, { label: string; icon: string }>`) and `FILTERABLE_AMENITIES` in Figma order: wifi, pool, spa, gym, ocean-view, balcony, pet-friendly, restaurant, room-service, kitchen. Used by V2 only; `RoomCard.tsx` keeps its own labels | AC-2, AC-3 | implementer |
| `playwright.v2.config.ts` | Flag-on E2E config: `testMatch: "rooms-v2.spec.ts"`, `baseURL` `http://localhost:3001`, `webServer` `npm run build && npm run start -- -p 3001` with `env: { NEXT_PUBLIC_FF_ROOM_LISTING_V2: "true" }`, `reuseExistingServer: false`, `timeout: 180_000` | AC-8 | tester |
| Test files listed under "Tests the tester will add" | Unit, component, and V2 E2E coverage | AC-8, AC-9 | tester |

### Change
| File | Change | AC | Owner |
|---|---|---|---|
| `lib/feature-flags.ts` | Register `room-listing-v2` with `enabled: false`; add the call-time literal read of `process.env.NEXT_PUBLIC_FF_ROOM_LISTING_V2` with "true"/"false" precedence; keep the dynamic fallback for other flags | AC-6 | implementer |
| `app/rooms/page.tsx` | `const isV2 = isFeatureEnabled("room-listing-v2")`. V2 branch renders `FilterBar showAmenities`, section heading + "{n} stays", and a `RoomCardV2` grid (first 3 cards `priority`). The flag-off branch is the current JSX unchanged. One `trackPageView("room_listing")` effect shared by both branches. Sold-out rooms stay in the list | AC-1, AC-3, AC-5, AC-6, AC-7 | implementer |
| `components/FilterBar.tsx` | Add optional `showAmenities?: boolean` (default `false`) and `amenities` state. When true, render `AmenityFilter` below the selects and include `amenities` in `RoomFilters` only when non-empty. Existing selects, IDs, labels, and `filter_*` events unchanged | AC-3, AC-6 | implementer |
| `lib/analytics.ts` | Add typed `trackHover(pageName: string, element: string, properties?): void` → `${pageName}_${element}_hover`. No hover helper exists today | AC-7 | implementer |
| `playwright.config.ts` | Add `testIgnore: "**/rooms-v2.spec.ts"` so the default flag-off run (`npm run test:e2e`) covers V1 only. Nothing else changes | AC-8 | tester |
| `package.json` | Add script `"test:e2e:v2": "playwright test -c playwright.v2.config.ts"` | AC-8 | tester |
| `lib/feature-flags.test.ts` | Add `room-listing-v2` cases (see Tests) | AC-6, AC-9 | tester |
| `lib/rooms.test.ts` | Add amenity multi-select cases (see Tests) | AC-3, AC-9 | tester |

### Must not change
| File | Reason |
|---|---|
| `docs/workshop-config.json` | Instructor-owned; read only |
| `components/RoomCard.tsx` | V1 card; Jira says do not rewrite |
| `e2e/rooms.spec.ts` | V1 E2E must stay green as-is (AC-8) |
| `components/StarRating.tsx`, `components/PriceTag.tsx` | Jira says reuse; V2 styling is applied from the parent |
| `lib/rooms.ts` | `filterRooms()` already applies `amenities` with AND semantics (`every`) and ignores an empty array, which covers the story's "extend `filterRooms()`" need. Changing it risks V1 filters. Revisit only if the AND/OR question below is answered "OR" |
| `types/index.ts` | `Amenity` and `RoomFilters.amenities` already exist; no new shared types required |
| `tailwind.config.ts`, `next.config.ts`, `vitest.config.ts` | No change needed; avoids V1 side effects |
| `components/Header.tsx`, `components/Footer.tsx`, `app/rooms/[slug]/*` | Out of scope (header redesign and room detail are not in the ACs) |

## Analytics
All calls go through `@/lib/analytics` from `'use client'` components. The page name is `room_listing` in both versions.

| Event name | Helper call | Trigger | Component | Flag state | AC |
|---|---|---|---|---|---|
| `room_listing_page_view` | `trackPageView("room_listing")` | Page mount, exactly once | `app/rooms/page.tsx` | off and on (same call, not duplicated) | AC-7 |
| `room_listing_room_card_click` | `trackClick("room_listing", "room_card", { room_id, room_name, room_category, price })` | Click on an available card | `RoomCard` (off), `RoomCardV2` (on) | off and on | AC-7 |
| `room_listing_filter_category_click` | `trackClick("room_listing", "filter_category", { value })` | Category select change | `FilterBar` | off and on | AC-7 |
| `room_listing_filter_bed_type_click` | `trackClick("room_listing", "filter_bed_type", { value })` | Bed type change | `FilterBar` | off and on | AC-7 |
| `room_listing_filter_price_click` | `trackClick("room_listing", "filter_price", { value })` | Price change | `FilterBar` | off and on | AC-7 |
| `room_listing_filter_guests_click` | `trackClick("room_listing", "filter_guests", { value })` | Guests change | `FilterBar` | off and on | AC-7 |
| `room_listing_amenity_filter_click` | `trackClick("room_listing", "amenity_filter", { amenity, selected, selected_count })` | Amenity chip toggle | `AmenityFilter` | on only | AC-3, AC-7 |
| `room_listing_loyalty_badge_hover` | `trackHover("room_listing", "loyalty_badge", { room_id, points })` (new helper) | `onMouseEnter` on the loyalty badge, at most once per card per mount | `RoomCardV2` | on only | AC-4, AC-7 |
| `room_listing_waitlist_click` | `trackClick("room_listing", "waitlist", { room_id, room_name })` | "Join Waitlist" button click | `RoomCardV2` | on only | AC-5, AC-7 |

## Tests the tester will add
| Test file | Cases | Flag state | AC |
|---|---|---|---|
| `lib/feature-flags.test.ts` (extend) | `room-listing-v2` is registered with `enabled: false` (`getFlag`); `isFeatureEnabled` returns `false` with no env var (default off); `NEXT_PUBLIC_FF_ROOM_LISTING_V2="true"` → `true`; `="false"` → `false`; `="yes"` → falls back to `false`; env cleaned up after each case. Existing cases untouched | off, on | AC-6, AC-9 |
| `lib/loyalty.test.ts` (new) | `calculateLoyaltyPoints(3000)` → 30000; `(4200)` → 42000; `(0)` → 0; a non-integer price rounds; `formatLoyaltyPoints(42000)` → "Earn ~42,000 pts" | n/a | AC-4, AC-9 |
| `lib/amenities.test.ts` (new) | Every `Amenity` has a non-empty label and icon; `FILTERABLE_AMENITIES` matches the Figma chip order | n/a | AC-2, AC-3 |
| `lib/analytics.test.ts` (new) | `trackHover("room_listing", "loyalty_badge")` sends `room_listing_loyalty_badge_hover` (fake timers + `navigator.sendBeacon` spy); `trackClick` still builds `_click` names | n/a | AC-7 |
| `lib/rooms.test.ts` (extend) | Multiple amenities require all (AND); `amenities: []` returns all rooms; amenities combined with category narrow further; an impossible combination returns `[]` | n/a | AC-3, AC-9 |
| `components/RoomCardV2.test.tsx` (new) | Available room: `heading` with the room name and price text ("₹4,200") visible; loyalty text "Earn ~42,000 pts"; link to `/rooms/{slug}`; at most 5 amenity icons by `getAllByRole("img", { name })` for an 8-amenity room; no text amenity chips; card click → `trackClick("room_listing","room_card",…)`; hovering the badge → `trackHover("room_listing","loyalty_badge",…)` once. Sold-out room: "Sold Out" visible, card still rendered, no detail link, no loyalty badge, "Join Waitlist" button → `trackClick("room_listing","waitlist",…)` and the confirmation text appears. `@/lib/analytics` mocked with `vi.mock` | V2 component | AC-1, AC-2, AC-4, AC-5, AC-7, AC-9 |
| `components/AmenityFilter.test.tsx` (new) | Renders the group "Refine by amenities" with 10 toggle buttons; clicking "WiFi" sets `aria-pressed="true"` and calls `onChange(["wifi"])`; clicking again deselects; multi-select accumulates; each toggle fires `trackClick("room_listing","amenity_filter",{ amenity, selected, … })` | V2 component | AC-3, AC-7, AC-9 |
| `components/FilterBar.test.tsx` (new) | `showAmenities` omitted: four labelled selects, no "Refine by amenities" group (V1 parity). `showAmenities`: group rendered; selecting "Pet Friendly" calls `onFilterChange` with `amenities: ["pet-friendly"]`; deselecting all omits `amenities`. Existing select changes still fire `filter_*` events | off, on (via prop) | AC-3, AC-6, AC-9 |
| `app/rooms/page.test.tsx` (new) | `vi.mock("@/lib/feature-flags")`. Flag off (explicit test): V1 card content (e.g. "Up to 2 guests", short description) shown, no amenity group, no loyalty badge, `trackPageView` called once with "room_listing". Flag on (explicit test): amenity group, "Earn ~42,000 pts", sold-out "Deluxe Ocean Double" visible with "Join Waitlist", "{n} stays" count, `trackPageView` called once with "room_listing". Flag on + amenity filter narrows the list; no match shows "No rooms match your filters." | off, on | AC-5, AC-6, AC-7, AC-9 |
| `e2e/rooms-v2.spec.ts` (new) | First test asserts the V2 marker ("Refine by amenities") so a flag-off server fails loudly. Heading "Our Rooms & Suites"; the Harbor View King card shows "Earn ~42,000 pts" and "₹4,200"; toggling "Pet Friendly" leaves only Deluxe Ocean Double and Family Grand Suite; adding "Ocean View" leaves only Deluxe Ocean Double; Deluxe Ocean Double shows "Sold Out" and "Join Waitlist", and clicking shows the confirmation; an available card navigates to `/rooms/{slug}`; the hero's rendered bounding box is 16:9 | on | AC-1, AC-3, AC-4, AC-5, AC-8 |

- How the V2 E2E spec runs with the flag on: `npm run test:e2e:v2`. Playwright's default `webServer` runs `npm run dev` on port 3000 and reuses an already-running server locally, so the same server can't serve both flag states. `playwright.v2.config.ts` instead builds and starts its own server on port 3001 with `NEXT_PUBLIC_FF_ROOM_LISTING_V2=true` set at build time, which is when Next inlines it. Stop any running dev server before the V2 run, because `next build` and `next dev` share `.next/`.
- V1 E2E: `npm run test:e2e` with no env var. It ignores `rooms-v2.spec.ts`, so the V2 spec needs no `.skip` guard (`testing-standards.mdc` forbids `.skip`). The comment in `e2e/rooms.spec.ts` suggesting `NEXT_PUBLIC_FF_ROOM_LISTING_V2=true npm run test:e2e` is outdated but stays as-is, since the file is protected.
- Unit tests: `npm test`.

## Core Web Vitals
The thresholds in `docs/cwv-baseline.json` and the Jira AC-10 limits match, so there is no conflict. Baseline: `/rooms`, Moto G Power (lab), 4G, measured 2026-10-28. Gate: every metric stays under its threshold with the flag on and off. Any increase over the baseline value in LCP, CLS, or INP is recorded and investigated before merge, as the baseline notes require.

| Metric | Threshold | Baseline | Measurement | Risk and mitigation |
|---|---|---|---|---|
| LCP | < 2.5 s | 1.8 s | Lighthouse on `/rooms` against a production build (`npm run build && npm run start`), flag off and flag on (`NEXT_PUBLIC_FF_ROOM_LISTING_V2=true` at build time), Moto G Power / 4G profile, median of 3 runs | The larger 16:9 hero likely becomes the LCP element. Mitigation: `next/image` with explicit `sizes` (`(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw`) and `priority` on the first 3 cards only; no client-only fetch before first paint |
| CLS | < 0.1 | 0.04 | Same Lighthouse runs, plus a DevTools performance trace during filter toggles | Hero reserved with `aspect-video` so images can't shift layout; loyalty and category badges absolutely positioned; the chip row wraps without pushing cards when toggled; the waitlist confirmation replaces the button in place |
| INP | < 200 ms | 120 ms | Lighthouse lab reports TBT, not INP, so also record a DevTools performance trace of an amenity chip click, a select change, and a "Join Waitlist" click (flag on vs off) and compare interaction latency; field INP once deployed | Filtering stays synchronous over 8 rooms; an amenity toggle is a single state update; the hover handler calls `trackHover` once per card (ref guard) and does no layout work; analytics already batches with `sendBeacon` |
| FCP / TTFB (watch) | 1.8 s / 0.8 s | 1.2 s / 0.4 s | Same runs | No new dependencies or fonts; V2 components ship in the same client bundle |

## Subagent owners
| Owner | Owns | Inputs | Done when |
|---|---|---|---|
| implementer (`.cursor/agents/stayview-implementer.md`) | `lib/feature-flags.ts`, `lib/analytics.ts`, `lib/loyalty.ts`, `lib/amenities.ts`, `components/RoomCardV2.tsx`, `components/AmenityFilter.tsx`, `components/FilterBar.tsx`, `app/rooms/page.tsx`. Writes no tests | This plan, `docs/workshop-config.json`, the Figma frame via MCP, rules in `.cursor/rules/` | Flag registered off by default with the literal env read; V2 renders per the design deltas; V1 unchanged with the flag off; all analytics wired through typed helpers; `npx tsc --noEmit` and `npm run lint` clean; protected files untouched; hands the tester the env var name and the flag-on command |
| tester (no agent file yet) | All test files in the table above, `e2e/rooms-v2.spec.ts`, `playwright.v2.config.ts`, the `testIgnore` line in `playwright.config.ts`, and the `test:e2e:v2` script in `package.json`. Never touches application source or `e2e/rooms.spec.ts`; never weakens an assertion | This plan, the implementer's handoff, `testing-standards.mdc` | `npm test` green; `npm run test:e2e` green with no env var; `npm run test:e2e:v2` green; every `isFeatureEnabled` branch has explicit flag-on and flag-off tests |
| reviewer (read-only, no agent file yet) | Nothing; read-only | This plan, the diff, test and Lighthouse output, `docs/cwv-baseline.json` | Confirms: flag-off parity with V1; literal `process.env.NEXT_PUBLIC_FF_ROOM_LISTING_V2` in `lib/feature-flags.ts` and no `process.env` reads elsewhere; event names match the analytics table and there is exactly one `trackPageView`; flag-on and flag-off coverage; protected files unchanged (`git diff --stat`); the sold-out card looks muted on screen (unit tests can't check classes); LCP, CLS, and INP within thresholds with no unexplained regression against the baseline |

Handoff: implementer → tester → reviewer

## Open questions and risks
- **Loyalty math vs design:** Figma shows "₹3,000/night" with "Earn ~2,890 pts" and "₹6,000/night" with "~4,290 pts", which doesn't match AC-4 (points = pricePerNight × 10 → 30,000 and 60,000). The plan follows Jira. Confirm with design that the Figma values are placeholders.
- **Gradient vs solid band:** AC-1 says gradient overlay; Figma draws a solid `#17343c` band. The plan uses a gradient ending in that color.
- **No room images:** `lib/rooms.ts` points to `/images/rooms/*.jpg`, but there is no `public/` directory, so every hero would 404. The Figma heroes are illustrations. The plan reserves the 16:9 box with a tinted placeholder and keeps the placeholder if `next/image` fails to load. Real assets are needed to validate LCP meaningfully; adding them is outside this plan's file list.
- **`filterRooms()` not extended:** Jira's technical note says to extend `filterRooms()`, but it already supports AND amenity filtering, so the plan leaves `lib/rooms.ts` unchanged and covers it with tests. If product wants OR semantics, `lib/rooms.ts` moves to the Change list.
- **Color tokens:** The design's teal accent (`#176b87`, selected chip `#eaf5f8`/`#8bc3d1`) has no `brand-*` equivalent (brand is amber). The plan uses existing `brand-*`/`neutral-*` tokens and keeps `tailwind.config.ts` unchanged. If design requires teal, add an `accent` color scale in a follow-up.
- **Amenity icon set:** Figma uses placeholder glyphs (⌁ ◉ ✧ ◇ ♨), the same on every card, for only 5 amenities. The plan maps all 14 amenities in `lib/amenities.ts` with no new icon dependency; confirm the final icon set. Whether to show "+N more" beyond 5 isn't specified; the plan shows only the first 5.
- **Waitlist behavior:** With no backend (out of scope), "Join Waitlist" only tracks the click and shows a local confirmation. The Figma footer "Get notified when available" is rendered as text, not a second CTA. Confirm.
- **Sold-out contrast:** Figma applies `opacity-60` to the whole card, which would drop the CTA below WCAG contrast. The plan mutes the content but keeps the button at full contrast.
- **Keyboard parity for the hover event:** AC-7's hover event is pointer-only, and the badge is not interactive. Confirm whether a focus-triggered event is wanted.
- **Overlap with the `loyalty-points-display` flag:** The existing, enabled flag `loyalty-points-display` describes the same feature. The plan gates the V2 badge only on `room-listing-v2` per AC-6; confirm the old flag should not also gate it.
- **Design elements without ACs:** The redesigned header nav, the "STAY A LITTLE LONGER" eyebrow, the right-aligned tagline, the help panel, and the boxed filter-select styling are in the frame but not in any AC, so they are excluded.
- **E2E infrastructure touches config:** The V2 E2E approach adds `playwright.v2.config.ts`, one `testIgnore` line in `playwright.config.ts`, and one `package.json` script. The alternative, a `test.skip` guard inside the spec, conflicts with `testing-standards.mdc`. The V2 run uses a production build, so it is slower than the dev-server run.
- **Tester and reviewer subagents:** Only `stayview-implementer` exists in `.cursor/agents/`. The tester and reviewer roles have no agent files yet.
- **Config working-tree change:** `docs/workshop-config.json` has an uncommitted local change to `figmaDesignUrl` (fileKey `QEND7IKaT9pOi9xg4oqPcv`, node `0-1` → `HCzgRtUCdKvOVooUu3PZNI`, node `111-2`). The plan uses the value as read, and the frame name matches; confirm it's the instructor-provided URL.
