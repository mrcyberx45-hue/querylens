import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { translateNaturalLanguageQuery, explainSecurityAlert } from "./src/server/geminiTranslator";
import { executeSiemQuery, mockSiemDataset } from "./src/data/mockSiemEvents";
import { InvestigationItem, SiemDialect, AnalystRole } from "./src/types";

// In-memory store for investigations (simulates Firestore collection)
let investigationsStore: InvestigationItem[] = [
  {
    id: 'inv-init-01',
    question: 'Show me failed admin logins with brute force attempts',
    timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
    userId: 'usr-01',
    userName: 'Alex Mercer',
    userRole: 'senior',
    dialect: 'spl',
    result: {
      parsed_intent: 'Find failed authentication attempts targeting administrative account with >=5 occurrences',
      mitre_technique: {
        id: 'T1110.001',
        name: 'Brute Force: Password Guessing',
        tactic: 'Credential Access',
        description: 'Adversaries may systematically guess passwords to gain access.',
        url: 'https://attack.mitre.org/techniques/T1110/001/'
      },
      generated_query: 'index=security EventCode=4625 TargetUserName="admin_svc" | stats count by Source_Network_Address | where count >= 5',
      alt_dialects: {
        spl: 'index=security EventCode=4625 TargetUserName="admin_svc" | stats count by Source_Network_Address | where count >= 5',
        kql: 'SecurityEvent | where EventID == 4625 and TargetUserName == "admin_svc" | summarize Failures = count() by IpAddress | where Failures >= 5',
        eql: 'authentication where event.code == "4625" and user.name == "admin_svc"'
      },
      validation: [
        { check_name: 'Syntax Structure', status: 'pass', reason: 'Valid Splunk SPL syntax' },
        { check_name: 'Time Boundedness', status: 'pass', reason: 'Bounded to index active retention window' },
        { check_name: 'Mutating Operator Check', status: 'pass', reason: 'Read-only search pipeline' }
      ],
      reasoning: 'Filtered specifically for Windows Security Event Code 4625 to aggregate authentication failure counts by source IP address.',
      clarification_needed: false,
      confidence_score: 98,
      extracted_filters: {
        log_types: ['authentication'],
        event_ids: [4625],
        user_search: 'admin_svc'
      }
    },
    matchedEventsCount: 5,
    severity: 'Critical',
    starred: true,
    status: 'Open',
    notes: 'Initial triage complete. Source IP 185.220.101.5 traced to TOR exit node.'
  }
];

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  // 1. Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // 2. NL Query Translation endpoint
  app.post("/api/translate", async (req, res) => {
    try {
      const { question, dialect = 'spl', role = 'junior', historyContext = '' } = req.body;
      
      if (!question || typeof question !== 'string') {
        return res.status(400).json({ error: "Missing question string in request body" });
      }

      const translation = await translateNaturalLanguageQuery(
        question,
        dialect as SiemDialect,
        role as AnalystRole,
        historyContext
      );

      // Execute generated filter against mock dataset
      const execution = executeSiemQuery(question, translation.extracted_filters);

      return res.json({
        translation,
        execution
      });
    } catch (err: any) {
      console.error("[Server /api/translate Error]:", err);
      return res.status(500).json({ error: err.message || "Failed to process translation" });
    }
  });

  // 3. Direct Query execution endpoint
  app.post("/api/logs/query", (req, res) => {
    try {
      const { question, filters } = req.body;
      const execution = executeSiemQuery(question || '', filters);
      return res.json(execution);
    } catch (err: any) {
      return res.status(500).json({ error: err.message || "Failed to execute log query" });
    }
  });

  // 3b. "Explain This Alert" triage endpoint
  app.post("/api/explain-alert", async (req, res) => {
    try {
      const { event } = req.body;
      if (!event) {
        return res.status(400).json({ error: "Missing security event payload" });
      }
      const explanation = await explainSecurityAlert(event);
      return res.json(explanation);
    } catch (err: any) {
      console.error("[Server /api/explain-alert Error]:", err);
      return res.status(500).json({ error: err.message || "Failed to generate alert explanation" });
    }
  });

  // 4. Investigations CRUD endpoints
  app.get("/api/investigations", (req, res) => {
    res.json(investigationsStore);
  });

  app.post("/api/investigations", (req, res) => {
    try {
      const item: InvestigationItem = {
        ...req.body,
        id: `inv-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        timestamp: new Date().toISOString()
      };
      investigationsStore.unshift(item);
      res.status(201).json(item);
    } catch (err: any) {
      res.status(500).json({ error: "Failed to save investigation" });
    }
  });

  app.patch("/api/investigations/:id", (req, res) => {
    const { id } = req.params;
    const index = investigationsStore.findIndex(i => i.id === id);
    if (index === -1) {
      return res.status(404).json({ error: "Investigation not found" });
    }

    investigationsStore[index] = {
      ...investigationsStore[index],
      ...req.body
    };

    return res.json(investigationsStore[index]);
  });

  // Vite middleware setup
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[QueryLens Server] Running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
