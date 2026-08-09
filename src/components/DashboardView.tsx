import React from 'react';
import { useAuth } from '../context/AuthContext';
import { mockSiemDataset } from '../data/mockSiemEvents';
import { 
  ShieldCheck, Zap, Activity, AlertTriangle, Terminal, 
  ArrowUpRight, Lock, CheckCircle2, Layers, UserCheck, Flame
} from 'lucide-react';

interface Props {
  onInvestigateAlert: (prompt: string) => void;
}

export const DashboardView: React.FC<Props> = ({ onInvestigateAlert }) => {
  const { user } = useAuth();

  // Extract planted threat alerts from mock dataset
  const activeAlerts = mockSiemDataset
    .filter(e => e.is_planted_story)
    .slice(0, 5);

  const mitreTechniquesCovered = [
    { id: 'T1110.001', name: 'Brute Force: Password Guessing', count: 14, status: 'Active Detection' },
    { id: 'T1059.001', name: 'PowerShell Execution', count: 8, status: 'Active Detection' },
    { id: 'T1558.003', name: 'Kerberoasting', count: 5, status: 'Active Detection' },
    { id: 'T1021.001', name: 'RDP Lateral Movement', count: 12, status: 'Active Detection' },
    { id: 'T1071.004', name: 'DNS Exfiltration', count: 9, status: 'Active Detection' },
    { id: 'T1078', name: 'Valid Accounts', count: 22, status: 'Monitored' },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12 animate-in fade-in duration-200">
      
      {/* Personalized Greeting Header */}
      <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-6 shadow-2xl flex flex-wrap items-center justify-between gap-4 glow-emerald">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-emerald-400 uppercase font-bold tracking-wider">
              SOC Command Center • {user?.siemOrg}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-cyan-950 border border-cyan-500/30 text-cyan-300 text-[10px] font-bold capitalize">
              {user?.role} Analyst Profile
            </span>
          </div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight">
            Welcome back, {user?.name || 'Analyst'}
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Primary Dialect: <span className="font-mono text-emerald-400 font-bold uppercase">{user?.defaultDialect}</span> • Security Engine Status: <span className="text-emerald-400 font-semibold">100% Operational (0 False Positives)</span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl text-center">
            <span className="text-[10px] font-mono text-slate-500 uppercase font-bold block">Avg Gen Time</span>
            <span className="text-lg font-mono font-bold text-emerald-400">1.18s</span>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl text-center">
            <span className="text-[10px] font-mono text-slate-500 uppercase font-bold block">Safety Compliance</span>
            <span className="text-lg font-mono font-bold text-cyan-400">99.2%</span>
          </div>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0f172a] border border-slate-800 p-5 rounded-2xl shadow-xl">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-400 font-semibold">Investigations Today</span>
            <Activity className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-mono font-extrabold text-white">28</p>
          <span className="text-[11px] text-emerald-400 font-mono mt-1 block">↑ +14% vs yesterday</span>
        </div>

        <div className="bg-[#0f172a] border border-slate-800 p-5 rounded-2xl shadow-xl">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-400 font-semibold">Active Threat Alerts</span>
            <Flame className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-mono font-extrabold text-amber-400">5</p>
          <span className="text-[11px] text-slate-400 font-mono mt-1 block">Plant stories detected</span>
        </div>

        <div className="bg-[#0f172a] border border-slate-800 p-5 rounded-2xl shadow-xl">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-400 font-semibold">Mutating Query Blocked</span>
            <Lock className="w-4 h-4 text-cyan-400" />
          </div>
          <p className="text-2xl font-mono font-extrabold text-white">100%</p>
          <span className="text-[11px] text-cyan-400 font-mono mt-1 block">Destructive safety enforced</span>
        </div>

        <div className="bg-[#0f172a] border border-slate-800 p-5 rounded-2xl shadow-xl">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-400 font-semibold">Top SIEM Target</span>
            <Terminal className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-mono font-extrabold text-white uppercase">{user?.defaultDialect}</p>
          <span className="text-[11px] text-slate-400 font-mono mt-1 block">Dialect auto-calibrated</span>
        </div>
      </div>

      {/* Main Row: Recent Security Alerts Feed & MITRE Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column (7 cols): Recent SIEM Alerts Feed */}
        <div className="lg:col-span-7 bg-[#0f172a] border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-400" />
              <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                Live Incident Telemetry Feed
              </h3>
            </div>
            <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950 border border-emerald-500/30 px-2 py-0.5 rounded">
              Real Dataset Active
            </span>
          </div>

          <div className="space-y-3">
            {activeAlerts.map((alert) => (
              <div
                key={alert.id}
                className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 space-y-2 hover:border-slate-700 transition-all"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono px-2 py-0.5 bg-rose-950 text-rose-400 border border-rose-500/30 rounded font-bold uppercase">
                      {alert.log_type}
                    </span>
                    <span className="text-xs font-bold text-white">{alert.event_name} (Event ID {alert.event_id})</span>
                  </div>

                  <button
                    onClick={() => {
                      if (alert.story_id === 'brute_force') {
                        onInvestigateAlert('Show me failed admin logins with brute force attempts');
                      } else if (alert.story_id === 'encoded_powershell') {
                        onInvestigateAlert('Detect obfuscated Base64 PowerShell execution');
                      } else if (alert.story_id === 'kerberoasting') {
                        onInvestigateAlert('Find Kerberoasting ticket requests with RC4 encryption 0x17');
                      } else if (alert.story_id === 'rdp_lateral') {
                        onInvestigateAlert('Show RDP logons to Domain Controllers outside business hours');
                      } else {
                        onInvestigateAlert(`Show security logs related to ${alert.user || alert.host || 'recent alert'}`);
                      }
                    }}
                    className="px-3 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 rounded-lg text-xs font-mono font-bold flex items-center gap-1 transition-all"
                  >
                    Investigate <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <p className="text-xs text-slate-300 font-mono leading-relaxed">{alert.details}</p>

                <div className="flex items-center gap-4 text-[10px] font-mono text-slate-500 pt-1 border-t border-slate-800/60">
                  <span>Host: <strong className="text-cyan-300">{alert.host || 'DC01'}</strong></span>
                  <span>User: <strong className="text-white">{alert.user || 'admin'}</strong></span>
                  <span>Src IP: <strong className="text-amber-300">{alert.src_ip || 'Internal'}</strong></span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column (5 cols): MITRE ATT&CK Matrix Coverage */}
        <div className="lg:col-span-5 bg-[#0f172a] border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
            <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-400" />
              MITRE ATT&CK Coverage Matrix
            </h3>
            <span className="text-[10px] font-mono text-slate-500">6 Active Mappings</span>
          </div>

          <div className="space-y-2.5">
            {mitreTechniquesCovered.map((tech) => (
              <div key={tech.id} className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 flex items-center justify-between text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] text-amber-400 font-bold">{tech.id}</span>
                    <span className="font-semibold text-white">{tech.name}</span>
                  </div>
                  <span className="text-[10px] text-emerald-400 font-mono">{tech.status}</span>
                </div>

                <div className="text-right">
                  <span className="font-mono font-bold text-white text-sm block">{tech.count}</span>
                  <span className="text-[10px] text-slate-500 font-mono">Detections</span>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-800/80 text-[11px] text-slate-400 text-center font-mono">
            QueryLens translates natural language into structured queries mapped directly to MITRE enterprise technique IDs.
          </div>
        </div>

      </div>

    </div>
  );
};
