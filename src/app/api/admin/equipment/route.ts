import { NextRequest } from 'next/server';
import { db, equipment, areas, plants } from '@/lib/db';
import { eq } from 'drizzle-orm';
import { getSessionUser } from '@/lib/auth/session';
import { errorResponse, successResponse } from '@/lib/utils/response';
import { MOCK_EQUIPMENT, MOCK_PLANTS } from '@/lib/db/mock-store';

export async function GET(req: NextRequest) {
  try {
    const actor = await getSessionUser(req);
    if (!actor) {
      return errorResponse('UNAUTHORIZED', 'Authentication required', 401);
    }

    try {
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
    } catch (dbErr: any) {
      console.warn('DB select failed, returning MOCK_EQUIPMENT:', dbErr.message);
      const enriched = MOCK_EQUIPMENT.map((eqItem) => {
        let plantName = 'Manali Petrochemicals Complex';
        let plantId = 'plant-che-01';
        let areaName = 'Monomer Polymerization Unit';
        for (const pl of MOCK_PLANTS) {
          const matchedArea = pl.areas.find((ar) => ar.id === eqItem.areaId);
          if (matchedArea) {
            plantName = pl.name;
            plantId = pl.id;
            areaName = matchedArea.name;
            break;
          }
        }
        return {
          ...eqItem,
          areaName,
          areaCode: eqItem.areaId.toUpperCase(),
          plantName,
          plantId,
        };
      });
      return successResponse({ equipment: enriched });
    }
  } catch (err: any) {
    return errorResponse('INTERNAL_ERROR', err.message, 500);
  }
}
