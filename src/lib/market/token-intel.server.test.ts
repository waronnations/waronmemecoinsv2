import { describe, it, expect } from "vitest";
import { normalizeDexName, parseTokenPools, type GtPool } from "./token-intel.server";

const DOGS = "EQCvxJy4eG8hyHBFsZ7eePxrRsUQSFE_jpptRAYBmcG_DOGS";
const USDT = "EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs";

describe("token-intel pool parsing", () => {
  it("matches pools when the token is the quote_token and normalizes hyphenated DEX IDs", () => {
    const pools: GtPool[] = [
      {
        attributes: { address: "EQPool1", reserve_in_usd: "500000", price_change_percentage: { h24: "-10" } },
        relationships: { base_token: { data: { id: `ton_${USDT}` } }, quote_token: { data: { id: `ton_${DOGS}` } }, dex: { data: { id: "stonfi-v2" } } },
      },
      {
        attributes: { address: "EQPool2", reserve_in_usd: "200000", price_change_percentage: { h24: "5" } },
        relationships: { base_token: { data: { id: `ton_${DOGS}` } }, quote_token: { data: { id: `ton_${USDT}` } }, dex: { data: { id: "dedust-v2" } } },
      },
      {
        attributes: { address: "EQPool3", reserve_in_usd: "50000" },
        relationships: { base_token: { data: { id: `ton_${DOGS}` } }, dex: { data: { id: "uranus" } } },
      },
    ];
    const res = parseTokenPools(DOGS, pools);
    expect(res.top?.attributes.address).toBe("EQPool1");
    expect(res.isBase).toBe(false);
    expect(res.change24h).toBeCloseTo(11.11, 1);
    expect(res.venues).toEqual(["STON.fi", "DeDust", "x1000 Uranus"]);
  });

  it("normalizes hyphenated and underscored DEX names including Uranus", () => {
    expect(normalizeDexName("stonfi-v2")).toBe("STON.fi");
    expect(normalizeDexName("dedust-v2")).toBe("DeDust");
    expect(normalizeDexName("uranus")).toBe("x1000 Uranus");
    expect(normalizeDexName("x1000")).toBe("x1000 Uranus");
  });
});