import { NextRequest } from 'next/server';
import { z } from 'zod';
import {
  db,
  permits,
  permitApprovals,
  permitAuditLog,
  permitExtensions,
  permitActivityLog,
  plants,
  areas,
  equipment,
  users,
} from '@/lib/db';
import { eq, desc } from 'drizzle-orm';
import { getSessionUser } from '@/lib/auth/session';
import { errorResponse, successResponse } from '@/lib/utils/response';
import { checkAndApplyLazyExpiry } from '@/lib/permits/lazy-expire';
import { isExpiringSoon } from '@/lib/permits/expiry';
import { getAvailableActions } from '@/lib/permits/state-machine';
import { permitTypeRegistry } from '@/lib/permits/registry';
import { PermitCore, PermitApprovalCore } from '@/lib/permits/types';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await getSessionUser(req);
    if (!actor) {
      return errorResponse('UNAUTHORIZED', 'Authentication required', 401);
    }

    const { id } = await params;

    const [permitRow] = await db
      .select({
        permit: permits,
        plantName: plants.name,
        plantCode: plants.code,
        areaName: areas.name,
        areaCode: areas.code,
        equipmentTag: equipment.tag,
        equipmentName: equipment.name,
        requesterName: users.fullName,
        requesterEmail: users.email,
      })
      .from(permits)
      .leftJoin(plants, eq(permits.plantId, plants.id))
      .leftJoin(areas, eq(permits.areaId, areas.id))
      .leftJoin(equipment, eq(permits.equipmentId, equipment.id))
      .leftJoin(users, eq(permits.requesterId, users.id))
      .where(eq(permits.id, id));

    if (!permitRow) {
      return errorResponse('NOT_FOUND', 'Permit not found', 404);
    }

    let p = permitRow.permit;
    const now = new Date();

    // Check & apply lazy expiry
    p = await checkAndApplyLazyExpiry(p, now);

    // Fetch related records
    const approvals = await db
      .select({
        id: permitApprovals.id,
        permitId: permitApprovals.permitId,
        approverId: permitApprovals.approverId,
        approverRole: permitApprovals.approverRole,
        status: permitApprovals.status,
        decisionComment: permitApprovals.decisionComment,
        signatureData: permitApprovals.signatureData,
        decidedAt: permitApprovals.decidedAt,
        approverName: users.fullName,
      })
      .from(permitApprovals)
      .leftJoin(users, eq(permitApprovals.approverId, users.id))
      .where(eq(permitApprovals.permitId, id));

    const auditLogs = await db
      .select()
      .from(permitAuditLog)
      .where(eq(permitAuditLog.permitId, id))
      .orderBy(desc(permitAuditLog.createdAt));

    const extensions = await db
      .select()
      .from(permitExtensions)
      .where(eq(permitExtensions.permitId, id))
      .orderBy(desc(permitExtensions.createdAt));

    const activityLogs = await db
      .select()
      .from(permitActivityLog)
      .where(eq(permitActivityLog.permitId, id))
      .orderBy(desc(permitActivityLog.createdAt));

    const permitApprovalsList: PermitApprovalCore[] = approvals.map((a) => ({
      id: a.id,
      permitId: a.permitId,
      approverId: a.approverId,
      approverRole: a.approverRole,
      status: a.status,
      decisionComment: a.decisionComment,
      signatureData: a.signatureData,
      decidedAt: a.decidedAt,
    }));

    const permitCore: PermitCore = {
      ...p,
      hazards: p.hazards as string[],
      ppeRequired: p.ppeRequired as string[],
      precautions: p.precautions as any,
      typeData: p.typeData as Record<string, unknown>,
    };

    const availableActions = getAvailableActions(permitCore, actor, now, permitApprovalsList);
    const expiringSoon = isExpiringSoon(p, now, 2);
    const typeDef = permitTypeRegistry.get(p.typeId);

    return successResponse({
      permit: {
        ...p,
        plantName: permitRow.plantName,
        plantCode: permitRow.plantCode,
        areaName: permitRow.areaName,
        areaCode: permitRow.areaCode,
        equipmentTag: permitRow.equipmentTag,
        equipmentName: permitRow.equipmentName,
        requesterName: permitRow.requesterName,
        requesterEmail: permitRow.requesterEmail,
        expiringSoon,
        availableActions,
        typeDefinition: typeDef,
      },
      approvals,
      auditLogs,
      extensions,
      activityLogs,
    });
  } catch (err: any) {
    return errorResponse('INTERNAL_ERROR', err.message || 'Failed to load permit', 500);
  }
}

