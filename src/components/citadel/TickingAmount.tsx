import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";

/** Animates between observed numbers; never increases money on a timer. */
export function TickingAmount({ value, className }: { value: number | null; className?: string }) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(value);
  const last = useRef(value);
  useEffect(() => {
    const from = last.current;
    last.current = value;
    if (value === null || from === null || reduced || value === from) { setShown(value); return; }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / 850);
      setShown(from + (value - from) * (1 - Math.pow(1 - progress, 3)));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, reduced]);
  return <span className={className} aria-label={value === null ? "Amount unavailable" : `${value.toFixed(2)} USD₮`}>
    {shown === null ? "—" : shown.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
  </span>;
}