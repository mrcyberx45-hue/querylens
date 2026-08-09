export type SiemDialect = 'spl' | 'kql' | 'eql';

export type AnalystRole = 'junior' | 'senior' | 'lead';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: AnalystRole;
  defaultDialect: SiemDialect;
  avatarUrl?: string;
  siemOrg?: string;
}

export interface ValidationCheck {
  check_name: string;
  status: 'pass' | 'fail' | 'warning';
  reason: string;
}

export interface MitreMapping {
  id: string;
  name: string;
  tactic: string;
  description: string;
  url: string;
}

export interface ExtractedFilterConfig {
  log_types?: string[];
  event_ids?: number[];
  user_search?: string;
  ip_search?: string;
  process_search?: string;
  command_search?: string;
  time_window_hours?: number;
  action?: string;
  min_failures?: number;
}

export interface GroundingSources {
  log_sources: string[];
  derived_rule?: string;
  token_usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
    api_calls: number;
  };
  latency_ms?: number;
}

export interface AlertExplanation {
  event_id: string;
  event_name: string;
  why_it_fired: string;
  threat_analysis: string;
  severity_assessment: 'Low' | 'Medium' | 'High' | 'Critical';
  recommended_playbook_steps: string[];
  grounding_references: string[];
}

export interface GraphNode {
  id: string;
  label: string;
  type: 'user' | 'host' | 'ip' | 'process' | 'domain';
  subtext?: string;
  riskScore: number;
  eventCount: number;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  label: string;
  severity?: string;
}

export interface TranslationResult {
  parsed_intent: string;
  mitre_technique: MitreMapping;
  generated_query: string;
  alt_dialects: {
    spl: string;
    kql: string;
    eql: string;
  };
  validation: ValidationCheck[];
  reasoning: string;
  clarification_needed: boolean;
  clarification_options?: string[];
  confidence_score: number;
  extracted_filters: ExtractedFilterConfig;
  sources?: GroundingSources;
  query_id?: string;
}

export interface SecurityEvent {
  id: string;
  timestamp: string;
  log_type: 'authentication' | 'sysmon' | 'firewall' | 'dns' | 'cloud_audit';
  event_id: number;
  event_name: string;
  src_ip?: string;
  dest_ip?: string;
  src_port?: number;
  dest_port?: number;
  user?: string;
  host?: string;
  process_name?: string;
  command_line?: string;
  parent_process?: string;
  domain_query?: string;
  action?: 'allow' | 'deny' | 'success' | 'failure';
  severity: 'low' | 'medium' | 'high' | 'critical';
  details: string;
  is_planted_story?: boolean;
  story_id?: string;
}

export interface QueryExecutionResult {
  matchedEvents: SecurityEvent[];
  totalMatches: number;
  narrativeSummary: string;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  suggestedFollowups: string[];
  executionTimeMs: number;
}

export interface InvestigationItem {
  id: string;
  question: string;
  timestamp: string;
  userId: string;
  userName: string;
  userRole: AnalystRole;
  dialect: SiemDialect;
  result: TranslationResult;
  matchedEventsCount: number;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  starred: boolean;
  assignedTo?: string;
  status: 'Open' | 'Needs Review' | 'Resolved';
  notes?: string;
  overrideReason?: string;
  threadHistory?: { question: string; query: string; timestamp: string }[];
}
