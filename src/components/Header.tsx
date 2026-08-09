import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { SiemDialect, AnalystRole } from '../types';
import { 
  Shield, 
  Terminal, 
  User, 
  LogOut, 
  Settings, 
  BarChart2, 
  History, 
  LayoutDashboard,
  LogIn,
  UserPlus
} from 'lucide-react';

interface Props {
  activeTab: 'console' | 'results' | 'history' | 'dashboard';
  setActiveTab: (tab: 'console' | 'results' | 'history' | 'dashboard') => void;
  onOpenSettings: () => void;
  onOpenModelTransparency?: () => void;
  onOpenAuthModal?: (mode?: 'login' | 'signup') => void;
}

export const Header: React.FC<Props> = ({ 
  activeTab, 
  setActiveTab, 
  onOpenSettings, 
  onOpenModelTransparency,
  onOpenAuthModal 
}) => {
  const { user, isAuthenticated, logout, updateRole, updateDialect } = useAuth();
  const [showUserMenu, setShowUserMenu] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full bg-[#0a0d14]/90 backdrop-blur-md border-b border-slate-800/80 px-4 py-2.5">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        
        {/* Brand & Logo */}
        <div className="flex items-center gap-6">
          <div 
            onClick={() => setActiveTab('console')} 
            className="flex items-center gap-3 cursor-pointer group animate-in fade-in slide-in-from-top-2 duration-300"
          >
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/50 flex items-center justify-center text-emerald-400 group-hover:border-emerald-400 transition-all shield-live-glow shrink-0">
              <Shield className="w-7 h-7 text-emerald-400 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-lg text-white tracking-tight">Query<span className="text-emerald-400">Lens</span></span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onOpenModelTransparency) onOpenModelTransparency();
                  }}
                  className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-950/80 hover:bg-purple-900 text-purple-300 border border-purple-500/40 font-semibold transition-all flex items-center gap-1.5"
                  title="Click to view Model Telemetry & AST Safety Pipeline"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  gemini-3.6-flash
                </button>
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <p className="text-[10px] text-slate-400 hidden sm:block">SIEM Translation & Safety Engine</p>
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="hidden md:flex items-center gap-1 bg-slate-900/80 p-1 rounded-lg border border-slate-800">
            {[
              { id: 'console', label: 'Workbench', icon: Terminal },
              { id: 'results', label: 'Findings', icon: BarChart2 },
              { id: 'history', label: 'Case History', icon: History },
              { id: 'dashboard', label: 'SOC Overview', icon: LayoutDashboard },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-2 transition-all ${
                    isActive
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right Tools: Dialect Selector, Role Switcher, User Account or Sign In Pair */}
        <div className="flex items-center gap-3">
          
          {/* Active Dialect Badge / Switcher */}
          <div className="hidden sm:flex items-center gap-1 bg-slate-900/90 p-1 rounded-lg border border-slate-800">
            <span className="text-[10px] text-slate-500 uppercase px-1.5 font-mono font-bold">Dialect:</span>
            {(['spl', 'kql', 'eql'] as SiemDialect[]).map((d) => (
              <button
                key={d}
                onClick={() => updateDialect(d)}
                className={`px-2 py-0.5 rounded text-[11px] font-mono uppercase font-semibold transition-all ${
                  user?.defaultDialect === d
                    ? 'bg-emerald-500 text-slate-950 font-bold shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {d}
              </button>
            ))}
          </div>

          {/* Role Switcher Pill (if logged in) */}
          {isAuthenticated && (
            <div className="hidden lg:flex items-center gap-1 bg-slate-900/90 p-1 rounded-lg border border-slate-800">
              <span className="text-[10px] text-slate-500 uppercase px-1.5 font-bold">Role:</span>
              {(['junior', 'senior', 'lead'] as AnalystRole[]).map((r) => (
                <button
                  key={r}
                  onClick={() => updateRole(r)}
                  className={`px-2 py-0.5 rounded text-[11px] font-medium capitalize transition-all ${
                    user?.role === r
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          )}

          {/* User Account Menu or Sign In / Create Account Button Pair */}
          {isAuthenticated && user ? (
            <div className="relative">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center gap-2 p-1.5 rounded-lg border border-slate-800 bg-slate-900/80 hover:border-slate-700 transition-all text-left"
              >
                <div className="w-7 h-7 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center justify-center font-bold text-xs">
                  {user.name ? user.name.charAt(0).toUpperCase() : 'A'}
                </div>
                <div className="hidden sm:block text-xs">
                  <p className="font-semibold text-slate-200 leading-none">{user.name}</p>
                  <p className="text-[10px] text-slate-400 capitalize">{user.role} Analyst</p>
                </div>
              </button>

              {/* Dropdown Menu */}
              {showUserMenu && (
                <div className="absolute right-0 mt-2 w-60 bg-[#0f172a] border border-slate-800 rounded-xl shadow-2xl p-2 z-50 text-xs animate-in fade-in duration-150">
                  <div className="p-2 border-b border-slate-800 mb-1">
                    <p className="font-semibold text-white">{user.name}</p>
                    <p className="text-[10px] text-slate-400 truncate font-mono">{user.email}</p>
                    <div className="flex items-center justify-between mt-1 pt-1 border-t border-slate-800/60">
                      <span className="text-[10px] text-emerald-400 font-mono font-semibold uppercase">{user.role} Analyst</span>
                      <span className="text-[10px] text-slate-400 font-mono uppercase">{user.defaultDialect}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setShowUserMenu(false);
                      onOpenSettings();
                    }}
                    className="w-full flex items-center gap-2 p-2 rounded-lg text-slate-300 hover:bg-slate-800/80 hover:text-white transition-all text-left"
                  >
                    <Settings className="w-4 h-4 text-emerald-400" />
                    Calibrate SIEM Environment
                  </button>

                  <button
                    onClick={() => {
                      setShowUserMenu(false);
                      logout();
                    }}
                    className="w-full flex items-center gap-2 p-2 rounded-lg text-rose-400 hover:bg-rose-950/40 transition-all text-left mt-1"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* Logged Out: Button Pair in Dark Terminal-Green Theme */
            <div className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-lg border border-slate-800">
              <button
                onClick={() => onOpenAuthModal?.('login')}
                className="px-2.5 py-0.5 rounded text-[11px] font-mono font-semibold text-slate-300 hover:text-emerald-400 hover:bg-slate-800/80 transition-all flex items-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5 text-emerald-400" />
                Sign In
              </button>
              <button
                onClick={() => onOpenAuthModal?.('signup')}
                className="px-2.5 py-0.5 rounded text-[11px] font-mono font-bold bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition-all flex items-center gap-1.5 shadow"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Create Account
              </button>
            </div>
          )}

        </div>
      </div>

      {/* Mobile Tab Bar */}
      <div className="flex md:hidden items-center justify-around mt-2 pt-2 border-t border-slate-800/60 text-xs">
        {[
          { id: 'console', label: 'Workbench', icon: Terminal },
          { id: 'results', label: 'Findings', icon: BarChart2 },
          { id: 'history', label: 'Cases', icon: History },
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-1.5 py-1 px-2 rounded-md ${
              activeTab === tab.id ? 'text-emerald-400 bg-emerald-500/10 font-semibold' : 'text-slate-400'
            }`}
          >
            <tab.icon className="w-3.5 h-3.5" />
            {tab.label}
          </button>
        ))}
      </div>
    </header>
  );
};
