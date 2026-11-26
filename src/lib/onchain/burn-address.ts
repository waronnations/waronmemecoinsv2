// Canonical TON burn ("blackhole") address: workchain 0, all-zero account hash.
// Validate the account and checksum without loading the TON SDK in a browser.

export const TON_BURN_ADDRESS_RAW = `0:${"0".repeat(64)}`;
/** Non-bounceable mainnet form; parses back to TON_BURN_ADDRESS_RAW. */
export const TON_BURN_ADDRESS = "UQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAJKZ";

/** True only for the workchain-0, all-zero-hash account in any valid encoding. */
export function isCanonicalBurnAddress(addr: string): boolean {
  const value = addr.trim();
  if (value === TON_BURN_ADDRESS_RAW) return true;
  if (!/^[A-Za-z0-9+/_-]{48}$/.test(value)) return false;
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const bytes: number[] = [];
  let bits = 0;
  let accumulator = 0;
  for (const char of normalized) {
    accumulator = (accumulator << 6) | alphabet.indexOf(char);
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((accumulator >> bits) & 255);
    }
  }
  const tag = bytes[0];
  if (tag === undefined || ![0x11, 0x51, 0x91, 0xd1].includes(tag)) return false;
  if (bytes[1] !== 0 || bytes.slice(2, 34).some((byte) => byte !== 0)) return false;
  let crc = 0;
  for (const byte of bytes.slice(0, 34)) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = ((crc << 1) ^ ((crc & 0x8000) ? 0x1021 : 0)) & 0xffff;
    }
  }
  return bytes[34] === (crc >> 8) && bytes[35] === (crc & 255);
}

/** Throws unless `addr` is the canonical burn address; call before any burn transfer. */
export function assertBurnAddress(addr: string = TON_BURN_ADDRESS): string {
  if (!isCanonicalBurnAddress(addr)) throw new Error("burn_address_invalid");
  return addr;
}
