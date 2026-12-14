import { calcCost } from "./format.js";

// Voorbeeldkosten voor een rit van N minuten (ontgrendelen + minuten), voor in de wagenkaart.
export function estimateCosts(type, minutes = [10, 30, 60]) {
  return minutes.map((m) => ({ minutes: m, cost: calcCost(type, m * 60) }));
}

export const RESERVE_SECONDS = 600; // een wagen kan 10 minuten gratis worden gereserveerd
