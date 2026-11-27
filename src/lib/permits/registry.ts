import { PermitTypeDefinition } from './types';

// The 4 Core Permit Type Definitions as data
export const HOT_WORK_TYPE: PermitTypeDefinition = {
  id: 'HOT_WORK',
  name: 'Hot Work Permit',
  description: 'Authorizes work producing heat, sparks, or open flames (welding, cutting, grinding, soldering)',
  requiredApproverRoles: ['AREA_OWNER', 'SAFETY_OFFICER'],
  defaultHazards: [
    'Open Flame & Flying Sparks',
    'Combustible Vapors/Gases in Vicinity',
    'Hot Metal Surfaces & Slag',
    'Toxic Fumes / UV Radiation',
  ],
  defaultPpe: [
    'Welding Shield / Dark Visor',
    'Leather Welding Apron & Gauntlets',
    'Fire-Resistant Boiler Suit',
    'Safety Boots with Metatarsal Guard',
  ],
  defaultPrecautions: [
    { id: 'hw-p1', text: 'Combustible materials cleared or shielded within 10m radius' },
    { id: 'hw-p2', text: 'Calibrated atmospheric gas test completed prior to ignition' },
    { id: 'hw-p3', text: 'Designated Fire Watch assigned with dedicated extinguisher on-site' },
    { id: 'hw-p4', text: 'Fire watch continuous for 30 minutes post hot-work completion' },
    { id: 'hw-p5', text: 'Nearby sewers, vents, and cable trenches sealed' },
  ],
  fields: [
    {
      key: 'hot_work_type',
      label: 'Hot Work Classification',
      kind: 'select',
      required: true,
      options: ['welding', 'grinding', 'cutting', 'soldering'],
      helpText: 'Select the primary ignition-source activity',
    },
    {
      key: 'fire_watch_name',
      label: 'Designated Fire Watch Person',
      kind: 'text',
      required: true,
      helpText: 'Full name of qualified fire watch personnel standing by with extinguisher',
    },
    {
      key: 'extinguisher_type',
      label: 'Extinguisher Type Present',
      kind: 'select',
      required: true,
      options: ['CO2 4.5kg', 'DCP 6kg', 'Water Mist 9L', 'Foam AFFF 9L'],
      helpText: 'Ensure extinguisher is checked and tagged in-date',
    },
    {
      key: 'combustibles_cleared_radius_m',
      label: 'Combustibles Cleared Radius',
      kind: 'number',
      unit: 'm',
      required: true,
      min: 10,
      helpText: 'Minimum mandatory clearance radius is 10 metres',
    },
    {
      key: 'gas_test_lel_percent',
      label: 'Combustible Gas (LEL)',
      kind: 'number',
      unit: '% LEL',
      required: true,
      min: 0,
      max: 100,
      helpText: 'Must be 0% for hot work (Max permissible: < 5%)',
    },
    {
      key: 'gas_test_o2_percent',
      label: 'Oxygen Concentration (O₂)',
      kind: 'number',
      unit: '%',
      required: true,
      min: 0,
      max: 100,
      helpText: 'Must be between 19.5% and 23.5%',
    },
    {
      key: 'gas_test_tested_at',
      label: 'Gas Test Timestamp',
      kind: 'datetime',
      required: true,
      helpText: 'Must be conducted within 2 hours prior to start time',
    },
  ],
  customValidation(typeData, context) {
    const errors: Array<{ field: string; message: string }> = [];

    const lel = Number(typeData.gas_test_lel_percent);
    if (isNaN(lel) || lel >= 5) {
      errors.push({
        field: 'gas_test_lel_percent',
        message: 'Hot Work prohibited: LEL must be strictly below 5% (ideal 0%). Current: ' + lel + '%',
      });
    }

    const o2 = Number(typeData.gas_test_o2_percent);
    if (isNaN(o2) || o2 < 19.5 || o2 > 23.5) {
      errors.push({
        field: 'gas_test_o2_percent',
        message: 'Oxygen concentration must be safe (between 19.5% and 23.5%). Current: ' + o2 + '%',
      });
    }

    const clearance = Number(typeData.combustibles_cleared_radius_m);
    if (isNaN(clearance) || clearance < 10) {
      errors.push({
        field: 'combustibles_cleared_radius_m',
        message: 'Minimum combustible clearance radius for Hot Work is 10 metres.',
      });
    }

    if (context && typeData.gas_test_tested_at) {
      const testTime = new Date(typeData.gas_test_tested_at as string).getTime();
      const startTime = new Date(context.plannedStart).getTime();
      const diffHours = (startTime - testTime) / (1000 * 60 * 60);
      if (diffHours > 2) {
        errors.push({
          field: 'gas_test_tested_at',
          message: 'Gas test reading is stale: must be tested within 2 hours prior to planned start.',
        });
      }
    }

    return { valid: errors.length === 0, errors };
  },
};

