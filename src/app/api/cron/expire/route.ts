import { NextRequest } from 'next/server';
import { db, permits, permitAuditLog } from '@/lib/db';
import { inArray, and, lte, eq } from 'drizzle-orm';
import { errorResponse, successResponse } from '@/lib/utils/response';
import { sendNotificationStub } from '@/lib/notifications/stub';

/**
 * Background Cron Sweeper for Expired Permits
 *
 * Configured in vercel.json to run every 10 minutes.
 * Guarantees permits expire even when no user has the browser open.
 * Protected by CRON_SECRET authorization header.
 */
export async function GET(req: NextRequest) {
  return handleCronExpire(req);
}

export async function POST(req: NextRequest) {
  return handleCronExpire(req);
}

async function handleCronExpire(req: NextRequest) {
  try {
    const cronSecret = process.env.CRON_SECRET || 'opmaint-ptw-cron-secret-key-sweep-2026';

    const authHeader = req.headers.get('Authorization');
    const xCronSecret = req.headers.get('x-cron-secret');

    const isAuthorized =
      authHeader === `Bearer ${cronSecret}` ||
      xCronSecret === cronSecret ||
      process.env.NODE_ENV !== 'production'; // Allow local manual testing without headers

    if (!isAuthorized) {
      return errorResponse('UNAUTHORIZED_CRON', 'Invalid or missing CRON_SECRET authorization', 401);
    }

    const now = new Date();

    // Query all permits in active states whose validity window has passed
    const duePermits = await db
      .select({
        id: permits.id,
        permitNumber: permits.permitNumber,
        status: permits.status,
        plannedEnd: permits.plannedEnd,
      })
      .from(permits)
      .where(
        and(
          inArray(permits.status, ['APPROVED', 'ACTIVE', 'SUSPENDED']),
          lte(permits.plannedEnd, now)
        )
      );

    if (duePermits.length === 0) {
      return successResponse({
        message: 'Cron sweep complete: No permits due for expiry.',
        sweptAt: now.toISOString(),
        expiredCount: 0,
      });
    }

    const expiredIds = duePermits.map((p) => p.id);
    const expiredNumbers = duePermits.map((p) => p.permitNumber);

    // Apply batch state transition to EXPIRED
    await db
      .update(permits)
      .set({
        status: 'EXPIRED',
        updatedAt: now,
      })
      .where(inArray(permits.id, expiredIds));

    // Create immutable audit records from SYSTEM for each expired permit
    for (const p of duePermits) {
      await db.insert(permitAuditLog).values({
        permitId: p.id,
        actorName: 'SYSTEM',
        actorRole: 'SYSTEM',
        action: 'EXPIRE',
        fromValue: { status: p.status },
        toValue: { status: 'EXPIRED' },
        comment: `Permit auto-expired by background cron sweep: validity window passed at ${new Date(p.plannedEnd).toISOString()}`,
      });

      sendNotificationStub(
        'PERMIT_EXPIRED',
        p.permitNumber,
        ['requester', 'safety_officer', 'area_owner'],
        'Validity window ended without closure. Work must stop immediately.'
      );
    }

    console.log(`[CRON EXPIRE] Swept and expired ${duePermits.length} permits: ${expiredNumbers.join(', ')}`);

    return successResponse({
      message: `Successfully expired ${duePermits.length} permits.`,
      sweptAt: now.toISOString(),
      expiredCount: duePermits.length,
      expiredPermits: expiredNumbers,
    });
  } catch (err: any) {
    return errorResponse('CRON_ERROR', err.message || 'Cron sweep failed', 500);
  }
}
