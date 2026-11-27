import { PermitStatus, PermitCore } from './types';

/**
 * Pure expiry evaluation functions with injectable clock.
 */

/**
 * Returns true if a permit should transition to EXPIRED.
 * Applicable only to active lifecycle states: APPROVED, ACTIVE, SUSPENDED.
 */
export function isPermitExpired(
  permit: { status: PermitStatus; plannedEnd: Date },
  now: Date = new Date()
): boolean {
  const eligibleStatuses: PermitStatus[] = ['APPROVED', 'ACTIVE', 'SUSPENDED'];
  if (!eligibleStatuses.includes(permit.status)) {
    return false;
  }
  return now.getTime() >= new Date(permit.plannedEnd).getTime();
}

/**
 * Returns true if an ACTIVE permit is expiring within the specified window (default 2 hours).
 */
export function isExpiringSoon(
  permit: { status: PermitStatus; plannedEnd: Date },
  now: Date = new Date(),
  thresholdHours: number = 2
): boolean {
  if (permit.status !== 'ACTIVE') {
    return false;
  }
  const nowMs = now.getTime();
  const endMs = new Date(permit.plannedEnd).getTime();
  const diffMs = endMs - nowMs;
  return diffMs > 0 && diffMs <= thresholdHours * 60 * 60 * 1000;
}

/**
 * Returns remaining milliseconds until plannedEnd. Negative if already elapsed.
 */
export function getRemainingTimeMs(plannedEnd: Date, now: Date = new Date()): number {
  return new Date(plannedEnd).getTime() - now.getTime();
}
