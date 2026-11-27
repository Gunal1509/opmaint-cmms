import { describe, it, expect } from 'vitest';
import { transition, getAvailableActions } from '../lib/permits/state-machine';
import { PermitCore, PermitApprovalCore, ActorContext, StateMachineAction } from '../lib/permits/types';
import { isPermitExpired, isExpiringSoon } from '../lib/permits/expiry';

describe('Permit to Work - Pure State Machine', () => {
  const basePermit: PermitCore = {
    id: 'p-100',
    permitNumber: 'PTW-2026-TEST',
    typeId: 'HOT_WORK',
    status: 'DRAFT',
    requesterId: 'user-requester',
    contractorTeam: 'Test Contractors',
    workDescription: 'Weld pipe joint',
    plantId: 'plant-1',
    areaId: 'area-1',
    equipmentId: 'eq-1',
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
    id: 'user-requester',
    name: 'Karthik',
    role: 'REQUESTER',
  };

  const areaOwnerActor: ActorContext = {
    id: 'user-area-owner',
    name: 'Senthil',
    role: 'AREA_OWNER',
    assignedAreaIds: ['area-1'],
  };

  const wrongAreaOwnerActor: ActorContext = {
    id: 'user-wrong-owner',
    name: 'Rajesh',
    role: 'AREA_OWNER',
    assignedAreaIds: ['area-2'], // Does NOT own area-1
  };

  const safetyOfficerActor: ActorContext = {
    id: 'user-safety',
    name: 'Priya',
    role: 'SAFETY_OFFICER',
  };

  const adminActor: ActorContext = {
    id: 'user-admin',
    name: 'Anand',
    role: 'ADMIN',
  };

  const nowDuringWork = new Date('2026-11-27T12:00:00Z');
  const nowBeforeStart = new Date('2026-11-27T09:00:00Z');
  const nowAfterEnd = new Date('2026-11-27T19:00:00Z');

  describe('1. Legal Transitions Lifecycle', () => {
    it('DRAFT -> PENDING_APPROVAL via submit by requester', () => {
      const res = transition(basePermit, { type: 'submit' }, requesterActor, nowBeforeStart);
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.nextState).toBe('PENDING_APPROVAL');
        expect(res.effects.auditAction).toBe('SUBMIT');
      }
    });

    it('PENDING_APPROVAL -> PENDING_APPROVAL on partial approval (1 of 2)', () => {
      const permit: PermitCore = { ...basePermit, status: 'PENDING_APPROVAL' };
      const res = transition(
        permit,
        { type: 'approve', comment: 'Area isolated' },
        areaOwnerActor,
        nowBeforeStart,
        []
      );
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.nextState).toBe('PENDING_APPROVAL'); // Still waiting for Safety Officer
        expect(res.effects.approvalUpdate?.status).toBe('APPROVED');
      }
    });

    it('PENDING_APPROVAL -> APPROVED when all required approvers approve', () => {
      const permit: PermitCore = { ...basePermit, status: 'PENDING_APPROVAL' };
      const existingApprovals: PermitApprovalCore[] = [
        {
          id: 'app-1',
          permitId: permit.id,
          approverId: areaOwnerActor.id,
          approverRole: 'AREA_OWNER',
          status: 'APPROVED',
        },
      ];

      const res = transition(
        permit,
        { type: 'approve', comment: 'Safety checks clear' },
        safetyOfficerActor,
        nowBeforeStart,
        existingApprovals
      );
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.nextState).toBe('APPROVED');
        expect(res.effects.auditAction).toBe('ALL_APPROVED');
      }
    });

    it('PENDING_APPROVAL -> REJECTED when any approver rejects with reason', () => {
      const permit: PermitCore = { ...basePermit, status: 'PENDING_APPROVAL' };
      const res = transition(
        permit,
        { type: 'reject', reason: 'Combustible gases detected nearby' },
        safetyOfficerActor,
        nowBeforeStart
      );
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.nextState).toBe('REJECTED');
        expect(res.effects.rejectionReason).toBe('Combustible gases detected nearby');
      }
    });

    it('APPROVED -> ACTIVE via activate when start time reached and all approvals present', () => {
      const permit: PermitCore = { ...basePermit, status: 'APPROVED' };
      const allApprovals: PermitApprovalCore[] = [
        { id: '1', permitId: permit.id, approverId: 'ao', approverRole: 'AREA_OWNER', status: 'APPROVED' },
        { id: '2', permitId: permit.id, approverId: 'so', approverRole: 'SAFETY_OFFICER', status: 'APPROVED' },
      ];

      const res = transition(permit, { type: 'activate' }, requesterActor, nowDuringWork, allApprovals);
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.nextState).toBe('ACTIVE');
      }
    });

    it('ACTIVE -> SUSPENDED via suspend with reason by safety officer', () => {
      const permit: PermitCore = { ...basePermit, status: 'ACTIVE' };
      const res = transition(
        permit,
        { type: 'suspend', reason: 'High wind speed detected' },
        safetyOfficerActor,
        nowDuringWork
      );
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.nextState).toBe('SUSPENDED');
        expect(res.effects.suspensionReason).toBe('High wind speed detected');
      }
    });

    it('SUSPENDED -> ACTIVE via resume by safety officer before window end', () => {
      const permit: PermitCore = { ...basePermit, status: 'SUSPENDED' };
      const res = transition(permit, { type: 'resume' }, safetyOfficerActor, nowDuringWork);
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.nextState).toBe('ACTIVE');
      }
    });

    it('ACTIVE -> CLOSED via close with completion notes by requester', () => {
      const permit: PermitCore = { ...basePermit, status: 'ACTIVE' };
      const res = transition(
        permit,
        { type: 'close', completionNotes: 'Work completed, tools cleared' },
        requesterActor,
        nowDuringWork
      );
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.nextState).toBe('CLOSED');
        expect(res.effects.completionNotes).toBe('Work completed, tools cleared');
      }
    });

    it('CLOSED -> CLOSED_VERIFIED via verify by safety officer', () => {
      const permit: PermitCore = { ...basePermit, status: 'CLOSED' };
      const res = transition(
        permit,
        { type: 'verify', comment: 'Site inspected, housekeeping verified' },
        safetyOfficerActor,
        nowDuringWork
      );
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.nextState).toBe('CLOSED_VERIFIED');
      }
    });

    it('APPROVED/ACTIVE/SUSPENDED -> EXPIRED when validity window has passed', () => {
      const activePermit: PermitCore = { ...basePermit, status: 'ACTIVE' };
      const res = transition(activePermit, { type: 'expire' }, requesterActor, nowAfterEnd);
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.nextState).toBe('EXPIRED');
      }
    });

    it('Any non-terminal state -> CANCELLED with reason', () => {
      const permit: PermitCore = { ...basePermit, status: 'PENDING_APPROVAL' };
      const res = transition(
        permit,
        { type: 'cancel', reason: 'Job postponed by client' },
        requesterActor,
        nowBeforeStart
      );
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.nextState).toBe('CANCELLED');
      }
    });
  });

  describe('2. Critical Safety & Permission Invariants', () => {
    it('CRITICAL RULE: No person can approve their own permit, even Admin or Safety Officer', () => {
      // Create permit where requester is user-safety
      const selfSafetyPermit: PermitCore = {
        ...basePermit,
        requesterId: safetyOfficerActor.id,
        status: 'PENDING_APPROVAL',
      };

      const res = transition(
        selfSafetyPermit,
        { type: 'approve' },
        safetyOfficerActor,
        nowBeforeStart
      );
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.code).toBe('SELF_APPROVAL_FORBIDDEN');
      }

      // Also test for Admin requesting own permit
      const selfAdminPermit: PermitCore = {
        ...basePermit,
        requesterId: adminActor.id,
        status: 'PENDING_APPROVAL',
      };

      const resAdmin = transition(
        selfAdminPermit,
        { type: 'approve' },
        adminActor,
        nowBeforeStart
      );
      expect(resAdmin.ok).toBe(false);
      if (!resAdmin.ok) {
        expect(resAdmin.code).toBe('SELF_APPROVAL_FORBIDDEN');
      }
    });

    it('CRITICAL RULE: Area Owner cannot approve permits for unassigned area', () => {
      const permit: PermitCore = { ...basePermit, areaId: 'area-1', status: 'PENDING_APPROVAL' };
      // wrongAreaOwnerActor has assignedAreaIds: ['area-2']
      const res = transition(
        permit,
        { type: 'approve' },
        wrongAreaOwnerActor,
        nowBeforeStart
      );
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.code).toBe('WRONG_AREA');
      }
    });

    it('CRITICAL RULE: Cannot activate before planned start time', () => {
      const permit: PermitCore = { ...basePermit, status: 'APPROVED' };
      const allApprovals: PermitApprovalCore[] = [
        { id: '1', permitId: permit.id, approverId: 'ao', approverRole: 'AREA_OWNER', status: 'APPROVED' },
        { id: '2', permitId: permit.id, approverId: 'so', approverRole: 'SAFETY_OFFICER', status: 'APPROVED' },
      ];

      // nowBeforeStart is 09:00, plannedStart is 10:00
      const res = transition(permit, { type: 'activate' }, requesterActor, nowBeforeStart, allApprovals);
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.code).toBe('BEFORE_START_TIME');
      }
    });

    it('CRITICAL RULE: Cannot activate with missing required approvals', () => {
      const permit: PermitCore = { ...basePermit, status: 'APPROVED' };
      // Only 1 approval present (AREA_OWNER), SAFETY_OFFICER missing
      const partialApprovals: PermitApprovalCore[] = [
        { id: '1', permitId: permit.id, approverId: 'ao', approverRole: 'AREA_OWNER', status: 'APPROVED' },
      ];

      const res = transition(permit, { type: 'activate' }, requesterActor, nowDuringWork, partialApprovals);
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.code).toBe('NOT_ALL_APPROVED');
      }
    });

    it('CRITICAL RULE: Expired permits can NEVER be reactivated or resumed', () => {
      const expiredPermit: PermitCore = { ...basePermit, status: 'EXPIRED' };

      const resActivate = transition(expiredPermit, { type: 'activate' }, requesterActor, nowDuringWork);
      expect(resActivate.ok).toBe(false);
      if (!resActivate.ok) {
        expect(resActivate.code).toBe('ILLEGAL_TRANSITION');
      }

      const resResume = transition(expiredPermit, { type: 'resume' }, safetyOfficerActor, nowDuringWork);
      expect(resResume.ok).toBe(false);
      if (!resResume.ok) {
        expect(resResume.code).toBe('ILLEGAL_TRANSITION');
      }
    });

    it('CRITICAL RULE: Resuming from SUSPENDED is blocked if window has already elapsed', () => {
      const suspendedPermit: PermitCore = { ...basePermit, status: 'SUSPENDED' };

      // nowAfterEnd is 19:00, plannedEnd was 18:00
      const res = transition(suspendedPermit, { type: 'resume' }, safetyOfficerActor, nowAfterEnd);
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.code).toBe('PERMIT_EXPIRED');
      }
    });

    it('CRITICAL RULE: Rejection requires a mandatory reason', () => {
      const permit: PermitCore = { ...basePermit, status: 'PENDING_APPROVAL' };
      const res = transition(permit, { type: 'reject', reason: '   ' }, safetyOfficerActor, nowBeforeStart);
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.code).toBe('MANDATORY_REASON_REQUIRED');
      }
    });

    it('CRITICAL RULE: Terminal states reject all actions', () => {
      const terminalStates = ['REJECTED', 'EXPIRED', 'CLOSED_VERIFIED', 'CANCELLED'] as const;
      const actions: StateMachineAction[] = [
        { type: 'submit' },
        { type: 'approve' },
        { type: 'activate' },
        { type: 'suspend', reason: 'test' },
        { type: 'resume' },
        { type: 'close', completionNotes: 'test' },
        { type: 'verify' },
        { type: 'cancel', reason: 'test' },
      ];

      for (const st of terminalStates) {
        const permit: PermitCore = { ...basePermit, status: st };
        for (const act of actions) {
          const res = transition(permit, act, safetyOfficerActor, nowDuringWork);
          expect(res.ok).toBe(false);
          if (!res.ok) {
            expect(res.code).toBe('ILLEGAL_TRANSITION');
          }
        }
      }
    });
  });

  describe('3. Expiry Functions with Injectable Clock', () => {
    it('correctly evaluates isPermitExpired based on plannedEnd and now', () => {
      const permit = {
        status: 'ACTIVE' as const,
        plannedEnd: new Date('2026-11-27T18:00:00Z'),
      };

      expect(isPermitExpired(permit, new Date('2026-11-27T17:59:59Z'))).toBe(false);
      expect(isPermitExpired(permit, new Date('2026-11-27T18:00:00Z'))).toBe(true);
      expect(isPermitExpired(permit, new Date('2026-11-27T18:30:00Z'))).toBe(true);
    });

    it('correctly detects isExpiringSoon when within 2 hour threshold', () => {
      const permit = {
        status: 'ACTIVE' as const,
        plannedEnd: new Date('2026-11-27T18:00:00Z'),
      };

      // 3 hours before -> not expiring soon
      expect(isExpiringSoon(permit, new Date('2026-11-27T15:00:00Z'), 2)).toBe(false);
      // 1 hour before -> YES expiring soon
      expect(isExpiringSoon(permit, new Date('2026-11-27T17:00:00Z'), 2)).toBe(true);
      // 10 minutes after -> already expired, not "expiring soon"
      expect(isExpiringSoon(permit, new Date('2026-11-27T18:10:00Z'), 2)).toBe(false);
    });
  });

  describe('4. getAvailableActions Helper', () => {
    it('returns submit for own draft and nothing else', () => {
      const actions = getAvailableActions(basePermit, requesterActor, nowBeforeStart);
      expect(actions).toContain('submit');
      expect(actions).toContain('cancel');
      expect(actions).not.toContain('approve');
      expect(actions).not.toContain('activate');
    });

    it('returns approve and reject for Area Owner on PENDING_APPROVAL permit in their area', () => {
      const pendingPermit: PermitCore = { ...basePermit, status: 'PENDING_APPROVAL' };
      const actions = getAvailableActions(pendingPermit, areaOwnerActor, nowBeforeStart);
      expect(actions).toContain('approve');
      expect(actions).toContain('reject');
      expect(actions).not.toContain('submit');
    });

    it('returns NO approve for wrong Area Owner', () => {
      const pendingPermit: PermitCore = { ...basePermit, status: 'PENDING_APPROVAL' };
      const actions = getAvailableActions(pendingPermit, wrongAreaOwnerActor, nowBeforeStart);
      expect(actions).not.toContain('approve');
      expect(actions).not.toContain('reject');
    });
  });
});
