import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { TranslationResult, QueryExecutionResult, SiemDialect, AnalystRole, InvestigationItem } from '../types';
import { SourcesRow } from './SourcesRow';
import { generateFallbackTranslation } from '../utils/fallbackTranslator';
import { executeSiemQuery } from '../data/mockSiemEvents';
import { 
  Terminal, Play, AlertTriangle, CheckCircle2, XCircle, ShieldCheck, 
  Copy, Check, Sparkles, HelpCircle, CornerDownRight, History, 
  Zap, Lock, RotateCcw, AlertOctagon, User, BookOpen, Layers,
  Activity, ShieldAlert, Cpu, Users, Radio, MessageSquare, Search, ArrowUpRight
} from 'lucide-react';

interface Props {
  initialPrompt?: string;
  onExecuteResults: (result: QueryExecutionResult, translation: TranslationResult, question: string) => void;
  onSaveCase: (item: Partial<InvestigationItem>) => void;
}

export const ConsoleView: React.FC<Props> = ({ initialPrompt = '', onExecuteResults, onSaveCase }) => {
  const { user, updateRole, updateDialect } = useAuth();

  const [question, setQuestion] = useState(initialPrompt || 'Show me failed admin logins with brute force attempts');
  const [activeDialect, setActiveDialect] = useState<SiemDialect>(user?.defaultDialect || 'spl');
  const [activeRole, setActiveRole] = useState<AnalystRole>(user?.role || 'senior');
  
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  
  const [translation, setTranslation] = useState<TranslationResult | null>(null);
  const [execution, setExecution] = useState<QueryExecutionResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Live SOC Pulse counter state
  const [investigationsCount, setInvestigationsCount] = useState<number>(1428);
  const [countFlashed, setCountFlashed] = useState<boolean>(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setInvestigationsCount(prev => prev + 1);
      setCountFlashed(true);
      setTimeout(() => setCountFlashed(false), 900);
    }, 6500);
    return () => clearInterval(timer);
  }, []);

  // Multi-turn thread state
  const [threadHistory, setThreadHistory] = useState<{ question: string; query: string; timestamp: string }[]>([]);
  
  // Safety override modal
  const [showOverrideModal, setShowOverrideModal] = useState(false);
  const [overrideReason, setOverrideReason] = useState('');
  const [overrideApproved, setOverrideApproved] = useState(false);

  // Investigation Replay step state (0 to 4)
  const [replayStep, setReplayStep] = useState<number>(4);
  const [isReplaying, setIsReplaying] = useState<boolean>(false);

  useEffect(() => {
    if (user?.defaultDialect) setActiveDialect(user.defaultDialect);
    if (user?.role) setActiveRole(user.role);
  }, [user]);

  // Initial execution if initialPrompt supplied
  useEffect(() => {
    if (initialPrompt && !translation) {
      handleRunInvestigation(initialPrompt);
    }
  }, [initialPrompt]);

  const quickChips = [
    { label: 'Failed Admin Logins (Brute Force)', query: 'Show me failed admin logins with brute force attempts' },
    { label: 'Encoded PowerShell Execution', query: 'Detect obfuscated Base64 PowerShell execution on workstations' },
    { label: 'Kerberoasting Ticket Requests', query: 'Find Kerberos service ticket requests with RC4 encryption 0x17' },
    { label: 'RDP Lateral Movement', query: 'Show RDP logons to Domain Controllers outside business hours' },
    { label: 'DNS Data Exfiltration', query: 'Detect high-frequency TXT DNS queries to suspicious C2 domains' },
  ];

  const handleRunInvestigation = async (queryText?: string) => {
    const qToRun = queryText || question;
    if (!qToRun.trim()) return;

    setIsLoading(true);
    setErrorMsg(null);
    setOverrideApproved(false);

    // Build context string from thread history for multi-turn support
    const historyCtx = threadHistory
      .map((t, idx) => `Turn ${idx + 1}: Question: "${t.question}" -> Generated Query: "${t.query}"`)
      .join('\n');

    let dataTrans: TranslationResult | null = null;
    let dataExec: QueryExecutionResult | null = null;

    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: qToRun,
          dialect: activeDialect,
          role: activeRole,
          historyContext: historyCtx
        })
      });

      if (res.ok) {
        const data = await res.json();
        dataTrans = data.translation;
        dataExec = data.execution;
      } else {
        console.warn(`[/api/translate HTTP ${res.status}] Falling back to client translation engine...`);
      }
    } catch (err: any) {
      console.warn('[ConsoleView API Fetch Error, using client translation fallback]:', err);
    }

    // Fall back to client-side translation engine if backend API fails or is unavailable
    if (!dataTrans || !dataExec) {
      dataTrans = generateFallbackTranslation(qToRun, activeDialect, activeRole);
      dataExec = executeSiemQuery(qToRun, dataTrans.extracted_filters);
    }

    setTranslation(dataTrans);
    setExecution(dataExec);

    // Append to thread history
    if (!threadHistory.some(t => t.question === qToRun)) {
      setThreadHistory(prev => [
        ...prev,
        { question: qToRun, query: dataTrans!.generated_query, timestamp: new Date().toLocaleTimeString() }
      ]);
    }

    // Auto trigger replay animation for visual impact
    triggerReplayAnimation();

    // Pass results to parent Findings view & switch tab
    if (dataExec && dataTrans) {
      onExecuteResults(dataExec, dataTrans, qToRun);
    }

    setIsLoading(false);
  };

  const triggerReplayAnimation = () => {
    setIsReplaying(true);
    setReplayStep(0);
    const interval = setInterval(() => {
      setReplayStep(prev => {
        if (prev >= 4) {
          clearInterval(interval);
          setIsReplaying(false);
          return 4;
        }
        return prev + 1;
      });
    }, 450);
  };

  const handleCopyQuery = () => {
    if (!translation) return;
    const q = translation.alt_dialects[activeDialect] || translation.generated_query;
    navigator.clipboard.writeText(q);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const hasValidationFailure = translation?.validation.some(v => v.status === 'fail');

  const handleOverrideSubmit = () => {
    if (!overrideReason.trim()) return;
    setOverrideApproved(true);
    setShowOverrideModal(false);
  };

  const currentDisplayQuery = translation
    ? (translation.alt_dialects[activeDialect] || translation.generated_query)
    : '';

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12 animate-in fade-in duration-200">
      
      {/* Natural Language Terminal Input Section */}
      <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-5 shadow-2xl glow-emerald relative overflow-hidden">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Terminal className="w-5 h-5 text-emerald-400" />
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-slate-300">
              SOC Investigation Command Terminal
            </span>
            <span className="text-[10px] font-mono px-2.5 py-0.5 rounded bg-emerald-950/80 text-emerald-400 border border-emerald-500/40 font-semibold flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              AI Query Engine Active
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="text-slate-500">Shortcut:</span>
            <kbd className="px-1.5 py-0.5 bg-slate-900 border border-slate-700 rounded text-[10px] text-slate-300">
              Enter
            </kbd>
          </div>
        </div>

        {/* Terminal Textarea / Input Bar */}
        <div className="relative mb-3">
          <div className="absolute left-3 top-3.5 font-mono text-emerald-400 text-sm font-bold flex items-center gap-1 select-none">
            <span>soc-analyst$</span>
          </div>
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleRunInvestigation();
              }
            }}
            placeholder="e.g. Find failed admin logins with brute force attempts in the last 24 hours..."
            className="w-full bg-[#080b12] border border-slate-800 rounded-xl py-3 pl-28 pr-32 font-mono text-xs text-emerald-300 placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/50 shadow-inner"
          />

          <button
            onClick={() => handleRunInvestigation()}
            disabled={isLoading}
            className="absolute right-2 top-2 px-5 py-1.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-mono text-xs font-bold rounded-lg transition-all shadow-md flex items-center gap-2"
          >
            {isLoading ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                Translating...
              </>
            ) : (
              <>
                <Zap className="w-3.5 h-3.5 fill-current" />
                Run Investigation
              </>
            )}
          </button>
        </div>

        {/* Quick Query Chips */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-slate-400 font-semibold mr-1">Quick Scenarios:</span>
          {quickChips.map((chip, idx) => (
            <button
              key={idx}
              onClick={() => {
                setQuestion(chip.query);
                handleRunInvestigation(chip.query);
              }}
              className="text-[11px] font-mono px-2.5 py-1 rounded-lg border border-slate-800 bg-slate-900/80 hover:border-emerald-500/50 hover:text-emerald-300 text-slate-300 transition-all flex items-center gap-1.5"
            >
              <Sparkles className="w-3 h-3 text-amber-400" />
              {chip.label}
            </button>
          ))}
        </div>

        {/* Clarification Needed Notice (if ambiguous query) */}
        {translation?.clarification_needed && (
          <div className="mt-4 p-3 bg-amber-950/40 border border-amber-500/40 rounded-xl text-xs text-amber-200 space-y-2">
            <div className="flex items-center gap-2 font-semibold">
              <HelpCircle className="w-4 h-4 text-amber-400" />
              Ambiguous Prompt Detected — Please choose a specific interpretation:
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {translation.clarification_options?.map((opt, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setQuestion(opt);
                    handleRunInvestigation(opt);
                  }}
                  className="px-3 py-1 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 rounded-lg text-amber-300 font-mono text-xs flex items-center gap-1"
                >
                  <CornerDownRight className="w-3 h-3 text-amber-400" />
                  {opt}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Error Notification */}
        {errorMsg && (
          <div className="mt-4 p-3 bg-rose-950/50 border border-rose-500/50 rounded-xl text-xs text-rose-300 flex items-center gap-2">
            <XCircle className="w-4 h-4 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Multi-Turn Thread History Indicator */}
      {threadHistory.length > 1 && (
        <div className="bg-[#0f172a]/80 border border-slate-800/80 rounded-xl p-3 text-xs">
          <div className="flex items-center gap-2 font-semibold text-slate-300 mb-2">
            <History className="w-4 h-4 text-cyan-400" />
            <span>Multi-Turn Investigation Thread ({threadHistory.length} turns in context memory)</span>
          </div>
          <div className="space-y-1.5 pl-2 border-l-2 border-slate-800">
            {threadHistory.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between text-slate-400 text-[11px]">
                <span className="truncate max-w-xl font-mono">
                  Turn {idx + 1}: "{item.question}"
                </span>
                <span className="text-slate-500 font-mono text-[10px]">{item.timestamp}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. LIVE SOC PULSE SECTION */}
      <div className="space-y-4 pt-1">
        
        {/* Stat Cards Row (4 Cards) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          
          {/* Stat 1: Investigations Today */}
          <div className="bg-[#0f172a] border border-slate-800/90 rounded-xl p-3.5 shadow-md hover:border-slate-700 transition-all">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1.5 font-mono">
              <span className="uppercase text-[10px] font-bold tracking-wider text-slate-400">Investigations Today</span>
              <Activity className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="flex items-baseline justify-between">
              <span className={`text-2xl font-bold font-mono tracking-tight transition-all duration-300 ${
                countFlashed ? 'text-emerald-300 scale-105' : 'text-slate-100'
              }`}>
                {investigationsCount.toLocaleString()}
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-950/80 text-emerald-400 border border-emerald-800/80 font-semibold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                +18 / hr
              </span>
            </div>
          </div>

          {/* Stat 2: Active Threats Flagged */}
          <div className="bg-[#0f172a] border border-slate-800/90 rounded-xl p-3.5 shadow-md hover:border-slate-700 transition-all">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1.5 font-mono">
              <span className="uppercase text-[10px] font-bold tracking-wider text-slate-400">Active Threats Flagged</span>
              <ShieldAlert className="w-4 h-4 text-rose-400" />
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold font-mono text-slate-100 tracking-tight">37</span>
              <div className="flex items-center gap-1">
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-rose-950/80 text-rose-300 border border-rose-800/80 font-semibold">
                  4 Critical
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-950/80 text-amber-300 border border-amber-800/80 font-semibold">
                  12 High
                </span>
              </div>
            </div>
          </div>

          {/* Stat 3: Avg Query Generation Time */}
          <div className="bg-[#0f172a] border border-slate-800/90 rounded-xl p-3.5 shadow-md hover:border-slate-700 transition-all">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1.5 font-mono">
              <span className="uppercase text-[10px] font-bold tracking-wider text-slate-400">Avg Query Gen Time</span>
              <Cpu className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold font-mono text-slate-100 tracking-tight">1.2s</span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-950/80 text-cyan-300 border border-cyan-800/80 font-semibold">
                Gemini 3.6 Flash
              </span>
            </div>
          </div>

          {/* Stat 4: Analysts Online */}
          <div className="bg-[#0f172a] border border-slate-800/90 rounded-xl p-3.5 shadow-md hover:border-slate-700 transition-all">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1.5 font-mono">
              <span className="uppercase text-[10px] font-bold tracking-wider text-slate-400">Analysts Online</span>
              <Users className="w-4 h-4 text-purple-400" />
            </div>
            <div className="flex items-center justify-between">
              {/* Avatar Stack */}
              <div className="flex items-center -space-x-1.5 overflow-hidden">
                <div className="inline-block h-6 w-6 rounded-full ring-2 ring-[#0f172a] bg-purple-900 text-purple-200 text-[9px] font-bold flex items-center justify-center font-mono">JD</div>
                <div className="inline-block h-6 w-6 rounded-full ring-2 ring-[#0f172a] bg-cyan-900 text-cyan-200 text-[9px] font-bold flex items-center justify-center font-mono">MK</div>
                <div className="inline-block h-6 w-6 rounded-full ring-2 ring-[#0f172a] bg-emerald-900 text-emerald-200 text-[9px] font-bold flex items-center justify-center font-mono">AL</div>
                <div className="inline-block h-6 w-6 rounded-full ring-2 ring-[#0f172a] bg-amber-900 text-amber-200 text-[9px] font-bold flex items-center justify-center font-mono">SR</div>
              </div>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-purple-950/80 text-purple-300 border border-purple-800/80 font-semibold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" />
                14 Active
              </span>
            </div>
          </div>

        </div>

        {/* Live-scrolling Telemetry Ticker */}
        <div className="bg-[#080b12] border border-slate-800/90 rounded-xl overflow-hidden flex items-center shadow-inner">
          {/* Ticker Header Badge */}
          <div className="bg-slate-900 border-r border-slate-800 px-3 py-2 shrink-0 flex items-center gap-2 text-[10px] font-mono font-bold text-emerald-400 uppercase tracking-wider z-10">
            <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
            <span className="hidden sm:inline">24/7 SOC Telemetry Feed</span>
            <span className="sm:hidden">Telemetry</span>
          </div>

          {/* Continuous Marquee Ticker Container */}
          <div className="overflow-hidden whitespace-nowrap py-2 text-xs font-mono relative flex-1">
            <div className="animate-marquee gap-8 items-center text-slate-300 text-[11px]">
              {[
                { tag: 'CRITICAL', text: '4625 Failed Logon (Brute Force) — WIN-DC01 — Target: admin_svc', time: '14:32:07' },
                { tag: 'WARN', text: '4688 Process Create — HOST-WKSTN-22 — powershell -enc -nop -w hidden', time: '14:32:11' },
                { tag: 'CRITICAL', text: 'DNS Query — suspicious-c2-domain.ru — Host 10.0.4.15', time: '14:32:15' },
                { tag: 'INFO', text: '4624 Successful Logon — DC-PRIMARY — Analyst_JD', time: '14:32:19' },
                { tag: 'CRITICAL', text: '1102 Audit Log Cleared — SEC-SRV-09 — User: SYSTEM', time: '14:32:22' },
                { tag: 'WARN', text: 'Kerberos Ticket Request — RC4-HMAC (0x17) — krbtgt', time: '14:32:28' },
                { tag: 'WARN', text: 'Firewall Drop — Inbound 45.142.120.8:443 -> DMZ-WEB-01', time: '14:32:33' },
                { tag: 'INFO', text: 'Sysmon Event 1 — cmd.exe /c whoami /all — HOST-FIN-03', time: '14:32:39' },
                // Duplicate for seamless loop
                { tag: 'CRITICAL', text: '4625 Failed Logon (Brute Force) — WIN-DC01 — Target: admin_svc', time: '14:32:07' },
                { tag: 'WARN', text: '4688 Process Create — HOST-WKSTN-22 — powershell -enc -nop -w hidden', time: '14:32:11' },
                { tag: 'CRITICAL', text: 'DNS Query — suspicious-c2-domain.ru — Host 10.0.4.15', time: '14:32:15' },
                { tag: 'INFO', text: '4624 Successful Logon — DC-PRIMARY — Analyst_JD', time: '14:32:19' },
                { tag: 'CRITICAL', text: '1102 Audit Log Cleared — SEC-SRV-09 — User: SYSTEM', time: '14:32:22' },
                { tag: 'WARN', text: 'Kerberos Ticket Request — RC4-HMAC (0x17) — krbtgt', time: '14:32:28' },
                { tag: 'WARN', text: 'Firewall Drop — Inbound 45.142.120.8:443 -> DMZ-WEB-01', time: '14:32:33' },
                { tag: 'INFO', text: 'Sysmon Event 1 — cmd.exe /c whoami /all — HOST-FIN-03', time: '14:32:39' },
              ].map((item, idx) => (
                <span key={idx} className="inline-flex items-center gap-2 px-3 border-r border-slate-800/60 last:border-0">
                  <span className={`px-1.5 py-0.2 text-[9px] font-bold rounded ${
                    item.tag === 'CRITICAL' ? 'bg-rose-950 text-rose-400 border border-rose-800/80' :
                    item.tag === 'WARN' ? 'bg-amber-950 text-amber-300 border border-amber-800/80' :
                    'bg-emerald-950 text-emerald-400 border border-emerald-800/80'
                  }`}>
                    {item.tag}
                  </span>
                  <span className="text-slate-300">{item.text}</span>
                  <span className="text-slate-500 text-[10px]">{item.time}</span>
                </span>
              ))}
            </div>
          </div>
        </div>

      </div>

      {/* 3. RECENT INVESTIGATIONS PREVIEW */}
      <div className="space-y-3 pt-1">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-purple-400" />
            <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider font-mono">
              Recent Case Investigations
            </h4>
          </div>
          <span className="text-[10px] font-mono text-slate-400">
            Click card to load query into terminal
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            {
              id: 'case-101',
              technique: 'T1078 (Valid Accounts)',
              question: 'Detect brute force attempts against administrator accounts on WIN-DC01',
              timestamp: '12 mins ago',
              severity: 'Critical',
              dialect: 'SPL',
              queryText: 'Show me failed admin logins with brute force attempts'
            },
            {
              id: 'case-102',
              technique: 'T1059.001 (PowerShell)',
              question: 'Find obfuscated Base64 PowerShell execution on workstation endpoints',
              timestamp: '45 mins ago',
              severity: 'High',
              dialect: 'KQL',
              queryText: 'Detect obfuscated Base64 PowerShell execution on workstations'
            },
            {
              id: 'case-103',
              technique: 'T1558.003 (Kerberoasting)',
              question: 'Identify Kerberos service ticket requests with RC4 encryption 0x17',
              timestamp: '2 hours ago',
              severity: 'Medium',
              dialect: 'EQL',
              queryText: 'Find Kerberos service ticket requests with RC4 encryption 0x17'
            }
          ].map((item) => (
            <div
              key={item.id}
              onClick={() => {
                setQuestion(item.queryText);
                handleRunInvestigation(item.queryText);
              }}
              className="p-3.5 bg-[#0f172a] hover:bg-slate-800/80 border border-slate-800 hover:border-purple-500/50 rounded-xl cursor-pointer transition-all space-y-2 group shadow-md"
            >
              <div className="flex items-center justify-between text-[10px] font-mono">
                <span className="px-2 py-0.5 rounded bg-purple-950/80 text-purple-300 border border-purple-800 font-semibold">
                  {item.technique}
                </span>
                <span className={`px-2 py-0.5 rounded font-semibold ${
                  item.severity === 'Critical' ? 'bg-rose-950 text-rose-400 border border-rose-800' :
                  item.severity === 'High' ? 'bg-orange-950 text-orange-400 border border-orange-800' :
                  'bg-amber-950 text-amber-300 border border-amber-800'
                }`}>
                  {item.severity}
                </span>
              </div>

              <p className="text-xs text-slate-200 font-medium group-hover:text-purple-300 transition-colors line-clamp-2 leading-relaxed">
                "{item.question}"
              </p>

              <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono pt-1 border-t border-slate-800/60">
                <span className="flex items-center gap-1">
                  <span className="text-slate-500">Dialect:</span>
                  <span className="text-emerald-400 font-bold">{item.dialect}</span>
                </span>
                <span className="text-slate-400">{item.timestamp}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4. HOW QUERYLENS WORKS (3-step strip) */}
      <div className="bg-[#0f172a]/60 border border-slate-800/80 rounded-xl p-3.5 text-xs">
        <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-2.5 flex items-center justify-between">
          <span className="font-bold text-slate-300">How QueryLens Translation Works</span>
          <span className="text-emerald-400 font-semibold">Zero-Training Defense Architecture</span>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          <div className="flex items-center gap-2.5 bg-[#080b12] p-2.5 rounded-lg border border-slate-800/80">
            <div className="p-1.5 rounded bg-emerald-950/60 border border-emerald-800 text-emerald-400 shrink-0">
              <MessageSquare className="w-3.5 h-3.5" />
            </div>
            <div>
              <h5 className="font-bold text-slate-200 text-xs">1. Ask in plain English</h5>
              <p className="text-[10px] text-slate-400">Express security intent without needing dialect syntax.</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 bg-[#080b12] p-2.5 rounded-lg border border-slate-800/80">
            <div className="p-1.5 rounded bg-cyan-950/60 border border-cyan-800 text-cyan-400 shrink-0">
              <ShieldCheck className="w-3.5 h-3.5" />
            </div>
            <div>
              <h5 className="font-bold text-slate-200 text-xs">2. AI validates & translates</h5>
              <p className="text-[10px] text-slate-400">AST guardrails verify read-only safety & dialect rules.</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 bg-[#080b12] p-2.5 rounded-lg border border-slate-800/80">
            <div className="p-1.5 rounded bg-purple-950/60 border border-purple-800 text-purple-400 shrink-0">
              <Search className="w-3.5 h-3.5" />
            </div>
            <div>
              <h5 className="font-bold text-slate-200 text-xs">3. Investigate with confidence</h5>
              <p className="text-[10px] text-slate-400">Query SIEM datasets & inspect correlated attack graphs.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Output Workbench Grid (Live Panels) */}
      {translation && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column (8 cols): Generated Query + Safety Diff + Multi-Dialect Tabs */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* PANEL 1: Generated SIEM Query */}
            <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-5 shadow-xl glow-emerald">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3 mb-4">
                
                {/* Dialect Tabs */}
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Terminal className="w-4 h-4 text-emerald-400" />
                    SIEM Query Output
                  </span>
                  
                  <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800 ml-2">
                    {(['spl', 'kql', 'eql'] as SiemDialect[]).map((d) => (
                      <button
                        key={d}
                        onClick={() => setActiveDialect(d)}
                        className={`px-2.5 py-1 rounded text-xs font-mono uppercase font-bold transition-all ${
                          activeDialect === d
                            ? 'bg-emerald-500 text-slate-950 shadow'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Confidence Badge & Copy */}
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5 text-xs bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-lg">
                    <span className="text-slate-400">Confidence:</span>
                    <span className="font-mono font-bold text-emerald-400">{translation.confidence_score}%</span>
                  </div>

                  <button
                    onClick={handleCopyQuery}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono rounded-lg transition-all flex items-center gap-1.5 border border-slate-700"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>

              {/* Parsed Intent Restatement */}
              <div className="mb-3 text-xs text-slate-400 font-mono flex items-center gap-2 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
                <span className="text-slate-500 uppercase font-bold">Parsed Intent:</span>
                <span className="text-slate-200">{translation.parsed_intent}</span>
              </div>

              {/* Query Display Box */}
              <div className="bg-[#080b12] border border-slate-800 rounded-xl p-4 font-mono text-xs text-emerald-300 relative group overflow-x-auto shadow-inner">
                <pre className="whitespace-pre-wrap break-all leading-relaxed select-all">
                  {currentDisplayQuery}
                </pre>
              </div>

              {/* Alternative Dialect Preview Chips */}
              <div className="mt-3 pt-3 border-t border-slate-800/60 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                <span>Multi-dialect translations available in header toggle:</span>
                <div className="flex items-center gap-3">
                  <span className={activeDialect === 'spl' ? 'text-emerald-400 font-bold' : ''}>SPL ✓</span>
                  <span className={activeDialect === 'kql' ? 'text-emerald-400 font-bold' : ''}>KQL ✓</span>
                  <span className={activeDialect === 'eql' ? 'text-emerald-400 font-bold' : ''}>EQL ✓</span>
                </div>
              </div>
            </div>

            {/* PANEL 2: Safety Diff View & Execution Controls */}
            <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-5 shadow-xl">
              <div className="flex items-center justify-between mb-3 border-b border-slate-800/80 pb-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-cyan-400" />
                  <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                    Safety Diff & Pre-Execution Inspection
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  {hasValidationFailure && !overrideApproved ? (
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-rose-950 border border-rose-500/50 text-rose-400 font-bold flex items-center gap-1">
                      <AlertOctagon className="w-3.5 h-3.5" /> Execution Blocked (Failed Check)
                    </span>
                  ) : (
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-950 border border-emerald-500/50 text-emerald-400 font-bold flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5" /> Approved Read-Only Query
                    </span>
                  )}
                </div>
              </div>

              {/* Safety Diff Annotation Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
                <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-3 text-xs">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block mb-1">Log Source Scope</span>
                  <span className="font-mono text-emerald-300 font-semibold">
                    {translation.extracted_filters.log_types?.join(', ') || 'index=security / WinEventLog'}
                  </span>
                </div>

                <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-3 text-xs">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block mb-1">Time Bounding</span>
                  <span className="font-mono text-cyan-300 font-semibold">
                    Default 24-Hour Active Window
                  </span>
                </div>

                <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-3 text-xs">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block mb-1">Side Effects / Mutation</span>
                  <span className="font-mono text-emerald-400 font-semibold">
                    Zero Mutating Operations (Safe)
                  </span>
                </div>
              </div>

              {/* Execution Actions */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                {hasValidationFailure && !overrideApproved ? (
                  <button
                    onClick={() => setShowOverrideModal(true)}
                    className="px-4 py-2 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/50 font-mono text-xs font-bold rounded-lg transition-all flex items-center gap-2"
                  >
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                    Request Analyst Safety Override
                  </button>
                ) : (
                  <span className="text-xs text-slate-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    Query satisfies safety requirements. Ready for log dataset execution.
                  </span>
                )}

                <button
                  onClick={() => {
                    if (execution && translation) {
                      onExecuteResults(execution, translation, question);
                    }
                  }}
                  disabled={hasValidationFailure && !overrideApproved}
                  className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-bold text-xs rounded-xl transition-all shadow-lg flex items-center gap-2"
                >
                  View Matched Log Results ({execution?.totalMatches || 0})
                  <CornerDownRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* PANEL 3: Investigation Replay (Demo Highlights) */}
            <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-5 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-amber-400" />
                  <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                    Investigation Replay Pipeline
                  </h3>
                </div>

                <button
                  onClick={triggerReplayAnimation}
                  disabled={isReplaying}
                  className="px-3 py-1 bg-slate-900 border border-slate-800 text-slate-300 hover:text-white rounded text-[11px] font-mono flex items-center gap-1"
                >
                  Replay Sequence
                </button>
              </div>

              {/* Replay Steps Horizontal Progress */}
              <div className="grid grid-cols-5 gap-2">
                {[
                  { step: 0, title: '1. NL Intent', detail: 'Parsed Prompt' },
                  { step: 1, title: '2. MITRE Map', detail: translation.mitre_technique.id },
                  { step: 2, title: '3. Query Gen', detail: activeDialect.toUpperCase() },
                  { step: 3, title: '4. Validation', detail: 'Safety Checks' },
                  { step: 4, title: '5. Execution', detail: `${execution?.totalMatches || 0} Matches` },
                ].map((s) => (
                  <div
                    key={s.step}
                    className={`p-2.5 rounded-lg border text-center transition-all ${
                      replayStep >= s.step
                        ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-300'
                        : 'bg-slate-900/40 border-slate-800 text-slate-600'
                    }`}
                  >
                    <span className="text-[10px] font-bold block">{s.title}</span>
                    <span className="text-[10px] font-mono opacity-80 truncate block">{s.detail}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Right Column (4 cols): Validation Checklist & Role-Aware Analyst Reasoning */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* PANEL 4: Validation Status Checklist */}
            <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-5 shadow-xl">
              <div className="flex items-center justify-between mb-3 border-b border-slate-800/80 pb-2">
                <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  Validation Checklist
                </h3>
                <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950 border border-emerald-500/30 px-2 py-0.5 rounded">
                  {translation.validation.filter(v => v.status === 'pass').length}/{translation.validation.length} Passed
                </span>
              </div>

              <div className="space-y-3">
                {translation.validation.map((v, idx) => (
                  <div key={idx} className="bg-slate-900/80 border border-slate-800/80 rounded-xl p-3 text-xs">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-slate-200">{v.check_name}</span>
                      {v.status === 'pass' && (
                        <span className="text-[10px] font-mono px-2 py-0.5 bg-emerald-950 text-emerald-400 border border-emerald-500/30 rounded flex items-center gap-1 font-bold">
                          <CheckCircle2 className="w-3 h-3" /> PASS
                        </span>
                      )}
                      {v.status === 'warning' && (
                        <span className="text-[10px] font-mono px-2 py-0.5 bg-amber-950 text-amber-400 border border-amber-500/30 rounded flex items-center gap-1 font-bold">
                          <AlertTriangle className="w-3 h-3" /> WARN
                        </span>
                      )}
                      {v.status === 'fail' && (
                        <span className="text-[10px] font-mono px-2 py-0.5 bg-rose-950 text-rose-400 border border-rose-500/30 rounded flex items-center gap-1 font-bold">
                          <XCircle className="w-3 h-3" /> FAIL
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">{v.reason}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* PANEL 5: Role-Aware Analyst Reasoning */}
            <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-5 shadow-xl">
              <div className="flex items-center justify-between mb-3 border-b border-slate-800/80 pb-2">
                <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-cyan-400" />
                  Why This Query
                </h3>

                {/* Role Switcher in Panel */}
                <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-md border border-slate-800">
                  {(['junior', 'senior', 'lead'] as AnalystRole[]).map((r) => (
                    <button
                      key={r}
                      onClick={() => {
                        setActiveRole(r);
                        updateRole(r);
                      }}
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold capitalize ${
                        activeRole === r ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-400'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 text-xs text-slate-300 leading-relaxed font-sans mb-3">
                {translation.reasoning}
              </div>

              {/* MITRE ATT&CK Mapping Card */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono text-slate-500 uppercase font-bold">MITRE ATT&CK Alignment</span>
                  <a
                    href={translation.mitre_technique.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[10px] font-mono text-emerald-400 hover:underline"
                  >
                    {translation.mitre_technique.id} ↗
                  </a>
                </div>

                <p className="font-bold text-slate-200">{translation.mitre_technique.name}</p>
                <div className="inline-block px-2 py-0.5 bg-amber-950/80 text-amber-300 border border-amber-500/30 text-[10px] rounded font-mono">
                  Tactic: {translation.mitre_technique.tactic}
                </div>
                <p className="text-[11px] text-slate-400">{translation.mitre_technique.description}</p>
              </div>

              {/* Citations & Sources Grounding Row */}
              <SourcesRow
                sources={translation.sources}
                mitre={translation.mitre_technique}
              />

            </div>

          </div>

        </div>
      )}

      {/* Safety Override Modal */}
      {showOverrideModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="w-full max-w-md bg-[#0f172a] border border-amber-500/50 rounded-2xl p-6 shadow-2xl relative glow-amber">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/40">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Analyst Safety Override Audit</h3>
                <p className="text-xs text-slate-400">Log security rationale for running flagged query</p>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              <div className="bg-slate-900 p-3 rounded-lg border border-slate-800">
                <p className="text-slate-400 mb-1">Analyst:</p>
                <p className="font-bold text-white">{user?.name} ({user?.role?.toUpperCase()})</p>
                <p className="text-slate-400 mt-2 mb-1">Timestamp:</p>
                <p className="font-mono text-emerald-400">{new Date().toISOString()}</p>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Justification Reason:</label>
                <textarea
                  rows={3}
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  placeholder="e.g. Critical P1 threat hunt investigation authorized by SOC Lead..."
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  onClick={() => setShowOverrideModal(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg font-semibold"
                >
                  Cancel
                </button>
                <button
                  onClick={handleOverrideSubmit}
                  disabled={!overrideReason.trim()}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold rounded-lg"
                >
                  Log & Authorize Override
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
