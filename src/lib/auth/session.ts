import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { db, users, areaOwners } from '../db';
import { eq } from 'drizzle-orm';
import { UserRole, ActorContext } from '../permits/types';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'super-secret-ptw-opmaint-industrial-key-2026-min-32-chars'
);

export const COOKIE_NAME = 'ptw_session';

export interface SessionPayload {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('24h')
    .sign(JWT_SECRET);
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return {
      id: payload.id as string,
      email: payload.email as string,
      fullName: payload.fullName as string,
      role: payload.role as UserRole,
    };
  } catch (err) {
    return null;
  }
}

/**
 * Extracts session from Next.js cookies or Request headers
 */
export async function getSessionUser(request?: Request): Promise<ActorContext | null> {
  let token: string | undefined;

  if (request) {
    // Check Authorization header first
    const authHeader = request.headers.get('Authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    } else {
      // Check Cookie header
      const cookieHeader = request.headers.get('Cookie');
      if (cookieHeader) {
        const match = cookieHeader.match(new RegExp(`${COOKIE_NAME}=([^;]+)`));
        if (match) token = match[1];
      }
    }
  }

  if (!token) {
    try {
      const cookieStore = await cookies();
      token = cookieStore.get(COOKIE_NAME)?.value;
    } catch {
      // Outside of Next request context
    }
  }

  if (!token) return null;

  const session = await verifySessionToken(token);
  if (!session) return null;

  // Query assigned area IDs if the actor is an AREA_OWNER
  let assignedAreaIds: string[] = [];
  if (session.role === 'AREA_OWNER') {
    const ownerships = await db
      .select({ areaId: areaOwners.areaId })
      .from(areaOwners)
      .where(eq(areaOwners.userId, session.id));
    assignedAreaIds = ownerships.map((o) => o.areaId);
  }

  return {
    id: session.id,
    name: session.fullName,
    role: session.role,
    assignedAreaIds,
  };
}
