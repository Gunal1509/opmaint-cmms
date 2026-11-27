import { NextRequest } from 'next/server';
import { z } from 'zod';
import { executePermitTransition } from '@/lib/permits/action-handler';

const verifySchema = z.object({
  comment: z.string().optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const parsed = verifySchema.safeParse(body);

  return executePermitTransition(req, id, {
    type: 'verify',
    comment: parsed.success ? parsed.data.comment : undefined,
  });
}