export const CONFINED_SPACE_TYPE: PermitTypeDefinition = {
  id: 'CONFINED_SPACE',
  name: 'Confined Space Entry Permit',
  description: 'Authorizes entry into vessels, tanks, pits, ducts, or sewers with limited egress and hazardous atmospheres',
  requiredApproverRoles: ['AREA_OWNER', 'SAFETY_OFFICER'],
  defaultHazards: [
    'Atmospheric Oxygen Deficiency / Enrichment',
    'Toxic Gases (H2S, CO, Organic Vapors)',
    'Engulfment in Liquids or Granular Solids',
    'Entrapment / Restricted Egress',
  ],
  defaultPpe: [
    '4-Gas Personal Continuous Gas Monitor',
    'Full Body Harness with Retrieval Lifeline',
    'Escape Breathing Apparatus (EEBA 15 min)',
    'Intrinsically Safe Headlamp (ATEX Zone 1)',
  ],
  defaultPrecautions: [
    { id: 'cs-p1', text: 'Physical isolation (spades / blinds installed with tags)' },
    { id: 'cs-p2', text: 'Continuous forced ventilation running for 30 minutes prior to entry' },
    { id: 'cs-p3', text: 'Multi-gas test verified at top, middle, and bottom of space' },
    { id: 'cs-p4', text: 'Standby attendant positioned continuously at entry manhole' },
    { id: 'cs-p5', text: 'Emergency retrieval tripod and winch deployed and verified' },
  ],
  fields: [
    {
      key: 'space_id',
      label: 'Confined Space Asset ID',
      kind: 'text',
      required: true,
      helpText: 'Unique vessel or pit ID (e.g. TK-201, SEWER-MANHOLE-04)',
    },
    {
      key: 'entry_point',
      label: 'Authorized Entry Point',
      kind: 'text',
      required: true,
      helpText: 'e.g. Top Manway M-1, Side Inspection Hatch #2',
    },
    {
      key: 'standby_attendant',
      label: 'Standby Attendant Name',
      kind: 'text',
      required: true,
      helpText: 'Trained entry guard remaining outside at entry point throughout',
    },
    {
      key: 'rescue_plan',
      label: 'Rescue & Retrieval Plan',
      kind: 'text',
      required: true,
      helpText: 'Describe retrieval mechanism and emergency response team contact',
    },
    {
      key: 'ventilation_method',
      label: 'Ventilation Method',
      kind: 'select',
      required: true,
      options: ['Forced Air Blower (Continuous)', 'Exhaust Extraction', 'Natural Draft (Restricted)', 'Pneumatic Eductor'],
      helpText: 'Mechanical forced air is required unless approved otherwise',
    },
    {
      key: 'gas_o2_percent',
      label: 'Atmospheric O₂ Concentration',
      kind: 'number',
      unit: '%',
      required: true,
      min: 0,
      max: 100,
      helpText: 'Mandatory safe range: 19.5% to 23.5%',
    },
    {
      key: 'gas_lel_percent',
      label: 'Atmospheric LEL Concentration',
      kind: 'number',
      unit: '% LEL',
      required: true,
      min: 0,
      max: 100,
      helpText: 'Mandatory safe limit: Strictly below 10%',
    },
    {
      key: 'gas_h2s_ppm',
      label: 'Hydrogen Sulfide (H₂S)',
      kind: 'number',
      unit: 'ppm',
      required: true,
      min: 0,
      helpText: 'Mandatory safe limit: Below 5 ppm (Permissible max 10 ppm)',
    },
    {
      key: 'gas_co_ppm',
      label: 'Carbon Monoxide (CO)',
      kind: 'number',
      unit: 'ppm',
      required: true,
      min: 0,
      helpText: 'Mandatory safe limit: Below 25 ppm',
    },
    {
      key: 'gas_test_timestamp',
      label: 'Atmospheric Test Timestamp',
      kind: 'datetime',
      required: true,
      helpText: 'Must be within 1 hour before entry',
    },
    {
      key: 'entry_exit_log',
      label: 'Authorized Entrants Log',
      kind: 'table',
      required: true,
      columns: [
        { key: 'person', label: 'Person Name', kind: 'text' },
        { key: 'in_at', label: 'Entry Time', kind: 'datetime' },
        { key: 'out_at', label: 'Exit Time', kind: 'datetime' },
      ],
      helpText: 'Log of individuals authorized to enter the space',
    },
  ],
  customValidation(typeData) {
    const errors: Array<{ field: string; message: string }> = [];

    const o2 = Number(typeData.gas_o2_percent);
    if (isNaN(o2) || o2 < 19.5 || o2 > 23.5) {
      errors.push({
        field: 'gas_o2_percent',
        message: 'Atmospheric danger: O2 concentration must be between 19.5% and 23.5%. Current: ' + o2 + '%',
      });
    }

    const lel = Number(typeData.gas_lel_percent);
    if (isNaN(lel) || lel >= 10) {
      errors.push({
        field: 'gas_lel_percent',
        message: 'Explosion risk: LEL must be below 10% for confined space entry. Current: ' + lel + '%',
      });
    }

    const h2s = Number(typeData.gas_h2s_ppm);
    if (isNaN(h2s) || h2s > 10) {
      errors.push({
        field: 'gas_h2s_ppm',
        message: 'Toxic danger: H2S must not exceed 10 ppm (Target: < 5 ppm). Current: ' + h2s + ' ppm',
      });
    }

    const co = Number(typeData.gas_co_ppm);
    if (isNaN(co) || co > 25) {
      errors.push({
        field: 'gas_co_ppm',
        message: 'Toxic danger: CO must not exceed 25 ppm. Current: ' + co + ' ppm',
      });
    }

    return { valid: errors.length === 0, errors };
  },
};

