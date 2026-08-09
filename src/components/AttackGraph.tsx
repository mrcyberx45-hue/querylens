import React, { useState, useMemo } from 'react';
import { SecurityEvent, GraphNode, GraphEdge } from '../types';
import { Network, User, Server, Globe, Terminal, ShieldAlert, Sparkles, Filter, Info, ChevronRight, Activity, ArrowUpRight } from 'lucide-react';

interface AttackGraphProps {
  events: SecurityEvent[];
  onExplainEvent?: (event: SecurityEvent) => void;
  className?: string;
}

export const AttackGraph: React.FC<AttackGraphProps> = ({ events, onExplainEvent, className = '' }) => {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<string>('all');

  // Extract Graph Nodes and Directed Edges from Events
  const { nodes, edges, entityEventMap } = useMemo(() => {
    const nodeMap = new Map<string, GraphNode>();
    const edgeList: GraphEdge[] = [];
    const eventMap = new Map<string, SecurityEvent[]>();

    events.forEach(ev => {
      // 1. IP Node
      if (ev.src_ip) {
        const ipKey = `ip-${ev.src_ip}`;
        if (!nodeMap.has(ipKey)) {
          nodeMap.set(ipKey, {
            id: ipKey,
            label: ev.src_ip,
            type: 'ip',
            subtext: ev.src_ip.startsWith('185.') || ev.src_ip.startsWith('45.') ? 'External Threat IP (TOR)' : 'Internal Network IP',
            riskScore: ev.src_ip.startsWith('185.') || ev.src_ip.startsWith('45.') ? 92 : 45,
            eventCount: 0
          });
        }
        const node = nodeMap.get(ipKey)!;
        node.eventCount += 1;

        if (!eventMap.has(ipKey)) eventMap.set(ipKey, []);
        eventMap.get(ipKey)!.push(ev);
      }

      // 2. User Node
      if (ev.user) {
        const userKey = `user-${ev.user}`;
        if (!nodeMap.has(userKey)) {
          nodeMap.set(userKey, {
            id: userKey,
            label: ev.user,
            type: 'user',
            subtext: ev.user.includes('admin') || ev.user.includes('svc') ? 'Privileged Account' : 'Standard Domain User',
            riskScore: ev.user.includes('admin') ? 85 : 50,
            eventCount: 0
          });
        }
        const node = nodeMap.get(userKey)!;
        node.eventCount += 1;

        if (!eventMap.has(userKey)) eventMap.set(userKey, []);
        eventMap.get(userKey)!.push(ev);
      }

      // 3. Host Node
      if (ev.host) {
        const hostKey = `host-${ev.host}`;
        if (!nodeMap.has(hostKey)) {
          nodeMap.set(hostKey, {
            id: hostKey,
            label: ev.host,
            type: 'host',
            subtext: ev.host.includes('DC') ? 'Active Directory DC' : 'Workstation Endpoint',
            riskScore: ev.host.includes('DC') ? 95 : 60,
            eventCount: 0
          });
        }
        const node = nodeMap.get(hostKey)!;
        node.eventCount += 1;

        if (!eventMap.has(hostKey)) eventMap.set(hostKey, []);
        eventMap.get(hostKey)!.push(ev);
      }

      // 4. Process Node
      if (ev.process_name) {
        const procKey = `proc-${ev.process_name}`;
        if (!nodeMap.has(procKey)) {
          nodeMap.set(procKey, {
            id: procKey,
            label: ev.process_name,
            type: 'process',
            subtext: ev.command_line || 'Process Execution',
            riskScore: ev.process_name.includes('powershell') || ev.process_name.includes('psexec') ? 88 : 40,
            eventCount: 0
          });
        }
        const node = nodeMap.get(procKey)!;
        node.eventCount += 1;

        if (!eventMap.has(procKey)) eventMap.set(procKey, []);
        eventMap.get(procKey)!.push(ev);
      }

      // 5. Domain Node
      if (ev.domain_query) {
        const domKey = `dom-${ev.domain_query}`;
        if (!nodeMap.has(domKey)) {
          nodeMap.set(domKey, {
            id: domKey,
            label: ev.domain_query,
            type: 'domain',
            subtext: 'DNS Query Target',
            riskScore: 82,
            eventCount: 0
          });
        }
        const node = nodeMap.get(domKey)!;
        node.eventCount += 1;

        if (!eventMap.has(domKey)) eventMap.set(domKey, []);
        eventMap.get(domKey)!.push(ev);
      }

      // Edges Connections
      if (ev.src_ip && ev.user) {
        edgeList.push({
          id: `edge-${ev.id}-1`,
          source: `ip-${ev.src_ip}`,
          target: `user-${ev.user}`,
          label: ev.action === 'failure' ? 'Failed Auth' : 'Authenticated As',
          severity: ev.severity
        });
      }

      if (ev.user && ev.host) {
        edgeList.push({
          id: `edge-${ev.id}-2`,
          source: `user-${ev.user}`,
          target: `host-${ev.host}`,
          label: 'Logged Into',
          severity: ev.severity
        });
      }

      if (ev.host && ev.process_name) {
        edgeList.push({
          id: `edge-${ev.id}-3`,
          source: `host-${ev.host}`,
          target: `proc-${ev.process_name}`,
          label: 'Spawned Process',
          severity: ev.severity
        });
      }

      if (ev.host && ev.domain_query) {
        edgeList.push({
          id: `edge-${ev.id}-4`,
          source: `host-${ev.host}`,
          target: `dom-${ev.domain_query}`,
          label: 'DNS Query',
          severity: ev.severity
        });
      }
    });

    // Deduplicate edges
    const uniqueEdgesMap = new Map<string, GraphEdge>();
    edgeList.forEach(e => {
      const key = `${e.source}->${e.target}`;
      if (!uniqueEdgesMap.has(key)) {
        uniqueEdgesMap.set(key, e);
      }
    });

    return {
      nodes: Array.from(nodeMap.values()),
      edges: Array.from(uniqueEdgesMap.values()),
      entityEventMap: eventMap
    };
  }, [events]);

  // Layout positions for nodes on SVG canvas (600x380)
  const positionedNodes = useMemo(() => {
    const width = 640;
    const height = 360;
    const centerX = width / 2;
    const centerY = height / 2;

    const filtered = filterType === 'all' ? nodes : nodes.filter(n => n.type === filterType);
    const count = filtered.length;

    if (count === 0) return [];

    return filtered.map((node, i) => {
      // Group by node type in concentric rings
      let radius = 130;
      if (node.type === 'ip') radius = 170;
      if (node.type === 'user') radius = 120;
      if (node.type === 'host') radius = 60;
      if (node.type === 'process') radius = 140;

      const angle = (i / count) * 2 * Math.PI - Math.PI / 2;
      const x = centerX + radius * Math.cos(angle);
      const y = centerY + radius * Math.sin(angle);

      return {
        ...node,
        x,
        y
      };
    });
  }, [nodes, filterType]);

  const selectedNode = positionedNodes.find(n => n.id === selectedNodeId) || positionedNodes[0] || null;
  const nodeEvents = selectedNode ? entityEventMap.get(selectedNode.id) || [] : [];

  if (nodes.length < 2) {
    return (
      <div className={`p-8 text-center bg-slate-900/60 border border-slate-800 rounded-xl space-y-3 ${className}`}>
        <Network className="w-8 h-8 text-slate-600 mx-auto" />
        <p className="text-slate-400 text-xs font-mono">
          Insufficient multi-entity correlation relationships in current log filter.
        </p>
        <p className="text-slate-500 text-[11px]">
          Try broadening search criteria (e.g., "Show failed logins and lateral movement") to synthesize entity correlation graphs.
        </p>
      </div>
    );
  }

  const getNodeColor = (type: GraphNode['type']) => {
    switch (type) {
      case 'user': return { stroke: '#a855f7', fill: '#581c87', text: 'text-purple-400', bg: 'bg-purple-950/80 border-purple-800' };
      case 'host': return { stroke: '#06b6d4', fill: '#164e63', text: 'text-cyan-400', bg: 'bg-cyan-950/80 border-cyan-800' };
      case 'ip': return { stroke: '#f59e0b', fill: '#78350f', text: 'text-amber-400', bg: 'bg-amber-950/80 border-amber-800' };
      case 'process': return { stroke: '#10b981', fill: '#064e3b', text: 'text-emerald-400', bg: 'bg-emerald-950/80 border-emerald-800' };
      case 'domain': return { stroke: '#ef4444', fill: '#7f1d1d', text: 'text-red-400', bg: 'bg-red-950/80 border-red-800' };
    }
  };

  const getNodeIcon = (type: GraphNode['type']) => {
    switch (type) {
      case 'user': return <User className="w-3.5 h-3.5 text-purple-300" />;
      case 'host': return <Server className="w-3.5 h-3.5 text-cyan-300" />;
      case 'ip': return <Globe className="w-3.5 h-3.5 text-amber-300" />;
      case 'process': return <Terminal className="w-3.5 h-3.5 text-emerald-300" />;
      case 'domain': return <ShieldAlert className="w-3.5 h-3.5 text-red-300" />;
    }
  };

  return (
    <div className={`bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl ${className}`}>
      {/* Header */}
      <div className="p-4 bg-slate-950/70 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Network className="w-5 h-5 text-purple-400" />
          <div>
            <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              SOC Entity Attack & Correlation Graph
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-purple-950 text-purple-300 border border-purple-800">
                {positionedNodes.length} Entities • {edges.length} Pivot Links
              </span>
            </h3>
            <p className="text-[11px] text-slate-400 font-mono">
              CrowdStrike / Elastic visual entity correlation model
            </p>
          </div>
        </div>

        {/* Entity Type Filters */}
        <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800 text-[11px] font-mono">
          {['all', 'user', 'host', 'ip', 'process'].map(type => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={`px-2.5 py-1 rounded transition-colors capitalize ${
                filterType === type ? 'bg-purple-600 text-white font-semibold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3">
        {/* SVG Interactive Canvas */}
        <div className="lg:col-span-2 relative bg-slate-950/90 p-4 border-b lg:border-b-0 lg:border-r border-slate-800 min-h-[360px] flex items-center justify-center overflow-hidden">
          {/* Subtle Grid Background Pattern */}
          <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] opacity-40 pointer-events-none" />

          <svg className="w-full h-[360px] max-w-[640px]" viewBox="0 0 640 360">
            <defs>
              <marker
                id="arrowhead"
                markerWidth="10"
                markerHeight="7"
                refX="22"
                refY="3.5"
                orient="auto"
              >
                <polygon points="0 0, 10 3.5, 0 7" fill="#64748b" />
              </marker>
              <marker
                id="arrowhead-active"
                markerWidth="10"
                markerHeight="7"
                refX="22"
                refY="3.5"
                orient="auto"
              >
                <polygon points="0 0, 10 3.5, 0 7" fill="#c084fc" />
              </marker>
            </defs>

            {/* Draw Directed Edges */}
            {edges.map(edge => {
              const srcNode = positionedNodes.find(n => n.id === edge.source);
              const tgtNode = positionedNodes.find(n => n.id === edge.target);

              if (!srcNode || !tgtNode) return null;

              const isConnected = selectedNode && (selectedNode.id === srcNode.id || selectedNode.id === tgtNode.id);

              return (
                <g key={edge.id}>
                  <line
                    x1={srcNode.x}
                    y1={srcNode.y}
                    x2={tgtNode.x}
                    y2={tgtNode.y}
                    stroke={isConnected ? '#c084fc' : '#334155'}
                    strokeWidth={isConnected ? 2.5 : 1.5}
                    strokeDasharray={edge.label.includes('Auth') ? '4 2' : 'none'}
                    markerEnd={isConnected ? 'url(#arrowhead-active)' : 'url(#arrowhead)'}
                    className="transition-all duration-300"
                  />
                  {/* Edge Label */}
                  <text
                    x={(srcNode.x + tgtNode.x) / 2}
                    y={(srcNode.y + tgtNode.y) / 2 - 6}
                    fill={isConnected ? '#e9d5ff' : '#64748b'}
                    fontSize="9"
                    fontFamily="monospace"
                    textAnchor="middle"
                    className="select-none font-semibold"
                  >
                    {edge.label}
                  </text>
                </g>
              );
            })}

            {/* Draw Nodes */}
            {positionedNodes.map(node => {
              const colors = getNodeColor(node.type);
              const isSelected = selectedNode?.id === node.id;

              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  onClick={() => setSelectedNodeId(node.id)}
                  className="cursor-pointer group"
                >
                  {/* Outer Glowing Ring for Selected */}
                  {isSelected && (
                    <circle
                      r="22"
                      fill="none"
                      stroke={colors.stroke}
                      strokeWidth="2"
                      className="animate-ping opacity-75"
                    />
                  )}

                  {/* Main Node Circle */}
                  <circle
                    r="18"
                    fill={colors.fill}
                    stroke={isSelected ? '#ffffff' : colors.stroke}
                    strokeWidth={isSelected ? 3 : 2}
                    className="transition-all duration-200 group-hover:scale-110"
                  />

                  {/* Node Label Text */}
                  <text
                    y="32"
                    fill={isSelected ? '#ffffff' : '#cbd5e1'}
                    fontSize="11"
                    fontFamily="monospace"
                    fontWeight={isSelected ? 'bold' : 'normal'}
                    textAnchor="middle"
                    className="select-none"
                  >
                    {node.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Right Entity Detail Inspector Panel */}
        <div className="p-4 bg-slate-900 flex flex-col justify-between space-y-4">
          {selectedNode ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div className="flex items-center gap-2">
                  <span className={`p-2 rounded-lg border ${getNodeColor(selectedNode.type).bg}`}>
                    {getNodeIcon(selectedNode.type)}
                  </span>
                  <div>
                    <h4 className="font-semibold text-slate-100 text-sm font-mono truncate max-w-[180px]">
                      {selectedNode.label}
                    </h4>
                    <span className="text-[10px] text-slate-400 uppercase font-mono block">
                      Type: {selectedNode.type}
                    </span>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-red-950 text-red-400 border border-red-800">
                  Risk Score: {selectedNode.riskScore}
                </span>
              </div>

              <p className="text-xs text-slate-300 font-mono bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                {selectedNode.subtext}
              </p>

              {/* Related Security Events for Selected Entity */}
              <div className="space-y-2">
                <h5 className="text-[11px] font-semibold text-slate-400 uppercase font-mono flex items-center justify-between">
                  <span>Correlated Events ({nodeEvents.length})</span>
                  <Activity className="w-3.5 h-3.5 text-cyan-400" />
                </h5>

                <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
                  {nodeEvents.map(ev => (
                    <div
                      key={ev.id}
                      className="p-2 rounded bg-slate-950 border border-slate-800 hover:border-slate-700 transition-colors flex items-center justify-between text-xs font-mono"
                    >
                      <div className="truncate mr-2">
                        <span className="font-semibold text-slate-200 block truncate">
                          Event {ev.event_id}: {ev.event_name}
                        </span>
                        <span className="text-[10px] text-slate-400 block">{ev.timestamp.split('T')[1]?.slice(0, 8)}</span>
                      </div>
                      {onExplainEvent && (
                        <button
                          onClick={() => onExplainEvent(ev)}
                          className="px-2 py-1 rounded bg-cyan-950 hover:bg-cyan-900 border border-cyan-800 text-cyan-300 text-[10px] font-semibold shrink-0 transition-colors flex items-center gap-1"
                        >
                          Triage <ArrowUpRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-slate-500 text-xs font-mono">
              Click any node in graph to inspect entity telemetry.
            </div>
          )}

          <div className="pt-3 border-t border-slate-800 text-[10px] font-mono text-slate-500 flex items-center justify-between">
            <span>Graph Layout: Concentric Entity Rings</span>
            <span className="text-purple-400">CrowdStrike Charlotte Model</span>
          </div>
        </div>
      </div>
    </div>
  );
};
