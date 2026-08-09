import React, { useState } from 'react';
import { QueryExecutionResult, TranslationResult, SecurityEvent } from '../types';
import { SourcesRow } from './SourcesRow';
import { AttackGraph } from './AttackGraph';
import { AlertExplainModal } from './AlertExplainModal';
import { 
  BarChart2, ShieldAlert, CheckCircle2, Download, ExternalLink, 
  ChevronRight, CornerDownRight, Search, Filter, X, Bookmark, Share2, Network, Sparkles, HelpCircle,
  Copy, Check, Terminal, ShieldCheck, BookOpen, AlertTriangle
} from 'lucide-react';

interface Props {
  execution: QueryExecutionResult | null;
  translation: TranslationResult | null;
  currentQuestion: string;
  onFollowupClick: (question: string) => void;
  onSaveCase: () => void;
}

export const ResultsView: React.FC<Props> = ({
  execution,
  translation,
  currentQuestion,
  onFollowupClick,
  onSaveCase
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEvent, setSelectedEvent] = useState<SecurityEvent | null>(null);
  const [explainModalEvent, setExplainModalEvent] = useState<SecurityEvent | null>(null);
  const [logTypeFilter, setLogTypeFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'table' | 'graph'>('table');
  const [copied, setCopied] = useState(false);
  const [selectedDialect, setSelectedDialect] = useState<'spl' | 'kql' | 'eql'>('spl');

  const handleCopyQuery = () => {
    if (!translation) return;
    const q = translation.alt_dialects?.[selectedDialect] || translation.generated_query;
    navigator.clipboard.writeText(q);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!execution) {
    return (
      <div className="max-w-4xl mx-auto py-16 text-center space-y-4">
        <div className="w-12 h-12 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-500 mx-auto">
          <BarChart2 className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-slate-300">No Query Results Executed Yet</h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Run a natural language investigation query in the Workbench terminal to execute live search against the SIEM log dataset.
        </p>
      </div>
    );
  }

  // Filter events by search term & log type
  const filteredEvents = execution.matchedEvents.filter(e => {
    const matchesSearch = 
      e.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (e.user && e.user.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (e.src_ip && e.src_ip.includes(searchTerm)) ||
      (e.host && e.host.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (e.details && e.details.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesType = logTypeFilter === 'all' || e.log_type === logTypeFilter;

    return matchesSearch && matchesType;
  });

  const getSeverityBadge = (sev: string) => {
    switch (sev) {
      case 'Critical':
        return <span className="px-2.5 py-1 rounded-full bg-rose-950 text-rose-400 border border-rose-500/50 text-xs font-bold uppercase tracking-wider">Critical Threat</span>;
      case 'High':
        return <span className="px-2.5 py-1 rounded-full bg-amber-950 text-amber-400 border border-amber-500/50 text-xs font-bold uppercase tracking-wider">High Risk</span>;
      case 'Medium':
        return <span className="px-2.5 py-1 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-500/50 text-xs font-bold uppercase tracking-wider">Medium Risk</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full bg-slate-900 text-slate-400 border border-slate-700 text-xs font-bold uppercase tracking-wider">Low / Informational</span>;
    }
  };

  const handleExportCsv = () => {
    if (!execution.matchedEvents.length) return;
    const headers = ['ID', 'Timestamp', 'LogType', 'EventID', 'User', 'Host', 'SrcIP', 'Details'];
    const rows = execution.matchedEvents.map(e => [
      e.id,
      e.timestamp,
      e.log_type,
      e.event_id,
      e.user || '',
      e.host || '',
      e.src_ip || '',
      `"${(e.details || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `querylens_findings_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12 animate-in fade-in duration-200">
      
      {/* Top Banner: Auto-Generated Narrative Summary & Threat Severity */}
      <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-6 shadow-2xl relative overflow-hidden glow-emerald">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800/80 pb-4 mb-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <span className="text-xs font-mono text-emerald-400 uppercase font-bold tracking-wider">
                Automated Incident Synthesis
              </span>
              {getSeverityBadge(execution.severity)}
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight">
              Investigation Findings for: "{currentQuestion}"
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onSaveCase}
              className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl transition-all shadow-md flex items-center gap-1.5"
            >
              <Bookmark className="w-3.5 h-3.5 fill-current" />
              Save Case to Timeline
            </button>

            <button
              onClick={handleExportCsv}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono rounded-xl transition-all border border-slate-700 flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Narrative Box */}
        <div className="bg-[#080b12] border border-slate-800 rounded-xl p-4 text-xs text-slate-200 leading-relaxed font-sans mb-4">
          <p className="font-semibold text-emerald-300 text-sm mb-1 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-emerald-400" />
            Executive Security Narrative:
          </p>
          <p className="text-slate-300 leading-relaxed">{execution.narrativeSummary}</p>
          
          {/* Grounding Sources */}
          <SourcesRow
            sources={translation?.sources}
            mitre={translation?.mitre_technique}
          />
        </div>

        {/* Generated SIEM Query & AI Translation Breakdown */}
        {translation && (
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 text-xs space-y-3 mb-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-emerald-400" />
                <span className="font-mono text-xs font-bold text-slate-200 uppercase tracking-wider">
                  Generated SIEM Query ({selectedDialect.toUpperCase()})
                </span>
                
                {/* Dialect Tabs */}
                <div className="flex items-center gap-1 bg-[#080b12] p-1 rounded-md border border-slate-800 ml-2">
                  {(['spl', 'kql', 'eql'] as const).map((d) => (
                    <button
                      key={d}
                      onClick={() => setSelectedDialect(d)}
                      className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase font-bold transition-all ${
                        selectedDialect === d
                          ? 'bg-emerald-500 text-slate-950 shadow'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-500/30 font-bold">
                  Confidence: {translation.confidence_score}%
                </span>
                <button
                  onClick={handleCopyQuery}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-mono rounded transition-colors flex items-center gap-1 border border-slate-700"
                >
                  {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>

            {/* SIEM Query Box */}
            <div className="bg-[#080b12] border border-slate-800 rounded-lg p-3 font-mono text-xs text-emerald-300 overflow-x-auto">
              <pre className="whitespace-pre-wrap break-all leading-relaxed">
                {translation.alt_dialects?.[selectedDialect] || translation.generated_query}
              </pre>
            </div>

            {/* Reasoning & Validation Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              {/* Reasoning */}
              <div className="bg-[#080b12] border border-slate-800 rounded-lg p-3 space-y-1">
                <span className="text-[10px] font-mono text-slate-400 font-bold uppercase flex items-center gap-1">
                  <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
                  AI Translation Reasoning
                </span>
                <p className="text-[11px] text-slate-300 leading-relaxed font-sans">
                  {translation.reasoning}
                </p>
              </div>

              {/* Validation Checklist */}
              <div className="bg-[#080b12] border border-slate-800 rounded-lg p-3 space-y-1.5">
                <span className="text-[10px] font-mono text-slate-400 font-bold uppercase flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  Safety & AST Validation Status
                </span>
                <div className="space-y-1">
                  {translation.validation?.map((v, idx) => (
                    <div key={idx} className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-300">{v.check_name}</span>
                      <span className={`font-mono text-[10px] font-bold px-1.5 py-0.2 rounded ${
                        v.status === 'pass' ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/30' :
                        v.status === 'warning' ? 'bg-amber-950 text-amber-400 border border-amber-500/30' :
                        'bg-rose-950 text-rose-400 border border-rose-500/30'
                      }`}>
                        {v.status.toUpperCase()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MITRE ATT&CK Mapping Card */}
        {translation?.mitre_technique && (
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 text-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] text-amber-400 font-bold px-2 py-0.5 rounded bg-amber-950 border border-amber-500/30">
                  ATT&CK {translation.mitre_technique.id}
                </span>
                <span className="font-bold text-white text-sm">{translation.mitre_technique.name}</span>
              </div>
              <p className="text-slate-400 text-[11px]">{translation.mitre_technique.description}</p>
            </div>

            <a
              href={translation.mitre_technique.url}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-emerald-400 text-xs font-mono rounded-lg transition-all border border-slate-700 flex items-center gap-1 shrink-0"
            >
              MITRE Docs <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}

        {/* Suggested Follow-Up Chips */}
        {execution.suggestedFollowups && execution.suggestedFollowups.length > 0 && (
          <div className="mt-4 pt-4 border-t border-slate-800/80">
            <span className="text-[11px] font-mono text-slate-400 block mb-2 font-bold uppercase tracking-wider">
              Suggested Next Investigation Steps:
            </span>
            <div className="flex flex-wrap gap-2">
              {execution.suggestedFollowups.map((f, idx) => (
                <button
                  key={idx}
                  onClick={() => onFollowupClick(f)}
                  className="px-3 py-1.5 bg-slate-900 hover:bg-emerald-950/60 border border-slate-800 hover:border-emerald-500/50 rounded-lg text-emerald-300 text-xs font-mono transition-all flex items-center gap-1.5 group"
                >
                  <CornerDownRight className="w-3.5 h-3.5 text-emerald-400 group-hover:translate-x-0.5 transition-transform" />
                  "{f}"
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* View Mode Selector Tabs (Log Table vs. Attack Graph) */}
      <div className="flex items-center justify-between bg-[#0f172a] border border-slate-800 rounded-xl p-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setViewMode('table')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
              viewMode === 'table'
                ? 'bg-emerald-500 text-slate-950 font-bold shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <BarChart2 className="w-4 h-4" />
            Correlated SIEM Log Events ({filteredEvents.length})
          </button>

          <button
            onClick={() => setViewMode('graph')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
              viewMode === 'graph'
                ? 'bg-purple-600 text-white font-bold shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Network className="w-4 h-4" />
            Attack Correlation Graph
          </button>
        </div>

        <span className="text-[11px] font-mono text-slate-400 hidden sm:block">
          CrowdStrike Charlotte / Elastic AI Attack Discovery Model
        </span>
      </div>

      {/* Conditional Rendering: Attack Graph vs. Table */}
      {viewMode === 'graph' ? (
        <AttackGraph
          events={execution.matchedEvents}
          onExplainEvent={(ev) => setExplainModalEvent(ev)}
        />
      ) : (
        /* Security Event Results Table */
        <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
          
          {/* Table Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                Matched Log Events ({filteredEvents.length} / {execution.totalMatches})
              </span>
              <span className="text-[10px] font-mono text-slate-500">Execution time: {execution.executionTimeMs}ms</span>
            </div>

            <div className="flex items-center gap-3">
              {/* Log Type Filter */}
              <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800 text-xs">
                {['all', 'authentication', 'sysmon', 'firewall', 'dns'].map((t) => (
                  <button
                    key={t}
                    onClick={() => setLogTypeFilter(t)}
                    className={`px-2.5 py-1 rounded capitalize text-[11px] font-mono font-semibold ${
                      logTypeFilter === t ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              {/* Search filter input */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search events..."
                  className="bg-slate-900 border border-slate-800 rounded-lg py-1.5 pl-8 pr-3 text-xs text-slate-200 font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* Data Table */}
          <div className="overflow-x-auto border border-slate-800 rounded-xl bg-[#080b12]">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-slate-900/90 text-slate-400 border-b border-slate-800 uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="p-3">Timestamp</th>
                  <th className="p-3">Log Type</th>
                  <th className="p-3">Event Code</th>
                  <th className="p-3">User / Identity</th>
                  <th className="p-3">Host / Source IP</th>
                  <th className="p-3">Event Details Summary</th>
                  <th className="p-3 text-center">Triage Action</th>
                  <th className="p-3 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-slate-300">
                {filteredEvents.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-6 text-center text-slate-500">
                      No log events match current search filter parameters.
                    </td>
                  </tr>
                ) : (
                  filteredEvents.map((evt) => (
                    <tr
                      key={evt.id}
                      onClick={() => setSelectedEvent(evt)}
                      className={`hover:bg-slate-800/50 cursor-pointer transition-colors ${
                        evt.is_planted_story ? 'bg-amber-950/10' : ''
                      }`}
                    >
                      <td className="p-3 text-slate-400 whitespace-nowrap">{evt.timestamp.replace('T', ' ').slice(0, 19)}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-emerald-400 text-[10px] font-bold uppercase">
                          {evt.log_type}
                        </span>
                      </td>
                      <td className="p-3 text-emerald-300 font-bold">{evt.event_id}</td>
                      <td className="p-3 text-white font-semibold">{evt.user || 'N/A'}</td>
                      <td className="p-3 text-cyan-300">{evt.host || evt.src_ip || '10.0.0.1'}</td>
                      <td className="p-3 text-slate-300 truncate max-w-xs">{evt.details}</td>
                      <td className="p-3 text-center" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => setExplainModalEvent(evt)}
                          className="px-2.5 py-1 rounded-lg bg-cyan-950/80 hover:bg-cyan-900 text-cyan-300 border border-cyan-800 text-[11px] font-semibold transition-all flex items-center gap-1 mx-auto"
                        >
                          <Sparkles className="w-3 h-3 text-cyan-400" />
                          Explain Alert
                        </button>
                      </td>
                      <td className="p-3 text-right">
                        <ChevronRight className="w-4 h-4 text-slate-500 inline-block" />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

        </div>
      )}

      {/* Alert Triage Explanation Modal */}
      {explainModalEvent && (
        <AlertExplainModal
          event={explainModalEvent}
          onClose={() => setExplainModalEvent(null)}
        />
      )}

      {/* Log Detail Drawer Modal */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/70 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-lg h-full bg-[#0f172a] border-l border-slate-800 p-6 overflow-y-auto space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-emerald-400 font-bold uppercase">Event Inspection</span>
                <span className="text-xs text-slate-400">ID: {selectedEvent.id}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setExplainModalEvent(selectedEvent)}
                  className="px-2.5 py-1 rounded bg-cyan-950 hover:bg-cyan-900 text-cyan-300 border border-cyan-800 text-[11px] font-semibold flex items-center gap-1 transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                  Explain Alert
                </button>
                <button
                  onClick={() => setSelectedEvent(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="space-y-3 font-mono text-xs">
              <div className="bg-[#080b12] p-3 rounded-lg border border-slate-800 space-y-2">
                <div className="flex justify-between"><span className="text-slate-500">Timestamp:</span> <span className="text-emerald-300">{selectedEvent.timestamp}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Log Type:</span> <span className="text-white capitalize">{selectedEvent.log_type}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Event ID:</span> <span className="text-emerald-400 font-bold">{selectedEvent.event_id}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Event Name:</span> <span className="text-slate-200">{selectedEvent.event_name}</span></div>
                {selectedEvent.user && <div className="flex justify-between"><span className="text-slate-500">User Account:</span> <span className="text-cyan-300 font-bold">{selectedEvent.user}</span></div>}
                {selectedEvent.host && <div className="flex justify-between"><span className="text-slate-500">Computer Host:</span> <span className="text-white">{selectedEvent.host}</span></div>}
                {selectedEvent.src_ip && <div className="flex justify-between"><span className="text-slate-500">Source IP:</span> <span className="text-amber-300">{selectedEvent.src_ip}</span></div>}
                {selectedEvent.dest_ip && <div className="flex justify-between"><span className="text-slate-500">Destination IP:</span> <span className="text-amber-300">{selectedEvent.dest_ip}</span></div>}
                {selectedEvent.process_name && <div className="flex justify-between"><span className="text-slate-500">Process Name:</span> <span className="text-rose-300">{selectedEvent.process_name}</span></div>}
                {selectedEvent.command_line && (
                  <div className="pt-2 border-t border-slate-800">
                    <span className="text-slate-500 block mb-1">Process Command Line:</span>
                    <pre className="bg-slate-900 p-2 rounded text-emerald-300 text-[11px] whitespace-pre-wrap break-all">{selectedEvent.command_line}</pre>
                  </div>
                )}
              </div>

              <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800 space-y-1">
                <span className="text-slate-500 text-[10px] uppercase font-bold block">Raw Event Payload Summary</span>
                <p className="text-slate-300 font-sans text-xs leading-relaxed">{selectedEvent.details}</p>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