export const WORKING_AT_HEIGHT_TYPE: PermitTypeDefinition = {
  id: 'WORKING_AT_HEIGHT',
  name: 'Working at Height Permit',
  description: 'Authorizes work at elevations equal to or greater than 1.8 metres (scaffolds, ladders, MEWPs, roofs)',
  requiredApproverRoles: ['AREA_OWNER', 'SAFETY_OFFICER'],
  defaultHazards: [
    'Fall from Height (Personnel)',
    'Dropped Objects / Falling Tools onto Personnel Below',
    'Structural Collapse of Temporary Work Platform',
    'Contact with Overhead High-Voltage Power Lines',
  ],
  defaultPpe: [
    'Full Body Harness with Twin Shock-Absorbing Lanyards',
    'Hard Hat with Chinstrap fastened',
    'Tool Lanyards & Tethering for all hand tools',
    'High-Visibility Safety Vest',
  ],
  defaultPrecautions: [
    { id: 'wh-p1', text: 'Certified scaffolding inspected and Green Tag displayed' },
    { id: 'wh-p2', text: '100% tie-off to engineered anchorage point verified (> 15 kN rating)' },
    { id: 'wh-p3', text: 'Exclusion zone barricaded below with danger warning signage' },
    { id: 'wh-p4', text: 'Toe-boards and safety netting installed along platform perimeter' },
    { id: 'wh-p5', text: 'Weather/wind conditions checked (< 20 knots, no thunderstorms)' },
  ],
  fields: [
    {
      key: 'height_m',
      label: 'Maximum Elevation Height',
      kind: 'number',
      unit: 'm',
      required: true,
      min: 1.8,
      helpText: 'Working at height regulations apply to work at >= 1.8 metres',
    },
    {
      key: 'access_method',
      label: 'Access / Platform Method',
      kind: 'select',
      required: true,
      options: ['scaffold', 'ladder', 'MEWP', 'rope'],
      helpText: 'Select the primary elevation access equipment',
    },
    {
      key: 'fall_arrest_equipment',
      label: 'Fall Arrest Equipment Specified',
      kind: 'text',
      required: true,
      helpText: 'e.g. Twin lanyard harness, retractable inertia reel fall arrester',
    },
    {
      key: 'anchor_point_checked',
      label: 'Engineered Anchor Point Verified (Min 15 kN)',
      kind: 'boolean',
      required: true,
      helpText: 'Must be physically inspected by competent rigger prior to work',
    },
    {
      key: 'barricading_below',
      label: 'Barricading and Signage Below Verified',
      kind: 'boolean',
      required: true,
      helpText: 'Red tape barricade and drop zone clearance established underneath',
    },
  ],
  customValidation(typeData) {
    const errors: Array<{ field: string; message: string }> = [];
    const height = Number(typeData.height_m);
    if (isNaN(height) || height < 1.8) {
      errors.push({
        field: 'height_m',
        message: 'Working at height permit requires minimum 1.8m elevation.',
      });
    }
    if (!typeData.anchor_point_checked) {
      errors.push({
        field: 'anchor_point_checked',
        message: 'Anchor point verification is mandatory before working at height.',
      });
    }
    if (!typeData.barricading_below) {
      errors.push({
        field: 'barricading_below',
        message: 'Ground drop-zone barricading is mandatory to prevent dropped object injury.',
      });
    }
    return { valid: errors.length === 0, errors };
  },
};

