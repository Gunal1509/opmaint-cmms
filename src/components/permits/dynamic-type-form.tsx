'use client';

import React from 'react';
import { FieldDefinition } from '@/lib/permits/types';

interface DynamicTypeFormProps {
  fields: FieldDefinition[];
  values: Record<string, any>;
  onChange: (key: string, value: any) => void;
  disabled?: boolean;
}

export function DynamicTypeForm({
  fields,
  values,
  onChange,
  disabled = false,
}: DynamicTypeFormProps) {
  if (!fields || fields.length === 0) {
    return <div className="text-sm text-slate-500">No additional type-specific fields defined.</div>;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {fields.map((field) => {
        const val = values[field.key] ?? '';

        return (
          <div
            key={field.key}
            className={`flex flex-col space-y-1.5 ${
              field.kind === 'table' || field.kind === 'list' ? 'md:col-span-2' : ''
            }`}
          >
            <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
              <span>
                {field.label} {field.unit && <span className="text-slate-400 font-normal">({field.unit})</span>}
                {field.required && <span className="text-rose-400 ml-1">*</span>}
              </span>
            </label>

            {field.kind === 'text' && (
              <input
                type="text"
                disabled={disabled}
                value={val}
                onChange={(e) => onChange(field.key, e.target.value)}
                placeholder={field.helpText || `Enter ${field.label.toLowerCase()}`}
                className="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 disabled:opacity-60"
              />
            )}

            {field.kind === 'number' && (
              <input
                type="number"
                disabled={disabled}
                value={val}
                min={field.min}
                max={field.max}
                step="any"
                onChange={(e) => onChange(field.key, e.target.value === '' ? '' : Number(e.target.value))}
                placeholder={field.helpText || `0`}
                className="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm text-white font-mono placeholder-slate-500 focus:outline-none focus:border-emerald-500 disabled:opacity-60"
              />
            )}

            {field.kind === 'select' && (
              <select
                disabled={disabled}
                value={val}
                onChange={(e) => onChange(field.key, e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500 disabled:opacity-60"
              >
                <option value="">-- Select {field.label} --</option>
                {field.options?.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            )}

            {field.kind === 'boolean' && (
              <label className="flex items-center gap-3 p-3 bg-slate-900/60 border border-slate-800 rounded-md cursor-pointer hover:bg-slate-900">
                <input
                  type="checkbox"
                  disabled={disabled}
                  checked={Boolean(val)}
                  onChange={(e) => onChange(field.key, e.target.checked)}
                  className="w-4 h-4 rounded text-emerald-600 bg-slate-800 border-slate-700 focus:ring-emerald-500"
                />
                <span className="text-xs text-slate-300 font-medium">
                  {field.helpText || 'I confirm and verify this safety requirement'}
                </span>
              </label>
            )}

            {field.kind === 'datetime' && (
              <input
                type="datetime-local"
                disabled={disabled}
                value={val ? new Date(val).toISOString().slice(0, 16) : ''}
                onChange={(e) => onChange(field.key, new Date(e.target.value).toISOString())}
                className="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-emerald-500 disabled:opacity-60"
              />
            )}

            {field.kind === 'list' && (
              <textarea
                disabled={disabled}
                rows={2}
                value={Array.isArray(val) ? val.join(', ') : val}
                onChange={(e) =>
                  onChange(
                    field.key,
                    e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean)
                  )
                }
                placeholder="Comma separated values e.g. Lock-1, Lock-2, Lock-3"
                className="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm text-white font-mono placeholder-slate-500 focus:outline-none focus:border-emerald-500 disabled:opacity-60"
              />
            )}

            {field.kind === 'table' && (
              <div className="bg-slate-900 border border-slate-800 rounded-md p-3 text-xs text-slate-400">
                <div className="font-semibold text-slate-300 mb-2">Entrants Log Entry</div>
                <input
                  type="text"
                  disabled={disabled}
                  placeholder="Enter name(s) of authorized personnel"
                  value={Array.isArray(val) && val[0]?.person ? val[0].person : ''}
                  onChange={(e) =>
                    onChange(field.key, [
                      { person: e.target.value, in_at: new Date().toISOString(), out_at: '' },
                    ])
                  }
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                />
              </div>
            )}

            {field.helpText && field.kind !== 'boolean' && (
              <span className="text-[11px] text-slate-400">{field.helpText}</span>
            )}
          </div>
        );
      })}
    </div>
  );
}
