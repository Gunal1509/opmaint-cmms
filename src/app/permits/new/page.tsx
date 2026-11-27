'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Flame,
  Box,
  ArrowUpRight,
  Zap,
  ArrowLeft,
  ArrowRight,
  Save,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Building,
  MapPin,
  Calendar,
  Shield,
  FileCheck,
  HardHat,
  Cpu,
  Clock,
  Sparkles,
} from 'lucide-react';
import { DynamicTypeForm } from '@/components/permits/dynamic-type-form';
import { PermitTypeDefinition } from '@/lib/permits/types';
import {
  HOT_WORK_TYPE,
  CONFINED_SPACE_TYPE,
  WORKING_AT_HEIGHT_TYPE,
  ELECTRICAL_ISOLATION_TYPE,
} from '@/lib/permits/registry';

export default function CreatePermitWizard() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Administrative hierarchy data
  const [plants, setPlants] = useState<any[]>([]);
  const [areas, setAreas] = useState<any[]>([]);
  const [equipmentList, setEquipmentList] = useState<any[]>([]);

  // Wizard form state
  const [selectedType, setSelectedType] = useState<PermitTypeDefinition>(HOT_WORK_TYPE);
  const [plantId, setPlantId] = useState('');
  const [areaId, setAreaId] = useState('');
  const [equipmentId, setEquipmentId] = useState('');
  const [contractorTeam, setContractorTeam] = useState('');
  const [workDescription, setWorkDescription] = useState('');
  const [plannedStart, setPlannedStart] = useState('');
  const [plannedEnd, setPlannedEnd] = useState('');

  // Dynamic Type Data
  const [typeData, setTypeData] = useState<Record<string, any>>({});

  // Precautions & Hazards
  const [hazards, setHazards] = useState<string[]>([]);
  const [ppeRequired, setPpeRequired] = useState<string[]>([]);
  const [precautions, setPrecautions] = useState<Array<{ id: string; text: string; checked: boolean }>>([]);

  // Load plants on mount
  useEffect(() => {
    fetch('/api/admin/plants')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.data?.plants) {
          setPlants(data.data.plants);
          if (data.data.plants.length > 0) {
            setPlantId(data.data.plants[0].id);
          }
        }
      });
  }, []);

  // Update areas when plantId changes
  useEffect(() => {
    if (!plantId) return;
    const currentPlant = plants.find((p) => p.id === plantId);
    if (currentPlant?.areas) {
      setAreas(currentPlant.areas);
      if (currentPlant.areas.length > 0) {
        setAreaId(currentPlant.areas[0].id);
      }
    }
  }, [plantId, plants]);

  // Load equipment for chosen area
  useEffect(() => {
    if (!areaId) return;
    fetch('/api/admin/equipment')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.data?.equipment) {
          const matching = data.data.equipment.filter((e: any) => e.areaId === areaId);
          setEquipmentList(matching);
          setEquipmentId(matching[0]?.id || '');
        }
      });
  }, [areaId]);

  // Set defaults whenever selectedType changes
  useEffect(() => {
    setHazards(selectedType.defaultHazards);
    setPpeRequired(selectedType.defaultPpe);
    setPrecautions(
      selectedType.defaultPrecautions.map((p) => ({
        id: p.id,
        text: p.text,
        checked: true, // Default to recommended checked
      }))
    );
    setTypeData({});
  }, [selectedType]);

  const handleTypeDataChange = (key: string, value: any) => {
    setTypeData((prev) => ({ ...prev, [key]: value }));
  };

  const handleSaveOrSubmit = async (submitAfterCreate: boolean) => {
    setLoading(true);
    setError(null);
    try {
      if (!plantId || !areaId || !contractorTeam || !workDescription || !plannedStart || !plannedEnd) {
        throw new Error('Please fill in all mandatory job location, team, and time window fields.');
      }

      // 1. Create Permit Draft
      const res = await fetch('/api/permits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          typeId: selectedType.id,
          plantId,
          areaId,
          equipmentId: equipmentId || null,
          contractorTeam,
          workDescription,
          plannedStart,
          plannedEnd,
          hazards,
          ppeRequired,
          precautions,
          typeData,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || 'Failed to create permit draft');
      }

      const newPermitId = data.data.permit.id;

      // 2. If user clicked Submit, transition draft -> PENDING_APPROVAL
      if (submitAfterCreate) {
        const submitRes = await fetch(`/api/permits/${newPermitId}/submit`, {
          method: 'POST',
        });
        const submitData = await submitRes.json();
        if (!submitRes.ok) {
          // Redirect to draft with warning
          router.push(`/permits/${newPermitId}`);
          return;
        }
      }

      router.push(`/permits/${newPermitId}`);
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Submission error');
    } finally {
      setLoading(false);
    }
  };

  const types = [
    {
      def: HOT_WORK_TYPE,
      icon: Flame,
      color: 'text-orange-400',
      bgGlow: 'hover:border-orange-500/80',
      activeBorder: 'border-orange-500 bg-orange-950/20 shadow-orange-950/40',
      badge: 'FLAME / SPARK RISK',
    },
    {
      def: CONFINED_SPACE_TYPE,
      icon: Box,
      color: 'text-amber-400',
      bgGlow: 'hover:border-amber-500/80',
      activeBorder: 'border-amber-500 bg-amber-950/20 shadow-amber-950/40',
      badge: 'ATMOSPHERIC HAZARD',
    },
    {
      def: WORKING_AT_HEIGHT_TYPE,
      icon: ArrowUpRight,
      color: 'text-blue-400',
      bgGlow: 'hover:border-blue-500/80',
      activeBorder: 'border-blue-500 bg-blue-950/20 shadow-blue-950/40',
      badge: 'FALL ARREST & HARNESS',
    },
    {
      def: ELECTRICAL_ISOLATION_TYPE,
      icon: Zap,
      color: 'text-yellow-400',
      bgGlow: 'hover:border-yellow-500/80',
      activeBorder: 'border-yellow-500 bg-yellow-950/20 shadow-yellow-950/40',
      badge: 'HIGH VOLTAGE LOTO',
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 w-full space-y-6">
      {/* Wizard Header Ribbon */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl backdrop-blur-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <button
              onClick={() => router.back()}
              className="text-xs font-mono font-bold text-slate-400 hover:text-white flex items-center gap-1.5 mb-2 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> CANCEL & EXIT
            </button>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Permit to Work Authorization Wizard
            </h1>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              Multi-Stage Safety Compliance • Spatial SIMOPS Validation Active
            </p>
          </div>

          {/* Stepper with Step Names */}
          <div className="flex items-center gap-2">
            {[
              { num: 1, label: 'Type' },
              { num: 2, label: 'Location' },
              { num: 3, label: 'Parameters' },
              { num: 4, label: 'Precautions' },
            ].map(({ num, label }) => (
              <div key={num} className="flex flex-col items-center gap-1">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs font-mono transition-all ${
                    num === step
                      ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/40 scale-105'
                      : num < step
                      ? 'bg-emerald-950 text-emerald-400 border border-emerald-700'
                      : 'bg-slate-950 text-slate-500 border border-slate-800'
                  }`}
                >
                  {num < step ? <CheckCircle2 className="w-4 h-4" /> : num}
                </div>
                <span className={`text-[10px] font-mono ${num === step ? 'text-purple-400 font-bold' : 'text-slate-500'}`}>
                  {label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-950/80 border border-rose-700 text-rose-300 text-xs font-semibold flex items-center gap-2.5 shadow-lg">
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* STEP 1: SELECT PERMIT TYPE */}
      {step === 1 && (
        <div className="space-y-4 animate-in fade-in">
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Shield className="w-4 h-4 text-purple-400" />
                <span>1. Select Hazardous Work Classification</span>
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Choose the high-risk industrial activity that requires authorization and precautions.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              {types.map(({ def, icon: Icon, color, bgGlow, activeBorder, badge }) => {
                const isSelected = selectedType.id === def.id;
                return (
                  <div
                    key={def.id}
                    onClick={() => setSelectedType(def)}
                    className={`p-5 rounded-2xl border-2 cursor-pointer transition-all shadow-md ${
                      isSelected
                        ? activeBorder
                        : `bg-slate-950/70 border-slate-800/80 ${bgGlow} hover:bg-slate-900`
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center shadow-inner">
                          <Icon className={`w-6 h-6 ${color}`} />
                        </div>
                        <div>
                          <div className="text-sm font-bold text-white">{def.name}</div>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800">
                            {badge}
                          </span>
                        </div>
                      </div>
                      {isSelected && <CheckCircle2 className="w-5 h-5 text-purple-400 shrink-0" />}
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">{def.description}</p>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-800">
              <button
                onClick={() => setStep(2)}
                className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm flex items-center gap-2 shadow-lg shadow-purple-600/30 transition-all"
              >
                <span>Next: Job Location & Team</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: JOB & LOCATION HIERARCHY */}
      {step === 2 && (
        <div className="space-y-4 animate-in fade-in">
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-7 shadow-xl space-y-5">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <MapPin className="w-4 h-4 text-purple-400" />
                <span>2. Job Scope, Location Hierarchy & Schedule</span>
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Identify the plant complex, specific unit area, tagged asset, and performing contractors.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-bold font-mono text-slate-300 block mb-1.5 uppercase">
                  Plant Complex *
                </label>
                <select
                  value={plantId}
                  onChange={(e) => setPlantId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-purple-500"
                >
                  {plants.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold font-mono text-slate-300 block mb-1.5 uppercase">
                  Area / Department *
                </label>
                <select
                  value={areaId}
                  onChange={(e) => setAreaId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-purple-500"
                >
                  {areas.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold font-mono text-slate-300 block mb-1.5 uppercase">
                  Equipment / Asset Tag
                </label>
                <select
                  value={equipmentId}
                  onChange={(e) => setEquipmentId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-sm text-white font-mono focus:outline-none focus:border-purple-500"
                >
                  <option value="">-- Area Wide / No Specific Asset --</option>
                  {equipmentList.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.tag} — {e.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold font-mono text-slate-300 block mb-1.5 uppercase">
                Contractor / Performing Team *
              </label>
              <input
                type="text"
                required
                value={contractorTeam}
                onChange={(e) => setContractorTeam(e.target.value)}
                placeholder="e.g. Apex Industrial Piping Services / In-House Mechanical"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold font-mono text-slate-300 block mb-1.5 uppercase">
                Work Scope & Specific Engineering Description *
              </label>
              <textarea
                rows={3}
                required
                value={workDescription}
                onChange={(e) => setWorkDescription(e.target.value)}
                placeholder="Describe exact dangerous task, tools used, physical boundaries, and hot work spark radius..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-purple-500 leading-relaxed"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold font-mono text-slate-300 block mb-1.5 uppercase">
                  Planned Start Datetime *
                </label>
                <input
                  type="datetime-local"
                  required
                  value={plannedStart}
                  onChange={(e) => setPlannedStart(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-sm text-white font-mono focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold font-mono text-slate-300 block mb-1.5 uppercase">
                  Planned End Datetime (Max Shift Limit) *
                </label>
                <input
                  type="datetime-local"
                  required
                  value={plannedEnd}
                  onChange={(e) => setPlannedEnd(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-sm text-white font-mono focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-800">
              <button
                onClick={() => setStep(1)}
                className="px-4 py-2 text-xs font-bold text-slate-400 hover:text-white font-mono transition-colors"
              >
                Back
              </button>
              <button
                onClick={() => setStep(3)}
                className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm flex items-center gap-2 shadow-lg shadow-purple-600/30 transition-all"
              >
                <span>Next: {selectedType.name} Parameters</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: DYNAMIC TYPE-SPECIFIC PARAMETERS */}
      {step === 3 && (
        <div className="space-y-4 animate-in fade-in">
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-7 shadow-xl space-y-5">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Cpu className="w-4 h-4 text-purple-400" />
                <span>3. {selectedType.name} Technical Safety Parameters</span>
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Generated dynamically from the permit type registry. Enforces gas concentration thresholds and physical barriers.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800">
              <DynamicTypeForm
                fields={selectedType.fields}
                values={typeData}
                onChange={handleTypeDataChange}
              />
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-800">
              <button
                onClick={() => setStep(2)}
                className="px-4 py-2 text-xs font-bold text-slate-400 hover:text-white font-mono transition-colors"
              >
                Back
              </button>
              <button
                onClick={() => setStep(4)}
                className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm flex items-center gap-2 shadow-lg shadow-purple-600/30 transition-all"
              >
                <span>Next: Hazards & Precautions</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 4: PRECAUTIONS CHECKLIST & FINAL SUBMISSION */}
      {step === 4 && (
        <div className="space-y-4 animate-in fade-in">
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-7 shadow-xl space-y-5">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-400" />
                <span>4. Mandatory Precautions & Safety Controls Verification</span>
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Verify that all physical controls, fire watches, atmospheric tests, and personal protective equipment are confirmed.
              </p>
            </div>

            <div>
              <div className="text-xs font-bold font-mono text-white mb-2 uppercase">
                Safety Precautions Checklist:
              </div>
              <div className="space-y-2.5">
                {precautions.map((p, idx) => (
                  <label
                    key={p.id}
                    className="flex items-start gap-3 p-3.5 bg-slate-950/80 border border-slate-800 rounded-xl cursor-pointer hover:bg-slate-950 hover:border-slate-700 transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={p.checked}
                      onChange={(e) => {
                        const copy = [...precautions];
                        copy[idx].checked = e.target.checked;
                        setPrecautions(copy);
                      }}
                      className="w-4 h-4 mt-0.5 rounded text-purple-600 bg-slate-800 border-slate-700 focus:ring-purple-500"
                    />
                    <span className="text-xs text-slate-200 leading-normal font-medium">{p.text}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                <div className="text-xs font-bold text-slate-300 mb-2 font-mono uppercase">
                  Identified Hazardous Energies:
                </div>
                <ul className="text-xs text-slate-400 list-disc pl-5 space-y-1 font-mono">
                  {hazards.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              </div>
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                <div className="text-xs font-bold text-slate-300 mb-2 font-mono uppercase">
                  Required PPE Ensemble:
                </div>
                <ul className="text-xs text-slate-400 list-disc pl-5 space-y-1 font-mono">
                  {ppeRequired.map((ppe, i) => (
                    <li key={i}>{ppe}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-800">
              <button
                onClick={() => setStep(3)}
                className="px-4 py-2 text-xs font-bold text-slate-400 hover:text-white font-mono transition-colors"
              >
                Back
              </button>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleSaveOrSubmit(false)}
                  className="px-5 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-200 font-bold text-xs flex items-center gap-1.5 border border-slate-700 transition-colors"
                >
                  <Save className="w-4 h-4" />
                  <span>Save as Draft</span>
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleSaveOrSubmit(true)}
                  className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm flex items-center gap-2 shadow-lg shadow-purple-600/30 transition-all"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileCheck className="w-4 h-4" />}
                  <span>Save & Submit for Approvals</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
