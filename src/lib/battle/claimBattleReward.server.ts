// Retired shooter endpoint: old result payloads must never mint rewards.
import { createServerFn } from "@tanstack/react-start";
export const claimBattleReward = createServerFn({ method: "POST" }).handler(async () => {
  throw new Error("Shooter matches are retired. Rewards require a server-verified merge battle.");
});
