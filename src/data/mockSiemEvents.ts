import { SecurityEvent, ExtractedFilterConfig, QueryExecutionResult } from '../types';

// Helper to format ISO timestamps relative to present
function getTimestampMinutesAgo(minutesAgo: number): string {
  const d = new Date();
  d.setMinutes(d.getMinutes() - minutesAgo);
  return d.toISOString();
}

// Generate the planted investigation stories
const plantedStories: SecurityEvent[] = [
  // Story 1: Brute force attack on admin account admin_svc from external IP 185.220.101.5
  {
    id: 'evt-bf-01',
    timestamp: getTimestampMinutesAgo(115),
    log_type: 'authentication',
    event_id: 4625,
    event_name: 'An account failed to log on',
    src_ip: '185.220.101.5',
    src_port: 49152,
    dest_ip: '10.0.0.1',
    user: 'admin_svc',
    host: 'CORP-DC01',
    action: 'failure',
    severity: 'medium',
    details: 'Logon Type 3 (Network). SubStatus 0xc000006a (User_Password_Mismatch).',
    is_planted_story: true,
    story_id: 'brute_force'
  },
  {
    id: 'evt-bf-02',
    timestamp: getTimestampMinutesAgo(110),
    log_type: 'authentication',
    event_id: 4625,
    event_name: 'An account failed to log on',
    src_ip: '185.220.101.5',
    src_port: 49154,
    dest_ip: '10.0.0.1',
    user: 'admin_svc',
    host: 'CORP-DC01',
    action: 'failure',
    severity: 'medium',
    details: 'Logon Type 3 (Network). SubStatus 0xc000006a (User_Password_Mismatch).',
    is_planted_story: true,
    story_id: 'brute_force'
  },
  {
    id: 'evt-bf-03',
    timestamp: getTimestampMinutesAgo(105),
    log_type: 'authentication',
    event_id: 4625,
    event_name: 'An account failed to log on',
    src_ip: '185.220.101.5',
    src_port: 49156,
    dest_ip: '10.0.0.1',
    user: 'admin_svc',
    host: 'CORP-DC01',
    action: 'failure',
    severity: 'medium',
    details: 'Logon Type 3 (Network). SubStatus 0xc000006a (User_Password_Mismatch).',
    is_planted_story: true,
    story_id: 'brute_force'
  },
  {
    id: 'evt-bf-04',
    timestamp: getTimestampMinutesAgo(100),
    log_type: 'authentication',
    event_id: 4625,
    event_name: 'An account failed to log on',
    src_ip: '185.220.101.5',
    src_port: 49158,
    dest_ip: '10.0.0.1',
    user: 'admin_svc',
    host: 'CORP-DC01',
    action: 'failure',
    severity: 'medium',
    details: 'Logon Type 3 (Network). SubStatus 0xc000006a (User_Password_Mismatch).',
    is_planted_story: true,
    story_id: 'brute_force'
  },
  {
    id: 'evt-bf-05',
    timestamp: getTimestampMinutesAgo(95),
    log_type: 'authentication',
    event_id: 4625,
    event_name: 'An account failed to log on',
    src_ip: '185.220.101.5',
    src_port: 49160,
    dest_ip: '10.0.0.1',
    user: 'admin_svc',
    host: 'CORP-DC01',
    action: 'failure',
    severity: 'medium',
    details: 'Logon Type 3 (Network). SubStatus 0xc000006a (User_Password_Mismatch).',
    is_planted_story: true,
    story_id: 'brute_force'
  },
  {
    id: 'evt-bf-06',
    timestamp: getTimestampMinutesAgo(90),
    log_type: 'authentication',
    event_id: 4624,
    event_name: 'An account was successfully logged on',
    src_ip: '185.220.101.5',
    src_port: 49162,
    dest_ip: '10.0.0.1',
    user: 'admin_svc',
    host: 'CORP-DC01',
    action: 'success',
    severity: 'critical',
    details: 'Logon Type 3 (Network). Successful authentication following repeated failures from non-corporate IP.',
    is_planted_story: true,
    story_id: 'brute_force'
  },

  // Story 2: Encoded PowerShell process creation & malicious outbound payload download
  {
    id: 'evt-ps-01',
    timestamp: getTimestampMinutesAgo(80),
    log_type: 'sysmon',
    event_id: 1,
    event_name: 'Process Creation',
    host: 'FINANCE-PC-04',
    user: 'd.smith',
    process_name: 'powershell.exe',
    parent_process: 'cmd.exe',
    command_line: 'powershell.exe -NoP -NonI -W Hidden -Enc SUV4IChOZXctT2JqZWN0IE5ldC5XZWJDbGllbnQpLkRvd25sb2FkU3RyaW5nKCdodHRwOi8vMTk0LjI2LjI5LjExMC9zdGFnZTIucHMxJyk=',
    severity: 'critical',
    details: 'Obfuscated Base64 PowerShell execution spawned by cmd.exe downloading secondary payload stage2.ps1.',
    is_planted_story: true,
    story_id: 'encoded_powershell'
  },
  {
    id: 'evt-ps-02',
    timestamp: getTimestampMinutesAgo(78),
    log_type: 'firewall',
    event_id: 3,
    event_name: 'Outbound Connection',
    src_ip: '10.0.4.15',
    src_port: 52104,
    dest_ip: '194.26.29.110',
    dest_port: 80,
    host: 'FINANCE-PC-04',
    user: 'd.smith',
    action: 'allow',
    severity: 'high',
    details: 'HTTP outbound GET request to known malicious IP 194.26.29.110 carrying encrypted payload.',
    is_planted_story: true,
    story_id: 'encoded_powershell'
  },

  // Story 3: Kerberoasting Ticket Request (Event 4769 RC4 Encryption 0x17)
  {
    id: 'evt-kb-01',
    timestamp: getTimestampMinutesAgo(150),
    log_type: 'authentication',
    event_id: 4769,
    event_name: 'A Kerberos service ticket was requested',
    src_ip: '10.0.2.88',
    user: 'b.miller',
    host: 'CORP-DC01',
    action: 'success',
    severity: 'high',
    details: 'Service Name: MSSQLSvc/db01.corp.local. Ticket Encryption Type: 0x17 (RC4_HMAC). High risk Kerberoasting pattern.',
    is_planted_story: true,
    story_id: 'kerberoasting'
  },

  // Story 4: Lateral Movement via RDP to Domain Controller after hours
  {
    id: 'evt-rdp-01',
    timestamp: getTimestampMinutesAgo(210),
    log_type: 'authentication',
    event_id: 4624,
    event_name: 'An account was successfully logged on via RDP',
    src_ip: '10.0.4.15',
    src_port: 53210,
    dest_ip: '10.0.0.1',
    dest_port: 3389,
    user: 'Administrator',
    host: 'CORP-DC01',
    action: 'success',
    severity: 'high',
    details: 'Logon Type 10 (RemoteInteractive/RDP). Logon initiated from FINANCE-PC-04 outside regular maintenance windows.',
    is_planted_story: true,
    story_id: 'rdp_lateral'
  },

  // Story 5: DNS Beaconing & Data Exfiltration
  {
    id: 'evt-dns-01',
    timestamp: getTimestampMinutesAgo(45),
    log_type: 'dns',
    event_id: 1001,
    event_name: 'DNS Query',
    src_ip: '10.0.4.15',
    host: 'FINANCE-PC-04',
    domain_query: 'a01f92c10b8.exfil.b92x-c2.xyz',
    severity: 'high',
    details: 'TXT record lookup carrying 128 bytes base64 payload to high-entropy subdomain.',
    is_planted_story: true,
    story_id: 'dns_exfil'
  },
  {
    id: 'evt-dns-02',
    timestamp: getTimestampMinutesAgo(40),
    log_type: 'dns',
    event_id: 1001,
    event_name: 'DNS Query',
    src_ip: '10.0.4.15',
    host: 'FINANCE-PC-04',
    domain_query: 'b02e88a31c9.exfil.b92x-c2.xyz',
    severity: 'high',
    details: 'TXT record lookup carrying 128 bytes base64 payload to high-entropy subdomain.',
    is_planted_story: true,
    story_id: 'dns_exfil'
  }
];

