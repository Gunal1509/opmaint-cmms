import { NextRequest } from 'next/server';
import { successResponse } from '@/lib/utils/response';
import { COOKIE_NAME } from '@/lib/auth/session';

export async function POST(_req: NextRequest) {
  const res = successResponse({ message: 'Logged out successfully' });
  res.cookies.set(COOKIE_NAME, '', {
    httpOnly: true,
    expires: new Date(0),
    path: '/',
  });
  return res;
}
