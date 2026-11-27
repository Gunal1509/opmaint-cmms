import { NextRequest } from 'next/server';
import { executePermitTransition } from '@/lib/permits/action-handler';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return executePermitTransition(req, id, { type: 'activate' });
}
