import React, { useState, useEffect } from 'react';
import { SecurityEvent, AlertExplanation } from '../types';
import { ShieldAlert, AlertTriangle, CheckCircle2, Copy, Check, Sparkles, X, ListChecks, HelpCircle, FileText, ArrowRight } from 'lucide-react';

interface AlertExplainModalProps {
  event: SecurityEvent | null;
  onClose: () => void;
}

export const AlertExplainModal: React.FC<AlertExplainModalProps> = ({ event, onClose }) => {
  const [loading, setLoading] = useState<boolean>(true);
  const [explanation, setExplanation] = useState<AlertExplanation | null>(null);
  const [copiedStep, setCopiedStep] = useState<number | null>(null);
  const [completedSteps, setCompletedSteps] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (!event) return;

    let isMounted = true;
    setLoading(true);

    fetch('/api/explain-alert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event })
    })
      .then(res => res.json())
      .then(data => {
        if (isMounted) {
          setExplanation(data);
          setLoading(false);
        }
      })
      .catch(err => {
        console.error('Failed to fetch alert explanation:', err);
        if (isMounted) {
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [event]);

  if (!event) return null;

  const toggleStep = (idx: number) => {
    setCompletedSteps(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleCopyStep = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedStep(idx);
    setTimeout(() => setCopiedStep(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-fadeIn">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-700/80 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-cyan-950/60 border border-cyan-800/60 text-cyan-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-slate-100 text-lg">Alert Triage Explanation</h3>
                <span className="px-2 py-0.5 rounded text-xs font-mono font-semibold bg-cyan-950 text-cyan-300 border border-cyan-800">
                  Event ID {event.event_id}
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono mt-0.5">{event.event_name} • {event.timestamp}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-5 text-sm">
          {loading ? (
            <div className="py-12 text-center space-y-3">
              <div className="inline-block w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-slate-400 text-xs font-mono animate-pulse">
                Consulting Tier-3 SOC AI Triage Engine...
              </p>
            </div>
          ) : explanation ? (
            <>
              {/* Event Overview Badges */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
                <div className="bg-slate-800/60 border border-slate-700/60 p-2.5 rounded-lg">
                  <span className="text-slate-400 text-[10px] uppercase block">Host / Target</span>
                  <span className="font-semibold text-slate-200 truncate block">{event.host || 'N/A'}</span>
                </div>
                <div className="bg-slate-800/60 border border-slate-700/60 p-2.5 rounded-lg">
                  <span className="text-slate-400 text-[10px] uppercase block">User Account</span>
                  <span className="font-semibold text-slate-200 truncate block">{event.user || 'N/A'}</span>
                </div>
                <div className="bg-slate-800/60 border border-slate-700/60 p-2.5 rounded-lg">
                  <span className="text-slate-400 text-[10px] uppercase block">Source IP</span>
                  <span className="font-semibold text-amber-300 truncate block">{event.src_ip || 'Internal'}</span>
                </div>
                <div className="bg-slate-800/60 border border-slate-700/60 p-2.5 rounded-lg">
                  <span className="text-slate-400 text-[10px] uppercase block">Severity</span>
                  <span className={`font-semibold capitalize ${
                    explanation.severity_assessment === 'Critical' ? 'text-red-400' :
                    explanation.severity_assessment === 'High' ? 'text-orange-400' : 'text-amber-400'
                  }`}>
                    {explanation.severity_assessment}
                  </span>
                </div>
              </div>

              {/* 1. Why It Fired */}
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                <h4 className="font-semibold text-slate-200 flex items-center gap-2 text-sm text-cyan-400">
                  <HelpCircle className="w-4 h-4 text-cyan-400" />
                  Why This Alert Fired
                </h4>
                <p className="text-slate-300 leading-relaxed text-xs">
                  {explanation.why_it_fired}
                </p>
              </div>

              {/* 2. Threat Analysis */}
              <div className="p-4 rounded-xl bg-amber-950/20 border border-amber-900/50 space-y-2">
                <h4 className="font-semibold text-amber-300 flex items-center gap-2 text-sm">
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                  Threat & Impact Analysis
                </h4>
                <p className="text-slate-300 leading-relaxed text-xs">
                  {explanation.threat_analysis}
                </p>
              </div>

              {/* 3. Recommended Playbook Remediation Steps */}
              <div className="space-y-3">
                <h4 className="font-semibold text-slate-200 flex items-center gap-2 text-sm text-purple-400">
                  <ListChecks className="w-4 h-4 text-purple-400" />
                  Recommended SOC Playbook Response
                </h4>
                <div className="space-y-2">
                  {explanation.recommended_playbook_steps.map((step, idx) => {
                    const isDone = !!completedSteps[idx];
                    return (
                      <div
                        key={idx}
                        className={`p-3 rounded-lg border transition-all flex items-start justify-between gap-3 ${
                          isDone
                            ? 'bg-emerald-950/30 border-emerald-800/60 text-slate-400 line-through'
                            : 'bg-slate-800/50 border-slate-700/70 text-slate-200 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-start gap-2.5 flex-1 cursor-pointer" onClick={() => toggleStep(idx)}>
                          <button
                            type="button"
                            className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                              isDone ? 'bg-emerald-500 border-emerald-400 text-slate-950' : 'border-slate-500 hover:border-slate-300'
                            }`}
                          >
                            {isDone && <Check className="w-3 h-3 stroke-[3]" />}
                          </button>
                          <span className="text-xs leading-normal font-mono">{step}</span>
                        </div>
                        <button
                          onClick={() => handleCopyStep(step, idx)}
                          className="p-1 rounded text-slate-400 hover:text-slate-200 hover:bg-slate-700 transition-colors"
                          title="Copy action item"
                        >
                          {copiedStep === idx ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 4. Grounding Sources */}
              <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between text-[11px] text-slate-400 font-mono gap-2">
                <span className="flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-cyan-400" />
                  Grounded In: {explanation.grounding_references.join(' • ')}
                </span>
                <span className="text-emerald-400 font-semibold">
                  Verified Safe Read-Only Analysis
                </span>
              </div>
            </>
          ) : (
            <div className="py-8 text-center text-red-400 text-xs font-mono">
              Failed to load alert explanation. Please check backend connection.
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/80 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors"
          >
            Close Triage Window
          </button>
        </div>
      </div>
    </div>
  );
};
