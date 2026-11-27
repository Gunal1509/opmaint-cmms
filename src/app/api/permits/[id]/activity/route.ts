import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db, permits, permitActivityLog, permitAuditLog } from '@/lib/db';
import { eq } from 'drizzle-orm';
import { getSessionUser } from '@/lib/auth/session';
import { errorResponse, successResponse } from '@/lib/utils/response';

const activitySchema = z.object({
  description: z.string().min(1, 'Activity description is required'),
  workerCount: z.number().int().optional(),
  gasReadings: z.record(z.any()).optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await getSessionUser(req);
    if (!actor) {
      return errorResponse('UNAUTHORIZED', 'Authentication required', 401);
    }

    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    const parsed = activitySchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse('VALIDATION_ERROR', 'Invalid activity log input', 422, parsed.error.format());
    }

    const [permit] = await db.select().from(permits).where(eq(permits.id, id));
    if (!permit) {
      return errorResponse('NOT_FOUND', 'Permit not found', 404);
    }

    // SPEC RULE: Work can be logged ONLY against ACTIVE permits
    if (permit.status !== 'ACTIVE') {
      return errorResponse(
        'WORK_NOT_ALLOWED',
        `Work cannot be logged against a permit that is not ACTIVE. Current status is '${permit.status}'.`,
        409
      );
    }

    const [activity] = await db
      .insert(permitActivityLog)
      .values({
        permitId: id,
        loggedBy: actor.id,
        activityDescription: parsed.data.description,
        workerCount: parsed.data.workerCount || null,
        gasReadings: parsed.data.gasReadings || null,
      })
      .returning();

    await db.insert(permitAuditLog).values({
      permitId: id,
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'LOG_ACTIVITY',
      comment: `Work activity logged by ${actor.name}: ${parsed.data.description.substring(0, 100)}`,
    });

    return successResponse({ activity }, 201);
  } catch (err: any) {
    return errorResponse('INTERNAL_ERROR', err.message || 'Failed to log work activity', 500);
  }
}
