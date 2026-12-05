import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CitadelSeasonEvidence } from "@/lib/citadel/season-presentation";
import { SeasonRewardMoments } from "./SeasonRewardMoments";

const { feedback, modal } = vi.hoisted(() => ({ feedback: vi.fn(), modal: vi.fn() }));
vi.mock("@/components/ui/TacticalModal", () => ({
  tacticalFeedback: feedback,
  TacticalModal: (props: { open: boolean }) => { modal(props.open); return null; },
}));
const season: CitadelSeasonEvidence = { seasonId: "s1", vaultUsdt: 100, projectedUsdt: 2, battlesWon: 1, battleScore: 12, multiplier: 1, endsAt: null, observedAt: 1, source: "verified" };

beforeEach(() => { vi.clearAllMocks(); window.localStorage.clear(); });
afterEach(cleanup);

describe("reward moment triggers", () => {
  it("fires feedback only after a verified win, never on initial load or pool growth", () => {
    const { rerender } = render(<SeasonRewardMoments season={season} />);
    expect(feedback).not.toHaveBeenCalled();
    rerender(<SeasonRewardMoments season={{ ...season, observedAt: 2, projectedUsdt: 3 }} />);
    expect(feedback).not.toHaveBeenCalled();
    rerender(<SeasonRewardMoments season={{ ...season, observedAt: 3, battlesWon: 2, projectedUsdt: 4 }} />);
    expect(feedback).toHaveBeenCalledExactlyOnceWith("reward", "success");
  });
  it("opens a paid Apocalypse receipt only once, not for a pending receipt", () => {
    const receipt = { seasonId: "s1", amountUsdt: 25, status: "pending" as const, transactionHash: "tx-1" };
    const { rerender, unmount } = render(<SeasonRewardMoments season={null} payout={receipt} />);
    expect(modal).not.toHaveBeenCalledWith(true);
    rerender(<SeasonRewardMoments season={null} payout={{ ...receipt, status: "paid" }} />);
    expect(modal).toHaveBeenCalledWith(true);
    expect(window.localStorage.getItem("won:citadel:payout:s1:tx-1")).toBe("1");
    unmount();
    modal.mockClear();
    render(<SeasonRewardMoments season={null} payout={{ ...receipt, status: "paid" }} />);
    expect(modal).not.toHaveBeenCalledWith(true);
  });
});