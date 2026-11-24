import { LockKeyhole, ShieldCheck } from "lucide-react";
import { admitToken, type AdmissionInput } from "@/lib/dex/launchpad-filter";
import { cn } from "@/lib/utils";

// No audit feed is exposed by current token intel. Unknown evidence must never
// be represented as verified; callers can supply a real audit when available.
export function TokenProofChips({ audit }: { audit?: AdmissionInput }) {
  const proof = audit ? admitToken(audit) : null;
  return (
    <div aria-label="Anti-rug proofs" className="flex flex-wrap justify-center gap-2">
      <span className={cn("hud-chip inline-flex items-center gap-1 text-[10px]", proof?.lpBurned ? "text-neon-green" : "text-muted-foreground")}
        title={proof?.lpBurned ? "At least 99.9% of LP burned or locked; a lock is not proof of a permanent burn." : "Verified LP burn or lock evidence is unavailable."}>
        <ShieldCheck className="h-3 w-3 shrink-0" />
        {proof?.lpBurned ? "LP ≥99.9% burned / locked" : "LP unverified"}
      </span>
      <span className={cn("hud-chip inline-flex items-center gap-1 text-[10px]", proof?.devKeyDead ? "text-neon-green" : "text-muted-foreground")}
        title={proof?.devKeyDead ? audit?.adminAddress === null ? "Jetton admin is renounced." : `Verified dead admin: ${audit?.adminAddress}` : "Verified admin ownership evidence is unavailable."}>
        <LockKeyhole className="h-3 w-3 shrink-0" />
        {proof?.devKeyDead ? "Dev Key Dead" : "Dev key unverified"}
      </span>
    </div>
  );
}