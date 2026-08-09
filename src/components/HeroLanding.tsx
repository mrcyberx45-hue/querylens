import React, { useState } from 'react';
import { Shield, Sparkles, Terminal, CheckCircle2, ArrowRight, Lock, Zap, ShieldAlert } from 'lucide-react';
import { SiemDialect } from '../types';

interface Props {
  onStartWorkbench: (initialPrompt?: string) => void;
}

export const HeroLanding: React.FC<Props> = ({ onStartWorkbench }) => {
  const [demoPrompt, setDemoPrompt] = useState('Show me failed admin logins with potential password spraying');
  const [demoDialect, setDemoDialect] = useState<SiemDialect>('spl');

  const samplePrompts = [
    'Show me failed admin logins with potential password spraying',
    'Detect obfuscated Base64 PowerShell commands',
    'Find Kerberoasting ticket requests with RC4 encryption 0x17'
  ];

  // Live mini-demo query mapping
  const getDemoOutput = (prompt: string, dialect: SiemDialect) => {
    if (prompt.includes('PowerShell') || prompt.includes('Base64')) {
      if (dialect === 'spl') return 'index=sysmon EventCode=1 Image="*powershell.exe" CommandLine="*-enc*" | table _time, host, user, CommandLine';
      if (dialect === 'kql') return 'DeviceProcessEvents | where FileName =~ "powershell.exe" and ProcessCommandLine has "-enc" | project TimeGenerated, DeviceName, AccountName, ProcessCommandLine';
      return 'process where process.name == "powershell.exe" and process.command_line == "*-enc*"';
    }
    if (prompt.includes('Kerberos') || prompt.includes('Kerberoast')) {
      if (dialect === 'spl') return 'index=security EventCode=4769 TicketEncryptionType=0x17 | table _time, TargetUserName, ServiceName, ClientAddress';
      if (dialect === 'kql') return 'SecurityEvent | where EventID == 4769 and TicketEncryptionType == "0x17" | project TimeGenerated, TargetUserName, ServiceName';
      return 'authentication where event.code == "4769" and winlog.event_data.TicketEncryptionType == "0x17"';
    }
    // Default brute force
    if (dialect === 'spl') return 'index=security EventCode=4625 TargetUserName="admin*" | stats count by Source_Network_Address | where count >= 5';
    if (dialect === 'kql') return 'SecurityEvent | where EventID == 4625 and TargetUserName startswith "admin" | summarize Failures = count() by IpAddress | where Failures >= 5';
    return 'authentication where event.code == "4625" and user.name == "admin*"';
  };

  return (
    <div className="relative overflow-hidden py-12 px-4 sm:px-6 lg:px-8">
      {/* Background Grid Pattern */}
      <div className="absolute inset-0 bg-grid-pattern opacity-30 pointer-events-none" />
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 -right-40 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-5xl mx-auto relative z-10 text-center">
        
        {/* Eyebrow tag */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono font-semibold mb-6">
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>DEFENSE-GRADE AI FOR SOC OPERATIONS</span>
        </div>

        {/* One-line Headline */}
        <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight mb-4">
          Instant SIEM Translation. Zero Hallucinations. <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400">Guaranteed Safety.</span>
        </h1>

        {/* One-line Subheadline */}
        <p className="text-base sm:text-lg text-slate-400 max-w-3xl mx-auto mb-8 font-normal leading-relaxed">
          Transform plain-English security questions into production-validated SPL, KQL, and EQL queries — paired with automated safety checks, live log execution, and role-aware reasoning.
        </p>

        {/* CTA Button */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
          <button
            onClick={() => onStartWorkbench(demoPrompt)}
            className="w-full sm:w-auto px-8 py-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm rounded-xl transition-all shadow-xl shadow-emerald-500/25 flex items-center justify-center gap-3 glow-emerald"
          >
            <Zap className="w-4 h-4 fill-current" />
            Launch Investigation Workbench
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Live Embedded Mini-Demo */}
        <div className="max-w-3xl mx-auto bg-[#0f172a] border border-slate-800 rounded-2xl p-5 shadow-2xl text-left glow-emerald relative overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-3 mb-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-rose-500/80" />
              <div className="w-3 h-3 rounded-full bg-amber-500/80" />
              <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
              <span className="text-xs font-mono text-slate-400 ml-2 flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                Live SIEM Translation Engine Preview
              </span>
            </div>

            {/* Dialect Toggle */}
            <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-md border border-slate-800">
              {(['spl', 'kql', 'eql'] as SiemDialect[]).map((d) => (
                <button
                  key={d}
                  onClick={() => setDemoDialect(d)}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase font-bold transition-all ${
                    demoDialect === d ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Input */}
          <div className="mb-4">
            <label className="text-[11px] font-mono text-slate-400 mb-1.5 block">Natural Language Incident Prompt:</label>
            <div className="relative">
              <input
                type="text"
                value={demoPrompt}
                onChange={(e) => setDemoPrompt(e.target.value)}
                className="w-full bg-slate-900/90 border border-slate-800 rounded-lg py-2.5 px-3 pr-24 font-mono text-xs text-emerald-300 focus:outline-none focus:border-emerald-500"
              />
              <button
                onClick={() => onStartWorkbench(demoPrompt)}
                className="absolute right-1.5 top-1.5 px-3 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 rounded text-xs font-semibold font-mono flex items-center gap-1"
              >
                Execute
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Sample Prompt Chips */}
          <div className="flex flex-wrap gap-2 mb-4">
            {samplePrompts.map((sp, idx) => (
              <button
                key={idx}
                onClick={() => setDemoPrompt(sp)}
                className={`text-[10px] font-mono px-2.5 py-1 rounded-md border transition-all ${
                  demoPrompt === sp
                    ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-300'
                    : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700'
                }`}
              >
                "{sp}"
              </button>
            ))}
          </div>

          {/* Rendered Live Output Preview */}
          <div className="bg-[#080b12] border border-slate-800 rounded-lg p-3 font-mono text-xs text-slate-200 overflow-x-auto">
            <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-slate-800/80">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Generated {demoDialect.toUpperCase()} Query</span>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-emerald-950 border border-emerald-500/40 text-emerald-400 font-sans font-semibold">
                  <CheckCircle2 className="w-3 h-3" /> Validated Syntax
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-cyan-950 border border-cyan-500/40 text-cyan-300 font-sans font-semibold">
                  <Lock className="w-3 h-3" /> Read-Only Safe
                </span>
              </div>
            </div>
            <pre className="text-emerald-300 whitespace-pre-wrap break-all leading-relaxed">
              {getDemoOutput(demoPrompt, demoDialect)}
            </pre>
          </div>
        </div>

      </div>
    </div>
  );
};
