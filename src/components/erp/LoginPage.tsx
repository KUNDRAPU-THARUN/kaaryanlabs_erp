import React, { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Building2,
  Dumbbell,
  GraduationCap,
  Lock,
  ShieldCheck,
  User,
  UtensilsCrossed,
} from 'lucide-react';
import { useERP } from '@/context/ERPContext';
import { UserRole } from '@/types/erp';

const DEMO_PERSONAS: {
  role: UserRole;
  user: string;
  password: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { role: 'Chief Librarian', user: 'konika.abid', password: 'Konika@2026!', desc: 'Catalogue, Circulation, Fines, NAAC', icon: BookOpen },
  { role: 'Sports Director', user: 'vikram.rathore', password: 'Vikram@2026!', desc: 'Courts, Gear, Teams, Injury Sync', icon: Dumbbell },
  { role: 'Hostel Warden', user: 'r.pratap', password: 'Pratap@2026!', desc: 'Bed Grid, Gate Pass, SLA, SOS', icon: Building2 },
  { role: 'Mess Manager', user: 'a.sengupta', password: 'Sengupta@2026!', desc: 'Menu, Forecast, FSSAI, Rebates', icon: UtensilsCrossed },
  { role: 'University Dean / Admin', user: 'dean.office', password: 'Dean@2026!', desc: '360° Executive, No-Dues, Audit', icon: ShieldCheck },
  { role: 'Student Portal', user: 'aarav.sharma', password: 'Aarav@2026!', desc: 'OPAC, Outpass, Opt-Out, Courts', icon: GraduationCap },
];

export function LoginPage() {
  const { login } = useERP();
  const [username, setUsername] = useState('konika.abid');
  const [password, setPassword] = useState('Konika@2026!');
  const [selectedRole, setSelectedRole] = useState<UserRole>('Chief Librarian');
  const [authError, setAuthError] = useState<string | null>(null);

  const selectedPersona = DEMO_PERSONAS.find((p) => p.role === selectedRole) ?? DEMO_PERSONAS[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedUser = username.trim().toLowerCase();
    const matched = DEMO_PERSONAS.find(
      (p) => p.user.toLowerCase() === normalizedUser && p.password === password
    );

    if (!matched) {
      setAuthError('Invalid username or password');
      return;
    }

    setAuthError(null);
    login(matched.user, matched.role);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-4 font-login dark:bg-[#121212]">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl border border-edge bg-card shadow-elevated md:grid-cols-12">
        {/* Left Brand Panel */}
        <div className="flex flex-col justify-between bg-[#0F172A] p-7 text-white md:col-span-5">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2563EB] text-white">
                <GraduationCap className="h-5 w-5" />
              </span>
              <div>
                <div className="text-sm font-bold tracking-tight">KAARYAN LABS ERP</div>
                <div className="text-[11px] text-slate-400">Campus Operations Suite</div>
              </div>
            </div>
            <h1 className="mt-8 text-2xl font-bold leading-snug">
              One Unified Campus Platform. Five Specialized Workspaces.
            </h1>
            <p className="mt-3 text-xs leading-relaxed text-slate-300">
              Single student identity, automated cross-department workflows, FSSAI & NAAC audit trails, and real-time No-Dues clearance.
            </p>
          </div>
          <div className="mt-8 rounded-xl border border-slate-700/80 bg-slate-800/50 p-3.5 text-[11px] text-slate-300">
            <div className="font-semibold text-white">Demo Reference Credentials ({selectedPersona.role})</div>
            <div className="mt-1">Username: <code className="text-blue-300">{selectedPersona.user}</code></div>
            <div>Password: <code className="text-blue-300">{selectedPersona.password}</code></div>
          </div>
        </div>

        {/* Right Sign-In & Role Pitch Panel */}
        <div className="p-7 md:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-ink-primary">Sign in to Campus Workspace</h2>
            <span className="inline-flex items-center rounded-full border border-accent-border bg-accent-tint px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent-primary">
              Demo Mode
            </span>
          </div>
          <p className="mt-1 text-xs text-ink-secondary">
            Choose a department persona for the live client demo or sign in with credentials.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            {authError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-status-danger-border bg-status-danger-bg px-3 py-2 text-xs font-medium text-status-danger-text"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <div>
              <label htmlFor="login-username" className="mb-1 block text-xs font-medium text-ink-secondary">
                Username
              </label>
              <div className="relative">
                <User className="absolute left-3 top-2.5 h-4 w-4 text-ink-muted" />
                <input
                  id="login-username"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (authError) setAuthError(null);
                  }}
                  className="field-control h-9 w-full pl-9 pr-3"
                />
              </div>
            </div>
            <div>
              <label htmlFor="login-password" className="mb-1 block text-xs font-medium text-ink-secondary">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-ink-muted" />
                <input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (authError) setAuthError(null);
                  }}
                  className="field-control h-9 w-full pl-9 pr-3"
                />
              </div>
            </div>

            <div className="pt-1">
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                1-Click Client Pitch Workspace Launch
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {DEMO_PERSONAS.map((p) => {
                  const Icon = p.icon;
                  const active = selectedRole === p.role;
                  return (
                    <button
                      key={p.role}
                      type="button"
                      onClick={() => {
                        setSelectedRole(p.role);
                        setUsername(p.user);
                        setPassword(p.password);
                        setAuthError(null);
                      }}
                      className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition ${
                        active
                          ? 'border-accent-primary bg-accent-tint'
                          : 'border-edge bg-card hover:bg-subtle'
                      }`}
                    >
                      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${active ? 'text-accent-primary' : 'text-ink-secondary'}`} />
                      <div>
                        <div className="text-xs font-semibold text-ink-primary">{p.role}</div>
                        <div className="text-[10px] text-ink-secondary">{p.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <button type="submit" className="btn-erp-primary mt-2 h-10 w-full text-xs font-semibold">
              Launch {selectedRole} Workspace
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