// Helper to generate generic noise logs
function generateSyntheticNoiseLogs(count: number): SecurityEvent[] {
  const users = ['j.doe', 'm.johnson', 'a.williams', 's.brown', 'c.davis', 'hr_app', 'deploy_bot', 'r.taylor', 'k.wilson', 'e.martinez'];
  const hosts = ['WORKSTATION-01', 'WORKSTATION-02', 'DEV-LAPTOP-09', 'SALES-PC-12', 'HR-DESK-03', 'APP-SERVER-01', 'WEB-FE-02', 'CORP-DC01'];
  const internalIps = ['10.0.1.12', '10.0.1.45', '10.0.2.19', '10.0.2.88', '10.0.3.104', '10.0.3.210', '10.0.4.15', '10.0.4.88'];
  const externalIps = ['52.14.92.11', '13.107.21.200', '142.250.190.46', '20.190.160.2', '151.101.1.140'];
  const processes = [
    { name: 'chrome.exe', cmd: '"C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" --type=renderer' },
    { name: 'outlook.exe', cmd: '"C:\\Program Files\\Microsoft Office\\Office16\\OUTLOOK.EXE"' },
    { name: 'svchost.exe', cmd: 'C:\\Windows\\system32\\svchost.exe -k netsvcs -p -s Winmgmt' },
    { name: 'Explorer.EXE', cmd: 'C:\\Windows\\Explorer.EXE' },
    { name: 'git.exe', cmd: 'C:\\Program Files\\Git\\cmd\\git.exe status' },
    { name: 'node.exe', cmd: 'node server.js' },
    { name: 'teams.exe', cmd: 'C:\\Users\\m.johnson\\AppData\\Local\\Microsoft\\Teams\\current\\Teams.exe' }
  ];

  const events: SecurityEvent[] = [];

  for (let i = 0; i < count; i++) {
    const minutesAgo = Math.floor(Math.random() * 1440); // Within last 24 hours
    const randType = Math.random();
    const user = users[Math.floor(Math.random() * users.length)];
    const host = hosts[Math.floor(Math.random() * hosts.length)];
    const srcIp = internalIps[Math.floor(Math.random() * internalIps.length)];

    if (randType < 0.4) {
      // Auth success
      events.push({
        id: `gen-auth-${i}`,
        timestamp: getTimestampMinutesAgo(minutesAgo),
        log_type: 'authentication',
        event_id: 4624,
        event_name: 'An account was successfully logged on',
        src_ip: srcIp,
        dest_ip: '10.0.0.1',
        user,
        host,
        action: 'success',
        severity: 'low',
        details: 'Logon Type 2 (Interactive) or Type 3 (Network). Standard Kerberos/NTLM authentication.'
      });
    } else if (randType < 0.65) {
      // Process creation
      const proc = processes[Math.floor(Math.random() * processes.length)];
      events.push({
        id: `gen-sysmon-${i}`,
        timestamp: getTimestampMinutesAgo(minutesAgo),
        log_type: 'sysmon',
        event_id: 1,
        event_name: 'Process Creation',
        host,
        user,
        process_name: proc.name,
        parent_process: 'explorer.exe',
        command_line: proc.cmd,
        severity: 'low',
        details: 'Signed binary launched under expected parent process hierarchy.'
      });
    } else if (randType < 0.85) {
      // Firewall connection
      const extIp = externalIps[Math.floor(Math.random() * externalIps.length)];
      events.push({
        id: `gen-fw-${i}`,
        timestamp: getTimestampMinutesAgo(minutesAgo),
        log_type: 'firewall',
        event_id: 3,
        event_name: 'Network Connection',
        src_ip: srcIp,
        dest_ip: extIp,
        src_port: 50000 + Math.floor(Math.random() * 10000),
        dest_port: Math.random() > 0.3 ? 443 : 80,
        host,
        user,
        action: 'allow',
        severity: 'low',
        details: 'HTTPS/HTTP outbound connection to verified cloud infrastructure.'
      });
    } else if (randType < 0.95) {
      // DNS Query
      const domains = ['microsoft.com', 'google.com', 'github.com', 'slack.com', 'azure.net', 'cloudflare.com'];
      const domain = domains[Math.floor(Math.random() * domains.length)];
      events.push({
        id: `gen-dns-${i}`,
        timestamp: getTimestampMinutesAgo(minutesAgo),
        log_type: 'dns',
        event_id: 1001,
        event_name: 'DNS Query',
        src_ip: srcIp,
        host,
        domain_query: `api.${domain}`,
        severity: 'low',
        details: 'Standard A-record lookup resolved via corporate DNS recursive resolver.'
      });
    } else {
      // Cloud audit event
      const extIp = externalIps[Math.floor(Math.random() * externalIps.length)];
      events.push({
        id: `gen-cloud-${i}`,
        timestamp: getTimestampMinutesAgo(minutesAgo),
        log_type: 'cloud_audit',
        event_id: 200,
        event_name: 'ConsoleLogin',
        src_ip: extIp,
        user: `${user}@company.org`,
        action: 'success',
        severity: 'low',
        details: 'AWS CloudTrail Console Login with MFA satisfied.'
      });
    }
  }

  return events;
}

