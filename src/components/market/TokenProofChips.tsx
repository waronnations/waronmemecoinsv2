import { KeyRound, LockKeyhole, ShieldAlert, ShieldCheck } from "lucide-react";
import { admitToken, type AdmissionInput } from "@/lib/dex/launchpad-filter";
import { cn } from "@/lib/utils";

// Unknown evidence must never be represented as verified; callers pass real
// on-chain audit fields when available.
export function TokenProofChips({ audit }: { audit?: AdmissionInput }) {
  const proof = audit ? admitToken(audit) : null;
  return (
    <div aria-label="Anti-rug proofs" className="grid grid-cols-2 gap-1.5">
      <div className={cn("hud-card flex items-center justify-center gap-1.5 px-2 py-1.5 text-[10px] font-bold", proof?.lpBurned ? "text-neon-green" : "text-muted-foreground")}
        title={proof?.lpBurned ? "At least 99.9% of LP burned or locked; a lock is not proof of a permanent burn." : "Verified LP burn or lock evidence is unavailable."}>
        {proof?.lpBurned ? <ShieldCheck className="h-3.5 w-3.5 shrink-0" /> : <ShieldAlert className="h-3.5 w-3.5 shrink-0" />}
        <span className="truncate">{proof?.lpBurned ? "LP Burned / Locked" : "LP Audit Pending"}</span>
      </div>
      <div className={cn("hud-card flex items-center justify-center gap-1.5 px-2 py-1.5 text-[10px] font-bold", proof?.devKeyDead ? "text-neon-green" : "text-muted-foreground")}
        title={proof?.devKeyDead ? audit?.adminAddress === null ? "Jetton admin is renounced on-chain." : `Verified dead admin: ${audit?.adminAddress}` : audit?.adminAddress ? `Active admin key: ${audit.adminAddress}` : "Verified admin ownership evidence is unavailable."}>
        {proof?.devKeyDead ? <LockKeyhole className="h-3.5 w-3.5 shrink-0" /> : <KeyRound className="h-3.5 w-3.5 shrink-0" />}
        <span className="truncate">{proof?.devKeyDead ? "Dev Key Dead" : audit?.adminAddress ? "Admin Active" : "Dev Key Pending"}</span>
      </div>
    </div>
  );
}