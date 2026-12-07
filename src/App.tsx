import React from 'react';
import {
  BookOpen,
  Building2,
  Dumbbell,
  GraduationCap,
  LayoutGrid,
  ShieldCheck,
  UtensilsCrossed,
} from 'lucide-react';
import { ERPProvider, useERP } from '@/context/ERPContext';
import { TopHeader } from '@/components/erp/TopHeader';
import { FloatingActionFab } from '@/components/erp/FloatingActionFab';
import { QuickSearchModal } from '@/components/erp/QuickSearchModal';
import { ToastStack } from '@/components/erp/ToastStack';
import { LoginPage } from '@/components/erp/LoginPage';
import { SubTabStrip } from '@/components/erp/UIComponents';
import { LibraryWorkspace } from '@/modules/library/LibraryWorkspace';
import { StudentLibraryView } from '@/modules/library/StudentLibraryView';
import { SportsWorkspace } from '@/modules/sports/SportsWorkspace';
import { StudentSportsView } from '@/modules/sports/StudentSportsView';
import { HostelWorkspace } from '@/modules/hostel/HostelWorkspace';
import { StudentHostelView } from '@/modules/hostel/StudentHostelView';
import { MessWorkspace } from '@/modules/mess/MessWorkspace';
import { StudentMessView } from '@/modules/mess/StudentMessView';
import { CentralWorkspace } from '@/modules/central/CentralWorkspace';
import { WorkspaceId } from '@/types/erp';

function ERPContent() {
  const {
    isLoggedIn,
    activeWorkspace,
    setActiveWorkspace,
    viewMode,
    setViewMode,
    students,
    activeStudentId,
    setActiveStudentId,
  } = useERP();

  if (!isLoggedIn) {
    return (
      <>
        <LoginPage />
        <ToastStack />
      </>
    );
  }

  const workspaceSwitcherTabs = [
    { id: 'library', label: 'Library', icon: BookOpen },
    { id: 'sports', label: 'Sports & Fitness', icon: Dumbbell },
    { id: 'hostel', label: 'Hostel', icon: Building2 },
    { id: 'mess', label: 'Mess & Dining', icon: UtensilsCrossed },
    { id: 'central', label: viewMode === 'student' ? 'My 360° & No-Dues' : 'Central 360° & No-Dues', icon: LayoutGrid },
  ];

  return (
    <div className="min-h-screen bg-canvas text-ink-primary">
      <TopHeader />

      <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-4 px-4 pb-36 pt-5 sm:px-6 lg:px-8 xl:pb-16">
        {/* Unified Workspace Switcher + Admin / Student Role Toggle */}
        <div className="flex min-w-0 flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <SubTabStrip
            tabs={workspaceSwitcherTabs}
            activeTab={activeWorkspace}
            onChange={(id) => setActiveWorkspace(id as WorkspaceId)}
            ariaLabel="Campus workspaces"
          />

          <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="grid w-full grid-cols-2 rounded-xl border border-edge bg-card p-1 shadow-subtle sm:inline-flex sm:w-auto">
              <button
                type="button"
                onClick={() => setViewMode('admin')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  viewMode === 'admin'
                    ? 'bg-accent-primary text-white shadow-subtle'
                    : 'text-ink-secondary hover:bg-subtle hover:text-ink-primary'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                <span>Admin / Staff View</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('student')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  viewMode === 'student'
                    ? 'bg-accent-primary text-white shadow-subtle'
                    : 'text-ink-secondary hover:bg-subtle hover:text-ink-primary'
                }`}
              >
                <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                <span>Student View</span>
              </button>
            </div>

            {viewMode === 'student' && (
              <select
                aria-label="Select student persona"
                value={activeStudentId}
                onChange={(e) => setActiveStudentId(e.target.value)}
                className="field-control h-9 w-full min-w-0 max-w-full px-2.5 py-1 font-medium shadow-subtle sm:w-auto"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.rollNo} · {s.residenceType})
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Active Workspace & View Mode */}
        {activeWorkspace === 'library' && (viewMode === 'student' ? <StudentLibraryView /> : <LibraryWorkspace />)}
        {activeWorkspace === 'sports' && (viewMode === 'student' ? <StudentSportsView /> : <SportsWorkspace />)}
        {activeWorkspace === 'hostel' && (viewMode === 'student' ? <StudentHostelView /> : <HostelWorkspace />)}
        {activeWorkspace === 'mess' && (viewMode === 'student' ? <StudentMessView /> : <MessWorkspace />)}
        {activeWorkspace === 'central' && <CentralWorkspace />}
      </main>

      <FloatingActionFab />
      <QuickSearchModal />
      <ToastStack />
    </div>
  );
}

export default function App() {
  return (
    <ERPProvider>
      <ERPContent />
    </ERPProvider>
  );
}
