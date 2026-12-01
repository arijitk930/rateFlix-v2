import bcrypt from "bcryptjs";
import { env } from "../config/env";

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, env.BCRYPT_ROUNDS);
}

let dummyHash: Promise<string> | undefined;

/**
 * Compare a password against a hash. When there is no hash (unknown email or
 * a Google-only account) we still run bcrypt against a dummy hash, so response
 * time doesn't reveal whether an account exists.
 */
export async function verifyPassword(password: string, hash: string | null | undefined) {
  if (!hash) {
    dummyHash ??= bcrypt.hash("rateflix-timing-equalizer", env.BCRYPT_ROUNDS);
    await bcrypt.compare(password, await dummyHash);
    return false;
  }
  return bcrypt.compare(password, hash);
}
