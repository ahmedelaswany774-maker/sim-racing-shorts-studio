import { describe, expect, it } from "vitest";
import { EARNINGS_RATE_PER_1000, PRODUCTION_STATUSES, SUPPORTED_PLATFORMS } from "./db";

describe("MODO.US campaign rules", () => {
  it("keeps the fixed payout rate at $0.15 per 1,000 views", () => {
    expect(EARNINGS_RATE_PER_1000).toBe(0.15);
    expect((12500 / 1000) * EARNINGS_RATE_PER_1000).toBeCloseTo(1.875);
  });

  it("supports only the three campaign platforms", () => {
    expect(SUPPORTED_PLATFORMS).toEqual(["YouTube", "Instagram", "X"]);
  });

  it("keeps the Arabic production status vocabulary", () => {
    expect(PRODUCTION_STATUSES).toEqual(["فكرة", "قيد الإنتاج", "منشور"]);
  });
});
