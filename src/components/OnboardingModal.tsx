import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { SiemDialect, AnalystRole } from '../types';
import { Shield, Terminal, CheckCircle2, UserCheck, Layers, ArrowRight } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const OnboardingModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const { user, completeOnboarding } = useAuth();
  
  const [selectedDialect, setSelectedDialect] = useState<SiemDialect>(user?.defaultDialect || 'spl');
  const [selectedRole, setSelectedRole] = useState<AnalystRole>(user?.role || 'senior');
  const [logTaxonomy, setLogTaxonomy] = useState<string>('win_sysmon');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    completeOnboarding(selectedDialect, selectedRole);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-xl bg-[#0f172a] border border-emerald-500/30 rounded-xl shadow-2xl p-6 relative overflow-hidden glow-emerald">
        {/* Decorative ambient line */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 via-cyan-500 to-amber-500" />

        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
              SOC Environment Calibration
            </h2>
            <p className="text-xs text-slate-400">Configure your default SIEM dialect and analyst operational profile</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Step 1: SIEM Dialect Selection */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2 flex items-center gap-1.5">
              <Terminal className="w-4 h-4 text-emerald-400" />
              1. What SIEM query dialect do you primarily use?
            </label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { id: 'spl', name: 'Splunk SPL', desc: 'Search Processing Language' },
                { id: 'kql', name: 'Sentinel KQL', desc: 'Kusto Query Language' },
                { id: 'eql', name: 'Elastic EQL', desc: 'Event Query Language' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedDialect(item.id as SiemDialect)}
                  className={`p-3 rounded-lg border text-left transition-all ${
                    selectedDialect === item.id
                      ? 'border-emerald-500 bg-emerald-950/40 text-emerald-300 glow-emerald'
                      : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-sm font-bold text-white">{item.name}</span>
                    {selectedDialect === item.id && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                  </div>
                  <p className="text-[11px] text-slate-400 leading-tight">{item.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Step 2: Role Selection */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2 flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-cyan-400" />
              2. What is your analyst role / experience level?
            </label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { id: 'junior', name: 'Junior Analyst', desc: 'Detailed educational tooltips & syntax guidance' },
                { id: 'senior', name: 'Senior Analyst', desc: 'Balanced detection engineering notes' },
                { id: 'lead', name: 'SOC Lead', desc: 'Terse technical overview & threat impact' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedRole(item.id as AnalystRole)}
                  className={`p-3 rounded-lg border text-left transition-all ${
                    selectedRole === item.id
                      ? 'border-cyan-500 bg-cyan-950/40 text-cyan-300 glow-cyan'
                      : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-white">{item.name}</span>
                    {selectedRole === item.id && <CheckCircle2 className="w-4 h-4 text-cyan-400" />}
                  </div>
                  <p className="text-[10px] text-slate-400 leading-tight">{item.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Step 3: Log Taxonomy Focus */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-amber-400" />
              3. Primary Log Taxonomy Focus
            </label>
            <select
              value={logTaxonomy}
              onChange={(e) => setLogTaxonomy(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500 font-mono"
            >
              <option value="win_sysmon">Windows Security (4624/4625) & Sysmon Process Creation</option>
              <option value="net_dns">Network Firewall & Corporate DNS Telemetry</option>
              <option value="cloud_identity">AWS CloudTrail & Azure Active Directory Audit</option>
              <option value="all_unified">Unified Multi-Source Enterprise Taxonomy</option>
            </select>
          </div>

          <div className="pt-2 flex items-center justify-between border-t border-slate-800/80">
            <span className="text-[11px] text-slate-500">You can change these defaults anytime in settings.</span>
            <button
              type="submit"
              className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs rounded-lg transition-all flex items-center gap-2 shadow-lg shadow-emerald-500/20"
            >
              Initialize Workbench
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