export const ELECTRICAL_ISOLATION_TYPE: PermitTypeDefinition = {
  id: 'ELECTRICAL_ISOLATION',
  name: 'Electrical Isolation (LOTO) Permit',
  description: 'Authorizes work requiring Lockout / Tagout, de-energization, and earthing of electrical circuits or equipment',
  requiredApproverRoles: ['AREA_OWNER', 'SAFETY_OFFICER'],
  defaultHazards: [
    'Electrocution & Electric Arc Flash',
    'Accidental Re-energization of Machinery',
    'Residual Stored Energy (Capacitors, Inductors)',
    'Static Discharge in Hazardous Atmosphere',
  ],
  defaultPpe: [
    'Arc Flash Suit & Helmet with Visor (Cal/cm² matched)',
    'Class 0 / Class 2 High-Voltage Insulated Rubber Gloves',
    'Dielectric Safety Shoes',
    'Lockout Padlock and Danger Warning Tag',
  ],
  defaultPrecautions: [
    { id: 'loto-p1', text: 'Electrical breaker / isolator switched OFF and padlocked' },
    { id: 'loto-p2', text: 'Danger Do Not Operate tags affixed with electrician details' },
    { id: 'loto-p3', text: 'Test Before Touch: Voltage detector calibrated and dead-bus confirmed' },
    { id: 'loto-p4', text: 'Earth leads / grounding sticks applied to discharge residual voltage' },
    { id: 'loto-p5', text: 'Physical key locked in isolation lockbox' },
  ],
  fields: [
    {
      key: 'equipment_tag',
      label: 'Isolated Equipment Tag Number',
      kind: 'text',
      required: true,
      helpText: 'e.g. MCC-02-BKR-05, TR-01-PRIMARY',
    },
    {
      key: 'voltage_level',
      label: 'System Operating Voltage',
      kind: 'select',
      required: true,
      options: ['230V Single Phase', '415V Three Phase LT', '3.3kV HT', '6.6kV HT', '11kV HT', '33kV Substation'],
      helpText: 'Select highest operational voltage level present',
    },
    {
      key: 'isolation_points',
      label: 'Points of Physical Isolation',
      kind: 'list',
      required: true,
      helpText: 'List all switchgear, isolators, and valves isolated',
    },
    {
      key: 'lock_numbers',
      label: 'LOTO Padlock Serial Numbers Applied',
      kind: 'list',
      required: true,
      helpText: 'List individual padlock serial numbers attached to hasps',
    },
    {
      key: 'tag_numbers',
      label: 'Danger Tag Identification Numbers',
      kind: 'list',
      required: true,
      helpText: 'List numbered Danger Tags attached to isolators',
    },
    {
      key: 'earthing_applied',
      label: 'Portable Earths Applied & Verified',
      kind: 'boolean',
      required: true,
      helpText: 'Earthing leads bonded to ground and conductors confirmed',
    },
    {
      key: 'tested_dead_by',
      label: 'Tested Dead By (Authorized Electrician)',
      kind: 'text',
      required: true,
      helpText: 'Name of certified electrical person who performed Test-Before-Touch',
    },
  ],
  customValidation(typeData) {
    const errors: Array<{ field: string; message: string }> = [];
    if (!typeData.tested_dead_by || String(typeData.tested_dead_by).trim() === '') {
      errors.push({
        field: 'tested_dead_by',
        message: 'Isolation cannot proceed without a named certified person who tested dead.',
      });
    }
    const locks = Array.isArray(typeData.lock_numbers) ? typeData.lock_numbers : [];
    if (locks.length === 0) {
      errors.push({
        field: 'lock_numbers',
        message: 'At least one physical LOTO padlock serial number must be recorded.',
      });
    }
    return { valid: errors.length === 0, errors };
  },
};

// Central In-Memory Registry (Single Source of Truth)
class PermitTypeRegistry {
  private types = new Map<string, PermitTypeDefinition>();

  constructor() {
    this.register(HOT_WORK_TYPE);
    this.register(CONFINED_SPACE_TYPE);
    this.register(WORKING_AT_HEIGHT_TYPE);
    this.register(ELECTRICAL_ISOLATION_TYPE);
  }

  public register(typeDef: PermitTypeDefinition): void {
    this.types.set(typeDef.id, typeDef);
  }

  public get(id: string): PermitTypeDefinition | undefined {
    return this.types.get(id);
  }

  public getAll(): PermitTypeDefinition[] {
    return Array.from(this.types.values());
  }

  public has(id: string): boolean {
    return this.types.has(id);
  }
}

export const permitTypeRegistry = new PermitTypeRegistry();
