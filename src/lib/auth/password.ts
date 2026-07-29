import 'server-only'
import bcrypt from 'bcryptjs'

const COST = 12

/**
 * A valid bcrypt digest of a value nobody knows.
 *
 * When a login attempt names an address with no account, we still run a
 * comparison against this. Returning early instead would make "no such user"
 * measurably faster than "wrong password", which lets an attacker enumerate
 * who has an account by timing the responses.
 */
const DUMMY_HASH = '$2a$12$C6UzMDM.H6dfI/f/IKcEe.eS7VLDgt/1WPYYLE7A0iZi/3O8Kh2Cq'

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, COST)
}

export function verifyPassword(
  plain: string,
  hash: string | null | undefined,
): Promise<boolean> {
  if (!hash) return bcrypt.compare(plain, DUMMY_HASH).then(() => false)
  return bcrypt.compare(plain, hash)
}
