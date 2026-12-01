export type WalletHolding = { master: string; symbol: string; name: string; amount: string };

/** Decimal string conversion keeps jetton integers precise above Number.MAX_SAFE_INTEGER. */
export function tokenAmount(raw: string, decimals: number): string {
  if (!/^\d+$/.test(raw) || !Number.isInteger(decimals) || decimals < 0 || decimals > 255) return "—";
  const padded = raw.padStart(decimals + 1, "0");
  const whole = (decimals ? padded.slice(0, -decimals) : padded).replace(/^0+(?=\d)/, "");
  const fraction = decimals ? padded.slice(-decimals).replace(/0+$/, "") : "";
  return fraction ? `${whole}.${fraction}` : whole;
}

export async function readWalletHoldings(address: string) {
  const base = `https://tonapi.io/v2/accounts/${encodeURIComponent(address)}`;
  async function read(path: string) {
    const response = await fetch(path, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error("Wallet holdings unavailable — try again later");
    return response.json();
  }
  const [account, tokens] = await Promise.allSettled([read(base), read(`${base}/jettons`)]);
  const holdings: WalletHolding[] = [];
  if (account.status === "fulfilled" && typeof account.value.balance === "number" && Number.isSafeInteger(account.value.balance)) {
    holdings.push({ master: "TON", symbol: "TON", name: "Toncoin", amount: tokenAmount(String(account.value.balance), 9) });
  } else if (account.status === "fulfilled" && typeof account.value.balance === "string") {
    holdings.push({ master: "TON", symbol: "TON", name: "Toncoin", amount: tokenAmount(account.value.balance, 9) });
  }
  if (tokens.status === "fulfilled" && Array.isArray(tokens.value.balances)) {
    for (const row of tokens.value.balances) {
      if (!row?.jetton?.address || typeof row.balance !== "string" || !/^\d+$/.test(row.balance) || BigInt(row.balance) === 0n) continue;
      holdings.push({ master: row.jetton.address, symbol: String(row.jetton.symbol ?? "TOKEN"), name: String(row.jetton.name ?? "Jetton"), amount: tokenAmount(row.balance, Number(row.jetton.decimals)) });
    }
  }
  if (!holdings.length && (account.status === "rejected" || tokens.status === "rejected")) throw new Error("Wallet holdings unavailable — try again later");
  return { address, holdings, partial: account.status === "rejected" || tokens.status === "rejected", checkedAt: Date.now() };
}