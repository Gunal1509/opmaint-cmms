import { db, permits, permitAuditLog } from '../db';
import { eq, and, inArray, lte } from 'drizzle-orm';
import { isPermitExpired } from './expiry';
import { PermitStatus } from './types';

/**
 * Lazy Expiry Check for a single permit.
 * Evaluates whether an active/approved/suspended permit has elapsed.
 * If so, marks it EXPIRED in the database and creates an immutable audit record from SYSTEM.
 */
export async function checkAndApplyLazyExpiry<T extends { id: string; status: PermitStatus; plannedEnd: Date }>(
  permit: T,
  now: Date = new Date()
): Promise<T> {
  if (isPermitExpired(permit, now)) {
    // Apply update to DB
    await db
      .update(permits)
      .set({
        status: 'EXPIRED',
        updatedAt: now,
      })
      .where(eq(permits.id, permit.id));

    // Write immutable audit log from SYSTEM
    await db.insert(permitAuditLog).values({
      permitId: permit.id,
      actorName: 'SYSTEM',
      actorRole: 'SYSTEM',
      action: 'EXPIRE',
      comment: `Permit auto-expired lazily on read/write: validity window ended at ${new Date(permit.plannedEnd).toISOString()}`,
    });

    // Mutate in-memory status
    permit.status = 'EXPIRED';
  }
  return permit;
}

/**
 * Batch lazy expiry sweep for multiple permits (e.g. in list endpoint).
 */
export async function batchCheckLazyExpiry<T extends { id: string; status: PermitStatus; plannedEnd: Date }>(
  items: T[],
  now: Date = new Date()
): Promise<T[]> {
  const expiredIds: string[] = [];

  for (const item of items) {
    if (isPermitExpired(item, now)) {
      expiredIds.push(item.id);
      item.status = 'EXPIRED';
    }
  }

  if (expiredIds.length > 0) {
    await db
      .update(permits)
      .set({
        status: 'EXPIRED',
        updatedAt: now,
      })
      .where(inArray(permits.id, expiredIds));

    for (const id of expiredIds) {
      await db.insert(permitAuditLog).values({
        permitId: id,
        actorName: 'SYSTEM',
        actorRole: 'SYSTEM',
        action: 'EXPIRE',
        comment: 'Permit auto-expired lazily during list query: validity window elapsed',
      });
    }
  }

  return items;
}
