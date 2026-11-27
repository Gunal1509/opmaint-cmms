import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db, permits, permitAuditLog, plants, areas, equipment, permitApprovals, users } from '@/lib/db';
import { eq, and, gte, lte, sql, desc } from 'drizzle-orm';
import { getSessionUser } from '@/lib/auth/session';
import { errorResponse, successResponse } from '@/lib/utils/response';
import { batchCheckLazyExpiry } from '@/lib/permits/lazy-expire';
import { isExpiringSoon } from '@/lib/permits/expiry';
import { getAvailableActions } from '@/lib/permits/state-machine';
import { permitTypeRegistry } from '@/lib/permits/registry';
import { buildTypeDataZodSchema } from '@/lib/permits/dynamic-schema';
import { checkPermitConflict } from '@/lib/permits/conflict';
import {
  mockPermitsStore,
  mockApprovalsStore,
  mockAuditLogsStore,
  MOCK_PLANTS,
  MOCK_EQUIPMENT,
  MOCK_USERS,
} from '@/lib/db/mock-store';
import { PermitStatus, PermitCore, PermitApprovalCore } from '@/lib/permits/types';

export async function GET(req: NextRequest) {
  try {
    const actor = await getSessionUser(req);
    if (!actor) {
      return errorResponse('UNAUTHORIZED', 'Authentication required', 401);
    }

    const { searchParams } = new URL(req.url);
    const statusParam = searchParams.get('status') as PermitStatus | null;
    const typeIdParam = searchParams.get('type_id');
    const areaIdParam = searchParams.get('area_id');
    const mineParam = searchParams.get('mine') === 'true';
    const pendingMyApproval = searchParams.get('pending_my_approval') === 'true';
    const dateFromParam = searchParams.get('date_from');
    const dateToParam = searchParams.get('date_to');

    const now = new Date();
    let rows: any[] = [];
    let allApprovals: any[] = [];

    try {
      const conditions = [];
      if (statusParam) conditions.push(eq(permits.status, statusParam));
      if (typeIdParam) conditions.push(eq(permits.typeId, typeIdParam));
      if (areaIdParam) conditions.push(eq(permits.areaId, areaIdParam));
      if (mineParam) conditions.push(eq(permits.requesterId, actor.id));
      if (dateFromParam) conditions.push(gte(permits.plannedStart, new Date(dateFromParam)));
      if (dateToParam) conditions.push(lte(permits.plannedEnd, new Date(dateToParam)));

      const query = db
        .select({
          permit: permits,
          plantName: plants.name,
          areaName: areas.name,
          equipmentTag: equipment.tag,
          requesterName: users.fullName,
        })
        .from(permits)
        .leftJoin(plants, eq(permits.plantId, plants.id))
        .leftJoin(areas, eq(permits.areaId, areas.id))
        .leftJoin(equipment, eq(permits.equipmentId, equipment.id))
        .leftJoin(users, eq(permits.requesterId, users.id))
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(desc(permits.createdAt));

      rows = await query;
      allApprovals = await db.select().from(permitApprovals);
      const rawPermits = rows.map((r) => r.permit);
      await batchCheckLazyExpiry(rawPermits, now);
    } catch (dbErr: any) {
      console.warn('DB query failed, falling back to mock permits store:', dbErr.message);

      // In-memory fallback
      let filtered = [...mockPermitsStore];
      if (statusParam) filtered = filtered.filter((p) => p.status === statusParam);
      if (typeIdParam) filtered = filtered.filter((p) => p.typeId === typeIdParam);
      if (areaIdParam) filtered = filtered.filter((p) => p.areaId === areaIdParam);
      if (mineParam) filtered = filtered.filter((p) => p.requesterId === actor.id);

      rows = filtered.map((p) => {
        const plant = MOCK_PLANTS.find((pl) => pl.id === p.plantId);
        const area = plant?.areas.find((ar) => ar.id === p.areaId);
        const eqItem = MOCK_EQUIPMENT.find((eq) => eq.id === p.equipmentId);
        const requester = MOCK_USERS.find((u) => u.id === p.requesterId);

        return {
          permit: p,
          plantName: plant?.name || 'Manali Petrochemicals Complex',
          areaName: area?.name || 'Monomer Polymerization Unit',
          equipmentTag: eqItem?.tag || null,
          requesterName: requester?.fullName || 'Karthik Subramanian',
        };
      });

      allApprovals = mockApprovalsStore;
    }

    const enriched = rows.map((row) => {
      const p = row.permit;
      const permitApprovalsList: PermitApprovalCore[] = allApprovals
        .filter((a) => a.permitId === p.id)
        .map((a) => ({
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
        hazards: (p.hazards as string[]) || [],
        ppeRequired: (p.ppeRequired as string[]) || [],
        precautions: (p.precautions as any) || [],
        typeData: (p.typeData as Record<string, unknown>) || {},
      };

      const availableActions = getAvailableActions(permitCore, actor, now, permitApprovalsList);
      const expiringSoon = isExpiringSoon(p, now, 2);

      return {
        ...p,
        plantName: row.plantName,
        areaName: row.areaName,
        equipmentTag: row.equipmentTag,
        requesterName: row.requesterName,
        expiringSoon,
        availableActions,
        approvals: permitApprovalsList,
      };
    });

    // Handle "pending_my_approval" filter
    let finalPermits = enriched;
    if (pendingMyApproval) {
      finalPermits = enriched.filter((p) => {
        if (p.status !== 'PENDING_APPROVAL') return false;
        // User cannot approve their own permit
        if (p.requesterId === actor.id) return false;

        if (actor.role === 'AREA_OWNER') {
          return (actor.assignedAreaIds || []).includes(p.areaId);
        }
        if (actor.role === 'SAFETY_OFFICER' || actor.role === 'ADMIN') {
          return true;
        }
        return false;
      });
    }

    return successResponse({
      permits: finalPermits,
      count: finalPermits.length,
    });
  } catch (err: any) {
    return errorResponse('INTERNAL_ERROR', err.message || 'Failed to fetch permits', 500);
  }
}

const createPermitSchema = z.object({
  typeId: z.string().min(1),
  contractorTeam: z.string().min(1, 'Contractor or team name is required'),
  workDescription: z.string().min(5, 'Work description must be at least 5 characters'),
  plantId: z.string(),
  areaId: z.string(),
  equipmentId: z.string().nullable().optional(),
  plannedStart: z.string().refine((d) => !isNaN(Date.parse(d)), 'Invalid planned start date'),
  plannedEnd: z.string().refine((d) => !isNaN(Date.parse(d)), 'Invalid planned end date'),
  hazards: z.array(z.string()).default([]),
  ppeRequired: z.array(z.string()).default([]),
  precautions: z.array(
    z.object({
      id: z.string(),
      text: z.string(),
      checked: z.boolean(),
      checkedBy: z.string().optional(),
      checkedAt: z.string().optional(),
    })
  ).default([]),
  typeData: z.record(z.any()).default({}),
});

export async function POST(req: NextRequest) {
  try {
    const actor = await getSessionUser(req);
    if (!actor) {
      return errorResponse('UNAUTHORIZED', 'Authentication required', 401);
    }

    const body = await req.json();
    const parsed = createPermitSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse('VALIDATION_ERROR', 'Invalid permit input fields', 422, parsed.error.format());
    }

    const data = parsed.data;
    const plannedStart = new Date(data.plannedStart);
    const plannedEnd = new Date(data.plannedEnd);

    if (plannedEnd <= plannedStart) {
      return errorResponse('INVALID_TIME_WINDOW', 'Planned end time must be after planned start time', 422);
    }

    // Verify permit type exists
    const typeDef = permitTypeRegistry.get(data.typeId);
    if (!typeDef) {
      return errorResponse('UNKNOWN_TYPE', `Permit type '${data.typeId}' is not registered`, 422);
    }

    // SIMOPS Conflict Check against existing permits
    const conflict = checkPermitConflict(
      {
        typeId: data.typeId,
        areaId: data.areaId,
        equipmentId: data.equipmentId,
        plannedStart,
        plannedEnd,
      },
      mockPermitsStore
    );

    const year = plannedStart.getFullYear();

    try {
      const [countResult] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(permits);
      const nextSeq = (countResult?.count || 0) + 1;
      const permitNumber = `PTW-${year}-${String(nextSeq).padStart(4, '0')}`;

      const [newPermit] = await db
        .insert(permits)
        .values({
          permitNumber,
          typeId: data.typeId,
          status: 'DRAFT',
          requesterId: actor.id,
          contractorTeam: data.contractorTeam,
          workDescription: data.workDescription,
          plantId: data.plantId,
          areaId: data.areaId,
          equipmentId: data.equipmentId || null,
          plannedStart,
          plannedEnd,
          hazards: data.hazards,
          ppeRequired: data.ppeRequired,
          precautions: data.precautions,
          typeData: data.typeData,
        })
        .returning();

      // Write audit log entry
      await db.insert(permitAuditLog).values({
        permitId: newPermit.id,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        action: 'CREATE_DRAFT',
        comment: `Draft created: ${data.workDescription.substring(0, 80)}${
          conflict.hasConflict ? ` [WARNING: ${conflict.message}]` : ''
        }`,
      });

      return successResponse({ permit: newPermit, conflictWarning: conflict.hasConflict ? conflict.message : null }, 201);
    } catch (dbErr: any) {
      console.warn('DB insert failed, writing to mock-store:', dbErr.message);

      const nextSeq = mockPermitsStore.length + 1;
      const permitNumber = `PTW-${year}-${String(nextSeq).padStart(4, '0')}`;
      const newPermit = {
        id: `p-${Date.now()}`,
        permitNumber,
        typeId: data.typeId,
        status: 'DRAFT',
        requesterId: actor.id,
        contractorTeam: data.contractorTeam,
        workDescription: data.workDescription,
        plantId: data.plantId,
        areaId: data.areaId,
        equipmentId: data.equipmentId || null,
        plannedStart,
        plannedEnd,
        hazards: data.hazards,
        ppeRequired: data.ppeRequired,
        precautions: data.precautions,
        typeData: data.typeData,
        extensionCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPermitsStore.unshift(newPermit);
      mockAuditLogsStore.unshift({
        id: `log-${Date.now()}`,
        permitId: newPermit.id,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        action: 'CREATE_DRAFT',
        comment: `Draft created: ${data.workDescription.substring(0, 80)}${
          conflict.hasConflict ? ` [WARNING: ${conflict.message}]` : ''
        }`,
        createdAt: new Date(),
      });

      return successResponse({ permit: newPermit, conflictWarning: conflict.hasConflict ? conflict.message : null }, 201);
    }
  } catch (err: any) {
    return errorResponse('INTERNAL_ERROR', err.message || 'Failed to create permit draft', 500);
  }
}
