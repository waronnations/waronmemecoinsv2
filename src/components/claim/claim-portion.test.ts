import { describe, expect, it } from "vitest";
import { claimPortion } from "./claim-portion";

describe("claim percentages", () => {
  it("25% selects a quarter", () => expect(claimPortion(100, 0.25)).toBe(25));
  it("50% selects half", () => expect(claimPortion(100, 0.5)).toBe(50));
  it("75% selects three quarters", () => expect(claimPortion(100, 0.75)).toBe(75));
  it("Max selects all at supported precision", () => expect(claimPortion(100, 1)).toBe(100));
  it("rounds down without exceeding the balance", () => expect(claimPortion(1.239, 1)).toBe(1.23));
});