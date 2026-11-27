import bcrypt from 'bcryptjs';
import { pool, db } from './index';
import {
  users,
  plants,
  areas,
  areaOwners,
  equipment,
  permitTypes,
  permits,
  permitApprovals,
  permitAuditLog,
  permitActivityLog,
} from './schema';
import {
  HOT_WORK_TYPE,
  CONFINED_SPACE_TYPE,
  WORKING_AT_HEIGHT_TYPE,
  ELECTRICAL_ISOLATION_TYPE,
} from '../permits/registry';

export async function seed() {
  console.log('--- Starting Idempotent PTW Database Seed ---');

  // 1. Clean existing records in reverse dependency order
  await db.delete(permitActivityLog);
  await db.delete(permitAuditLog);
  await db.delete(permitApprovals);
  await db.delete(permits);
  await db.delete(permitTypes);
  await db.delete(equipment);
  await db.delete(areaOwners);
  await db.delete(areas);
  await db.delete(plants);
  await db.delete(users);

  // 2. Insert Users
  const passwordHash = await bcrypt.hash('Password123!', 10);

  const [requester] = await db
    .insert(users)
    .values({
      email: 'requester@opmaint.com',
      passwordHash,
      fullName: 'Karthik Subramanian',
      role: 'REQUESTER',
    })
    .returning();

  const [areaOwner1] = await db
    .insert(users)
    .values({
      email: 'areaowner@opmaint.com',
      passwordHash,
      fullName: 'Senthil Nathan',
      role: 'AREA_OWNER',
    })
    .returning();

  const [areaOwner2] = await db
    .insert(users)
    .values({
      email: 'areaowner2@opmaint.com',
      passwordHash,
      fullName: 'Rajesh Kannan',
      role: 'AREA_OWNER',
    })
    .returning();

  const [safetyOfficer] = await db
    .insert(users)
    .values({
      email: 'safety@opmaint.com',
      passwordHash,
      fullName: 'Priya Sharma',
      role: 'SAFETY_OFFICER',
    })
    .returning();

  const [admin] = await db
    .insert(users)
    .values({
      email: 'admin@opmaint.com',
      passwordHash,
      fullName: 'Anand Varma',
      role: 'ADMIN',
    })
    .returning();

  console.log('✓ 5 Users seeded (Requester, 2 Area Owners, Safety Officer, Admin)');

  // 3. Insert Plants (Realistic Chennai Industrial Corridor)
  const [plant1] = await db
    .insert(plants)
    .values({
      code: 'PLANT-CHE-01',
      name: 'Manali Petrochemicals Complex',
      location: 'Manali Industrial Corridor, North Chennai, TN',
    })
    .returning();

  const [plant2] = await db
    .insert(plants)
    .values({
      code: 'PLANT-SPR-02',
      name: 'Sriperumbudur Advanced Manufacturing Plant',
      location: 'SIPCOT Industrial Park Phase-II, Sriperumbudur, TN',
    })
    .returning();

  console.log('✓ 2 Industrial Plants seeded');

  // 4. Insert Areas
  const [area1] = await db
    .insert(areas)
    .values({
      plantId: plant1.id,
      code: 'AREA-MONOMER',
      name: 'Monomer Polymerization Unit - Section 01',
    })
    .returning();

  const [area2] = await db
    .insert(areas)
    .values({
      plantId: plant1.id,
      code: 'AREA-SOLVENT',
      name: 'Solvent Recovery & Distillation Column Bay',
    })
    .returning();

  const [area3] = await db
    .insert(areas)
    .values({
      plantId: plant2.id,
      code: 'AREA-BODYSHOP',
      name: 'Automated Body Shop & Robotic Welding Bay',
    })
    .returning();

  const [area4] = await db
    .insert(areas)
    .values({
      plantId: plant2.id,
      code: 'AREA-UTILITY',
      name: 'High Voltage Substation & Utility Bay',
    })
    .returning();

  // Assign Area Owners
  // Senthil owns areas in Manali (Area 1 & 2)
  await db.insert(areaOwners).values([
    { userId: areaOwner1.id, areaId: area1.id },
    { userId: areaOwner1.id, areaId: area2.id },
  ]);

  // Rajesh owns areas in Sriperumbudur (Area 3 & 4)
  await db.insert(areaOwners).values([
    { userId: areaOwner2.id, areaId: area3.id },
    { userId: areaOwner2.id, areaId: area4.id },
  ]);

  console.log('✓ 4 Plant Areas and Area Ownership mappings seeded');

  // 5. Insert Equipment
  const [eq1] = await db
    .insert(equipment)
    .values({
      areaId: area1.id,
      tag: 'TAG-PR-12',
      name: 'Pipe Rack PR-12 - High Pressure Steam Header',
      description: 'Main overhead structural pipe rack carrying HP steam and monomer return lines',
    })
    .returning();

  const [eq2] = await db
    .insert(equipment)
    .values({
      areaId: area2.id,
      tag: 'TAG-TK-201',
      name: 'Crude Solvent Storage Vessel TK-201',
      description: '45 kL vertical cylindrical atmospheric pressure storage vessel for recovered toluene',
    })
    .returning();

  const [eq3] = await db
    .insert(equipment)
    .values({
      areaId: area1.id,
      tag: 'TAG-P-301A',
      name: 'Recirculation Slurry Pump P-301A',
      description: 'Heavy duty centrifugal slurry pump with mechanical seal and cooling jacket',
    })
    .returning();

  const [eq4] = await db
    .insert(equipment)
    .values({
      areaId: area3.id,
      tag: 'TAG-ROBOT-07',
      name: 'Automated Spot-Welding Gantry Robot #7',
      description: '6-axis articulated Kuka robot arm on elevated 12m linear track',
    })
    .returning();

  const [eq5] = await db
    .insert(equipment)
    .values({
      areaId: area4.id,
      tag: 'TAG-TR-01',
      name: '33kV Step-Down Transformer Substation Unit TR-01',
      description: '33kV / 415V 2500kVA oil-immersed step-down power transformer',
    })
    .returning();

  const [eq6] = await db
    .insert(equipment)
    .values({
      areaId: area1.id,
      tag: 'TAG-HEX-104',
      name: 'Shell & Tube Heat Exchanger HEX-104',
      description: 'Fixed tube sheet condenser with cooling tower water on tube side',
    })
    .returning();

  console.log('✓ 6 Tagged Equipment Assets seeded');

  // 6. Insert Permit Types
  await db.insert(permitTypes).values([
    {
      id: HOT_WORK_TYPE.id,
      name: HOT_WORK_TYPE.name,
      description: HOT_WORK_TYPE.description,
      fieldDefinitions: HOT_WORK_TYPE.fields,
      requiredApproverRoles: HOT_WORK_TYPE.requiredApproverRoles,
      defaultHazards: HOT_WORK_TYPE.defaultHazards,
      defaultPpe: HOT_WORK_TYPE.defaultPpe,
      defaultPrecautions: HOT_WORK_TYPE.defaultPrecautions,
    },
    {
      id: CONFINED_SPACE_TYPE.id,
      name: CONFINED_SPACE_TYPE.name,
      description: CONFINED_SPACE_TYPE.description,
      fieldDefinitions: CONFINED_SPACE_TYPE.fields,
      requiredApproverRoles: CONFINED_SPACE_TYPE.requiredApproverRoles,
      defaultHazards: CONFINED_SPACE_TYPE.defaultHazards,
      defaultPpe: CONFINED_SPACE_TYPE.defaultPpe,
      defaultPrecautions: CONFINED_SPACE_TYPE.defaultPrecautions,
    },
    {
      id: WORKING_AT_HEIGHT_TYPE.id,
      name: WORKING_AT_HEIGHT_TYPE.name,
      description: WORKING_AT_HEIGHT_TYPE.description,
      fieldDefinitions: WORKING_AT_HEIGHT_TYPE.fields,
      requiredApproverRoles: WORKING_AT_HEIGHT_TYPE.requiredApproverRoles,
      defaultHazards: WORKING_AT_HEIGHT_TYPE.defaultHazards,
      defaultPpe: WORKING_AT_HEIGHT_TYPE.defaultPpe,
      defaultPrecautions: WORKING_AT_HEIGHT_TYPE.defaultPrecautions,
    },
    {
      id: ELECTRICAL_ISOLATION_TYPE.id,
      name: ELECTRICAL_ISOLATION_TYPE.name,
      description: ELECTRICAL_ISOLATION_TYPE.description,
      fieldDefinitions: ELECTRICAL_ISOLATION_TYPE.fields,
      requiredApproverRoles: ELECTRICAL_ISOLATION_TYPE.requiredApproverRoles,
      defaultHazards: ELECTRICAL_ISOLATION_TYPE.defaultHazards,
      defaultPpe: ELECTRICAL_ISOLATION_TYPE.defaultPpe,
      defaultPrecautions: ELECTRICAL_ISOLATION_TYPE.defaultPrecautions,
    },
  ]);

  console.log('✓ 4 Core Permit Type definitions registered in DB');

  // 7. Seed Realistic Permits across all 10 states
  const now = new Date();
  const past2h = new Date(now.getTime() - 2 * 60 * 60 * 1000);
  const future1h = new Date(now.getTime() + 1 * 60 * 60 * 1000);
  const future45m = new Date(now.getTime() + 45 * 60 * 1000); // For expiring soon demo!
  const future6h = new Date(now.getTime() + 6 * 60 * 60 * 1000);
  const yesterdayStart = new Date(now.getTime() - 26 * 60 * 60 * 1000);
  const yesterdayEnd = new Date(now.getTime() - 18 * 60 * 60 * 1000);

  // Permit 1: DRAFT (Hot Work)
  const [p1] = await db
    .insert(permits)
    .values({
      permitNumber: 'PTW-2026-0001',
      typeId: 'HOT_WORK',
      status: 'DRAFT',
      requesterId: requester.id,
      contractorTeam: 'TVS Industrial Piping Contractors',
      workDescription: 'Weld support gusset bracket onto structural pipe rack PR-12',
      plantId: plant1.id,
      areaId: area1.id,
      equipmentId: eq1.id,
      plannedStart: future1h,
      plannedEnd: future6h,
      hazards: ['Open Flame & Flying Sparks', 'Hot Metal Surfaces & Slag'],
      ppeRequired: ['Welding Shield / Dark Visor', 'Leather Welding Apron & Gauntlets'],
      precautions: [
        { id: 'hw-p1', text: 'Combustible materials cleared within 10m radius', checked: true },
        { id: 'hw-p2', text: 'Calibrated atmospheric gas test completed prior to ignition', checked: false },
      ],
      typeData: {
        hot_work_type: 'welding',
        fire_watch_name: 'M. Ramesh',
        extinguisher_type: 'DCP 6kg',
        combustibles_cleared_radius_m: 12,
        gas_test_lel_percent: 0,
        gas_test_o2_percent: 20.8,
        gas_test_tested_at: now.toISOString(),
      },
    })
    .returning();

  await db.insert(permitAuditLog).values({
    permitId: p1.id,
    actorId: requester.id,
    actorName: requester.fullName,
    actorRole: requester.role,
    action: 'CREATE_DRAFT',
    comment: 'Draft created by technician for pipe rack modification',
  });

  // Permit 2: PENDING_APPROVAL (Confined Space)
  const [p2] = await db
    .insert(permits)
    .values({
      permitNumber: 'PTW-2026-0002',
      typeId: 'CONFINED_SPACE',
      status: 'PENDING_APPROVAL',
      requesterId: requester.id,
      contractorTeam: 'Apex Tank Cleaners Pvt Ltd',
      workDescription: 'Internal sludge de-coating and weld inspection inside solvent vessel TK-201',
      plantId: plant1.id,
      areaId: area2.id,
      equipmentId: eq2.id,
      plannedStart: future1h,
      plannedEnd: future6h,
      hazards: ['Atmospheric Oxygen Deficiency', 'Toxic Gases (H2S, CO, Organic Vapors)'],
      ppeRequired: ['4-Gas Personal Monitor', 'Full Body Harness with Lifeline', 'EEBA 15 min'],
      precautions: [
        { id: 'cs-p1', text: 'Physical isolation (blinds installed)', checked: true, checkedBy: 'Karthik Subramanian' },
        { id: 'cs-p2', text: 'Continuous forced ventilation running for 30m', checked: true },
        { id: 'cs-p3', text: 'Multi-gas test verified at top/mid/bottom', checked: true },
      ],
      typeData: {
        space_id: 'TK-201',
        entry_point: 'Top Manway M-1',
        standby_attendant: 'V. Murugan',
        rescue_plan: 'Tripod hoist deployed; Plant First Aid Team alerted on Ch-4',
        ventilation_method: 'Forced Air Blower (Continuous)',
        gas_o2_percent: 20.6,
        gas_lel_percent: 1.2,
        gas_h2s_ppm: 0.0,
        gas_co_ppm: 2.0,
        gas_test_timestamp: now.toISOString(),
        entry_exit_log: [{ person: 'A. Kumar', in_at: '', out_at: '' }],
      },
    })
    .returning();

  // Create pending approval records for Senthil Nathan (Area Owner) and Priya Sharma (Safety Officer)
  await db.insert(permitApprovals).values([
    {
      permitId: p2.id,
      approverId: areaOwner1.id,
      approverRole: 'AREA_OWNER',
      status: 'PENDING',
    },
    {
      permitId: p2.id,
      approverId: safetyOfficer.id,
      approverRole: 'SAFETY_OFFICER',
      status: 'PENDING',
    },
  ]);

  await db.insert(permitAuditLog).values({
    permitId: p2.id,
    actorId: requester.id,
    actorName: requester.fullName,
    actorRole: requester.role,
    action: 'SUBMIT',
    comment: 'Permit submitted for mandatory Area Owner and Safety sign-off',
  });

  // Permit 3: APPROVED (Working at Height) - Ready to be activated once start time arrives
  const [p3] = await db
    .insert(permits)
    .values({
      permitNumber: 'PTW-2026-0003',
      typeId: 'WORKING_AT_HEIGHT',
      status: 'APPROVED',
      requesterId: requester.id,
      contractorTeam: 'Star Scaffolding & Rigging Services',
      workDescription: 'Scaffold erection and lighting cable tray inspection along North Wall at 6.5m elevation',
      plantId: plant1.id,
      areaId: area1.id,
      equipmentId: eq1.id,
      plannedStart: future1h,
      plannedEnd: future6h,
      hazards: ['Fall from Height', 'Dropped Objects onto Ground Personnel'],
      ppeRequired: ['Full Body Harness with Twin Shock Lanyards', 'Hard Hat with Chinstrap'],
      precautions: [
        { id: 'wh-p1', text: 'Certified scaffolding inspected and Green Tag displayed', checked: true },
        { id: 'wh-p2', text: '100% tie-off to engineered anchorage point verified', checked: true },
        { id: 'wh-p3', text: 'Drop zone barricaded below with danger warning signage', checked: true },
      ],
      typeData: {
        height_m: 6.5,
        access_method: 'scaffold',
        fall_arrest_equipment: 'Twin lanyard harness with shock absorber',
        anchor_point_checked: true,
        barricading_below: true,
      },
    })
    .returning();

  await db.insert(permitApprovals).values([
    {
      permitId: p3.id,
      approverId: areaOwner1.id,
      approverRole: 'AREA_OWNER',
      status: 'APPROVED',
      decisionComment: 'Scaffold tag verified on site. Area isolated.',
      decidedAt: past2h,
    },
    {
      permitId: p3.id,
      approverId: safetyOfficer.id,
      approverRole: 'SAFETY_OFFICER',
      status: 'APPROVED',
      decisionComment: 'Safety net in place, barricade verified. Approved for planned shift.',
      decidedAt: past2h,
    },
  ]);

  await db.insert(permitAuditLog).values([
    {
      permitId: p3.id,
      actorId: areaOwner1.id,
      actorName: areaOwner1.fullName,
      actorRole: areaOwner1.role,
      action: 'APPROVE',
      comment: 'Senthil Nathan approved: Scaffold tag verified on site.',
    },
    {
      permitId: p3.id,
      actorId: safetyOfficer.id,
      actorName: safetyOfficer.fullName,
      actorRole: safetyOfficer.role,
      action: 'ALL_APPROVED',
      comment: 'Priya Sharma approved: All required signatures recorded. Ready for activation.',
    },
  ]);

  // Permit 4: ACTIVE (Electrical Isolation LOTO) - Work actively in progress
  const [p4] = await db
    .insert(permits)
    .values({
      permitNumber: 'PTW-2026-0004',
      typeId: 'ELECTRICAL_ISOLATION',
      status: 'ACTIVE',
      requesterId: requester.id,
      contractorTeam: 'Southern Electricals Maintenance Engineers',
      workDescription: '33kV switchgear contact servicing & busbar cleaning on Substation Unit TR-01',
      plantId: plant2.id,
      areaId: area4.id,
      equipmentId: eq5.id,
      plannedStart: past2h,
      plannedEnd: future6h,
      hazards: ['Electrocution & Electric Arc Flash', 'Residual Stored Energy'],
      ppeRequired: ['Arc Flash Suit Cal 40', 'Class 2 Insulated Gloves', 'Dielectric Shoes'],
      precautions: [
        { id: 'loto-p1', text: 'Electrical isolator switched OFF and padlocked', checked: true },
        { id: 'loto-p2', text: 'Danger Do Not Operate tags affixed', checked: true },
        { id: 'loto-p3', text: 'Test Before Touch: Voltage detector confirmed dead bus', checked: true },
      ],
      typeData: {
        equipment_tag: 'TAG-TR-01',
        voltage_level: '33kV Substation',
        isolation_points: ['Breaker CB-01', 'Incomer Isolator DS-01'],
        lock_numbers: ['LOTO-RED-1044', 'LOTO-RED-1045'],
        tag_numbers: ['DANGER-TAG-891', 'DANGER-TAG-892'],
        earthing_applied: true,
        tested_dead_by: 'B. Balaji (Licensed HT Electrician)',
      },
    })
    .returning();

  await db.insert(permitActivityLog).values({
    permitId: p4.id,
    loggedBy: requester.id,
    activityDescription: 'Primary contacts wiped, insulation resistance measured at 1500 Megohms.',
    workerCount: 4,
  });

  await db.insert(permitAuditLog).values([
    {
      permitId: p4.id,
      actorId: requester.id,
      actorName: requester.fullName,
      actorRole: requester.role,
      action: 'ACTIVATE',
      comment: 'LOTO applied and confirmed dead. Work initiated.',
    },
  ]);

  // Permit 5: ACTIVE (EXPIRING SOON - Ends in 45 minutes!)
  // Perfect for demonstrating the "Expiring in next 2 hours" dashboard banner!
  const [p5] = await db
    .insert(permits)
    .values({
      permitNumber: 'PTW-2026-0005',
      typeId: 'HOT_WORK',
      status: 'ACTIVE',
      requesterId: requester.id,
      contractorTeam: 'Precision Weldfast Services',
      workDescription: 'Flange grinding and gasket replacement on Slurry Recirculation Pump P-301A',
      plantId: plant1.id,
      areaId: area1.id,
      equipmentId: eq3.id,
      plannedStart: past2h,
      plannedEnd: future45m, // EXPIRES IN 45 MINUTES
      hazards: ['Open Flame & Flying Sparks', 'Hot Metal Surfaces'],
      ppeRequired: ['Dark Visor', 'Leather Welding Gloves'],
      precautions: [
        { id: 'hw-p1', text: 'Combustible materials cleared within 10m radius', checked: true },
        { id: 'hw-p3', text: 'Designated Fire Watch assigned with dedicated extinguisher', checked: true },
      ],
      typeData: {
        hot_work_type: 'grinding',
        fire_watch_name: 'S. Selvam',
        extinguisher_type: 'DCP 6kg',
        combustibles_cleared_radius_m: 11,
        gas_test_lel_percent: 0,
        gas_test_o2_percent: 20.9,
        gas_test_tested_at: past2h.toISOString(),
      },
    })
    .returning();

  await db.insert(permitAuditLog).values({
    permitId: p5.id,
    actorId: requester.id,
    actorName: requester.fullName,
    actorRole: requester.role,
    action: 'ACTIVATE',
    comment: 'Grinding permit activated for morning shift window.',
  });

  // Permit 6: SUSPENDED (Confined Space) - Stopped by Safety Officer
  const [p6] = await db
    .insert(permits)
    .values({
      permitNumber: 'PTW-2026-0006',
      typeId: 'CONFINED_SPACE',
      status: 'SUSPENDED',
      suspensionReason: 'Stop-Work Order: Portable gas alarm indicated transient VOC spike (15 ppm) during agitator shaft cleaning',
      requesterId: requester.id,
      contractorTeam: 'Apex Tank Cleaners Pvt Ltd',
      workDescription: 'Solvent column bottom tray de-scaling and mechanical seal flush',
      plantId: plant1.id,
      areaId: area2.id,
      equipmentId: eq2.id,
      plannedStart: past2h,
      plannedEnd: future6h,
      hazards: ['Toxic Organic Vapors', 'Oxygen Deficiency'],
      ppeRequired: ['4-Gas Monitor', 'Retrieval Lifeline'],
      precautions: [
        { id: 'cs-p1', text: 'Physical isolation completed', checked: true },
        { id: 'cs-p4', text: 'Standby attendant continuously stationed', checked: true },
      ],
      typeData: {
        space_id: 'TK-201',
        entry_point: 'Side Manway #2',
        standby_attendant: 'V. Murugan',
        rescue_plan: 'Emergency extraction winch on site',
        ventilation_method: 'Forced Air Blower (Continuous)',
        gas_o2_percent: 20.5,
        gas_lel_percent: 2.0,
        gas_h2s_ppm: 0.0,
        gas_co_ppm: 4.0,
        gas_test_timestamp: past2h.toISOString(),
        entry_exit_log: [{ person: 'M. Mani', in_at: past2h.toISOString(), out_at: now.toISOString() }],
      },
    })
    .returning();

  await db.insert(permitAuditLog).values([
    {
      permitId: p6.id,
      actorId: safetyOfficer.id,
      actorName: safetyOfficer.fullName,
      actorRole: safetyOfficer.role,
      action: 'SUSPEND',
      comment: 'Priya Sharma issued immediate Stop-Work: VOC alarm sounded at 12:15. All entrants evacuated safely.',
    },
  ]);

  // Permit 7: EXPIRED (Working at Height) - Expired yesterday
  const [p7] = await db
    .insert(permits)
    .values({
      permitNumber: 'PTW-2026-0007',
      typeId: 'WORKING_AT_HEIGHT',
      status: 'EXPIRED',
      requesterId: requester.id,
      contractorTeam: 'Chennai High-Rise Maintenance',
      workDescription: 'External floodlight fixture replacement on Gantry Crane #3',
      plantId: plant2.id,
      areaId: area3.id,
      equipmentId: eq4.id,
      plannedStart: yesterdayStart,
      plannedEnd: yesterdayEnd,
      hazards: ['Fall from Height'],
      ppeRequired: ['Full Body Harness'],
      precautions: [{ id: 'wh-p1', text: 'Scaffold tag verified', checked: true }],
      typeData: {
        height_m: 8.0,
        access_method: 'MEWP',
        fall_arrest_equipment: 'Self-retracting lifeline',
        anchor_point_checked: true,
        barricading_below: true,
      },
    })
    .returning();

  await db.insert(permitAuditLog).values([
    {
      permitId: p7.id,
      actorName: 'SYSTEM',
      actorRole: 'SYSTEM',
      action: 'EXPIRE',
      comment: 'Permit auto-expired: validity window ended yesterday at 18:00 without completion.',
    },
  ]);

  // Permit 8: REJECTED (Hot Work) - Rejected due to proximity to combustible line
  const [p8] = await db
    .insert(permits)
    .values({
      permitNumber: 'PTW-2026-0008',
      typeId: 'HOT_WORK',
      status: 'REJECTED',
      rejectionReason: 'Safety Rejection: Open flame cutting requested within 4m of unblinded toluene vapor header. Distance must be >= 10m or line positively blinded.',
      requesterId: requester.id,
      contractorTeam: 'Reliable Fabricators',
      workDescription: 'Cutting rusty support stanchion near solvent transfer manifold',
      plantId: plant1.id,
      areaId: area2.id,
      equipmentId: eq2.id,
      plannedStart: future1h,
      plannedEnd: future6h,
      hazards: ['Open Flame', 'Flammable Vapors'],
      ppeRequired: ['Welding Visor'],
      precautions: [{ id: 'hw-p1', text: 'Combustible clearance verified', checked: false }],
      typeData: {
        hot_work_type: 'cutting',
        fire_watch_name: 'D. Das',
        extinguisher_type: 'CO2 4.5kg',
        combustibles_cleared_radius_m: 4, // Too low!
        gas_test_lel_percent: 0,
        gas_test_o2_percent: 20.8,
        gas_test_tested_at: now.toISOString(),
      },
    })
    .returning();

  await db.insert(permitApprovals).values({
    permitId: p8.id,
    approverId: areaOwner1.id,
    approverRole: 'AREA_OWNER',
    status: 'REJECTED',
    decisionComment: 'Cutting cannot happen within 4m of toluene line without spading. Rejected.',
    decidedAt: past2h,
  });

  await db.insert(permitAuditLog).values([
    {
      permitId: p8.id,
      actorId: areaOwner1.id,
      actorName: areaOwner1.fullName,
      actorRole: areaOwner1.role,
      action: 'REJECT',
      comment: 'Senthil Nathan rejected: Toluene line proximity safety hazard.',
    },
  ]);

  // Permit 9: CLOSED (Electrical Isolation) - Work completed by requester, pending safety officer verification
  const [p9] = await db
    .insert(permits)
    .values({
      permitNumber: 'PTW-2026-0009',
      typeId: 'ELECTRICAL_ISOLATION',
      status: 'CLOSED',
      completionNotes: 'Replaced contactor coils and cleaned busbar. All tools removed, grounds detached, and contractor team safely cleared off site.',
      requesterId: requester.id,
      contractorTeam: 'Southern Electricals Maintenance Engineers',
      workDescription: 'Motor feeder contactor replacement on Compressor Motor #2',
      plantId: plant2.id,
      areaId: area4.id,
      equipmentId: eq5.id,
      plannedStart: past2h,
      plannedEnd: future6h,
      hazards: ['Electrocution'],
      ppeRequired: ['Arc Flash Visor', 'Dielectric Shoes'],
      precautions: [{ id: 'loto-p1', text: 'Breaker padlocked', checked: true }],
      typeData: {
        equipment_tag: 'TAG-TR-01',
        voltage_level: '415V Three Phase LT',
        isolation_points: ['Feeder BKR-04'],
        lock_numbers: ['LOTO-BLUE-201'],
        tag_numbers: ['DANGER-TAG-112'],
        earthing_applied: true,
        tested_dead_by: 'B. Balaji',
      },
    })
    .returning();

  await db.insert(permitAuditLog).values([
    {
      permitId: p9.id,
      actorId: requester.id,
      actorName: requester.fullName,
      actorRole: requester.role,
      action: 'CLOSE_SUBMITTED',
      comment: 'Karthik Subramanian marked work complete: All grounds and tools removed.',
    },
  ]);

  // Permit 10: CLOSED_VERIFIED (Confined Space) - Fully completed and signed off by Safety Lead
  const [p10] = await db
    .insert(permits)
    .values({
      permitNumber: 'PTW-2026-0010',
      typeId: 'CONFINED_SPACE',
      status: 'CLOSED_VERIFIED',
      completionNotes: 'Ultrasonic thickness survey completed. Manway sealed and bolts torqued to specification.',
      closureVerifiedBy: safetyOfficer.id,
      closureVerifiedAt: past2h,
      requesterId: requester.id,
      contractorTeam: 'TUV India NDT Inspection Services',
      workDescription: 'Annual statutory vessel shell ultrasonic thickness inspection inside Condenser HEX-104',
      plantId: plant1.id,
      areaId: area1.id,
      equipmentId: eq6.id,
      plannedStart: yesterdayStart,
      plannedEnd: yesterdayEnd,
      hazards: ['Oxygen Deficiency', 'Confined Space'],
      ppeRequired: ['4-Gas Monitor', 'Harness'],
      precautions: [{ id: 'cs-p1', text: 'Isolated', checked: true }],
      typeData: {
        space_id: 'HEX-104-CHANNEL',
        entry_point: 'Channel Head Cover',
        standby_attendant: 'K. Anand',
        rescue_plan: 'Extraction harness',
        ventilation_method: 'Forced Air Blower (Continuous)',
        gas_o2_percent: 20.8,
        gas_lel_percent: 0,
        gas_h2s_ppm: 0,
        gas_co_ppm: 0,
        gas_test_timestamp: yesterdayStart.toISOString(),
        entry_exit_log: [{ person: 'T. NDT Inspector', in_at: yesterdayStart.toISOString(), out_at: yesterdayEnd.toISOString() }],
      },
    })
    .returning();

  await db.insert(permitAuditLog).values([
    {
      permitId: p10.id,
      actorId: safetyOfficer.id,
      actorName: safetyOfficer.fullName,
      actorRole: safetyOfficer.role,
      action: 'VERIFY_CLOSED',
      comment: 'Priya Sharma verified closure: Area physically inspected, blinds removed, vessel handed back to production.',
    },
  ]);

  // Permit 11: CANCELLED (Working at Height) - Cancelled due to heavy rains
  const [p11] = await db
    .insert(permits)
    .values({
      permitNumber: 'PTW-2026-0011',
      typeId: 'WORKING_AT_HEIGHT',
      status: 'CANCELLED',
      cancellationReason: 'Work cancelled due to sudden squall and heavy rains in North Chennai. Slipperiness hazard on pipe rack.',
      requesterId: requester.id,
      contractorTeam: 'TVS Industrial Piping Contractors',
      workDescription: 'Roof gutter clearing and structural bracket painting on Monomer Building',
      plantId: plant1.id,
      areaId: area1.id,
      equipmentId: eq1.id,
      plannedStart: past2h,
      plannedEnd: future6h,
      hazards: ['Fall from Height'],
      ppeRequired: ['Full Body Harness'],
      precautions: [{ id: 'wh-p1', text: 'Scaffold tag checked', checked: false }],
      typeData: {
        height_m: 5.2,
        access_method: 'ladder',
        fall_arrest_equipment: 'Harness',
        anchor_point_checked: false,
        barricading_below: false,
      },
    })
    .returning();

  await db.insert(permitAuditLog).values([
    {
      permitId: p11.id,
      actorId: requester.id,
      actorName: requester.fullName,
      actorRole: requester.role,
      action: 'CANCEL',
      comment: 'Karthik Subramanian cancelled permit: Adverse weather conditions.',
    },
  ]);

  console.log('✓ 11 Permits seeded across all 10 states (including 1 expiring in 45 min)');
  console.log('✓ Realistic audit trail entries and approvals populated');
  console.log('=== Seed Completed Successfully in < 2 Seconds ===');
}

// Standalone execution: npm run db:seed
if (process.argv[1]?.includes('seed.ts')) {
  seed()
    .then(() => {
      console.log('Seed finished successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    });
}
