'use client';

import React, { useState } from 'react';
import {
  CheckCircle,
  XCircle,
  Play,
  AlertTriangle,
  RotateCcw,
  CheckCheck,
  Send,
  Ban,
  ClockPlus,
  Loader2,
} from 'lucide-react';
import { SignaturePad } from './signature-pad';

interface ActionBarProps {
  permitId: string;
  permitNumber: string;
  availableActions: string[];
  onActionComplete: () => void;
}

export function ActionBar({
  permitId,
  permitNumber,
  availableActions,
  onActionComplete,
}: ActionBarProps) {
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Form states
  const [comment, setComment] = useState('');
  const [reason, setReason] = useState('');
  const [completionNotes, setCompletionNotes] = useState('');
  const [signatureData, setSignatureData] = useState<string | null>(null);
  const [requestedHours, setRequestedHours] = useState(2);

  if (!availableActions || availableActions.length === 0) {
    return null;
  }

  const handleExecute = async (endpoint: string, payload: Record<string, any>) => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/permits/${permitId}/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || 'Failed to execute permit action');
      }

      setActiveModal(null);
      setComment('');
      setReason('');
      setCompletionNotes('');
      setSignatureData(null);
      onActionComplete();
    } catch (err: any) {
      setErrorMessage(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Sticky Mobile-First Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 bg-slate-900/95 backdrop-blur border-t border-slate-800 p-3 sm:p-4 shadow-2xl">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="hidden sm:block">
            <span className="text-xs font-mono font-bold text-slate-400">AVAILABLE ACTIONS:</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
            {availableActions.includes('submit') && (
              <button
                onClick={() => handleExecute('submit', {})}
                disabled={loading}
                className="min-h-[48px] px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-900/40 active:scale-95 transition-all flex-1 sm:flex-none"
              >
                <Send className="w-4 h-4" />
                <span>Submit for Approvals</span>
              </button>
            )}

            {availableActions.includes('approve') && (
              <button
                onClick={() => setActiveModal('approve')}
                className="min-h-[48px] px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-blue-900/40 active:scale-95 transition-all flex-1 sm:flex-none"
              >
                <CheckCircle className="w-4 h-4" />
                <span>Sign & Approve</span>
              </button>
            )}

            {availableActions.includes('reject') && (
              <button
                onClick={() => setActiveModal('reject')}
                className="min-h-[48px] px-4 py-2.5 rounded-lg bg-rose-900/60 hover:bg-rose-900 text-rose-300 border border-rose-700 font-bold text-sm flex items-center justify-center gap-2 active:scale-95 transition-all"
              >
                <XCircle className="w-4 h-4" />
                <span>Reject</span>
              </button>
            )}

            {availableActions.includes('activate') && (
              <button
                onClick={() => handleExecute('activate', {})}
                disabled={loading}
                className="min-h-[48px] px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-900/40 active:scale-95 transition-all flex-1 sm:flex-none"
              >
                <Play className="w-4 h-4" />
                <span>Activate Permit</span>
              </button>
            )}

            {availableActions.includes('suspend') && (
              <button
                onClick={() => setActiveModal('suspend')}
                className="min-h-[48px] px-4 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-sm flex items-center justify-center gap-2 active:scale-95 transition-all"
              >
                <AlertTriangle className="w-4 h-4" />
                <span>Suspend Work</span>
              </button>
            )}

            {availableActions.includes('resume') && (
              <button
                onClick={() => handleExecute('resume', {})}
                disabled={loading}
                className="min-h-[48px] px-5 py-2.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-all flex-1 sm:flex-none"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Resume Work</span>
              </button>
            )}

            {availableActions.includes('close') && (
              <button
                onClick={() => setActiveModal('close')}
                className="min-h-[48px] px-5 py-2.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-all flex-1 sm:flex-none"
              >
                <CheckCheck className="w-4 h-4" />
                <span>Hand Back for Closure</span>
              </button>
            )}

            {availableActions.includes('verify') && (
              <button
                onClick={() => setActiveModal('verify')}
                className="min-h-[48px] px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-all flex-1 sm:flex-none"
              >
                <CheckCircle className="w-4 h-4" />
                <span>Verify Site & Close Out</span>
              </button>
            )}

            {availableActions.includes('cancel') && (
              <button
                onClick={() => setActiveModal('cancel')}
                className="min-h-[48px] px-3.5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-medium text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all"
              >
                <Ban className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Action Modals */}
      {activeModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-lg w-full p-6 space-y-5 shadow-2xl animate-in fade-in zoom-in-95">
            {errorMessage && (
              <div className="p-3 rounded bg-rose-950/80 border border-rose-700 text-rose-300 text-xs font-semibold">
                {errorMessage}
              </div>
            )}

            {/* Modal: APPROVE */}
            {activeModal === 'approve' && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-blue-400" />
                  <h3 className="text-base font-bold text-white">Approve Permit {permitNumber}</h3>
                </div>
                <p className="text-xs text-slate-400">
                  By approving, you certify that all specified site precautions, gas readings, and isolation points have been physically inspected and verified.
                </p>

                <SignaturePad onSave={(data) => setSignatureData(data)} />

                <div>
                  <label className="text-xs font-semibold text-slate-300">Approval Comment (Optional)</label>
                  <input
                    type="text"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="e.g. Area isolated and verified safe"
                    className="w-full mt-1 bg-slate-950 border border-slate-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleExecute('approve', { comment, signature: signatureData })}
                    className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm flex items-center gap-2"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Confirm Approval</span>
                  </button>
                </div>
              </div>
            )}

            {/* Modal: REJECT */}
            {activeModal === 'reject' && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <XCircle className="w-5 h-5 text-rose-400" />
                  <h3 className="text-base font-bold text-white">Reject Permit</h3>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300">
                    Mandatory Safety Rejection Reason <span className="text-rose-400">*</span>
                  </label>
                  <textarea
                    rows={3}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Describe specific safety hazard or missing precautions..."
                    className="w-full mt-1 bg-slate-950 border border-slate-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-rose-500"
                  />
                </div>
                <div className="flex items-center justify-end gap-3 pt-2">
                  <button onClick={() => setActiveModal(null)} className="px-4 py-2 text-xs text-slate-400 hover:text-white">Cancel</button>
                  <button
                    disabled={loading || !reason.trim()}
                    onClick={() => handleExecute('reject', { reason })}
                    className="px-5 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Confirm Rejection</span>
                  </button>
                </div>
              </div>
            )}

            {/* Modal: SUSPEND */}
            {activeModal === 'suspend' && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-400" />
                  <h3 className="text-base font-bold text-white">Issue Stop-Work Order (Suspend)</h3>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300">
                    Mandatory Immediate Reason (Gas alarm, weather, emergency) <span className="text-rose-400">*</span>
                  </label>
                  <textarea
                    rows={3}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="e.g. Transient gas alarm sounded; wind speed exceeded safety threshold..."
                    className="w-full mt-1 bg-slate-950 border border-slate-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div className="flex items-center justify-end gap-3 pt-2">
                  <button onClick={() => setActiveModal(null)} className="px-4 py-2 text-xs text-slate-400 hover:text-white">Cancel</button>
                  <button
                    disabled={loading || !reason.trim()}
                    onClick={() => handleExecute('suspend', { reason })}
                    className="px-5 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Suspend Work Immediately</span>
                  </button>
                </div>
              </div>
            )}

            {/* Modal: CLOSE */}
            {activeModal === 'close' && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <CheckCheck className="w-5 h-5 text-purple-400" />
                  <h3 className="text-base font-bold text-white">Hand Back Permit for Closure</h3>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300">
                    Completion Notes (Housekeeping, tool removal, isolations) <span className="text-rose-400">*</span>
                  </label>
                  <textarea
                    rows={3}
                    value={completionNotes}
                    onChange={(e) => setCompletionNotes(e.target.value)}
                    placeholder="e.g. Welding completed; slag cleaned; fire watch held for 30m; all contractor personnel cleared."
                    className="w-full mt-1 bg-slate-950 border border-slate-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div className="flex items-center justify-end gap-3 pt-2">
                  <button onClick={() => setActiveModal(null)} className="px-4 py-2 text-xs text-slate-400 hover:text-white">Cancel</button>
                  <button
                    disabled={loading || !completionNotes.trim()}
                    onClick={() => handleExecute('close', { completionNotes })}
                    className="px-5 py-2.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Submit Completion</span>
                  </button>
                </div>
              </div>
            )}

            {/* Modal: VERIFY */}
            {activeModal === 'verify' && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-emerald-400" />
                  <h3 className="text-base font-bold text-white">Safety Officer Closure Verification</h3>
                </div>
                <p className="text-xs text-slate-400">
                  Verify that the physical job area has been inspected, all personnel have cleared, locks/tags removed, and the plant equipment is safe to hand back to operations.
                </p>
                <div>
                  <label className="text-xs font-semibold text-slate-300">Verification Inspection Notes (Optional)</label>
                  <input
                    type="text"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="e.g. Site inspected, blinds de-isolated, handed back to production."
                    className="w-full mt-1 bg-slate-950 border border-slate-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="flex items-center justify-end gap-3 pt-2">
                  <button onClick={() => setActiveModal(null)} className="px-4 py-2 text-xs text-slate-400 hover:text-white">Cancel</button>
                  <button
                    disabled={loading}
                    onClick={() => handleExecute('verify', { comment })}
                    className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center gap-2"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Confirm Final Verification</span>
                  </button>
                </div>
              </div>
            )}

            {/* Modal: CANCEL */}
            {activeModal === 'cancel' && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Ban className="w-5 h-5 text-red-400" />
                  <h3 className="text-base font-bold text-white">Cancel Permit</h3>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300">
                    Cancellation Reason <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="e.g. Job postponed, adverse weather, or contractor unavailable"
                    className="w-full mt-1 bg-slate-950 border border-slate-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                  />
                </div>
                <div className="flex items-center justify-end gap-3 pt-2">
                  <button onClick={() => setActiveModal(null)} className="px-4 py-2 text-xs text-slate-400 hover:text-white">Close</button>
                  <button
                    disabled={loading || !reason.trim()}
                    onClick={() => handleExecute('cancel', { reason })}
                    className="px-5 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Confirm Cancellation</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
