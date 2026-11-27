import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  pgEnum,
  jsonb,
  boolean,
  integer,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const userRoleEnum = pgEnum('user_role', [
  'REQUESTER',
  'AREA_OWNER',
  'SAFETY_OFFICER',
  'ADMIN',
]);

export const permitStatusEnum = pgEnum('permit_status', [
  'DRAFT',
  'PENDING_APPROVAL',
  'APPROVED',
  'ACTIVE',
  'SUSPENDED',
  'REJECTED',
  'EXPIRED',
  'CLOSED',
  'CLOSED_VERIFIED',
  'CANCELLED',
]);

export const approvalStatusEnum = pgEnum('approval_status', [
  'PENDING',
  'APPROVED',
  'REJECTED',
]);

export const extensionStatusEnum = pgEnum('extension_status', [
  'REQUESTED',
  'APPROVED',
  'REJECTED',
]);

// 1. Users Table
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  fullName: varchar('full_name', { length: 255 }).notNull(),
  role: userRoleEnum('role').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// 2. Plants Table
export const plants = pgTable('plants', {
  id: uuid('id').primaryKey().defaultRandom(),
  code: varchar('code', { length: 50 }).notNull().unique(),
  name: varchar('name', { length: 255 }).notNull(),
  location: varchar('location', { length: 255 }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// 3. Areas Table
export const areas = pgTable('areas', {
  id: uuid('id').primaryKey().defaultRandom(),
  plantId: uuid('plant_id')
    .notNull()
    .references(() => plants.id, { onDelete: 'cascade' }),
  code: varchar('code', { length: 50 }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// 4. Area Owners (user <-> area join)
export const areaOwners = pgTable('area_owners', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  areaId: uuid('area_id')
    .notNull()
    .references(() => areas.id, { onDelete: 'cascade' }),
});

// 5. Equipment Table
export const equipment = pgTable('equipment', {
  id: uuid('id').primaryKey().defaultRandom(),
  areaId: uuid('area_id')
    .notNull()
    .references(() => areas.id, { onDelete: 'cascade' }),
  tag: varchar('tag', { length: 100 }).notNull().unique(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// 6. Permit Types Table (Config / Definition as Data)
export const permitTypes = pgTable('permit_types', {
  id: varchar('id', { length: 50 }).primaryKey(), // e.g. HOT_WORK, CONFINED_SPACE, HEIGHT, LOTO
  name: varchar('name', { length: 100 }).notNull(),
  description: text('description').notNull(),
  fieldDefinitions: jsonb('field_definitions').notNull(),
  requiredApproverRoles: jsonb('required_approver_roles').notNull(),
  defaultHazards: jsonb('default_hazards').notNull(),
  defaultPpe: jsonb('default_ppe').notNull(),
  defaultPrecautions: jsonb('default_precautions').notNull(),
  isActive: boolean('is_active').notNull().default(true),
});

// 7. Permits Table (Core Single Table)
export const permits = pgTable(
  'permits',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    permitNumber: varchar('permit_number', { length: 50 }).notNull().unique(),
    typeId: varchar('type_id', { length: 50 })
      .notNull()
      .references(() => permitTypes.id),
    status: permitStatusEnum('status').notNull().default('DRAFT'),
    requesterId: uuid('requester_id')
      .notNull()
      .references(() => users.id),
    contractorTeam: varchar('contractor_team', { length: 255 }).notNull(),
    workDescription: text('work_description').notNull(),
    plantId: uuid('plant_id')
      .notNull()
      .references(() => plants.id),
    areaId: uuid('area_id')
      .notNull()
      .references(() => areas.id),
    equipmentId: uuid('equipment_id').references(() => equipment.id),
    plannedStart: timestamp('planned_start', { withTimezone: true }).notNull(),
    plannedEnd: timestamp('planned_end', { withTimezone: true }).notNull(),
    hazards: jsonb('hazards').notNull().$type<string[]>(),
    ppeRequired: jsonb('ppe_required').notNull().$type<string[]>(),
    precautions: jsonb('precautions').notNull().$type<
      Array<{
        id: string;
        text: string;
        checked: boolean;
        checkedBy?: string;
        checkedAt?: string;
      }>
    >(),
    typeData: jsonb('type_data').notNull().$type<Record<string, unknown>>(),
    completionNotes: text('completion_notes'),
    cancellationReason: text('cancellation_reason'),
    suspensionReason: text('suspension_reason'),
    rejectionReason: text('rejection_reason'),
    closureVerifiedBy: uuid('closure_verified_by').references(() => users.id),
    closureVerifiedAt: timestamp('closure_verified_at', { withTimezone: true }),
    extensionCount: integer('extension_count').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('permit_number_idx').on(table.permitNumber),
  ]
);

// 8. Permit Approvals Table
export const permitApprovals = pgTable('permit_approvals', {
  id: uuid('id').primaryKey().defaultRandom(),
  permitId: uuid('permit_id')
    .notNull()
    .references(() => permits.id, { onDelete: 'cascade' }),
  approverId: uuid('approver_id')
    .notNull()
    .references(() => users.id),
  approverRole: userRoleEnum('approver_role').notNull(),
  status: approvalStatusEnum('status').notNull().default('PENDING'),
  decisionComment: text('decision_comment'),
  signatureData: text('signature_data'),
  decidedAt: timestamp('decided_at', { withTimezone: true }),
});

// 9. Permit Audit Log (Append-Only & Trigger-Protected)
export const permitAuditLog = pgTable('permit_audit_log', {
  id: uuid('id').primaryKey().defaultRandom(),
  permitId: uuid('permit_id')
    .notNull()
    .references(() => permits.id, { onDelete: 'cascade' }),
  actorId: uuid('actor_id').references(() => users.id), // Null for SYSTEM
  actorName: varchar('actor_name', { length: 255 }).notNull(),
  actorRole: varchar('actor_role', { length: 50 }).notNull(),
  action: varchar('action', { length: 50 }).notNull(),
  fromValue: jsonb('from_value'),
  toValue: jsonb('to_value'),
  comment: text('comment'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// 10. Permit Extensions Table
export const permitExtensions = pgTable('permit_extensions', {
  id: uuid('id').primaryKey().defaultRandom(),
  permitId: uuid('permit_id')
    .notNull()
    .references(() => permits.id, { onDelete: 'cascade' }),
  requestedBy: uuid('requested_by')
    .notNull()
    .references(() => users.id),
  requestedHours: integer('requested_hours').notNull(),
  reason: text('reason').notNull(),
  approvedBy: uuid('approved_by').references(() => users.id),
  status: extensionStatusEnum('status').notNull().default('REQUESTED'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  decidedAt: timestamp('decided_at', { withTimezone: true }),
});

// 11. Permit Activity Log (Work logged against ACTIVE permits)
export const permitActivityLog = pgTable('permit_activity_log', {
  id: uuid('id').primaryKey().defaultRandom(),
  permitId: uuid('permit_id')
    .notNull()
    .references(() => permits.id, { onDelete: 'cascade' }),
  loggedBy: uuid('logged_by')
    .notNull()
    .references(() => users.id),
  activityDescription: text('activity_description').notNull(),
  gasReadings: jsonb('gas_readings'),
  workerCount: integer('worker_count'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  areaOwnerships: many(areaOwners),
  requestedPermits: many(permits, { relationName: 'requester' }),
  approvals: many(permitApprovals),
  extensionsRequested: many(permitExtensions, { relationName: 'requester' }),
  extensionsApproved: many(permitExtensions, { relationName: 'approver' }),
  activitiesLogged: many(permitActivityLog),
}));

export const plantsRelations = relations(plants, ({ many }) => ({
  areas: many(areas),
  permits: many(permits),
}));

export const areasRelations = relations(areas, ({ one, many }) => ({
  plant: one(plants, { fields: [areas.plantId], references: [plants.id] }),
  equipment: many(equipment),
  owners: many(areaOwners),
  permits: many(permits),
}));

export const areaOwnersRelations = relations(areaOwners, ({ one }) => ({
  user: one(users, { fields: [areaOwners.userId], references: [users.id] }),
  area: one(areas, { fields: [areaOwners.areaId], references: [areas.id] }),
}));

export const equipmentRelations = relations(equipment, ({ one, many }) => ({
  area: one(areas, { fields: [equipment.areaId], references: [areas.id] }),
  permits: many(permits),
}));

export const permitTypesRelations = relations(permitTypes, ({ many }) => ({
  permits: many(permits),
}));

export const permitsRelations = relations(permits, ({ one, many }) => ({
  permitType: one(permitTypes, { fields: [permits.typeId], references: [permitTypes.id] }),
  requester: one(users, { fields: [permits.requesterId], references: [users.id], relationName: 'requester' }),
  plant: one(plants, { fields: [permits.plantId], references: [plants.id] }),
  area: one(areas, { fields: [permits.areaId], references: [areas.id] }),
  equipment: one(equipment, { fields: [permits.equipmentId], references: [equipment.id] }),
  closureVerifier: one(users, { fields: [permits.closureVerifiedBy], references: [users.id] }),
  approvals: many(permitApprovals),
  auditLogs: many(permitAuditLog),
  extensions: many(permitExtensions),
  activityLogs: many(permitActivityLog),
}));

export const permitApprovalsRelations = relations(permitApprovals, ({ one }) => ({
  permit: one(permits, { fields: [permitApprovals.permitId], references: [permits.id] }),
  approver: one(users, { fields: [permitApprovals.approverId], references: [users.id] }),
}));

export const permitAuditLogRelations = relations(permitAuditLog, ({ one }) => ({
  permit: one(permits, { fields: [permitAuditLog.permitId], references: [permits.id] }),
  actor: one(users, { fields: [permitAuditLog.actorId], references: [users.id] }),
}));

export const permitExtensionsRelations = relations(permitExtensions, ({ one }) => ({
  permit: one(permits, { fields: [permitExtensions.permitId], references: [permits.id] }),
  requester: one(users, { fields: [permitExtensions.requestedBy], references: [users.id], relationName: 'requester' }),
  approver: one(users, { fields: [permitExtensions.approvedBy], references: [users.id], relationName: 'approver' }),
}));

export const permitActivityLogRelations = relations(permitActivityLog, ({ one }) => ({
  permit: one(permits, { fields: [permitActivityLog.permitId], references: [permits.id] }),
  logger: one(users, { fields: [permitActivityLog.loggedBy], references: [users.id] }),
}));
