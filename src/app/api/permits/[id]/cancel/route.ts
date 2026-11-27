import { NextRequest } from 'next/server';
import { z } from 'zod';
import { executePermitTransition } from '@/lib/permits/action-handler';
import { errorResponse } from '@/lib/utils/response';

const cancelSchema = z.object({
  reason: z.string().min(1, 'Cancellation reason is mandatory'),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const parsed = cancelSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse('MANDATORY_REASON_REQUIRED', 'Cancellation reason is mandatory', 422);
  }

  return executePermitTransition(req, id, {
    type: 'cancel',
    reason: parsed.data.reason,
  });
}
