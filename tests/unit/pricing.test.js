import { describe, expect, it } from "vitest";
import { estimateCosts, RESERVE_SECONDS } from "../../src/lib/pricing.js";
import { TYPES } from "../../src/lib/constants.js";

describe("estimateCosts", () => {
  it("geeft voorbeeldkosten voor 10, 30 en 60 minuten", () => {
    expect(estimateCosts(TYPES.puck)).toEqual([
      { minutes: 10, cost: 2.5 },
      { minutes: 30, cost: 5.5 },
      { minutes: 60, cost: 10 },
    ]);
  });
  it("neemt eigen minuten over", () => {
    expect(estimateCosts(TYPES.meerijder, [5])).toEqual([{ minutes: 5, cost: 1 }]);
  });
});

describe("RESERVE_SECONDS", () => {
  it("is 10 minuten", () => expect(RESERVE_SECONDS).toBe(600));
});