// Full Dataset exported
export const mockSiemDataset: SecurityEvent[] = [
  ...plantedStories,
  ...generateSyntheticNoiseLogs(550)
].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

/**
 * Filter engine: Takes user natural language input or extracted parameters
 * and matches events in the mock SIEM dataset.
 */
export function executeSiemQuery(
  question: string,
  extractedFilters?: ExtractedFilterConfig
): QueryExecutionResult {
  const qLower = question.toLowerCase();

  let filtered = [...mockSiemDataset];

  // Match based on structured filter extracted by LLM if available
  if (extractedFilters) {
    if (extractedFilters.log_types && extractedFilters.log_types.length > 0) {
      filtered = filtered.filter(e => extractedFilters.log_types!.includes(e.log_type));
    }

    if (extractedFilters.event_ids && extractedFilters.event_ids.length > 0) {
      filtered = filtered.filter(e => extractedFilters.event_ids!.includes(e.event_id));
    }

    if (extractedFilters.user_search) {
      const uSearch = extractedFilters.user_search.toLowerCase();
      filtered = filtered.filter(e => e.user && e.user.toLowerCase().includes(uSearch));
    }

    if (extractedFilters.ip_search) {
      const ipSearch = extractedFilters.ip_search.toLowerCase();
      filtered = filtered.filter(e => 
        (e.src_ip && e.src_ip.toLowerCase().includes(ipSearch)) ||
        (e.dest_ip && e.dest_ip.toLowerCase().includes(ipSearch))
      );
    }

    if (extractedFilters.process_search) {
      const pSearch = extractedFilters.process_search.toLowerCase();
      filtered = filtered.filter(e => e.process_name && e.process_name.toLowerCase().includes(pSearch));
    }

    if (extractedFilters.command_search) {
      const cSearch = extractedFilters.command_search.toLowerCase();
      filtered = filtered.filter(e => e.command_line && e.command_line.toLowerCase().includes(cSearch));
    }

    if (extractedFilters.action) {
      const aSearch = extractedFilters.action.toLowerCase();
      filtered = filtered.filter(e => e.action && e.action.toLowerCase() === aSearch);
    }
  }

  // Fallback / reinforcement intent matching if filters are too broad or empty
  if (filtered.length === mockSiemDataset.length || filtered.length === 0) {
    if (qLower.includes('failed') || qLower.includes('brute') || qLower.includes('4625') || qLower.includes('password')) {
      filtered = mockSiemDataset.filter(e => e.story_id === 'brute_force' || e.event_id === 4625);
    } else if (qLower.includes('powershell') || qLower.includes('encoded') || qLower.includes('-enc') || qLower.includes('base64')) {
      filtered = mockSiemDataset.filter(e => e.story_id === 'encoded_powershell' || (e.process_name && e.process_name.includes('powershell')));
    } else if (qLower.includes('kerberos') || qLower.includes('kerberoast') || qLower.includes('4769') || qLower.includes('0x17')) {
      filtered = mockSiemDataset.filter(e => e.story_id === 'kerberoasting' || e.event_id === 4769);
    } else if (qLower.includes('rdp') || qLower.includes('lateral') || qLower.includes('3389') || qLower.includes('remote')) {
      filtered = mockSiemDataset.filter(e => e.story_id === 'rdp_lateral' || e.dest_port === 3389);
    } else if (qLower.includes('dns') || qLower.includes('exfil') || qLower.includes('c2') || qLower.includes('beacon')) {
      filtered = mockSiemDataset.filter(e => e.story_id === 'dns_exfil' || e.log_type === 'dns');
    }
  }

  // Ensure if we have matched events, we limit to top 50 for table display
  const matchedEvents = filtered.slice(0, 50);
  const totalMatches = filtered.length;

  // Determine severity and construct narrative summary
  let severity: 'Low' | 'Medium' | 'High' | 'Critical' = 'Low';
  let narrativeSummary = `Retrieved ${totalMatches} matching security events. No immediate high-risk anomalies detected in queried timeframe.`;
  let suggestedFollowups = [
    'Show me failed logins on Domain Controller in the last 24h',
    'Find all powershell executions containing encoded commands'
  ];

  const hasPlanted = matchedEvents.some(e => e.is_planted_story);

  if (hasPlanted) {
    const storyId = matchedEvents.find(e => e.story_id)?.story_id;
    if (storyId === 'brute_force') {
      severity = 'Critical';
      narrativeSummary = `ALERT: Identified 5 consecutive Event 4625 (Failed Logon) attempts for account 'admin_svc' from external IP 185.220.101.5, immediately followed by an Event 4624 (Logon Success). Strongly indicates successful credential brute-forcing / password spraying.`;
      suggestedFollowups = [
        'What processes were spawned by admin_svc after logon at CORP-DC01?',
        'List all network connections originating from IP 185.220.101.5'
      ];
    } else if (storyId === 'encoded_powershell') {
      severity = 'Critical';
      narrativeSummary = `ALERT: Detected obfuscated Base64 PowerShell execution on workstation FINANCE-PC-04 under user d.smith. Process downloaded secondary stage payload from non-reputable external IP 194.26.29.110.`;
      suggestedFollowups = [
        'What HTTP connections were made by FINANCE-PC-04 around that timestamp?',
        'Show parent and child process trees for user d.smith'
      ];
    } else if (storyId === 'kerberoasting') {
      severity = 'High';
      narrativeSummary = `HIGH RISK: Detected Event 4769 Kerberos service ticket request for MSSQLSvc/db01.corp.local using weak RC4_HMAC (0x17) encryption. Pattern matches active Kerberoasting credential harvesting.`;
      suggestedFollowups = [
        'Show all Kerberos ticket requests with encryption 0x17 in last 12h',
        'Which IP address did user b.miller log in from?'
      ];
    } else if (storyId === 'rdp_lateral') {
      severity = 'High';
      narrativeSummary = `HIGH RISK: Successful RDP session (Event 4624 Type 10) established to Domain Controller CORP-DC01 from FINANCE-PC-04 using Administrator credentials outside standard operational window.`;
      suggestedFollowups = [
        'Show elevated privilege escalation events on CORP-DC01',
        'List accounts logged into FINANCE-PC-04 prior to RDP connection'
      ];
    } else if (storyId === 'dns_exfil') {
      severity = 'High';
      narrativeSummary = `HIGH RISK: Detected high-frequency TXT DNS queries carrying encoded payload chunks to exfil.b92x-c2.xyz. Consistent with DNS tunneling / covert data exfiltration.`;
      suggestedFollowups = [
        'Show all DNS queries to *.b92x-c2.xyz across the enterprise',
        'Find active processes on FINANCE-PC-04 generating DNS traffic'
      ];
    }
  } else if (totalMatches > 20) {
    severity = 'Medium';
    narrativeSummary = `Found ${totalMatches} events matching criteria. Traffic volume is elevated above baseline. Recommend narrowing time window or filtering by specific host/user.`;
  }

  return {
    matchedEvents,
    totalMatches,
    narrativeSummary,
    severity,
    suggestedFollowups,
    executionTimeMs: Math.floor(Math.random() * 250) + 120
  };
}
