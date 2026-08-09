import React, { useState, useEffect } from 'react';
import { InvestigationItem } from '../types';
import { 
  History, Star, Search, Filter, FolderOpen, UserPlus, 
  CheckCircle2, Clock, ShieldAlert, Tag, ExternalLink, RefreshCw
} from 'lucide-react';

interface Props {
  onReopenInvestigation: (item: InvestigationItem) => void;
}

export const HistoryView: React.FC<Props> = ({ onReopenInvestigation }) => {
  const [investigations, setInvestigations] = useState<InvestigationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [severityFilter, setSeverityFilter] = useState<string>('all');

  const fetchHistory = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/investigations');
      if (res.ok) {
        const data = await res.json();
        setInvestigations(data);
      }
    } catch (err) {
      console.error('Failed to load investigations history:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleToggleStar = async (id: string, currentStarred: boolean) => {
    try {
      const res = await fetch(`/api/investigations/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ starred: !currentStarred })
      });
      if (res.ok) {
        setInvestigations(prev => prev.map(item => item.id === id ? { ...item, starred: !currentStarred } : item));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateStatus = async (id: string, status: 'Open' | 'Needs Review' | 'Resolved') => {
    try {
      const res = await fetch(`/api/investigations/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        setInvestigations(prev => prev.map(item => item.id === id ? { ...item, status } : item));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const filteredItems = investigations.filter(item => {
    const matchesSearch = 
      item.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.result.parsed_intent.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.result.generated_query.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.result.mitre_technique.name.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
    const matchesSeverity = severityFilter === 'all' || item.severity === severityFilter;

    return matchesSearch && matchesStatus && matchesSeverity;
  });

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12 animate-in fade-in duration-200">
      
      {/* Header Banner */}
      <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-6 shadow-2xl flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <History className="w-5 h-5 text-emerald-400" />
            SOC Case Timeline & Audit History
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Persistent log of all natural language investigations, generated queries, and analyst handoff notes.
          </p>
        </div>

        <button
          onClick={fetchHistory}
          className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono rounded-lg transition-all border border-slate-700 flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh Cases
        </button>
      </div>

      {/* Filter Controls */}
      <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search timeline by question, MITRE technique, or query string..."
            className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 pl-9 pr-3 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 font-mono"
          />
        </div>

        <div className="flex items-center gap-3">
          {/* Status Filter */}
          <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800 text-xs">
            <span className="text-[10px] font-mono text-slate-500 px-1">Status:</span>
            {['all', 'Open', 'Needs Review', 'Resolved'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold capitalize ${
                  statusFilter === st ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {/* Severity Filter */}
          <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800 text-xs">
            <span className="text-[10px] font-mono text-slate-500 px-1">Severity:</span>
            {['all', 'Critical', 'High', 'Medium', 'Low'].map((sv) => (
              <button
                key={sv}
                onClick={() => setSeverityFilter(sv)}
                className={`px-2 py-1 rounded text-[11px] font-semibold capitalize ${
                  severityFilter === sv ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {sv}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Investigation Timeline Feed */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="p-12 text-center text-slate-500 font-mono text-xs">
            Loading investigation history from storage...
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="p-12 text-center bg-[#0f172a] border border-slate-800 rounded-2xl text-slate-400 text-xs">
            No saved investigation cases match current filters.
          </div>
        ) : (
          filteredItems.map((item) => (
            <div
              key={item.id}
              className="bg-[#0f172a] border border-slate-800 rounded-2xl p-5 shadow-xl hover:border-slate-700 transition-all space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => handleToggleStar(item.id, item.starred)}
                    className={`p-1.5 rounded-lg border transition-all ${
                      item.starred
                        ? 'border-amber-500/50 bg-amber-500/20 text-amber-400'
                        : 'border-slate-800 bg-slate-900 text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    <Star className={`w-4 h-4 ${item.starred ? 'fill-current' : ''}`} />
                  </button>

                  <div>
                    <h3 className="font-bold text-white text-sm tracking-tight">{item.question}</h3>
                    <div className="flex items-center gap-3 text-[11px] text-slate-400 font-mono mt-0.5">
                      <span>Analyst: {item.userName} ({item.userRole})</span>
                      <span>•</span>
                      <span>{new Date(item.timestamp).toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold uppercase font-mono border ${
                    item.severity === 'Critical' ? 'bg-rose-950 text-rose-400 border-rose-500/40' :
                    item.severity === 'High' ? 'bg-amber-950 text-amber-400 border-amber-500/40' :
                    item.severity === 'Medium' ? 'bg-cyan-950 text-cyan-300 border-cyan-500/40' :
                    'bg-slate-900 text-slate-400 border-slate-700'
                  }`}>
                    {item.severity}
                  </span>

                  {/* Status Dropdown */}
                  <select
                    value={item.status}
                    onChange={(e) => handleUpdateStatus(item.id, e.target.value as any)}
                    className="bg-slate-900 border border-slate-800 text-[11px] text-slate-200 font-mono rounded px-2 py-1 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Open">Status: Open</option>
                    <option value="Needs Review">Status: Needs Review</option>
                    <option value="Resolved">Status: Resolved</option>
                  </select>

                  <button
                    onClick={() => onReopenInvestigation(item)}
                    className="px-3 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 rounded-lg text-xs font-mono font-bold flex items-center gap-1 transition-all"
                  >
                    Reopen <FolderOpen className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Generated Query Snippet */}
              <div className="bg-[#080b12] p-3 rounded-xl border border-slate-800 font-mono text-xs text-emerald-300">
                <span className="text-[10px] text-slate-500 block uppercase font-bold mb-1">Generated Query ({item.dialect.toUpperCase()})</span>
                <p className="truncate">{item.result.generated_query}</p>
              </div>

              {/* Badges & Notes */}
              <div className="flex flex-wrap items-center justify-between text-xs text-slate-400 pt-1">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono text-amber-300 bg-amber-950/60 border border-amber-500/30 px-2 py-0.5 rounded">
                    <Tag className="w-3 h-3 text-amber-400" /> {item.result.mitre_technique.id} - {item.result.mitre_technique.name}
                  </span>
                  <span className="text-slate-400 text-[11px]">
                    Matched Events: <strong className="text-white font-mono">{item.matchedEventsCount}</strong>
                  </span>
                </div>

                {item.notes && (
                  <span className="text-[11px] text-slate-300 italic">
                    Note: "{item.notes}"
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>

    </div>
  );
};
