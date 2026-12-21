import { createHmac, timingSafeEqual } from 'node:crypto';

export type UserRole = 'customer' | 'staff' | 'admin';

export type TokenPayload = {
  sub: string;
  role: UserRole;
  exp: number;
};

const ROLES: UserRole[] = ['customer', 'staff', 'admin'];

function secret() {
  const value = process.env.JWT_SECRET;
  if (!value) throw new Error('JWT_SECRET must be configured');
  return value;
}

export function signToken(userId: string, role: UserRole) {
  const header = Buffer.from(
    JSON.stringify({ alg: 'HS256', typ: 'JWT' }),
  ).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({
      sub: userId,
      role,
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24,
    }),
  ).toString('base64url');
  const input = `${header}.${payload}`;
  const signature = createHmac('sha256', secret())
    .update(input)
    .digest('base64url');
  return `${input}.${signature}`;
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    const [header, payload, signature] = token.split('.');
    if (!header || !payload || !signature) return null;
    const input = `${header}.${payload}`;
    const expected = createHmac('sha256', secret()).update(input).digest();
    const actual = Buffer.from(signature, 'base64url');
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual))
      return null;
    const decoded = JSON.parse(
      Buffer.from(payload, 'base64url').toString(),
    ) as TokenPayload;
    if (
      !decoded.sub ||
      !ROLES.includes(decoded.role) ||
      decoded.exp <= Date.now() / 1000
    ) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}
