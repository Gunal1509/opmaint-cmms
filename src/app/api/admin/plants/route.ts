import { NextRequest } from 'next/server';
import { db, plants, areas } from '@/lib/db';
import { getSessionUser } from '@/lib/auth/session';
import { errorResponse, successResponse } from '@/lib/utils/response';
import { MOCK_PLANTS } from '@/lib/db/mock-store';

export async function GET(req: NextRequest) {
  try {
    const actor = await getSessionUser(req);
    if (!actor) {
      return errorResponse('UNAUTHORIZED', 'Authentication required', 401);
    }

    try {
      const allPlants = await db.select().from(plants);
      const allAreas = await db.select().from(areas);

      const result = allPlants.map((p) => ({
        ...p,
        areas: allAreas.filter((a) => a.plantId === p.id),
      }));

      return successResponse({ plants: result });
    } catch (dbErr: any) {
      console.warn('DB select failed, returning MOCK_PLANTS:', dbErr.message);
      return successResponse({ plants: MOCK_PLANTS });
    }
  } catch (err: any) {
    return errorResponse('INTERNAL_ERROR', err.message, 500);
  }
}
