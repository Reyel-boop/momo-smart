import { randomInt } from "node:crypto";

/** Easy-to-read letters and digits (no 0/O, 1/I/L). */
const ABC = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** A parent code like "K7MP-Q2RX". */
export function newParentCode(): string {
  const part = () =>
    Array.from({ length: 4 }, () => ABC[randomInt(ABC.length)]).join("");
  return `${part()}-${part()}`;
}

/** What a parent typed → the stored form ("k7mp q2rx" → "K7MP-Q2RX"). */
export function cleanParentCode(raw: string): string {
  const s = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return s.length === 8 ? `${s.slice(0, 4)}-${s.slice(4)}` : s;
}
