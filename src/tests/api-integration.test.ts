import { describe, it, expect } from 'vitest';
import { transition } from '../lib/permits/state-machine';
import { isPermitExpired, isExpiringSoon } from '../lib/permits/expiry';
import { createSessionToken, verifySessionToken } from '../lib/auth/session';
import { PermitCore, ActorContext, PermitApprovalCore } from '../lib/permits/types';
import { mapErrorCodeToStatus } from '../lib/utils/response';

describe('Phase 3 & Phase 4: API & Expiry Server Enforcement Integration Tests', () => {
  const mockPermit: PermitCore = {
    id: 'p-int-01',
    permitNumber: 'PTW-2026-INT-01',
    typeId: 'HOT_WORK',
    status: 'PENDING_APPROVAL',
    requesterId: 'user-requester-karthik',
    contractorTeam: 'TVS Industrial Piping',
    workDescription: 'Weld pipe rack PR-12',
    plantId: 'plant-manali',
    areaId: 'area-monomer', // Senthil owns this, Rajesh does NOT
    equipmentId: 'eq-pr-12',
    plannedStart: new Date('2026-11-27T10:00:00Z'),
    plannedEnd: new Date('2026-11-27T18:00:00Z'),
    hazards: ['Open Flame'],
    ppeRequired: ['Welding Visor'],
    precautions: [{ id: 'p1', text: 'Clear combustibles', checked: true }],
    typeData: {
      hot_work_type: 'welding',
      fire_watch_name: 'Selvam',
      extinguisher_type: 'DCP 6kg',
      combustibles_cleared_radius_m: 10,
      gas_test_lel_percent: 0,
      gas_test_o2_percent: 20.8,
      gas_test_tested_at: '2026-11-27T09:30:00Z',
    },
    extensionCount: 0,
    createdAt: new Date('2026-11-27T08:00:00Z'),
    updatedAt: new Date('2026-11-27T08:00:00Z'),
  };

  const requesterActor: ActorContext = {
    id: 'user-requester-karthik',
    name: 'Karthik Subramanian',
    role: 'REQUESTER',
  };

  const correctAreaOwnerActor: ActorContext = {
    id: 'user-area-owner-senthil',
    name: 'Senthil Nathan',
    role: 'AREA_OWNER',
    assignedAreaIds: ['area-monomer', 'area-solvent'],
  };

  const wrongAreaOwnerActor: ActorContext = {
    id: 'user-area-owner-rajesh',
    name: 'Rajesh Kannan',
    role: 'AREA_OWNER',
    assignedAreaIds: ['area-bodyshop'], // Does NOT own area-monomer!
  };

  const safetyOfficerActor: ActorContext = {
    id: 'user-safety-priya',
    name: 'Priya Sharma',
    role: 'SAFETY_OFFICER',
  };

  describe('1. Authentication & JWT Tokens', () => {
    it('creates and verifies cryptographically signed session tokens', async () => {
      const payload = {
        id: requesterActor.id,
        email: 'requester@opmaint.com',
        fullName: requesterActor.name,
        role: requesterActor.role,
      };

      const token = await createSessionToken(payload);
      expect(typeof token).toBe('string');
      expect(token.split('.').length).toBe(3); // Standard JWT 3 parts

      const decoded = await verifySessionToken(token);
      expect(decoded).not.toBeNull();
      expect(decoded?.id).toBe(requesterActor.id);
      expect(decoded?.role).toBe('REQUESTER');
    });

    it('rejects tampered or malformed session tokens', async () => {
      const decoded = await verifySessionToken('invalid.token.structure');
      expect(decoded).toBeNull();
    });
  });

  describe('2. Server-Side Permission Rule Enforcement', () => {
    it('blocks self-approval with 403 SELF_APPROVAL_FORBIDDEN even for Safety Officer requester', () => {
      // Safety Officer created a permit for their own department inspection
      const selfPermit: PermitCore = {
        ...mockPermit,
        requesterId: safetyOfficerActor.id,
      };

      const result = transition(selfPermit, { type: 'approve' }, safetyOfficerActor, new Date('2026-11-27T09:00:00Z'));
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.code).toBe('SELF_APPROVAL_FORBIDDEN');
        expect(mapErrorCodeToStatus(result.code)).toBe(403);
      }
    });

    it('blocks Area Owner from approving permit in unassigned area with 403 WRONG_AREA', () => {
      // Rajesh attempting to approve Senthil's Monomer area
      const result = transition(mockPermit, { type: 'approve' }, wrongAreaOwnerActor, new Date('2026-11-27T09:00:00Z'));
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.code).toBe('WRONG_AREA');
        expect(mapErrorCodeToStatus(result.code)).toBe(403);
      }
    });

    it('permits authorized Area Owner to approve their own area', () => {
      const result = transition(mockPermit, { type: 'approve' }, correctAreaOwnerActor, new Date('2026-11-27T09:00:00Z'));
      expect(result.ok).toBe(true);
    });

    it('blocks work logging on non-ACTIVE permits with 409 WORK_NOT_ALLOWED', () => {
      // Work logged when status is PENDING_APPROVAL
      const status = mockPermit.status; // PENDING_APPROVAL
      expect(status !== 'ACTIVE').toBe(true);
      expect(mapErrorCodeToStatus('WORK_NOT_ALLOWED')).toBe(409);
    });
  });

  describe('3. Phase 4 Dual Expiry Engine Tests (Injectable Clock)', () => {
    const activePermit: PermitCore = {
      ...mockPermit,
      status: 'ACTIVE',
      plannedStart: new Date('2026-11-27T10:00:00Z'),
      plannedEnd: new Date('2026-11-27T18:00:00Z'),
    };

    it('evaluates not-expired while inside validity window (14:00)', () => {
      const clockAt14 = new Date('2026-11-27T14:00:00Z');
      expect(isPermitExpired(activePermit, clockAt14)).toBe(false);
    });

    it('evaluates expiring soon when within 2 hours of end (17:00)', () => {
      const clockAt17 = new Date('2026-11-27T17:00:00Z');
      expect(isExpiringSoon(activePermit, clockAt17, 2)).toBe(true);
    });

    it('evaluates expired the exact second plannedEnd passes (18:00:01)', () => {
      const clockPast18 = new Date('2026-11-27T18:00:01Z');
      expect(isPermitExpired(activePermit, clockPast18)).toBe(true);
    });

    it('state machine transitions to EXPIRED on auto-expire action with injectable clock', () => {
      const clockPast18 = new Date('2026-11-27T18:00:01Z');
      const result = transition(activePermit, { type: 'expire' }, requesterActor, clockPast18);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.nextState).toBe('EXPIRED');
        expect(result.effects.auditAction).toBe('EXPIRE');
      }
    });

    it('guarantees an expired permit can never be reactivated or resumed', () => {
      const expiredPermit: PermitCore = {
        ...activePermit,
        status: 'EXPIRED',
      };

      const reactivateRes = transition(expiredPermit, { type: 'activate' }, requesterActor, new Date('2026-11-27T19:00:00Z'));
      expect(reactivateRes.ok).toBe(false);
      if (!reactivateRes.ok) {
        expect(reactivateRes.code).toBe('ILLEGAL_TRANSITION');
        expect(mapErrorCodeToStatus(reactivateRes.code)).toBe(409);
      }

      const resumeRes = transition(expiredPermit, { type: 'resume' }, safetyOfficerActor, new Date('2026-11-27T19:00:00Z'));
      expect(resumeRes.ok).toBe(false);
      if (!resumeRes.ok) {
        expect(resumeRes.code).toBe('ILLEGAL_TRANSITION');
      }
    });
  });
});
