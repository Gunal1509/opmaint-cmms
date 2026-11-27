import { NextRequest } from 'next/server';
import { db, areas, equipment, areaOwners, users } from '@/lib/db';
import { eq } from 'drizzle-orm';
import { getSessionUser } from '@/lib/auth/session';
import { errorResponse, successResponse } from '@/lib/utils/response';

export async function GET(req: NextRequest) {
  try {
    const actor = await getSessionUser(req);
    if (!actor) {
      return errorResponse('UNAUTHORIZED', 'Authentication required', 401);
    }

    const allAreas = await db.select().from(areas);
    const allEquipment = await db.select().from(equipment);
    const ownerships = await db
      .select({
        areaId: areaOwners.areaId,
        user: {
          id: users.id,
          fullName: users.fullName,
          email: users.email,
        },
      })
      .from(areaOwners)
      .leftJoin(users, eq(areaOwners.userId, users.id));

    const result = allAreas.map((area) => ({
      ...area,
      equipment: allEquipment.filter((e) => e.areaId === area.id),
      owners: ownerships.filter((o) => o.areaId === area.id).map((o) => o.user),
    }));

    return successResponse({ areas: result });
  } catch (err: any) {
    return errorResponse('INTERNAL_ERROR', err.message, 500);
  }
}
