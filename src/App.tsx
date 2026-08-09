import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Header } from './components/Header';
import { HeroLanding } from './components/HeroLanding';
import { ConsoleView } from './components/ConsoleView';
import { ResultsView } from './components/ResultsView';
import { HistoryView } from './components/HistoryView';
import { DashboardView } from './components/DashboardView';
import { AuthModal } from './components/AuthModal';
import { OnboardingModal } from './components/OnboardingModal';
import { ModelTransparencyModal } from './components/ModelTransparencyModal';
import { QueryExecutionResult, TranslationResult, InvestigationItem } from './types';

function MainApp() {
  const { user, isAuthenticated, isOnboarded } = useAuth();

  const [activeTab, setActiveTab] = useState<'console' | 'results' | 'history' | 'dashboard'>('console');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showModelTransparency, setShowModelTransparency] = useState(false);

  const handleOpenAuthModal = (mode: 'login' | 'signup' | 'forgot' = 'login') => {
    setAuthModalMode(mode);
    setShowAuthModal(true);
  };

  // Active execution results passed between Console and Findings
  const [execution, setExecution] = useState<QueryExecutionResult | null>(null);
  const [translation, setTranslation] = useState<TranslationResult | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<string>('Show me failed admin logins with brute force attempts');

  const [consoleInitialPrompt, setConsoleInitialPrompt] = useState<string>('');

  const handleExecuteResults = (exec: QueryExecutionResult, trans: TranslationResult, question: string) => {
    setExecution(exec);
    setTranslation(trans);
    setCurrentQuestion(question);
    setActiveTab('results');
  };

  const handleFollowupClick = (question: string) => {
    setCurrentQuestion(question);
    setConsoleInitialPrompt(question);
    setActiveTab('console');
  };

  const handleStartWorkbenchFromLanding = (initialPrompt?: string) => {
    if (initialPrompt) {
      setConsoleInitialPrompt(initialPrompt);
      setCurrentQuestion(initialPrompt);
    }
    setActiveTab('console');
  };

  const handleReopenInvestigation = (item: InvestigationItem) => {
    setCurrentQuestion(item.question);
    setConsoleInitialPrompt(item.question);
    if (item.result) {
      setTranslation(item.result);
    }
    setActiveTab('console');
  };

  const handleSaveCurrentCase = async (customFields?: Partial<InvestigationItem>) => {
    if (!translation || !execution) return;

    const newCase: Partial<InvestigationItem> = {
      question: currentQuestion,
      userId: user?.id || 'usr-01',
      userName: user?.name || 'Analyst',
      userRole: user?.role || 'senior',
      dialect: user?.defaultDialect || 'spl',
      result: translation,
      matchedEventsCount: execution.totalMatches,
      severity: execution.severity,
      starred: true,
      status: 'Open',
      ...customFields
    };

    try {
      const res = await fetch('/api/investigations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newCase)
      });
      if (res.ok) {
        setActiveTab('history');
      }
    } catch (err) {
      console.error('Failed to save case:', err);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0d14] text-slate-100 font-sans selection:bg-emerald-500/30 selection:text-emerald-300 flex flex-col">
      {/* Top Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenSettings={() => setShowOnboarding(true)}
        onOpenModelTransparency={() => setShowModelTransparency(true)}
        onOpenAuthModal={(mode) => handleOpenAuthModal(mode || 'login')}
      />

      {/* Main View Container */}
      <main className="flex-1 px-4 py-6 max-w-7xl mx-auto w-full">
        {activeTab === 'console' && (
          <ConsoleView
            initialPrompt={consoleInitialPrompt}
            onExecuteResults={handleExecuteResults}
            onSaveCase={handleSaveCurrentCase}
          />
        )}

        {activeTab === 'results' && (
          <ResultsView
            execution={execution}
            translation={translation}
            currentQuestion={currentQuestion}
            onFollowupClick={handleFollowupClick}
            onSaveCase={handleSaveCurrentCase}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView onReopenInvestigation={handleReopenInvestigation} />
        )}

        {activeTab === 'dashboard' && (
          <DashboardView onInvestigateAlert={handleFollowupClick} />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-[#080b12] py-4 px-4 text-center text-xs text-slate-500 font-mono">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>QueryLens v2.4 • Defense-Grade SOC Query Translation Engine</span>
          <div className="flex items-center gap-4 text-[11px]">
            <button
              onClick={() => setShowModelTransparency(true)}
              className="text-purple-400 hover:text-purple-300 transition-colors flex items-center gap-1 font-semibold"
            >
              ● Gemini 3.6 Flash Active (Telemetry & Safety)
            </button>
            <span>SPL / KQL / EQL Dialect Translation</span>
            <span>ATT&CK Framework Grounding</span>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        initialMode={authModalMode}
      />

      <OnboardingModal
        isOpen={showOnboarding}
        onClose={() => setShowOnboarding(false)}
      />

      <ModelTransparencyModal
        isOpen={showModelTransparency}
        onClose={() => setShowModelTransparency(false)}
        sources={translation?.sources}
        confidenceScore={translation?.confidence_score}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}
