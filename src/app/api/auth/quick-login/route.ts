import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db, users } from '@/lib/db';
import { eq } from 'drizzle-orm';
import { createSessionToken, COOKIE_NAME } from '@/lib/auth/session';
import { errorResponse, successResponse } from '@/lib/utils/response';
import { UserRole } from '@/lib/permits/types';
import { MOCK_USERS } from '@/lib/db/mock-store';

const quickLoginSchema = z.object({
  role: z.enum(['REQUESTER', 'AREA_OWNER', 'SAFETY_OFFICER', 'ADMIN']).optional(),
  email: z.string().email().optional(),
});

/**
 * 1-Click Demo Login Endpoint for assignment reviewers
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const parsed = quickLoginSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse('INVALID_REQUEST', 'Invalid quick login payload', 400);
    }

    let user;
    try {
      if (parsed.data.email) {
        [user] = await db.select().from(users).where(eq(users.email, parsed.data.email.toLowerCase()));
      } else if (parsed.data.role) {
        [user] = await db.select().from(users).where(eq(users.role, parsed.data.role as UserRole));
      } else {
        [user] = await db.select().from(users).limit(1);
      }
    } catch {
      // In-memory fallback if local Postgres credentials fail
      if (parsed.data.email) {
        user = MOCK_USERS.find((u) => u.email === parsed.data.email?.toLowerCase());
      } else if (parsed.data.role) {
        user = MOCK_USERS.find((u) => u.role === parsed.data.role);
      } else {
        user = MOCK_USERS[0];
      }
    }

    if (!user) {
      return errorResponse('USER_NOT_FOUND', 'Requested demo user not found in database', 404);
    }

    const token = await createSessionToken({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    });

    const res = successResponse({
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
      },
      token,
    });

    res.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24,
    });

    return res;
  } catch (err: any) {
    return errorResponse('INTERNAL_ERROR', err.message || 'Quick login failed', 500);
  }
}
