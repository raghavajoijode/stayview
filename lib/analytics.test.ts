import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { trackClick, trackHover } from "./analytics";

interface SentEvent {
  name: string;
  properties?: Record<string, unknown>;
}

function isSentEvent(value: unknown): value is SentEvent {
  return typeof value === "object" && value !== null && "name" in value && typeof value.name === "string";
}

function sentEvents(beacon: ReturnType<typeof vi.fn>): SentEvent[] {
  return beacon.mock.calls.flatMap((call: unknown[]) => {
    const parsed: unknown = JSON.parse(String(call[1]));
    return Array.isArray(parsed) ? parsed.filter(isSentEvent) : [];
  });
}

describe("analytics helpers", () => {
  const sendBeacon = vi.fn(() => true);

  beforeEach(() => {
    vi.useFakeTimers();
    sendBeacon.mockClear();
    Object.defineProperty(navigator, "sendBeacon", { value: sendBeacon, configurable: true, writable: true });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("trackHover sends room_listing_loyalty_badge_hover", () => {
    trackHover("room_listing", "loyalty_badge", { room_id: "rm-001", points: 42000 });
    expect(sendBeacon).not.toHaveBeenCalled();

    vi.advanceTimersByTime(2000);

    expect(sendBeacon).toHaveBeenCalledTimes(1);
    expect(sendBeacon).toHaveBeenCalledWith("/api/analytics", expect.any(String));
    expect(sentEvents(sendBeacon)).toEqual([
      expect.objectContaining({
        name: "room_listing_loyalty_badge_hover",
        properties: { room_id: "rm-001", points: 42000 },
      }),
    ]);
  });

  it("trackClick still builds _click event names", () => {
    trackClick("room_listing", "waitlist", { room_id: "rm-006" });
    vi.advanceTimersByTime(2000);

    expect(sentEvents(sendBeacon).map((e) => e.name)).toEqual(["room_listing_waitlist_click"]);
  });
});
