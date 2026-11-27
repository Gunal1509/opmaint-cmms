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
    { def: HOT_WORK_TYPE, icon: Flame, color: 'text-orange-400', border: 'hover:border-orange-500' },
    { def: CONFINED_SPACE_TYPE, icon: Box, color: 'text-amber-400', border: 'hover:border-amber-500' },
    { def: WORKING_AT_HEIGHT_TYPE, icon: ArrowUpRight, color: 'text-blue-400', border: 'hover:border-blue-500' },
    { def: ELECTRICAL_ISOLATION_TYPE, icon: Zap, color: 'text-yellow-400', border: 'hover:border-yellow-500' },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 w-full space-y-6">
      {/* Wizard Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-800">
        <div>
          <button
            onClick={() => router.back()}
            className="text-xs text-slate-400 hover:text-white flex items-center gap-1 mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back
          </button>
          <h1 className="text-xl font-bold text-white">Create New Permit to Work</h1>
          <p className="text-xs text-slate-400">Step {step} of 4: Dynamic Industrial Safety Wizard</p>
        </div>

        {/* Step Indicators */}
        <div className="flex items-center gap-2">
          {[1, 2, 3, 4].map((s) => (
            <div
              key={s}
              className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs font-mono transition-colors ${
                s === step
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/40'
                  : s < step
                  ? 'bg-emerald-950 text-emerald-400 border border-emerald-700'
                  : 'bg-slate-800 text-slate-500'
              }`}
            >
              {s}
            </div>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-950/80 border border-rose-700 text-rose-300 text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* STEP 1: SELECT PERMIT TYPE */}
      {step === 1 && (
        <div className="space-y-4 animate-in fade-in">
          <div>
            <h2 className="text-base font-bold text-white">1. Select Hazardous Work Classification</h2>
            <p className="text-xs text-slate-400">Choose the dangerous activity that requires authorization before work starts.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            {types.map(({ def, icon: Icon, color, border }) => {
              const isSelected = selectedType.id === def.id;
              return (
                <div
                  key={def.id}
                  onClick={() => setSelectedType(def)}
                  className={`p-5 rounded-xl border cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-slate-900 border-emerald-500 shadow-xl shadow-emerald-950/30'
                      : `bg-slate-900/60 border-slate-800 ${border}`
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center">
                        <Icon className={`w-5 h-5 ${color}`} />
                      </div>
                      <div>
                        <div className="text-sm font-bold text-white">{def.name}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{def.id}</div>
                      </div>
                    </div>
                    {isSelected && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
                  </div>
                  <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">{def.description}</p>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end pt-4">
            <button
              onClick={() => setStep(2)}
              className="px-6 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center gap-2"
            >
              <span>Next: Job & Location</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: JOB & LOCATION HIERARCHY */}
      {step === 2 && (
        <div className="space-y-4 animate-in fade-in">
          <div>
            <h2 className="text-base font-bold text-white">2. Job Details & Location Hierarchy</h2>
            <p className="text-xs text-slate-400">Specify the plant, area, equipment asset, and authorized contractor team.</p>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Plant Complex *</label>
                <select
                  value={plantId}
                  onChange={(e) => setPlantId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-md p-2.5 text-sm text-white"
                >
                  {plants.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Area / Department *</label>
                <select
                  value={areaId}
                  onChange={(e) => setAreaId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-md p-2.5 text-sm text-white"
                >
                  {areas.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Equipment / Tag Asset</label>
                <select
                  value={equipmentId}
                  onChange={(e) => setEquipmentId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-md p-2.5 text-sm text-white font-mono"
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
              <label className="text-xs font-semibold text-slate-300 block mb-1">Contractor / Performing Team *</label>
              <input
                type="text"
                required
                value={contractorTeam}
                onChange={(e) => setContractorTeam(e.target.value)}
                placeholder="e.g. TVS Industrial Piping / Apex Tank Cleaners"
                className="w-full bg-slate-950 border border-slate-700 rounded-md p-2.5 text-sm text-white"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">Work Description (Detailed Scope) *</label>
              <textarea
                rows={3}
                required
                value={workDescription}
                onChange={(e) => setWorkDescription(e.target.value)}
                placeholder="Describe exact dangerous task, tools used, and physical work boundaries..."
                className="w-full bg-slate-950 border border-slate-700 rounded-md p-2.5 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Planned Start Datetime *</label>
                <input
                  type="datetime-local"
                  required
                  value={plannedStart}
                  onChange={(e) => setPlannedStart(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-md p-2.5 text-sm text-white font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Planned End Datetime *</label>
                <input
                  type="datetime-local"
                  required
                  value={plannedEnd}
                  onChange={(e) => setPlannedEnd(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-md p-2.5 text-sm text-white font-mono"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4">
            <button
              onClick={() => setStep(1)}
              className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white"
            >
              Back
            </button>
            <button
              onClick={() => setStep(3)}
              className="px-6 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center gap-2"
            >
              <span>Next: {selectedType.name} Fields</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: DYNAMIC TYPE-SPECIFIC PARAMETERS */}
      {step === 3 && (
        <div className="space-y-4 animate-in fade-in">
          <div>
            <h2 className="text-base font-bold text-white">3. {selectedType.name} Technical Parameters</h2>
            <p className="text-xs text-slate-400">
              Generated dynamically from the permit type definition. Enforces gas thresholds and equipment requirements.
            </p>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5">
            <DynamicTypeForm
              fields={selectedType.fields}
              values={typeData}
              onChange={handleTypeDataChange}
            />
          </div>

          <div className="flex items-center justify-between pt-4">
            <button
              onClick={() => setStep(2)}
              className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white"
            >
              Back
            </button>
            <button
              onClick={() => setStep(4)}
              className="px-6 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center gap-2"
            >
              <span>Next: Hazards & Precautions</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: PRECAUTIONS CHECKLIST & FINAL SUBMISSION */}
      {step === 4 && (
        <div className="space-y-4 animate-in fade-in">
          <div>
            <h2 className="text-base font-bold text-white">4. Hazards, PPE & Precautions Checklist</h2>
            <p className="text-xs text-slate-400">Confirm all essential safety precautions before saving draft or submitting.</p>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-4">
            <div>
              <div className="text-xs font-bold text-white mb-2">Mandatory Precautions Checklist:</div>
              <div className="space-y-2">
                {precautions.map((p, idx) => (
                  <label
                    key={p.id}
                    className="flex items-start gap-3 p-3 bg-slate-950/80 border border-slate-800 rounded-lg cursor-pointer hover:bg-slate-950"
                  >
                    <input
                      type="checkbox"
                      checked={p.checked}
                      onChange={(e) => {
                        const copy = [...precautions];
                        copy[idx].checked = e.target.checked;
                        setPrecautions(copy);
                      }}
                      className="w-4 h-4 mt-0.5 rounded text-emerald-600 bg-slate-800 border-slate-700"
                    />
                    <span className="text-xs text-slate-300 leading-normal">{p.text}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="text-xs font-bold text-slate-300 mb-2">Identified Hazards:</div>
                <ul className="text-xs text-slate-400 list-disc pl-5 space-y-1">
                  {hazards.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="text-xs font-bold text-slate-300 mb-2">Mandatory PPE:</div>
                <ul className="text-xs text-slate-400 list-disc pl-5 space-y-1">
                  {ppeRequired.map((ppe, i) => (
                    <li key={i}>{ppe}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
            <button
              onClick={() => setStep(3)}
              className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white"
            >
              Back
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={loading}
                onClick={() => handleSaveOrSubmit(false)}
                className="px-5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center gap-1.5 border border-slate-700"
              >
                <Save className="w-4 h-4" />
                <span>Save as Draft</span>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => handleSaveOrSubmit(true)}
                className="px-6 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center gap-2 shadow-lg shadow-emerald-900/40"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileCheck className="w-4 h-4" />}
                <span>Save & Submit for Approvals</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
