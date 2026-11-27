// Core domain types for Permit to Work (PTW)

export type UserRole = 'REQUESTER' | 'AREA_OWNER' | 'SAFETY_OFFICER' | 'ADMIN';

export type PermitStatus =
  | 'DRAFT'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'ACTIVE'
  | 'SUSPENDED'
  | 'REJECTED'
  | 'EXPIRED'
  | 'CLOSED'
  | 'CLOSED_VERIFIED'
  | 'CANCELLED';

export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type ExtensionStatus = 'REQUESTED' | 'APPROVED' | 'REJECTED';

export type FieldKind =
  | 'text'
  | 'number'
  | 'select'
  | 'boolean'
  | 'datetime'
  | 'list'
  | 'table';

export interface FieldDefinition {
  key: string;
  label: string;
  kind: FieldKind;
  unit?: string;
  required: boolean;
  options?: string[]; // for select or list
  min?: number;
  max?: number;
  helpText?: string;
  columns?: Array<{ key: string; label: string; kind: 'text' | 'datetime' | 'number' }>; // for table kind
}

export interface CustomSafetyContext {
  plannedStart: Date;
  now: Date;
}

export interface PermitTypeDefinition {
  id: string; // e.g. 'HOT_WORK', 'CONFINED_SPACE', 'HEIGHT', 'LOTO'
  name: string;
  description: string;
  fields: FieldDefinition[];
  requiredApproverRoles: UserRole[];
  defaultHazards: string[];
  defaultPpe: string[];
  defaultPrecautions: Array<{ id: string; text: string }>;
  customValidation?: (typeData: Record<string, unknown>, context?: CustomSafetyContext) => { valid: boolean; errors: Array<{ field: string; message: string }> };
}

export interface PrecautionItem {
  id: string;
  text: string;
  checked: boolean;
  checkedBy?: string;
  checkedAt?: string;
}

export interface PermitCore {
  id: string;
  permitNumber: string;
  typeId: string;
  status: PermitStatus;
  requesterId: string;
  contractorTeam: string;
  workDescription: string;
  plantId: string;
  areaId: string;
  equipmentId?: string | null;
  plannedStart: Date;
  plannedEnd: Date;
  hazards: string[];
  ppeRequired: string[];
  precautions: PrecautionItem[];
  typeData: Record<string, unknown>;
  completionNotes?: string | null;
  cancellationReason?: string | null;
  suspensionReason?: string | null;
  rejectionReason?: string | null;
  closureVerifiedBy?: string | null;
  closureVerifiedAt?: Date | null;
  extensionCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface PermitApprovalCore {
  id: string;
  permitId: string;
  approverId: string;
  approverRole: UserRole;
  status: ApprovalStatus;
  decisionComment?: string | null;
  signatureData?: string | null;
  decidedAt?: Date | null;
}

export interface ActorContext {
  id: string;
  name: string;
  role: UserRole;
  assignedAreaIds?: string[]; // For AREA_OWNER
}

export type StateMachineAction =
  | { type: 'submit' }
  | { type: 'approve'; comment?: string; signatureData?: string }
  | { type: 'reject'; reason: string }
  | { type: 'activate' }
  | { type: 'suspend'; reason: string }
  | { type: 'resume' }
  | { type: 'close'; completionNotes: string }
  | { type: 'verify'; comment?: string }
  | { type: 'cancel'; reason: string }
  | { type: 'expire' };

export type StateErrorCode =
  | 'ILLEGAL_TRANSITION'
  | 'SELF_APPROVAL_FORBIDDEN'
  | 'WRONG_AREA'
  | 'FORBIDDEN_ROLE'
  | 'NOT_ALL_APPROVED'
  | 'BEFORE_START_TIME'
  | 'PERMIT_EXPIRED'
  | 'MANDATORY_REASON_REQUIRED'
  | 'NOT_PERMIT_OWNER'
  | 'SAFETY_VALIDATION_FAILED'
  | 'WORK_NOT_ALLOWED';

export interface StateMachineSuccess {
  ok: true;
  nextState: PermitStatus;
  effects: {
    auditAction: string;
    comment?: string;
    approvalUpdate?: {
      approverId: string;
      status: ApprovalStatus;
      comment?: string;
      signatureData?: string;
    };
    closureVerified?: boolean;
    cancellationReason?: string;
    suspensionReason?: string;
    rejectionReason?: string;
    completionNotes?: string;
  };
}

export interface StateMachineFailure {
  ok: false;
  code: StateErrorCode;
  message: string;
}

export type StateMachineResult = StateMachineSuccess | StateMachineFailure;
