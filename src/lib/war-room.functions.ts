// Public, read-only War Room feed (spectators need no login).
import { createServerFn } from "@tanstack/react-start";
import { isRaceId, type RaceId } from "@/lib/factions/races";

export const getWarRoomFn = createServerFn({ method: "GET" }).handler(async () => {
  const { warRoomSnapshot } = await import("@/lib/war-room/snapshot.server");
  return warRoomSnapshot();
});

export const getFactionDispatchFn = createServerFn({ method: "POST" })
  .inputValidator((input: { raceId: string }) => {
    if (!input || !isRaceId(input.raceId)) throw new Error("invalid_faction");
    return { raceId: input.raceId as RaceId };
  })
  .handler(async ({ data }) => {
    const { getFactionDispatch } = await import("@/lib/war-room/faction-dispatch.server");
    return getFactionDispatch(data.raceId);
  });
