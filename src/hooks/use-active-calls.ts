// Active Cabal calls, shared cache so board tiles and the command deck share one fetch.
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useCachedQuery } from "@/lib/cache/use-cached";
import { listCallsFn } from "@/lib/calls/calls.functions";
import { activeCalls, callsByMaster } from "@/lib/calls/active";

export type ActiveCall = Awaited<ReturnType<typeof listCallsFn>>[number];

export function useActiveCalls() {
  const get = useServerFn(listCallsFn);
  const { data, loading, error } = useCachedQuery("calls:list", 60_000, () => get(), { refreshMs: 60_000 });
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 10_000);
    return () => clearInterval(timer);
  }, []);
  const selected = useMemo(() => {
    const active = now === null ? [] : activeCalls(data ?? [], now);
    return { active, byMaster: callsByMaster(active) };
  }, [data, now]);
  return { ...selected, loading, error };
}
