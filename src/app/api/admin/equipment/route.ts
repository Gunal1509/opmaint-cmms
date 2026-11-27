import { NextRequest } from 'next/server';
import { db, equipment, areas, plants } from '@/lib/db';
import { eq } from 'drizzle-orm';
import { getSessionUser } from '@/lib/auth/session';
import { errorResponse, successResponse } from '@/lib/utils/response';

export async function GET(req: NextRequest) {
  try {
    const actor = await getSessionUser(req);
    if (!actor) {
      return errorResponse('UNAUTHORIZED', 'Authentication required', 401);
    }

    const rows = await db
      .select({
        equipment: equipment,
        areaName: areas.name,
        areaCode: areas.code,
        plantId: areas.plantId,
        plantName: plants.name,
      })
      .from(equipment)
      .leftJoin(areas, eq(equipment.areaId, areas.id))
      .leftJoin(plants, eq(areas.plantId, plants.id));

    return successResponse({
      equipment: rows.map((r) => ({
        ...r.equipment,
        areaName: r.areaName,
        areaCode: r.areaCode,
        plantName: r.plantName,
        plantId: r.plantId,
      })),
    });
  } catch (err: any) {
    return errorResponse('INTERNAL_ERROR', err.message, 500);
  }
}
