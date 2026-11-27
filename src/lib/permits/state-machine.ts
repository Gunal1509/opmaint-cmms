import {
  PermitCore,
  PermitApprovalCore,
  ActorContext,
  StateMachineAction,
  StateMachineResult,
  PermitStatus,
  UserRole,
} from './types';
import { permitTypeRegistry } from './registry';

/**
 * PURE STATE MACHINE
 *
 * Enforces all permit lifecycle transitions.
 * Strictly ZERO database or HTTP imports.
 *
 * Rules:
 * 1. Self-approval is strictly forbidden under all circumstances (even for ADMIN / SAFETY_OFFICER).
 * 2. AREA_OWNER can only approve/reject permits inside their assigned areas.
 * 3. Activation requires:
 *    - All required approvers have approved.
 *    - Current time >= planned_start.
 *    - Current time < planned_end.
 * 4. An expired permit is terminal: cannot be activated, resumed, or reopened.
 * 5. Resume from SUSPENDED requires:
 *    - Current time < planned_end.
 * 6. Work / activity logging is permitted ONLY when status is ACTIVE.
 * 7. Terminal states (REJECTED, EXPIRED, CLOSED_VERIFIED, CANCELLED) reject all actions.
 */
export function transition(
  permit: PermitCore,
  action: StateMachineAction,
  actor: ActorContext,
  now: Date = new Date(),
  approvals: PermitApprovalCore[] = []
): StateMachineResult {
  const currentStatus = permit.status;

  // 1. Terminal states check
  const terminalStates: PermitStatus[] = ['REJECTED', 'EXPIRED', 'CLOSED_VERIFIED', 'CANCELLED'];
  if (terminalStates.includes(currentStatus)) {
    return {
      ok: false,
      code: 'ILLEGAL_TRANSITION',
      message: `Permit is in terminal state '${currentStatus}'. No further actions can be taken.`,
    };
  }

  // 2. Cancellation: Any non-terminal state can be cancelled
  if (action.type === 'cancel') {
    if (!action.reason || action.reason.trim() === '') {
      return {
        ok: false,
        code: 'MANDATORY_REASON_REQUIRED',
        message: 'A clear reason is mandatory to cancel a permit.',
      };
    }
    // Only requester (owner), safety officer, or admin can cancel
    const canCancel =
      (actor.role === 'REQUESTER' && actor.id === permit.requesterId) ||
      actor.role === 'SAFETY_OFFICER' ||
      actor.role === 'ADMIN';

    if (!canCancel) {
      return {
        ok: false,
        code: 'FORBIDDEN_ROLE',
        message: 'Only the permit requester, a Safety Officer, or an Admin can cancel this permit.',
      };
    }

    return {
      ok: true,
      nextState: 'CANCELLED',
      effects: {
        auditAction: 'CANCEL',
        comment: action.reason,
        cancellationReason: action.reason,
      },
    };
  }

  // 3. Expiry check: APPROVED, ACTIVE, or SUSPENDED auto-expires once planned_end has passed
  if (action.type === 'expire') {
    if (currentStatus !== 'APPROVED' && currentStatus !== 'ACTIVE' && currentStatus !== 'SUSPENDED') {
      return {
        ok: false,
        code: 'ILLEGAL_TRANSITION',
        message: `Cannot expire permit in status '${currentStatus}'.`,
      };
    }
    if (now < permit.plannedEnd) {
      return {
        ok: false,
        code: 'ILLEGAL_TRANSITION',
        message: 'Permit cannot expire before its planned end validity window.',
      };
    }
    return {
      ok: true,
      nextState: 'EXPIRED',
      effects: {
        auditAction: 'EXPIRE',
        comment: `Permit validity window expired at ${permit.plannedEnd.toISOString()}`,
      },
    };
  }

  // 4. Action-specific state transitions
  switch (action.type) {
    case 'submit': {
      if (currentStatus !== 'DRAFT') {
        return {
          ok: false,
          code: 'ILLEGAL_TRANSITION',
          message: `Cannot submit permit in status '${currentStatus}'. Only DRAFT permits can be submitted.`,
        };
      }
      if (actor.id !== permit.requesterId && actor.role !== 'ADMIN') {
        return {
          ok: false,
          code: 'NOT_PERMIT_OWNER',
          message: 'Only the permit requester (or an Admin) can submit this draft.',
        };
      }
      if (now >= permit.plannedEnd) {
        return {
          ok: false,
          code: 'PERMIT_EXPIRED',
          message: 'Cannot submit permit: planned end time is already in the past.',
        };
      }

      // Check safety validation from type definition
      const typeDef = permitTypeRegistry.get(permit.typeId);
      if (typeDef?.customValidation) {
        const val = typeDef.customValidation(permit.typeData, {
          plannedStart: permit.plannedStart,
          now,
        });
        if (!val.valid) {
          return {
            ok: false,
            code: 'SAFETY_VALIDATION_FAILED',
            message: `Safety check failed: ${val.errors.map((e) => e.message).join('; ')}`,
          };
        }
      }

      return {
        ok: true,
        nextState: 'PENDING_APPROVAL',
        effects: {
          auditAction: 'SUBMIT',
          comment: 'Permit submitted for safety and area approvals',
        },
      };
    }

    case 'approve': {
      if (currentStatus !== 'PENDING_APPROVAL') {
        return {
          ok: false,
          code: 'ILLEGAL_TRANSITION',
          message: `Cannot approve permit in status '${currentStatus}'. Must be PENDING_APPROVAL.`,
        };
      }

      // RULE 1: Self-approval forbidden under all circumstances
      if (actor.id === permit.requesterId) {
        return {
          ok: false,
          code: 'SELF_APPROVAL_FORBIDDEN',
          message: 'Safety Violation: A user can NEVER approve their own permit, even if an Area Owner, Safety Officer, or Admin.',
        };
      }

      // Role check
      if (actor.role === 'REQUESTER') {
        return {
          ok: false,
          code: 'FORBIDDEN_ROLE',
          message: 'Requesters do not have authority to approve permits.',
        };
      }

      // RULE 2: Area Owner can only approve equipment in their assigned area
      if (actor.role === 'AREA_OWNER') {
        const assignedAreas = actor.assignedAreaIds || [];
        if (!assignedAreas.includes(permit.areaId)) {
          return {
            ok: false,
            code: 'WRONG_AREA',
            message: `Area Owner is not authorized for area ${permit.areaId}. You can only approve permits for your assigned areas.`,
          };
        }
      }

      // Time validity
      if (now >= permit.plannedEnd) {
        return {
          ok: false,
          code: 'PERMIT_EXPIRED',
          message: 'Cannot approve permit: planned end time has already elapsed.',
        };
      }

      // Determine required roles from permit type
      const typeDef = permitTypeRegistry.get(permit.typeId);
      const requiredRoles = typeDef?.requiredApproverRoles || ['AREA_OWNER', 'SAFETY_OFFICER'];

      // Evaluate whether this approval completes all required approvals
      // Create simulated new approval state
      const existingOtherApprovals = approvals.filter(
        (a) => a.approverId !== actor.id && a.status === 'APPROVED'
      );
      const approvedRoles = new Set<UserRole>(existingOtherApprovals.map((a) => a.approverRole));
      approvedRoles.add(actor.role);

      const allRolesApproved = requiredRoles.every((role) => approvedRoles.has(role));
      const nextStatus: PermitStatus = allRolesApproved ? 'APPROVED' : 'PENDING_APPROVAL';

      return {
        ok: true,
        nextState: nextStatus,
        effects: {
          auditAction: allRolesApproved ? 'ALL_APPROVED' : 'APPROVE',
          comment: action.comment || `Approved by ${actor.role} ${actor.name}`,
          approvalUpdate: {
            approverId: actor.id,
            status: 'APPROVED',
            comment: action.comment,
            signatureData: action.signatureData,
          },
        },
      };
    }

    case 'reject': {
      if (currentStatus !== 'PENDING_APPROVAL') {
        return {
          ok: false,
          code: 'ILLEGAL_TRANSITION',
          message: `Cannot reject permit in status '${currentStatus}'. Must be PENDING_APPROVAL.`,
        };
      }

      if (!action.reason || action.reason.trim() === '') {
        return {
          ok: false,
          code: 'MANDATORY_REASON_REQUIRED',
          message: 'Rejection requires a mandatory safety reason.',
        };
      }

      // Self-approval/rejection forbidden
      if (actor.id === permit.requesterId) {
        return {
          ok: false,
          code: 'SELF_APPROVAL_FORBIDDEN',
          message: 'A user cannot reject their own permit as an approver. Use cancel instead.',
        };
      }

      if (actor.role === 'REQUESTER') {
        return {
          ok: false,
          code: 'FORBIDDEN_ROLE',
          message: 'Requesters cannot reject permits.',
        };
      }

      if (actor.role === 'AREA_OWNER') {
        const assignedAreas = actor.assignedAreaIds || [];
        if (!assignedAreas.includes(permit.areaId)) {
          return {
            ok: false,
            code: 'WRONG_AREA',
            message: 'Area Owner cannot reject permits for an unassigned area.',
          };
        }
      }

      return {
        ok: true,
        nextState: 'REJECTED',
        effects: {
          auditAction: 'REJECT',
          comment: action.reason,
          rejectionReason: action.reason,
          approvalUpdate: {
            approverId: actor.id,
            status: 'REJECTED',
            comment: action.reason,
          },
        },
      };
    }

    case 'activate': {
      if (currentStatus !== 'APPROVED') {
        return {
          ok: false,
          code: 'ILLEGAL_TRANSITION',
          message: `Cannot activate permit in status '${currentStatus}'. Must be APPROVED first.`,
        };
      }

      // RULE: All required approvers must be approved
      const typeDef = permitTypeRegistry.get(permit.typeId);
      const requiredRoles = typeDef?.requiredApproverRoles || ['AREA_OWNER', 'SAFETY_OFFICER'];
      const approvedRoles = new Set(
        approvals.filter((a) => a.status === 'APPROVED').map((a) => a.approverRole)
      );

      const missingRoles = requiredRoles.filter((r) => !approvedRoles.has(r));
      if (missingRoles.length > 0) {
        return {
          ok: false,
          code: 'NOT_ALL_APPROVED',
          message: `Cannot activate: Missing required approvals from: ${missingRoles.join(', ')}`,
        };
      }

      // Time window checks
      if (now < permit.plannedStart) {
        return {
          ok: false,
          code: 'BEFORE_START_TIME',
          message: `Work cannot start before planned start time (${permit.plannedStart.toISOString()}). Current time: ${now.toISOString()}`,
        };
      }

      if (now >= permit.plannedEnd) {
        return {
          ok: false,
          code: 'PERMIT_EXPIRED',
          message: 'Permit validity window has already passed. A new permit must be raised.',
        };
      }

      // Who can activate? Requester, Safety Officer, or Admin
      const canActivate =
        actor.id === permit.requesterId ||
        actor.role === 'SAFETY_OFFICER' ||
        actor.role === 'ADMIN';

      if (!canActivate) {
        return {
          ok: false,
          code: 'FORBIDDEN_ROLE',
          message: 'Only the permit requester or safety personnel can activate this permit.',
        };
      }

      return {
        ok: true,
        nextState: 'ACTIVE',
        effects: {
          auditAction: 'ACTIVATE',
          comment: `Work authorized and initiated at ${now.toISOString()}`,
        },
      };
    }

    case 'suspend': {
      if (currentStatus !== 'ACTIVE') {
        return {
          ok: false,
          code: 'ILLEGAL_TRANSITION',
          message: `Cannot suspend permit in status '${currentStatus}'. Only ACTIVE permits can be suspended.`,
        };
      }

      if (!action.reason || action.reason.trim() === '') {
        return {
          ok: false,
          code: 'MANDATORY_REASON_REQUIRED',
          message: 'Suspension requires an immediate mandatory reason (e.g. gas alarm, weather, emergency).',
        };
      }

      // Safety officer, Area owner, or Admin can suspend
      if (actor.role === 'REQUESTER') {
        return {
          ok: false,
          code: 'FORBIDDEN_ROLE',
          message: 'Requesters cannot suspend permits. Only Safety Officers, Area Owners, or Admins have stop-work authority.',
        };
      }

      return {
        ok: true,
        nextState: 'SUSPENDED',
        effects: {
          auditAction: 'SUSPEND',
          comment: action.reason,
          suspensionReason: action.reason,
        },
      };
    }

    case 'resume': {
      if (currentStatus !== 'SUSPENDED') {
        return {
          ok: false,
          code: 'ILLEGAL_TRANSITION',
          message: `Cannot resume permit in status '${currentStatus}'. Only SUSPENDED permits can be resumed.`,
        };
      }

      // Check if time window has passed
      if (now >= permit.plannedEnd) {
        return {
          ok: false,
          code: 'PERMIT_EXPIRED',
          message: 'Cannot resume: Permit validity window has expired. A new permit must be raised.',
        };
      }

      // Only Safety Officer or Admin can authorize resumption
      if (actor.role !== 'SAFETY_OFFICER' && actor.role !== 'ADMIN') {
        return {
          ok: false,
          code: 'FORBIDDEN_ROLE',
          message: 'Only a Safety Officer or Admin can authorize resuming a suspended permit.',
        };
      }

      return {
        ok: true,
        nextState: 'ACTIVE',
        effects: {
          auditAction: 'RESUME',
          comment: 'Safety conditions re-verified and work authorized to resume.',
        },
      };
    }

    case 'close': {
      if (currentStatus !== 'ACTIVE') {
        return {
          ok: false,
          code: 'ILLEGAL_TRANSITION',
          message: `Cannot close permit in status '${currentStatus}'. Only ACTIVE permits can be marked complete.`,
        };
      }

      if (!action.completionNotes || action.completionNotes.trim() === '') {
        return {
          ok: false,
          code: 'MANDATORY_REASON_REQUIRED',
          message: 'Completion notes documenting housekeeping and tool removal are mandatory.',
        };
      }

      // Requester (owner) or Safety Officer or Admin
      if (actor.id !== permit.requesterId && actor.role !== 'SAFETY_OFFICER' && actor.role !== 'ADMIN') {
        return {
          ok: false,
          code: 'NOT_PERMIT_OWNER',
          message: 'Only the permit requester (or safety officer) can hand back the permit for closure.',
        };
      }

      return {
        ok: true,
        nextState: 'CLOSED',
        effects: {
          auditAction: 'CLOSE_SUBMITTED',
          comment: action.completionNotes,
          completionNotes: action.completionNotes,
        },
      };
    }

    case 'verify': {
      if (currentStatus !== 'CLOSED') {
        return {
          ok: false,
          code: 'ILLEGAL_TRANSITION',
          message: `Cannot verify closure for permit in status '${currentStatus}'. Must be CLOSED.`,
        };
      }

      // Only Safety Officer or Admin can verify closure
      if (actor.role !== 'SAFETY_OFFICER' && actor.role !== 'ADMIN') {
        return {
          ok: false,
          code: 'FORBIDDEN_ROLE',
          message: 'Only a Safety Officer or Admin can verify final site inspection and close out the permit.',
        };
      }

      return {
        ok: true,
        nextState: 'CLOSED_VERIFIED',
        effects: {
          auditAction: 'VERIFY_CLOSED',
          comment: action.comment || 'Site inspected, isolation de-isolated, area declared safe.',
          closureVerified: true,
        },
      };
    }

    default: {
      return {
        ok: false,
        code: 'ILLEGAL_TRANSITION',
        message: 'Unknown state machine action.',
      };
    }
  }
}

