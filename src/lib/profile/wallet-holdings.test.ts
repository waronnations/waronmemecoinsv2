import { describe, expect, it } from "vitest";
import { tokenAmount } from "./wallet-holdings";

describe("wallet token decimals", () => {
  it("converts native TON using nine decimal places", () => expect(tokenAmount("1234567890", 9)).toBe("1.23456789"));
  it("preserves large integer holdings exactly", () => expect(tokenAmount("9007199254740993123456789", 9)).toBe("9007199254740993.123456789"));
  it("keeps six-decimal tokens distinct from nine-decimal tokens", () => expect(tokenAmount("1234567", 6)).toBe("1.234567"));
});