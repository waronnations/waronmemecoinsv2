import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
export const quoteArmyCoinFn = createServerFn({ method: "POST" })
 .inputValidator((d: unknown) => z.object({ master: z.string().min(10).max(80), amount: z.number().positive().max(10000) }).parse(d))
 .handler(async ({ data }) => {
   const { jettonSafety } = await import("@/lib/dex/routes.server");
   const { getMarketCoins } = await import("@/lib/market/market.server");
   const { COFFEE_API } = await import("@/lib/dex/coffeeswap");
   const { summarizeCoffeeRoute } = await import("@/lib/dex/routes");
   try {
     const [safety, coins] = await Promise.all([jettonSafety(data.master), getMarketCoins()]);
     const coin = coins.find(c => c.master === data.master);
     if (!safety.routable || !coin || coin.blacklisted || !(coin.liquidityUsd > 0)) return { quote: null, error: "Coin has not passed the live routing safety gate" };
     const response = await fetch(`${COFFEE_API}/v1/route`, { method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(8000), body: JSON.stringify({ input_token: { blockchain: "ton", address: "native" }, output_token: { blockchain: "ton", address: data.master }, input_amount: data.amount }) });
     if (!response.ok) return { quote: null, error: "Live quote unavailable" };
     const route = await response.json();
     const quote = summarizeCoffeeRoute("best", route);
     return quote.ok ? { quote: { amountOut: quote.amountOut, gasGram: quote.gasGram, checkedAt: Date.now() }, error: null } : { quote: null, error: quote.reason };
   } catch { return { quote: null, error: "Live route unavailable; no trade has been submitted" }; }
 });
