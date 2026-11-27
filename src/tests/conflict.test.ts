import { describe, it, expect } from 'vitest';
import { checkPermitConflict } from '../lib/permits/conflict';

describe('SIMOPS Conflict Detection', () => {
  const baseTime = new Date('2026-03-30T10:00:00Z');
  const t10 = new Date(baseTime);
  const t12 = new Date(baseTime.getTime() + 2 * 3600000);
  const t14 = new Date(baseTime.getTime() + 4 * 3600000);
  const t16 = new Date(baseTime.getTime() + 6 * 3600000);

  const existingCS = {
    id: 'p-cs-01',
    permitNumber: 'PTW-2026-0002',
    typeId: 'CONFINED_SPACE',
    status: 'ACTIVE' as const,
    workDescription: 'Solvent vessel cleaning',
    plannedStart: t10,
    plannedEnd: t14,
    areaId: 'area-solvent',
    equipmentId: 'eq-tk-201',
  };

  it('detects critical conflict when Hot Work overlaps Confined Space in same area', () => {
    const hotWork = {
      typeId: 'HOT_WORK',
      areaId: 'area-solvent',
      equipmentId: 'eq-tk-201',
      plannedStart: t12,
      plannedEnd: t16,
    };

    const result = checkPermitConflict(hotWork, [existingCS]);
    expect(result.hasConflict).toBe(true);
    expect(result.severity).toBe('CRITICAL');
    expect(result.conflictingPermit?.permitNumber).toBe('PTW-2026-0002');
    expect(result.message).toContain('SIMOPS HAZARD WARNING');
  });

  it('detects no conflict if time windows do not overlap', () => {
    const hotWork = {
      typeId: 'HOT_WORK',
      areaId: 'area-solvent',
      equipmentId: 'eq-tk-201',
      plannedStart: t14, // Starts when CS ends
      plannedEnd: t16,
    };

    const result = checkPermitConflict(hotWork, [existingCS]);
    expect(result.hasConflict).toBe(false);
  });

  it('detects no conflict if permits are in different areas', () => {
    const hotWork = {
      typeId: 'HOT_WORK',
      areaId: 'area-monomer', // Different area
      equipmentId: 'eq-pr-12',
      plannedStart: t12,
      plannedEnd: t16,
    };

    const result = checkPermitConflict(hotWork, [existingCS]);
    expect(result.hasConflict).toBe(false);
  });

  it('detects no conflict if existing permit is CLOSED or EXPIRED', () => {
    const closedCS = {
      ...existingCS,
      status: 'CLOSED_VERIFIED' as const,
    };

    const hotWork = {
      typeId: 'HOT_WORK',
      areaId: 'area-solvent',
      equipmentId: 'eq-tk-201',
      plannedStart: t12,
      plannedEnd: t16,
    };

    const result = checkPermitConflict(hotWork, [closedCS]);
    expect(result.hasConflict).toBe(false);
  });
});
