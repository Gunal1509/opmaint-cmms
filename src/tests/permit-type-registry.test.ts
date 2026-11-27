import { describe, it, expect } from 'vitest';
import {
  permitTypeRegistry,
  HOT_WORK_TYPE,
  CONFINED_SPACE_TYPE,
  WORKING_AT_HEIGHT_TYPE,
  ELECTRICAL_ISOLATION_TYPE,
} from '../lib/permits/registry';
import { buildTypeDataZodSchema } from '../lib/permits/dynamic-schema';
import { PermitTypeDefinition, PermitCore, ActorContext } from '../lib/permits/types';
import { transition } from '../lib/permits/state-machine';

describe('Permit Type Abstraction & Dynamic Schema Engine', () => {
  describe('1. Standard Core Types Registration', () => {
    it('has all 4 required permit types registered by default', () => {
      expect(permitTypeRegistry.has('HOT_WORK')).toBe(true);
      expect(permitTypeRegistry.has('CONFINED_SPACE')).toBe(true);
      expect(permitTypeRegistry.has('WORKING_AT_HEIGHT')).toBe(true);
      expect(permitTypeRegistry.has('ELECTRICAL_ISOLATION')).toBe(true);
    });
  });

  describe('2. Hot Work Safety Validation Rules', () => {
    const schema = buildTypeDataZodSchema(HOT_WORK_TYPE);

    it('accepts valid Hot Work data with 0% LEL, 20.8% O2, and 12m clearance', () => {
      const validData = {
        hot_work_type: 'welding',
        fire_watch_name: 'Selvam',
        extinguisher_type: 'DCP 6kg',
        combustibles_cleared_radius_m: 12,
        gas_test_lel_percent: 0,
        gas_test_o2_percent: 20.8,
        gas_test_tested_at: new Date().toISOString(),
      };
      const result = schema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('rejects Hot Work if LEL is >= 5%', () => {
      const unsafeData = {
        hot_work_type: 'welding',
        fire_watch_name: 'Selvam',
        extinguisher_type: 'DCP 6kg',
        combustibles_cleared_radius_m: 12,
        gas_test_lel_percent: 8, // Dangerous!
        gas_test_o2_percent: 20.8,
        gas_test_tested_at: new Date().toISOString(),
      };
      const result = schema.safeParse(unsafeData);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors.some((e) => e.path.includes('gas_test_lel_percent'))).toBe(true);
      }
    });

    it('rejects Hot Work if combustible clearance radius is less than 10 metres', () => {
      const unsafeData = {
        hot_work_type: 'grinding',
        fire_watch_name: 'Selvam',
        extinguisher_type: 'DCP 6kg',
        combustibles_cleared_radius_m: 6, // Under 10m minimum
        gas_test_lel_percent: 0,
        gas_test_o2_percent: 20.8,
        gas_test_tested_at: new Date().toISOString(),
      };
      const result = schema.safeParse(unsafeData);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors.some((e) => e.path.includes('combustibles_cleared_radius_m'))).toBe(true);
      }
    });

    it('rejects Hot Work if gas test reading is older than 2 hours before planned start', () => {
      const now = new Date('2026-11-27T10:00:00Z');
      const plannedStart = new Date('2026-11-27T10:00:00Z');
      const oldTest = new Date('2026-11-27T06:00:00Z'); // 4 hours old!

      const contextSchema = buildTypeDataZodSchema(HOT_WORK_TYPE, {
        plannedStart,
        now,
      });

      const staleData = {
        hot_work_type: 'welding',
        fire_watch_name: 'Selvam',
        extinguisher_type: 'DCP 6kg',
        combustibles_cleared_radius_m: 12,
        gas_test_lel_percent: 0,
        gas_test_o2_percent: 20.8,
        gas_test_tested_at: oldTest.toISOString(),
      };

      const result = contextSchema.safeParse(staleData);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors.some((e) => e.path.includes('gas_test_tested_at'))).toBe(true);
      }
    });
  });

  describe('3. Confined Space Safety Validation Rules', () => {
    const schema = buildTypeDataZodSchema(CONFINED_SPACE_TYPE);

    it('accepts safe confined space gas readings (O2: 20.9%, LEL: 0%, H2S: 0 ppm, CO: 2 ppm)', () => {
      const validData = {
        space_id: 'TK-201',
        entry_point: 'Top Manway M-1',
        standby_attendant: 'V. Murugan',
        rescue_plan: 'Tripod winch and harness',
        ventilation_method: 'Forced Air Blower (Continuous)',
        gas_o2_percent: 20.9,
        gas_lel_percent: 0,
        gas_h2s_ppm: 0,
        gas_co_ppm: 2,
        gas_test_timestamp: new Date().toISOString(),
        entry_exit_log: [{ person: 'A. Kumar', in_at: '', out_at: '' }],
      };
      const result = schema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('rejects oxygen deficiency (< 19.5%) and enrichment (> 23.5%)', () => {
      const lowO2 = {
        space_id: 'TK-201',
        entry_point: 'Top Manway M-1',
        standby_attendant: 'V. Murugan',
        rescue_plan: 'Tripod winch',
        ventilation_method: 'Forced Air Blower (Continuous)',
        gas_o2_percent: 18.2, // Asphyxiation hazard!
        gas_lel_percent: 0,
        gas_h2s_ppm: 0,
        gas_co_ppm: 0,
        gas_test_timestamp: new Date().toISOString(),
        entry_exit_log: [{ person: 'A. Kumar' }],
      };
      const resultLow = schema.safeParse(lowO2);
      expect(resultLow.success).toBe(false);

      const highO2 = { ...lowO2, gas_o2_percent: 25.0 }; // Fire hazard!
      const resultHigh = schema.safeParse(highO2);
      expect(resultHigh.success).toBe(false);
    });

    it('rejects toxic H2S exceeding safe threshold (> 10 ppm)', () => {
      const toxicH2S = {
        space_id: 'TK-201',
        entry_point: 'Top Manway M-1',
        standby_attendant: 'V. Murugan',
        rescue_plan: 'Tripod winch',
        ventilation_method: 'Forced Air Blower (Continuous)',
        gas_o2_percent: 20.8,
        gas_lel_percent: 1,
        gas_h2s_ppm: 15, // Fatal threshold!
        gas_co_ppm: 0,
        gas_test_timestamp: new Date().toISOString(),
        entry_exit_log: [{ person: 'A. Kumar' }],
      };
      const result = schema.safeParse(toxicH2S);
      expect(result.success).toBe(false);
    });
  });

  describe('4. Working at Height & Electrical Isolation Rules', () => {
    it('Working at Height requires elevation >= 1.8m and verified anchor point', () => {
      const schema = buildTypeDataZodSchema(WORKING_AT_HEIGHT_TYPE);

      const invalidHeight = {
        height_m: 1.2, // Below 1.8m threshold
        access_method: 'ladder',
        fall_arrest_equipment: 'Harness',
        anchor_point_checked: true,
        barricading_below: true,
      };
      expect(schema.safeParse(invalidHeight).success).toBe(false);

      const unverifiedAnchor = {
        height_m: 4.5,
        access_method: 'scaffold',
        fall_arrest_equipment: 'Twin lanyard harness',
        anchor_point_checked: false, // Must be true
        barricading_below: true,
      };
      expect(schema.safeParse(unverifiedAnchor).success).toBe(false);
    });

    it('Electrical Isolation requires tested_dead_by and lock serial numbers', () => {
      const schema = buildTypeDataZodSchema(ELECTRICAL_ISOLATION_TYPE);

      const missingLock = {
        equipment_tag: 'TAG-TR-01',
        voltage_level: '415V Three Phase LT',
        isolation_points: ['Feeder Breaker CB-1'],
        lock_numbers: [], // Empty locks list!
        tag_numbers: ['TAG-01'],
        earthing_applied: true,
        tested_dead_by: 'B. Balaji',
      };
      expect(schema.safeParse(missingLock).success).toBe(false);

      const missingTester = {
        equipment_tag: 'TAG-TR-01',
        voltage_level: '415V Three Phase LT',
        isolation_points: ['Feeder Breaker CB-1'],
        lock_numbers: ['LOCK-101'],
        tag_numbers: ['TAG-01'],
        earthing_applied: true,
        tested_dead_by: '', // Missing electrician!
      };
      expect(schema.safeParse(missingTester).success).toBe(false);
    });
  });

  describe('5. THE 5th PERMIT TYPE PROOF (Excavation)', () => {
    // Specification Requirement:
    // "Adding a fifth type (e.g. Excavation) must require ONLY adding one definition,
    // with zero changes to forms, routes, or validation code. Prove this by including
    // a short test that registers a fake 'Excavation' type and creates a permit with it."

    const EXCAVATION_TYPE: PermitTypeDefinition = {
      id: 'EXCAVATION',
      name: 'Excavation & Trenching Permit',
      description: 'Authorizes mechanical or manual trenching, digging, or ground disturbance exceeding 0.5m',
      requiredApproverRoles: ['AREA_OWNER', 'SAFETY_OFFICER'],
      defaultHazards: [
        'Cave-in / Trench Wall Collapse',
        'Striking Underground High-Voltage Cables or Gas Mains',
        'Flooding / Hazardous Atmosphere in Deep Trench',
      ],
      defaultPpe: [
        'Safety Helmet with Chinstrap',
        'High-Visibility Reflective Vest',
        'Steel Toe Safety Boots with Penetration-Resistant Midsole',
      ],
      defaultPrecautions: [
        { id: 'exc-p1', text: 'Underground utilities radar scan and cable locator sweep completed' },
        { id: 'exc-p2', text: 'Trench shoring or battering/sloping angle applied for depth > 1.2m' },
        { id: 'exc-p3', text: 'Safe ladder egress placed every 7.5m along trench' },
      ],
      fields: [
        {
          key: 'trench_depth_m',
          label: 'Planned Trench Depth',
          kind: 'number',
          unit: 'm',
          required: true,
          min: 0.5,
          max: 10,
          helpText: 'Excavation permits are required for depth >= 0.5m',
        },
        {
          key: 'soil_type',
          label: 'Classified Soil Type (OSHA)',
          kind: 'select',
          required: true,
          options: ['Type A (Stable Clay)', 'Type B (Silt / Loam)', 'Type C (Granular / Gravel)'],
          helpText: 'Determines mandatory shoring angle',
        },
        {
          key: 'underground_services_scanned',
          label: 'Underground Services Detection Completed',
          kind: 'boolean',
          required: true,
          helpText: 'Must scan with CAT & Genny cable detector',
        },
        {
          key: 'shoring_installed',
          label: 'Trench Shoring Box / Battering Confirmed',
          kind: 'boolean',
          required: true,
          helpText: 'Mandatory protection against trench collapse',
        },
      ],
      customValidation(typeData) {
        const errors: Array<{ field: string; message: string }> = [];
        const depth = Number(typeData.trench_depth_m);
        if (isNaN(depth) || depth < 0.5) {
          errors.push({
            field: 'trench_depth_m',
            message: 'Excavation permit requires minimum 0.5m depth.',
          });
        }
        if (!typeData.underground_services_scanned) {
          errors.push({
            field: 'underground_services_scanned',
            message: 'Underground service scan is mandatory before digging.',
          });
        }
        if (depth >= 1.2 && !typeData.shoring_installed) {
          errors.push({
            field: 'shoring_installed',
            message: 'Shoring or trench shield is mandatory for depth >= 1.2 metres.',
          });
        }
        return { valid: errors.length === 0, errors };
      },
    };

    it('successfully registers the 5th type into the registry without code changes', () => {
      permitTypeRegistry.register(EXCAVATION_TYPE);
      expect(permitTypeRegistry.has('EXCAVATION')).toBe(true);

      const registered = permitTypeRegistry.get('EXCAVATION');
      expect(registered?.name).toBe('Excavation & Trenching Permit');
      expect(registered?.fields.length).toBe(4);
    });

    it('dynamically generates Zod schema for Excavation and validates safe payloads', () => {
      const dynamicSchema = buildTypeDataZodSchema(EXCAVATION_TYPE);

      const validExcavation = {
        trench_depth_m: 2.5,
        soil_type: 'Type A (Stable Clay)',
        underground_services_scanned: true,
        shoring_installed: true,
      };

      const result = dynamicSchema.safeParse(validExcavation);
      expect(result.success).toBe(true);
    });

    it('rejects unsafe excavation data (e.g. depth >= 1.2m with NO shoring)', () => {
      const dynamicSchema = buildTypeDataZodSchema(EXCAVATION_TYPE);

      const unsafeExcavation = {
        trench_depth_m: 2.5, // 2.5m deep trench
        soil_type: 'Type C (Granular / Gravel)',
        underground_services_scanned: true,
        shoring_installed: false, // Cave-in risk!
      };

      const result = dynamicSchema.safeParse(unsafeExcavation);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors.some((e) => e.path.includes('shoring_installed'))).toBe(true);
      }
    });

    it('allows full state machine transitions with the new Excavation permit with ZERO changes', () => {
      const excavationPermit: PermitCore = {
        id: 'p-exc-01',
        permitNumber: 'PTW-2026-EXC-01',
        typeId: 'EXCAVATION', // 5th Type!
        status: 'DRAFT',
        requesterId: 'user-karthik',
        contractorTeam: 'L&T Civil Infrastructure',
        workDescription: 'Dig trench for underground fire water line extension',
        plantId: 'plant-1',
        areaId: 'area-1',
        equipmentId: null,
        plannedStart: new Date('2026-11-27T10:00:00Z'),
        plannedEnd: new Date('2026-11-27T18:00:00Z'),
        hazards: ['Cave-in / Trench Wall Collapse'],
        ppeRequired: ['Safety Helmet', 'Steel Toe Boots'],
        precautions: [{ id: 'exc-p1', text: 'Scan completed', checked: true }],
        typeData: {
          trench_depth_m: 2.0,
          soil_type: 'Type A (Stable Clay)',
          underground_services_scanned: true,
          shoring_installed: true,
        },
        extensionCount: 0,
        createdAt: new Date('2026-11-27T08:00:00Z'),
        updatedAt: new Date('2026-11-27T08:00:00Z'),
      };

      const actor: ActorContext = {
        id: 'user-karthik',
        name: 'Karthik Subramanian',
        role: 'REQUESTER',
      };

      // 1. Submit Excavation draft -> PENDING_APPROVAL
      const submitRes = transition(excavationPermit, { type: 'submit' }, actor, new Date('2026-11-27T09:00:00Z'));
      expect(submitRes.ok).toBe(true);
      if (submitRes.ok) {
        expect(submitRes.nextState).toBe('PENDING_APPROVAL');
      }
    });
  });
});
