import { NextRequest } from 'next/server';
import { z } from 'zod';
import { executePermitTransition } from '@/lib/permits/action-handler';
import { errorResponse } from '@/lib/utils/response';

const closeSchema = z.object({
  completionNotes: z.string().min(1, 'Completion notes are mandatory for permit closure'),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const parsed = closeSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse('MANDATORY_REASON_REQUIRED', 'Completion notes documenting area clearance are mandatory', 422);
  }

  return executePermitTransition(req, id, {
    type: 'close',
    completionNotes: parsed.data.completionNotes,
  });
}
