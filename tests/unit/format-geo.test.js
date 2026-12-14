import { describe, expect, it } from "vitest";
import { calcCost, formatDistanceM, formatDuration, maskIBAN } from "../../src/lib/format.js";
import { distanceMeters, mapsDirectionsUrl } from "../../src/lib/geo.js";
import { TYPES, ageOverlapsBand } from "../../src/lib/constants.js";

describe("calcCost", () => {
  it("rekent ontgrendelkosten plus minuten, minimaal 1 minuut", () => {
    expect(calcCost(TYPES.puck, 0)).toBe(1.15);
    expect(calcCost(TYPES.puck, 60)).toBe(1.15);
    expect(calcCost(TYPES.puck, 61)).toBe(1.3);
    expect(calcCost(TYPES.tweeling, 600)).toBe(4);
  });
});

describe("formatDuration", () => {
  it("toont minuten en seconden", () => {
    expect(formatDuration(0)).toBe("0:00");
    expect(formatDuration(65)).toBe("1:05");
    expect(formatDuration(3600)).toBe("60:00");
  });
});

describe("maskIBAN", () => {
  it("toont alleen begin en einde", () => {
    expect(maskIBAN("NL91 ABNA 0417 1643 00")).toBe("NL91 •••• 4300");
    expect(maskIBAN("")).toBe("");
    expect(maskIBAN(undefined)).toBe("");
  });
});

describe("formatDistanceM", () => {
  it("toont meters afgerond op tientallen en daarna kilometers", () => {
    expect(formatDistanceM(3)).toBe("10 m");
    expect(formatDistanceM(214)).toBe("210 m");
    expect(formatDistanceM(999)).toBe("1000 m");
    expect(formatDistanceM(1500)).toBe("1,5 km");
  });
});

describe("distanceMeters", () => {
  const rotterdam = { lat: 51.923, lng: 4.48 };
  const amsterdam = { lat: 52.3731, lng: 4.8926 };
  it("is 0 voor hetzelfde punt en symmetrisch", () => {
    expect(distanceMeters(rotterdam, rotterdam)).toBeCloseTo(0, 5);
    expect(distanceMeters(rotterdam, amsterdam)).toBeCloseTo(distanceMeters(amsterdam, rotterdam), 3);
  });
  it("geeft een plausibele afstand Rotterdam - Amsterdam", () => {
    const d = distanceMeters(rotterdam, amsterdam);
    expect(d).toBeGreaterThan(55000);
    expect(d).toBeLessThan(60000);
  });
});

describe("mapsDirectionsUrl", () => {
  const pin = { position: { lat: 51.9244, lng: 4.4779 } };
  it("bouwt een looproute-link met en zonder startpunt", () => {
    expect(mapsDirectionsUrl(pin)).toBe(
      "https://www.google.com/maps/dir/?api=1&destination=51.9244,4.4779&travelmode=walking"
    );
    expect(mapsDirectionsUrl(pin, { lat: 51.9, lng: 4.4 })).toContain("&origin=51.9,4.4&");
  });
});

describe("ageOverlapsBand", () => {
  it("deelt wagens in leeftijdsbanden in (grenswaarden tellen mee)", () => {
    expect(ageOverlapsBand("0–4 jaar", "baby")).toBe(true);
    expect(ageOverlapsBand("0–4 jaar", "child")).toBe(false);
    expect(ageOverlapsBand("4–10 jaar", "child")).toBe(true);
    expect(ageOverlapsBand("4–10 jaar", "mid")).toBe(true);
    expect(ageOverlapsBand("0–3 jaar", "mid")).toBe(false);
  });
});
