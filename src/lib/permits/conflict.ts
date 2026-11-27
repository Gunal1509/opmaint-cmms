import { PermitCore, PermitStatus } from './types';

export interface ConflictCheckResult {
  hasConflict: boolean;
  conflictingPermit?: {
    id: string;
    permitNumber: string;
    typeId: string;
    status: PermitStatus;
    workDescription: string;
    plannedStart: Date;
    plannedEnd: Date;
    areaId: string;
    equipmentId: string | null;
  };
  severity: 'WARNING' | 'CRITICAL' | 'NONE';
  message?: string;
}

/**
 * Checks for safety conflicts between permits operating in the same area or on the same equipment.
 * In chemical and manufacturing plants, simultaneous operations (SIMOPS) like Hot Work (flame/sparks)
 * alongside Confined Space Entry (volatile solvent/gas vapors) present severe catastrophic explosion risks.
 */
export function checkPermitConflict(
  targetPermit: {
    id?: string;
    typeId: string;
    areaId: string;
    equipmentId?: string | null;
    plannedStart: Date;
    plannedEnd: Date;
  },
  existingPermits: Array<{
    id: string;
    permitNumber: string;
    typeId: string;
    status: PermitStatus;
    workDescription: string;
    plannedStart: Date;
    plannedEnd: Date;
    areaId: string;
    equipmentId: string | null;
  }>
): ConflictCheckResult {
  // We only check for active/approved/pending permits
  const relevantStatuses: PermitStatus[] = ['PENDING_APPROVAL', 'APPROVED', 'ACTIVE'];

  // Rule 1: Hot Work + Confined Space in same area or on same equipment
  const isHotWork = targetPermit.typeId === 'HOT_WORK';
  const isConfinedSpace = targetPermit.typeId === 'CONFINED_SPACE';

  if (!isHotWork && !isConfinedSpace) {
    return { hasConflict: false, severity: 'NONE' };
  }

  const oppositeTypeId = isHotWork ? 'CONFINED_SPACE' : 'HOT_WORK';

  for (const p of existingPermits) {
    // Skip checking self
    if (targetPermit.id && p.id === targetPermit.id) continue;

    // Check status
    if (!relevantStatuses.includes(p.status)) continue;

    // Check type match
    if (p.typeId !== oppositeTypeId) continue;

    // Check location match (either same equipment or same area)
    const sameEquipment = targetPermit.equipmentId && p.equipmentId && targetPermit.equipmentId === p.equipmentId;
    const sameArea = targetPermit.areaId === p.areaId;

    if (!sameEquipment && !sameArea) continue;

    // Check time window overlap: StartA < EndB && EndA > StartB
    const tStart = new Date(targetPermit.plannedStart).getTime();
    const tEnd = new Date(targetPermit.plannedEnd).getTime();
    const pStart = new Date(p.plannedStart).getTime();
    const pEnd = new Date(p.plannedEnd).getTime();

    const overlaps = tStart < pEnd && tEnd > pStart;

    if (overlaps) {
      const locationText = sameEquipment ? 'the exact same equipment' : 'the same processing area';
      return {
        hasConflict: true,
        severity: 'CRITICAL',
        conflictingPermit: p,
        message: `SIMOPS HAZARD WARNING: A ${p.typeId.replace('_', ' ')} permit (${p.permitNumber} - ${p.status}) overlaps this time window on ${locationText}. Hot work ignition sources and confined space volatile vapors present an extreme fire/explosion risk.`,
      };
    }
  }

  return { hasConflict: false, severity: 'NONE' };
}