const updatePermitSchema = z.object({
  contractorTeam: z.string().optional(),
  workDescription: z.string().optional(),
  equipmentId: z.string().uuid().nullable().optional(),
  plannedStart: z.string().optional(),
  plannedEnd: z.string().optional(),
  hazards: z.array(z.string()).optional(),
  ppeRequired: z.array(z.string()).optional(),
  precautions: z.array(z.any()).optional(),
  typeData: z.record(z.any()).optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await getSessionUser(req);
    if (!actor) {
      return errorResponse('UNAUTHORIZED', 'Authentication required', 401);
    }

    const { id } = await params;
    const body = await req.json();
    const parsed = updatePermitSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse('VALIDATION_ERROR', 'Invalid update fields', 422, parsed.error.format());
    }

    const [existing] = await db.select().from(permits).where(eq(permits.id, id));
    if (!existing) {
      return errorResponse('NOT_FOUND', 'Permit not found', 404);
    }

    // Only DRAFT or PENDING_APPROVAL can be edited
    if (existing.status !== 'DRAFT' && existing.status !== 'PENDING_APPROVAL') {
      return errorResponse(
        'EDIT_FORBIDDEN',
        `Permits in status '${existing.status}' cannot be edited. Only DRAFT or PENDING_APPROVAL permits permit modifications.`,
        409
      );
    }

    // Only requester (owner) or Admin can edit
    if (existing.requesterId !== actor.id && actor.role !== 'ADMIN') {
      return errorResponse('NOT_PERMIT_OWNER', 'Only the permit requester or Admin can edit this permit', 403);
    }

    const updates: Record<string, any> = { updatedAt: new Date() };
    const fromValues: Record<string, any> = {};
    const toValues: Record<string, any> = {};

    const data = parsed.data;
    if (data.contractorTeam) {
      fromValues.contractorTeam = existing.contractorTeam;
      toValues.contractorTeam = data.contractorTeam;
      updates.contractorTeam = data.contractorTeam;
    }
    if (data.workDescription) {
      fromValues.workDescription = existing.workDescription;
      toValues.workDescription = data.workDescription;
      updates.workDescription = data.workDescription;
    }
    if (data.equipmentId !== undefined) {
      fromValues.equipmentId = existing.equipmentId;
      toValues.equipmentId = data.equipmentId;
      updates.equipmentId = data.equipmentId;
    }
    if (data.plannedStart) {
      fromValues.plannedStart = existing.plannedStart;
      toValues.plannedStart = new Date(data.plannedStart);
      updates.plannedStart = new Date(data.plannedStart);
    }
    if (data.plannedEnd) {
      fromValues.plannedEnd = existing.plannedEnd;
      toValues.plannedEnd = new Date(data.plannedEnd);
      updates.plannedEnd = new Date(data.plannedEnd);
    }
    if (data.hazards) {
      fromValues.hazards = existing.hazards;
      toValues.hazards = data.hazards;
      updates.hazards = data.hazards;
    }
    if (data.ppeRequired) {
      fromValues.ppeRequired = existing.ppeRequired;
      toValues.ppeRequired = data.ppeRequired;
      updates.ppeRequired = data.ppeRequired;
    }
    if (data.precautions) {
      fromValues.precautions = existing.precautions;
      toValues.precautions = data.precautions;
      updates.precautions = data.precautions;
    }
    if (data.typeData) {
      fromValues.typeData = existing.typeData;
      toValues.typeData = { ...(existing.typeData as object), ...data.typeData };
      updates.typeData = toValues.typeData;
    }

    // Apply updates
    const [updated] = await db
      .update(permits)
      .set(updates)
      .where(eq(permits.id, id))
      .returning();

    // Critical decision: If edited while PENDING_APPROVAL, reset existing approvals
    let approvalResetNotice = '';
    if (existing.status === 'PENDING_APPROVAL') {
      await db
        .update(permitApprovals)
        .set({
          status: 'PENDING',
          decisionComment: 'Approval reset due to permit scope amendment',
          decidedAt: null,
          signatureData: null,
        })
        .where(eq(permitApprovals.permitId, id));

      approvalResetNotice = ' (Approvals were reset to PENDING due to permit amendment)';
    }

    // Audit the edit
    await db.insert(permitAuditLog).values({
      permitId: id,
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'EDIT_FIELDS',
      fromValue: fromValues,
      toValue: toValues,
      comment: `Permit fields updated by ${actor.name}${approvalResetNotice}`,
    });

    return successResponse({ permit: updated });
  } catch (err: any) {
    return errorResponse('INTERNAL_ERROR', err.message || 'Failed to update permit', 500);
  }
}
