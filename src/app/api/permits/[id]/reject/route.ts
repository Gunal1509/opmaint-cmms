import { NextRequest } from 'next/server';
import { z } from 'zod';
import { executePermitTransition } from '@/lib/permits/action-handler';
import { errorResponse } from '@/lib/utils/response';

const rejectSchema = z.object({
  reason: z.string().min(1, 'Rejection reason is mandatory'),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const parsed = rejectSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse('MANDATORY_REASON_REQUIRED', 'Rejection reason is mandatory', 422);
  }

  return executePermitTransition(req, id, {
    type: 'reject',
    reason: parsed.data.reason,
  });
}
