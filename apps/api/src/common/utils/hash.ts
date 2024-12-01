import { createHash } from "node:crypto";

/**
 * Hash a string using SHA-256
 * @param value - Value to hash
 * @returns Hashed value as hex string
 */
export function hashValue(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}
