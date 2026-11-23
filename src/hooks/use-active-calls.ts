// Active Cabal calls, shared cache so board tiles and the command deck share one fetch.
import { useMemo } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useCachedQuery } from "@/lib/cache/use-cached";
import { listCallsFn } from "@/lib/calls/calls.functions";

export type ActiveCall = Awaited<ReturnType<typeof listCallsFn>>[number];

export function useActiveCalls() {
  const get = useServerFn(listCallsFn);
  const { data } = useCachedQuery("calls:list", 60_000, () => get(), { refreshMs: 60_000 });
  return useMemo(() => {
    const active = (data ?? []).filter((c) => c.status === "active");
    const byMaster = new Map<string, ActiveCall>();
    for (const c of active) {
      const prev = byMaster.get(c.tokenMaster);
      if (!prev || c.wardogCommitted > prev.wardogCommitted) byMaster.set(c.tokenMaster, c);
    }
    return { active, byMaster };
  }, [data]);
}
