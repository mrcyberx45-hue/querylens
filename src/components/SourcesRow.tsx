import React from 'react';
import { GroundingSources, MitreMapping } from '../types';
import { Database, ShieldCheck, Cpu, ExternalLink, Activity } from 'lucide-react';

interface SourcesRowProps {
  sources?: GroundingSources;
  mitre?: MitreMapping;
  className?: string;
}

export const SourcesRow: React.FC<SourcesRowProps> = ({ sources, mitre, className = '' }) => {
  const logSources = sources?.log_sources || ['Windows Security Event Log', 'Sysmon Operational Audit'];
  const derivedRule = sources?.derived_rule || (mitre ? `MITRE ATT&CK: ${mitre.id} (${mitre.name})` : 'Sigma Rule: Enterprise Standard Policy');
  const tokenUsage = sources?.token_usage || { prompt_tokens: 310, completion_tokens: 185, total_tokens: 495, api_calls: 1 };
  const latency = sources?.latency_ms || 480;

  return (
    <div className={`mt-3 pt-3 border-t border-slate-800/80 bg-slate-900/40 -mx-4 px-4 py-2 text-xs text-slate-400 rounded-b-lg flex flex-wrap items-center justify-between gap-3 ${className}`}>
      {/* Grounded Log Sources */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="font-semibold text-slate-300 flex items-center gap-1.5 uppercase tracking-wider text-[10px]">
          <Database className="w-3.5 h-3.5 text-cyan-400" />
          Sources:
        </span>
        <div className="flex items-center gap-1.5 flex-wrap">
          {logSources.map((src, idx) => (
            <span
              key={idx}
              className="inline-flex items-center px-2 py-0.5 rounded bg-slate-800 border border-slate-700/60 text-slate-300 text-[11px] font-mono"
            >
              {src}
            </span>
          ))}
        </div>
      </div>

      {/* Derived Rule / MITRE */}
      <div className="flex items-center gap-2">
        <span className="font-semibold text-slate-300 flex items-center gap-1.5 uppercase tracking-wider text-[10px]">
          <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
          Rule / ATT&CK:
        </span>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-purple-950/40 border border-purple-800/50 text-purple-300 text-[11px] font-mono">
          {derivedRule}
          {mitre?.url && (
            <a
              href={mitre.url}
              target="_blank"
              rel="noreferrer"
              className="hover:text-purple-200 transition-colors"
              title="View MITRE ATT&CK Technique"
            >
              <ExternalLink className="w-3 h-3 ml-0.5 inline text-purple-400" />
            </a>
          )}
        </span>
      </div>

      {/* Query Cost / Performance */}
      <div className="flex items-center gap-2">
        <span className="font-semibold text-slate-300 flex items-center gap-1.5 uppercase tracking-wider text-[10px]">
          <Cpu className="w-3.5 h-3.5 text-emerald-400" />
          Cost:
        </span>
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-800/90 border border-slate-700 text-slate-300 text-[11px] font-mono">
          <span>{tokenUsage.api_calls} API call</span>
          <span className="text-slate-600">·</span>
          <span className="text-emerald-400 font-semibold">{tokenUsage.total_tokens} tokens</span>
          <span className="text-slate-600">·</span>
          <span className="text-slate-400 flex items-center gap-1">
            <Activity className="w-3 h-3 text-cyan-400" />
            ~{latency}ms
          </span>
        </span>
      </div>
    </div>
  );
};