/**
 * Helper to compute available actions for a user given the permit's state and user's role.
 * Used by UI to render only valid buttons and by API to validate actions.
 */
export function getAvailableActions(
  permit: PermitCore,
  actor: ActorContext,
  now: Date = new Date(),
  approvals: PermitApprovalCore[] = []
): Array<'submit' | 'approve' | 'reject' | 'activate' | 'suspend' | 'resume' | 'close' | 'verify' | 'cancel'> {
  const actions: Array<'submit' | 'approve' | 'reject' | 'activate' | 'suspend' | 'resume' | 'close' | 'verify' | 'cancel'> = [];

  const candidates: Array<'submit' | 'approve' | 'reject' | 'activate' | 'suspend' | 'resume' | 'close' | 'verify' | 'cancel'> = [
    'submit',
    'approve',
    'reject',
    'activate',
    'suspend',
    'resume',
    'close',
    'verify',
    'cancel',
  ];

  for (const cand of candidates) {
    let dummyAction: StateMachineAction;
    switch (cand) {
      case 'submit':
        dummyAction = { type: 'submit' };
        break;
      case 'approve':
        dummyAction = { type: 'approve' };
        break;
      case 'reject':
        dummyAction = { type: 'reject', reason: 'check' };
        break;
      case 'activate':
        dummyAction = { type: 'activate' };
        break;
      case 'suspend':
        dummyAction = { type: 'suspend', reason: 'check' };
        break;
      case 'resume':
        dummyAction = { type: 'resume' };
        break;
      case 'close':
        dummyAction = { type: 'close', completionNotes: 'check' };
        break;
      case 'verify':
        dummyAction = { type: 'verify' };
        break;
      case 'cancel':
        dummyAction = { type: 'cancel', reason: 'check' };
        break;
    }

    const res = transition(permit, dummyAction, actor, now, approvals);
    if (res.ok) {
      actions.push(cand);
    }
  }

  return actions;
}
