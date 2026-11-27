import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db, permits, permitExtensions, permitAuditLog } from '@/lib/db';
import { eq } from 'drizzle-orm';
import { getSessionUser } from '@/lib/auth/session';
import { errorResponse, successResponse } from '@/lib/utils/response';
import { sendNotificationStub } from '@/lib/notifications/stub';

const extendSchema = z.object({
  requestedHours: z.number().int().min(1).max(4, 'Extensions are capped at 4 hours max per request'),
  reason: z.string().min(1, 'Reason for extension is mandatory'),
  autoApprove: z.boolean().optional(), // Allowed if Safety Officer or Admin requests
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
    const parsed = extendSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse('VALIDATION_ERROR', 'Invalid extension request', 422, parsed.error.format());
    }

    const { requestedHours, reason, autoApprove } = parsed.data;

    const [permit] = await db.select().from(permits).where(eq(permits.id, id));
    if (!permit) {
      return errorResponse('NOT_FOUND', 'Permit not found', 404);
    }

    if (permit.status !== 'ACTIVE' && permit.status !== 'APPROVED') {
      return errorResponse(
        'ILLEGAL_EXTENSION',
        `Cannot extend permit in status '${permit.status}'. Only APPROVED or ACTIVE permits can be extended before expiry.`,
        409
      );
    }

    // Check cap: max 2 extensions
    if (permit.extensionCount >= 2) {
      return errorResponse(
        'EXTENSION_LIMIT_REACHED',
        'Permit has already reached the maximum allowed limit of 2 extensions. A new permit must be raised.',
        422
      );
    }

    // Safety Officer or Admin can directly approve extension
    const canApproveDirectly =
      (actor.role === 'SAFETY_OFFICER' || actor.role === 'ADMIN') &&
      autoApprove !== false;

    const now = new Date();
    const currentEnd = new Date(permit.plannedEnd);
    const newEnd = new Date(currentEnd.getTime() + requestedHours * 60 * 60 * 1000);

    const [ext] = await db
      .insert(permitExtensions)
      .values({
        permitId: id,
        requestedBy: actor.id,
        requestedHours,
        reason,
        status: canApproveDirectly ? 'APPROVED' : 'REQUESTED',
        approvedBy: canApproveDirectly ? actor.id : null,
        decidedAt: canApproveDirectly ? now : null,
      })
      .returning();

    if (canApproveDirectly) {
      await db
        .update(permits)
        .set({
          plannedEnd: newEnd,
          extensionCount: permit.extensionCount + 1,
          updatedAt: now,
        })
        .where(eq(permits.id, id));

      await db.insert(permitAuditLog).values({
        permitId: id,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        action: 'EXTEND_APPROVED',
        fromValue: { plannedEnd: currentEnd.toISOString() },
        toValue: { plannedEnd: newEnd.toISOString(), extensionCount: permit.extensionCount + 1 },
        comment: `Extension of +${requestedHours}h approved by ${actor.name}: ${reason}`,
      });

      sendNotificationStub(
        'EXTENSION_APPROVED',
        permit.permitNumber,
        ['requester', 'plant_control_room'],
        `Extended by +${requestedHours} hours until ${newEnd.toISOString()}`
      );
    } else {
      await db.insert(permitAuditLog).values({
        permitId: id,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        action: 'EXTEND_REQUESTED',
        comment: `Extension of +${requestedHours}h requested by ${actor.name}: ${reason}`,
      });

      sendNotificationStub(
        'EXTENSION_REQUESTED',
        permit.permitNumber,
        ['safety_officer'],
        `Extension of +${requestedHours} hours requested for review`
      );
    }

    return successResponse({
      extension: ext,
      newPlannedEnd: canApproveDirectly ? newEnd : currentEnd,
    });
  } catch (err: any) {
    return errorResponse('INTERNAL_ERROR', err.message || 'Failed to process extension', 500);
  }
}
