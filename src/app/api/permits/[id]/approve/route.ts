import { NextRequest } from 'next/server';
import { z } from 'zod';
import { executePermitTransition } from '@/lib/permits/action-handler';
import { errorResponse } from '@/lib/utils/response';

const approveSchema = z.object({
  comment: z.string().optional(),
  signature: z.string().optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const parsed = approveSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse('VALIDATION_ERROR', 'Invalid approval input', 422);
  }

  return executePermitTransition(req, id, {
    type: 'approve',
    comment: parsed.data.comment,
    signatureData: parsed.data.signature,
  });
}
