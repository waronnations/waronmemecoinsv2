import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { armyCatalog, getMyBattle, enlistArmy, battleAction, armyOverview, squadMessages, postSquadMessage } from "./battle.server";
const master = z.string().min(10).max(80);
const action = z.discriminatedUnion("type", [
  z.object({ type: z.literal("move"), from: z.number().int().min(0).max(99), to: z.number().int().min(0).max(99) }),
  z.object({ type: z.literal("spawn") }), z.object({ type: z.literal("tick") }), z.object({ type: z.literal("restart") }),
  z.object({ type: z.literal("switch"), army: master }),
]);
export const getArmyCatalogFn = createServerFn({ method: "GET" }).handler(async () => {
  try { return { coins: await armyCatalog(), error: null as string | null }; } catch { return { coins: [], error: "Market feed unavailable" }; }
});
export const getMyMergeBattleFn = createServerFn({ method: "GET" }).handler(async () => getMyBattle());
export const enlistMergeArmyFn = createServerFn({ method: "POST" }).inputValidator((d: unknown) => z.object({ master }).parse(d)).handler(async ({ data }) => enlistArmy(data.master));
export const mergeBattleActionFn = createServerFn({ method: "POST" }).inputValidator((d: unknown) => z.object({ id: z.string().uuid(), revision: z.number().int().nonnegative(), action }).parse(d)).handler(async ({ data }) => battleAction(data.id, data.revision, data.action));
export const getMergeOverviewFn = createServerFn({ method: "GET" }).handler(async () => {
  try { return await armyOverview(); } catch { return { standings: [], feed: [], available: false }; }
});
export const getSquadMessagesFn = createServerFn({ method: "GET" }).inputValidator((d: unknown) => z.object({ master }).parse(d)).handler(async ({ data }) => squadMessages(data.master));
export const postSquadMessageFn = createServerFn({ method: "POST" }).inputValidator((d: unknown) => z.object({ master, message: z.string().trim().min(1).max(280) }).parse(d)).handler(async ({ data }) => postSquadMessage(data.master, data.message));
