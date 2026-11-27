import { NextRequest } from 'next/server';
import { getSessionUser } from '@/lib/auth/session';
import { errorResponse, successResponse } from '@/lib/utils/response';

export async function GET(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) {
    return errorResponse('UNAUTHORIZED', 'Not authenticated', 401);
  }
  return successResponse({ user });
}
