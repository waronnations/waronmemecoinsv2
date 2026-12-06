import { describe, it, expect } from "vitest";
import { splitRevenue, swapFee, meetsClaimMinimum, claimValue, epochShare, guaranteedPackEligible, packMargin, victoryShares } from "./revenue";
describe("real-revenue policy",()=>{
 it("charges exactly 3% in-app",()=>expect(swapFee(10000n)).toBe(300n));
 it("splits swap fees 50% buyback and 50% holders",()=>expect(splitRevenue("swap",10000n)).toEqual({locket:5000n,holders:5000n,victory:0n,operations:0n,reserve:0n,army:0n}));
 for(const source of ["pack","boost","war_tax","stars"] as const) it(`splits ${source} revenue 40/20/25/15`,()=>expect(splitRevenue(source,10000n)).toEqual({locket:2000n,holders:0n,victory:4000n,operations:2500n,reserve:1500n,army:0n}));
 it("splits sponsorship 15% buyback 85% army chest",()=>expect(splitRevenue("sponsor",10000n)).toEqual({locket:1500n,holders:0n,victory:0n,operations:0n,reserve:0n,army:8500n}));
 it("cannot allocate money that was not received",()=>{expect(Object.values(splitRevenue("stars",0n)).reduce((a,b)=>a+b,0n)).toBe(0n);expect(()=>splitRevenue("swap",-1n)).toThrow();});
 it("conserves rounding dust",()=>expect(Object.values(splitRevenue("stars",101n)).reduce((a,b)=>a+b,0n)).toBe(101n));
 it("requires the confirmed $1 earned-USD minimum",()=>{expect(meetsClaimMinimum(99n)).toBe(false);expect(meetsClaimMinimum(100n)).toBe(true);});
 it("pays the 10% LOCKET bonus only with real funding",()=>{expect(claimValue(1000n,true,100n)).toBe(1100n);expect(()=>claimValue(1000n,true,99n)).toThrow();expect(claimValue(1000n,false,0n)).toBe(1000n);});
 it("uses snapshot holdings not claim-time holdings",()=>expect(epochShare(20n,100n,1000n)).toBe(200n));
 it("blocks paid packs without sufficient funded delivery",()=>{expect(guaranteedPackEligible(100n,99n,true)).toBe(false);expect(guaranteedPackEligible(100n,100n,false)).toBe(false);expect(guaranteedPackEligible(100n,100n,true)).toBe(true);expect(packMargin(100n,100n)).toBe(0n);});
 it("excludes unverified soldiers and deduplicates wallet payouts",()=>{const r=victoryShares(1000n,[{wallet:"a",score:1,verified:true,active:true},{wallet:"a",score:1,verified:true,active:true},{wallet:"b",score:1,verified:false,active:true}],600n);expect(r).toEqual([{wallet:"a",amount:600n}]);});
});
