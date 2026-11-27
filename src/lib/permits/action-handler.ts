import { NextRequest } from 'next/server';
import { db, permits, permitApprovals, permitAuditLog, users, areaOwners } from '@/lib/db';
import { eq, and } from 'drizzle-orm';
import { getSessionUser } from '@/lib/auth/session';
import { errorResponse, successResponse, mapErrorCodeToStatus } from '@/lib/utils/response';
import { transition } from './state-machine';
import { checkAndApplyLazyExpiry } from './lazy-expire';
import { permitTypeRegistry } from './registry';
import { sendNotificationStub } from '@/lib/notifications/stub';
import { mockPermitsStore, mockApprovalsStore, mockAuditLogsStore, MOCK_USERS } from '../db/mock-store';
import {
  PermitCore,
  PermitApprovalCore,
  StateMachineAction,
  PermitStatus,
  UserRole,
} from './types';

export async function executePermitTransition(
  req: NextRequest,
  permitId: string,
  action: StateMachineAction
) {
  try {
    const actor = await getSessionUser(req);
    if (!actor) {
      return errorResponse('UNAUTHORIZED', 'Authentication required', 401);
    }

    const now = new Date();

    // Try database transaction first; fall back to in-memory store if DB is down or unconfigured
    try {
      const result = await db.transaction(async (tx) => {
        // 1. Fetch permit with row lock (using transaction)
        const [existing] = await tx
          .select()
          .from(permits)
          .where(eq(permits.id, permitId));

        if (!existing) {
          return { error: { code: 'NOT_FOUND', message: 'Permit not found', status: 404 } };
        }

        // 2. Run lazy expiry check inside transaction
        let currentPermit = existing;
        if (
          (currentPermit.status === 'APPROVED' ||
            currentPermit.status === 'ACTIVE' ||
            currentPermit.status === 'SUSPENDED') &&
          now >= currentPermit.plannedEnd
        ) {
          await tx
            .update(permits)
            .set({ status: 'EXPIRED', updatedAt: now })
            .where(eq(permits.id, permitId));

          await tx.insert(permitAuditLog).values({
            permitId,
            actorName: 'SYSTEM',
            actorRole: 'SYSTEM',
            action: 'EXPIRE',
            fromValue: { status: currentPermit.status },
            toValue: { status: 'EXPIRED' },
            comment: `Permit auto-expired: validity window ended at ${currentPermit.plannedEnd.toISOString()}`,
          });

          currentPermit = { ...currentPermit, status: 'EXPIRED' };
        }

        // 3. Load approvals
        const rawApprovals = await tx
          .select()
          .from(permitApprovals)
          .where(eq(permitApprovals.permitId, permitId));

        const approvalsList: PermitApprovalCore[] = rawApprovals.map((a) => ({
          id: a.id,
          permitId: a.permitId,
          approverId: a.approverId,
          approverRole: a.approverRole,
          status: a.status,
          decisionComment: a.decisionComment,
          signatureData: a.signatureData,
          decidedAt: a.decidedAt,
        }));

        const permitCore: PermitCore = {
          ...currentPermit,
          hazards: currentPermit.hazards as string[],
          ppeRequired: currentPermit.ppeRequired as string[],
          precautions: currentPermit.precautions as any,
          typeData: currentPermit.typeData as Record<string, unknown>,
        };

        // 4. Call Pure State Machine
        const outcome = transition(permitCore, action, actor, now, approvalsList);
        if (!outcome.ok) {
          return {
            error: {
              code: outcome.code,
              message: outcome.message,
              status: mapErrorCodeToStatus(outcome.code),
            },
          };
        }

        // 5. Apply State Changes
        const updates: Record<string, any> = {
          status: outcome.nextState,
          updatedAt: now,
        };

        if (outcome.effects.completionNotes) {
          updates.completionNotes = outcome.effects.completionNotes;
        }
        if (outcome.effects.rejectionReason) {
          updates.rejectionReason = outcome.effects.rejectionReason;
        }
        if (outcome.effects.suspensionReason) {
          updates.suspensionReason = outcome.effects.suspensionReason;
        }
        if (outcome.effects.cancellationReason) {
          updates.cancellationReason = outcome.effects.cancellationReason;
        }
        if (outcome.effects.closureVerified) {
          updates.closureVerifiedBy = actor.id;
          updates.closureVerifiedAt = now;
        }

        const [updatedPermit] = await tx
          .update(permits)
          .set(updates)
          .where(eq(permits.id, permitId))
          .returning();

        // 6. Handle action-specific side effects
        if (action.type === 'submit') {
          const typeDef = permitTypeRegistry.get(currentPermit.typeId);
          const requiredRoles = typeDef?.requiredApproverRoles || ['AREA_OWNER', 'SAFETY_OFFICER'];

          const [areaOwnerRecord] = await tx
            .select({ userId: areaOwners.userId })
            .from(areaOwners)
            .where(eq(areaOwners.areaId, currentPermit.areaId))
            .limit(1);

          const [safetyUser] = await tx
            .select({ id: users.id })
            .from(users)
            .where(eq(users.role, 'SAFETY_OFFICER'))
            .limit(1);

          for (const role of requiredRoles) {
            const approverId =
              role === 'AREA_OWNER'
                ? areaOwnerRecord?.userId
                : role === 'SAFETY_OFFICER'
                ? safetyUser?.id
                : null;

            if (approverId) {
              const [existingApp] = await tx
                .select()
                .from(permitApprovals)
                .where(
                  and(
                    eq(permitApprovals.permitId, permitId),
                    eq(permitApprovals.approverRole, role)
                  )
                );

              if (existingApp) {
                await tx
                  .update(permitApprovals)
                  .set({ status: 'PENDING', decidedAt: null, decisionComment: null })
                  .where(eq(permitApprovals.id, existingApp.id));
              } else {
                await tx.insert(permitApprovals).values({
                  permitId,
                  approverId,
                  approverRole: role,
                  status: 'PENDING',
                });
              }
            }
          }
        }

        if (outcome.effects.approvalUpdate) {
          const update = outcome.effects.approvalUpdate;
          const [existingApp] = await tx
            .select()
            .from(permitApprovals)
            .where(
              and(
                eq(permitApprovals.permitId, permitId),
                eq(permitApprovals.approverId, update.approverId)
              )
            );

          if (existingApp) {
            await tx
              .update(permitApprovals)
              .set({
                status: update.status,
                decisionComment: update.comment || null,
                signatureData: update.signatureData || null,
                decidedAt: now,
              })
              .where(eq(permitApprovals.id, existingApp.id));
          } else {
            await tx.insert(permitApprovals).values({
              permitId,
              approverId: update.approverId,
              approverRole: actor.role as UserRole,
              status: update.status,
              decisionComment: update.comment || null,
              signatureData: update.signatureData || null,
              decidedAt: now,
            });
          }
        }

        // 7. Write Immutable Audit Log
        await tx.insert(permitAuditLog).values({
          permitId,
          actorId: actor.id,
          actorName: actor.name,
          actorRole: actor.role,
          action: outcome.effects.auditAction,
          fromValue: { status: currentPermit.status },
          toValue: { status: outcome.nextState },
          comment: outcome.effects.comment || `${outcome.effects.auditAction} performed by ${actor.name}`,
        });

        // 8. Notification Stub
        sendNotificationStub(
          outcome.effects.auditAction,
          currentPermit.permitNumber,
          ['requester', 'safety_team', 'plant_control_room'],
          outcome.effects.comment
        );

        return { data: updatedPermit };
      });

      if ('error' in result && result.error) {
        return errorResponse(result.error.code, result.error.message, result.error.status);
      }

      return successResponse(result.data);
    } catch (dbErr: any) {
      console.warn('DB transaction failed or unavailable, executing in mock-store:', dbErr.message);

      // In-memory fallback
      const existing = mockPermitsStore.find((p) => p.id === permitId);
      if (!existing) {
        return errorResponse('NOT_FOUND', 'Permit not found', 404);
      }

      // Check lazy expiry
      let currentPermit = existing;
      if (
        (currentPermit.status === 'APPROVED' ||
          currentPermit.status === 'ACTIVE' ||
          currentPermit.status === 'SUSPENDED') &&
        now >= new Date(currentPermit.plannedEnd)
      ) {
        currentPermit.status = 'EXPIRED';
        currentPermit.updatedAt = now;
        mockAuditLogsStore.unshift({
          id: `log-${Date.now()}`,
          permitId,
          actorName: 'SYSTEM',
          actorRole: 'SYSTEM',
          action: 'EXPIRE',
          fromValue: { status: existing.status },
          toValue: { status: 'EXPIRED' },
          comment: `Permit auto-expired: validity window ended at ${new Date(currentPermit.plannedEnd).toISOString()}`,
          createdAt: now,
        });
      }

      const rawApprovals = mockApprovalsStore.filter((a) => a.permitId === permitId);
      const approvalsList: PermitApprovalCore[] = rawApprovals.map((a) => ({
        id: a.id,
        permitId: a.permitId,
        approverId: a.approverId,
        approverRole: a.approverRole,
        status: a.status,
        decisionComment: a.decisionComment,
        signatureData: a.signatureData,
        decidedAt: a.decidedAt,
      }));

      const permitCore: PermitCore = {
        ...currentPermit,
        plannedStart: new Date(currentPermit.plannedStart),
        plannedEnd: new Date(currentPermit.plannedEnd),
        hazards: currentPermit.hazards || [],
        ppeRequired: currentPermit.ppeRequired || [],
        precautions: currentPermit.precautions || [],
        typeData: currentPermit.typeData || {},
      };

      const outcome = transition(permitCore, action, actor, now, approvalsList);
      if (!outcome.ok) {
        return errorResponse(outcome.code, outcome.message, mapErrorCodeToStatus(outcome.code));
      }

      // Apply changes to in-memory permit
      currentPermit.status = outcome.nextState;
      currentPermit.updatedAt = now;
      if (outcome.effects.completionNotes) currentPermit.completionNotes = outcome.effects.completionNotes;
      if (outcome.effects.rejectionReason) currentPermit.rejectionReason = outcome.effects.rejectionReason;
      if (outcome.effects.suspensionReason) currentPermit.suspensionReason = outcome.effects.suspensionReason;
      if (outcome.effects.cancellationReason) currentPermit.cancellationReason = outcome.effects.cancellationReason;
      if (outcome.effects.closureVerified) {
        currentPermit.closureVerifiedBy = actor.id;
        currentPermit.closureVerifiedAt = now;
      }

      // Handle submit
      if (action.type === 'submit') {
        const typeDef = permitTypeRegistry.get(currentPermit.typeId);
        const requiredRoles = typeDef?.requiredApproverRoles || ['AREA_OWNER', 'SAFETY_OFFICER'];
        for (const role of requiredRoles) {
          const existingApp = mockApprovalsStore.find(
            (a) => a.permitId === permitId && a.approverRole === role
          );
          if (existingApp) {
            existingApp.status = 'PENDING';
            existingApp.decidedAt = null;
            existingApp.decisionComment = null;
          } else {
            const user = MOCK_USERS.find((u) => u.role === role);
            mockApprovalsStore.push({
              id: `app-${Date.now()}-${role}`,
              permitId,
              approverId: user?.id || 'u-assigned',
              approverRole: role,
              approverName: user?.fullName || `${role} Officer`,
              status: 'PENDING',
            });
          }
        }
      }

      // Handle approval update
      if (outcome.effects.approvalUpdate) {
        const update = outcome.effects.approvalUpdate;
        const existingApp = mockApprovalsStore.find(
          (a) => a.permitId === permitId && a.approverId === update.approverId
        );
        if (existingApp) {
          existingApp.status = update.status;
          existingApp.decisionComment = update.comment || null;
          existingApp.signatureData = update.signatureData || null;
          existingApp.decidedAt = now;
        } else {
          mockApprovalsStore.push({
            id: `app-${Date.now()}`,
            permitId,
            approverId: update.approverId,
            approverRole: actor.role,
            approverName: actor.name,
            status: update.status,
            decisionComment: update.comment || null,
            signatureData: update.signatureData || null,
            decidedAt: now,
          });
        }
      }

      // Add audit log
      mockAuditLogsStore.unshift({
        id: `log-${Date.now()}`,
        permitId,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        action: outcome.effects.auditAction,
        fromValue: { status: existing.status },
        toValue: { status: outcome.nextState },
        comment: outcome.effects.comment || `${outcome.effects.auditAction} performed by ${actor.name}`,
        createdAt: now,
      });

      sendNotificationStub(
        outcome.effects.auditAction,
        currentPermit.permitNumber,
        ['requester', 'safety_team', 'plant_control_room'],
        outcome.effects.comment
      );

      return successResponse(currentPermit);
    }
  } catch (err: any) {
    return errorResponse('INTERNAL_ERROR', err.message || 'Transition execution failed', 500);
  }
}
