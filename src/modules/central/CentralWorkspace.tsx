import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  CreditCard,
  Download,
  Dumbbell,
  FileCheck2,
  History,
  IndianRupee,
  Phone,
  Play,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react';
import { useERP } from '@/context/ERPContext';
import {
  HeroBanner,
  KpiCard,
  Modal,
  SectionCard,
  StatusBadge,
} from '@/components/erp/UIComponents';
import { QrCodeSvg } from '@/components/erp/QrCodeSvg';
import {
  computeStudentClearance,
  formatClearanceBadgeText,
  getStudentAuditLogs,
  maskAuditDetail,
  maskFeeDescription,
} from '@/utils/erpHelpers';
import {
  downloadNoDuesCertificatePdf,
  downloadPaymentReceiptPdf,
} from '@/utils/exportUtils';
import { FeeLedgerItem, PaymentReceipt } from '@/types/erp';

const RBAC_MATRIX: {
  role: string;
  scope: string;
  view: string;
  edit: string;
  approve: string;
  export: string;
}[] = [
  { role: 'Chief Librarian', scope: 'Library', view: 'All Library + SIS', edit: 'Catalogue, Circulation, Seats', approve: 'Waivers, Acquisitions', export: 'NAAC Pack, Spine QR' },
  { role: 'Sports Director', scope: 'Sports & Fitness', view: 'All Venues, Gear, Health', edit: 'Bookings, Gear, Injuries', approve: 'Medical Clearance, Scores', export: 'Participation Reports' },
  { role: 'Hostel Warden', scope: 'Hostel', view: 'All Blocks, Gate, SLA', edit: 'Rooms, Tickets, Visitors', approve: 'Gate Pass, Discipline', export: 'Outpass QR, Logs' },
  { role: 'Mess Manager', scope: 'Mess & Dining', view: 'Menu, BOM, Stock, Staff', edit: 'Stock, Waste, Hygiene', approve: 'FSSAI Audits, Rebates', export: 'Payroll CSV' },
  { role: 'University Dean / Admin', scope: 'All 5 Workspaces', view: 'Full 360° & Audit Trail', edit: 'Automation Rules, Scenarios', approve: 'All Waivers & No-Dues', export: 'No-Dues PDF, All Packs' },
  { role: 'Student Portal', scope: 'Self-Service Only', view: 'Own Profile, Loans, Fees', edit: 'Opt-Out, Bookings, Gate Pass', approve: 'Parent OTP Submission', export: 'Own No-Dues PDF & Receipts' },
];

export function CentralWorkspace() {
  const {
    activeTab,
    setActiveTab,
    setActiveWorkspace,
    viewMode,
    activeStudent,
    students,
    feeLedger,
    loans,
    reservations,
    equipmentLoans,
    bookings,
    injuries,
    hostelRooms,
    gatePasses,
    tickets,
    disciplineCases,
    auditLogs,
    automationRules,
    toggleAutomationRule,
    updateAutomationRuleThreshold,
    simulateAutomationRule,
    payFeeItem,
    settleStudentFees,
    maskValue,
    maskPII,
    privacyMode,
    pushToast,
  } = useERP();

  const [selectedStudentId, setSelectedStudentId] = useState(students[5]?.id ?? 'STU-106');
  const [payModalItems, setPayModalItems] = useState<FeeLedgerItem[] | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<PaymentReceipt | null>(null);
  const [rbacModalOpen, setRbacModalOpen] = useState(false);

  const activeRulesCount = automationRules.filter((r) => r.enabled).length;
  const payModalTotal = useMemo(
    () => (payModalItems ?? []).reduce((s, f) => s + Math.max(0, f.amount), 0),
    [payModalItems]
  );

  const pendingDuesTotal = useMemo(
    () => feeLedger.filter((f) => f.status === 'Pending').reduce((s, f) => s + Math.max(0, f.amount), 0),
    [feeLedger]
  );

  const clearedStudentsCount = useMemo(
    () =>
      students.filter((st) => computeStudentClearance(st, feeLedger, loans, equipmentLoans).isCleared)
        .length,
    [students, feeLedger, loans, equipmentLoans]
  );

  const selectedStudent =
    viewMode === 'student'
      ? activeStudent
      : students.find((s) => s.id === selectedStudentId) ?? students[0];

  const clearance = useMemo(
    () => computeStudentClearance(selectedStudent, feeLedger, loans, equipmentLoans),
    [selectedStudent, feeLedger, loans, equipmentLoans]
  );

  const clearanceBadgeText = formatClearanceBadgeText(clearance, maskValue);
  const clearanceBadgeTone = clearance.isCleared
    ? 'success'
    : clearance.monetaryDuesTotal > 0
    ? 'danger'
    : 'warning';

  const studentAuditLogs = useMemo(
    () => getStudentAuditLogs(selectedStudent, auditLogs),
    [selectedStudent, auditLogs]
  );

  // Student-scoped cross-module sync summary for Student Overview
  const studentActiveSyncs = useMemo(() => {
    const syncs: string[] = [];
    const hasLibLink =
      clearance.unreturnedBooks.length > 0 ||
      reservations.some((r) => r.memberId === selectedStudent.id) ||
      selectedStudent.libraryBlocked;
    if (hasLibLink) syncs.push('Library Loans/Holds');

    const hasSportsLink =
      selectedStudent.sportsTeams.length > 0 ||
      clearance.unreturnedGear.length > 0 ||
      injuries.some((i) => i.studentId === selectedStudent.id && i.clearanceStatus === 'Active Rehab');
    if (hasSportsLink) syncs.push('Sports & Welfare');

    if (selectedStudent.residenceType === 'Hosteller') {
      syncs.push('Hostel Gate & Room');
    }

    const hasMessRebateOrPass =
      selectedStudent.messWalletBalance > 0 ||
      feeLedger.some((f) => f.studentId === selectedStudent.id && f.module === 'Mess');
    if (hasMessRebateOrPass) syncs.push('Mess Wallet/Rebates');

    return syncs;
  }, [selectedStudent, clearance, reservations, injuries, feeLedger]);

  // Operational snapshot records for Student Dossier
  const dossierLibraryLoans = useMemo(
    () => loans.filter((l) => l.memberId === selectedStudent.id && l.status !== 'Returned'),
    [loans, selectedStudent.id]
  );
  const dossierLibraryHolds = useMemo(
    () => reservations.filter((r) => r.memberId === selectedStudent.id),
    [reservations, selectedStudent.id]
  );
  const dossierOverdueCount = dossierLibraryLoans.filter((l) => l.status === 'Overdue').length;
  const dossierLibraryFines =
    clearance.pendingLibraryFees.reduce((sum, f) => sum + f.amount, 0) ||
    dossierLibraryLoans.reduce((sum, l) => sum + l.fineAmount, 0);

  const dossierSportsBookings = useMemo(
    () =>
      bookings.filter(
        (b) =>
          b.bookedBy.toLowerCase().includes(selectedStudent.name.toLowerCase()) ||
          b.bookedBy.toLowerCase().includes(selectedStudent.rollNo.toLowerCase())
      ),
    [bookings, selectedStudent.name, selectedStudent.rollNo]
  );
  const dossierInjuries = useMemo(
    () => injuries.filter((i) => i.studentId === selectedStudent.id),
    [injuries, selectedStudent.id]
  );
  const acwrStatus = useMemo(() => {
    const activeRehab = dossierInjuries.find((i) => i.clearanceStatus === 'Active Rehab');
    if (activeRehab) return { label: 'Restricted · Physio Rehab', tone: 'danger' as const };
    if (selectedStudent.id === 'STU-104') return { label: '1.46 · High Strain — Taper Advised', tone: 'warning' as const };
    if (selectedStudent.sportsTeams.length > 0) return { label: '1.12 · Optimal Load Zone', tone: 'success' as const };
    return { label: 'Recreational · Cleared', tone: 'success' as const };
  }, [dossierInjuries, selectedStudent.id, selectedStudent.sportsTeams.length]);

  const dossierRoom = useMemo(
    () =>
      selectedStudent.residenceType === 'Hosteller'
        ? hostelRooms.find((r) => r.roomNo === selectedStudent.hostelRoom)
        : undefined,
    [hostelRooms, selectedStudent.residenceType, selectedStudent.hostelRoom]
  );
  const dossierGatePasses = useMemo(
    () => gatePasses.filter((g) => g.studentId === selectedStudent.id),
    [gatePasses, selectedStudent.id]
  );
  const dossierTickets = useMemo(
    () =>
      selectedStudent.residenceType === 'Hosteller'
        ? tickets.filter((t) => t.room === selectedStudent.hostelRoom)
        : [],
    [tickets, selectedStudent.residenceType, selectedStudent.hostelRoom]
  );
  const dossierDiscipline = useMemo(
    () => disciplineCases.filter((c) => c.studentId === selectedStudent.id),
    [disciplineCases, selectedStudent.id]
  );
  const dossierMessRebates = useMemo(
    () =>
      feeLedger.filter(
        (f) =>
          f.studentId === selectedStudent.id &&
          f.module === 'Mess' &&
          f.status === 'Rebate Applied'
      ),
    [feeLedger, selectedStudent.id]
  );
  const dossierMessRebateTotal = dossierMessRebates.reduce((s, r) => s + Math.abs(r.amount), 0);

  const visibleFeeLedger = useMemo(
    () =>
      viewMode === 'student'
        ? feeLedger.filter((f) => f.studentId === activeStudent.id)
        : feeLedger,
    [viewMode, feeLedger, activeStudent.id]
  );

  const studentSelectorSlot = (selectId: string, label: string) =>
    viewMode === 'admin' ? (
      <div className="flex items-center gap-2">
        <label htmlFor={selectId} className="sr-only">
          {label}
        </label>
        <select
          id={selectId}
          aria-label={label}
          value={selectedStudentId}
          onChange={(e) => setSelectedStudentId(e.target.value)}
          className="field-control h-9 max-w-full px-3"
        >
          {students.map((s) => (
            <option key={s.id} value={s.id}>
              {s.rollNo} — {s.name}
            </option>
          ))}
        </select>
      </div>
    ) : (
      <StatusBadge tone="info">{activeStudent.rollNo}</StatusBadge>
    );

  return (
    <div className="space-y-5">
      {activeTab === 'overview' && (
        <>
          <HeroBanner
            title={
              viewMode === 'student'
                ? `My 360° Campus Hub — ${activeStudent.name} (${activeStudent.rollNo})`
                : 'Central 360° Executive View & Cross-Module Hub'
            }
            subtitle={
              viewMode === 'student'
                ? `${activeStudent.program} · ${
                    activeStudent.residenceType === 'Hosteller'
                      ? `Room ${activeStudent.hostelRoom}`
                      : 'Day Scholar (Commuter)'
                  } · ${activeStudent.messPlan} · ${activeStudent.coCurricularCredits} Co-Curricular Credits`
                : 'Unified Student ID connecting Library, Sports & Fitness, Hostel Warden, and Mess & Dining'
            }
            liveLabel={viewMode === 'student' ? 'Unified Student ID' : 'All 4 Modules Synced'}
            liveTitle={
              viewMode === 'student' ? (
                <StatusBadge tone={clearanceBadgeTone} dot>
                  {clearanceBadgeText}
                </StatusBadge>
              ) : (
                `${students.length} Sample Profiles · ${auditLogs.length} Audited Events · Zero Silos`
              )
            }
            ctaLabel={viewMode === 'student' ? 'View My No-Dues & Fees' : 'Open No-Dues Clearance Engine'}
            onCtaClick={() => setActiveTab('nodues')}
          />

          {viewMode === 'student' ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <KpiCard
                label="My Pending Monetary Dues"
                value={maskValue(`₹${clearance.monetaryDuesTotal.toLocaleString()}`)}
                subtitle={
                  clearance.pendingFees.length > 0
                    ? `${clearance.pendingFees.length} pending item(s) across modules`
                    : 'Zero monetary dues pending'
                }
                icon={IndianRupee}
                tone={clearance.monetaryDuesTotal > 0 ? 'warning' : 'success'}
                onClick={() => setActiveTab('nodues')}
              />
              <KpiCard
                label="My Clearance & Asset Holds"
                value={
                  clearance.isCleared
                    ? 'Cleared ✓'
                    : clearance.unreturnedAssetCount > 0
                    ? `${clearance.unreturnedAssetCount} Asset Hold${clearance.unreturnedAssetCount > 1 ? 's' : ''}`
                    : 'Fee Hold'
                }
                subtitle={clearanceBadgeText}
                icon={FileCheck2}
                tone={clearanceBadgeTone}
                onClick={() => setActiveTab('nodues')}
              />
              <KpiCard
                label="Active Cross-Module Syncs"
                value={`${studentActiveSyncs.length} Active`}
                subtitle={studentActiveSyncs.join(' · ') || 'Unified student identity linked'}
                icon={Sparkles}
                tone="info"
                onClick={() => setActiveTab('nodues')}
              />
              <KpiCard
                label="My Recent Activity Count"
                value={studentAuditLogs.length}
                subtitle={
                  studentAuditLogs[0]
                    ? `Latest: ${studentAuditLogs[0].action}`
                    : `No recent audit events for ${activeStudent.rollNo}`
                }
                icon={History}
                tone="info"
                onClick={() => setActiveTab('nodues')}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <KpiCard
                label="Central Fee Dues Pending"
                value={maskValue(`₹${pendingDuesTotal.toLocaleString()}`)}
                subtitle="Aggregated across Library, Sports, Hostel & Mess"
                icon={IndianRupee}
                tone={pendingDuesTotal > 0 ? 'warning' : 'success'}
                onClick={() => setActiveTab('nodues')}
              />
              <KpiCard
                label="No-Dues Cleared Students"
                value={`${clearedStudentsCount} / ${students.length}`}
                subtitle="Cleared across monetary dues & physical asset holds"
                icon={FileCheck2}
                tone="success"
                onClick={() => setActiveTab('nodues')}
              />
              <KpiCard
                label="Cross-Module Automations"
                value={`${activeRulesCount} Active`}
                subtitle="Leave→Rebate · Injury→Room/Diet · Library→Curfew"
                icon={Sparkles}
                tone="info"
                onClick={() => setActiveTab('audit')}
              />
              <KpiCard
                label="Immutable Audit Entries"
                value={auditLogs.length}
                subtitle="Every waiver, pass, fine & checklist logged"
                icon={History}
                tone="info"
                onClick={() => setActiveTab('audit')}
              />
            </div>
          )}

          <SectionCard
            title="Smart Campus Live Telemetry Pulse"
            subtitle="AI & IoT differentiators across all 4 university modules"
            rightSlot={
              viewMode === 'admin' ? (
                <button
                  type="button"
                  onClick={() => setRbacModalOpen(true)}
                  className="btn-erp-secondary text-[11px]"
                >
                  <ShieldCheck className="h-3.5 w-3.5" /> Role & Permissions Matrix
                </button>
              ) : undefined
            }
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-edge bg-subtle/40 p-3 text-xs">
                <div className="font-semibold text-ink-primary">Library Quiet Hall</div>
                <div className="mt-1 text-base font-bold text-accent-primary">31 dB · Break-Hold Ready</div>
                <div className="text-[11px] text-ink-secondary">20m lunch seat lock & APA/IEEE Cite</div>
              </div>
              <div className="rounded-xl border border-edge bg-subtle/40 p-3 text-xs">
                <div className="font-semibold text-ink-primary">Mess Queue & Eco-Savings</div>
                <div className="mt-1 text-base font-bold text-status-success-text">~1–2 min · 412 kg CO₂e</div>
                <div className="text-[11px] text-ink-secondary">Live wait meter & Zero-Waste Eco-Coins</div>
              </div>
              <div className="rounded-xl border border-edge bg-subtle/40 p-3 text-xs">
                <div className="font-semibold text-ink-primary">Hostel AI Match & Preventive</div>
                <div className="mt-1 text-base font-bold text-accent-primary">94% Avg Match</div>
                <div className="text-[11px] text-ink-secondary">Roommate scorer & chronic leak alerts</div>
              </div>
              <div className="rounded-xl border border-edge bg-subtle/40 p-3 text-xs">
                <div className="font-semibold text-ink-primary">Sports Partner & Load Guard</div>
                <div className="mt-1 text-base font-bold text-accent-primary">3 Open Pickup Games</div>
                <div className="text-[11px] text-ink-secondary">Partner finder & ACWR injury prevention</div>
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title={
              viewMode === 'student'
                ? 'Student Self-Service Hub — Apply & Manage Across All 4 Departments'
                : 'Jump Directly Into Any Campus Workspace'
            }
            subtitle={
              viewMode === 'student'
                ? 'One student login for Hostel Outings/Leave, Mess Opt-Outs, Library OPAC, and Sports Slots'
                : 'One unified website, four role-tailored ERP dashboards'
            }
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {(viewMode === 'student'
                ? [
                    {
                      id: 'hostel' as const,
                      tab: 'gatepass',
                      title: 'Apply Outing / Hostel Leave',
                      desc: 'Day Outing, Home Leave (Mess Rebate), Night Out QR, Room Complaints & Swap',
                    },
                    {
                      id: 'mess' as const,
                      tab: 'today',
                      title: 'Skip Meal / Mess Wallet',
                      desc: '1-click meal opt-out, weekly menu poll, guest coupons & food safety rating',
                    },
                    {
                      id: 'library' as const,
                      tab: 'opac',
                      title: 'Library OPAC & Study Seats',
                      desc: 'Renew loans, reserve books, book quiet study pods & view NPTEL/Exam papers',
                    },
                    {
                      id: 'sports' as const,
                      tab: 'booking',
                      title: 'Book Sports Courts & Trials',
                      desc: 'Reserve badminton/pool/turf slots, checkout gear & view Gym QR pass',
                    },
                  ]
                : [
                    { id: 'library' as const, tab: 'today', title: 'Library Workspace', desc: '18,420 titles, RFID circulation, Book Bank, NAAC' },
                    { id: 'sports' as const, tab: 'today', title: 'Sports & Fitness', desc: 'Courts, gear CMMS, tournaments, injury sync' },
                    { id: 'hostel' as const, tab: 'today', title: 'Hostel Warden', desc: 'Visual bed grid, gate QR, SLA tickets, SOS' },
                    { id: 'mess' as const, tab: 'today', title: 'Mess & Dining', desc: 'Portion forecast, FSSAI audit, auto-rebates' },
                  ]
              ).map((w) => (
                <button
                  key={w.title}
                  type="button"
                  aria-label={`Open ${w.title}`}
                  onClick={() => setActiveWorkspace(w.id, w.tab)}
                  className="flex flex-col justify-between rounded-xl border border-edge bg-canvas/50 p-4 text-left transition hover:border-accent-primary hover:bg-accent-tint"
                >
                  <div>
                    <div className="text-sm font-semibold text-ink-primary">{w.title}</div>
                    <div className="mt-1 text-[11px] text-ink-secondary">{w.desc}</div>
                  </div>
                  <div className="mt-3 flex items-center gap-1 text-xs font-semibold text-accent-primary">
                    {viewMode === 'student' ? 'Apply / Open' : 'Open Workspace'} <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                </button>
              ))}
            </div>
          </SectionCard>
        </>
      )}

      {activeTab === 'nodues' && (
        <div className="space-y-5">
          <SectionCard
            title={viewMode === 'student' ? 'My Graduation No-Dues Clearance' : 'Graduation No-Dues Clearance Engine'}
            subtitle="Aggregates Library books/fines, Sports gear, Hostel room/fines, and Mess dues under one Student ID"
            rightSlot={studentSelectorSlot('nodues-student-select', 'Select student for No-Dues Clearance')}
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-edge bg-subtle/40 p-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-primary text-sm font-bold text-white">
                  {selectedStudent.initials}
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-ink-primary">
                    {selectedStudent.name} ({selectedStudent.rollNo})
                  </div>
                  <div className="text-xs text-ink-secondary">
                    {selectedStudent.residenceType} · {selectedStudent.program} ·{' '}
                    {selectedStudent.residenceType === 'Hosteller' ? `Room ${selectedStudent.hostelRoom}` : 'Commuter'} ·{' '}
                    {selectedStudent.messSubscription}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge tone={clearanceBadgeTone} dot>
                  {clearanceBadgeText}
                </StatusBadge>
                <button
                  type="button"
                  disabled={!clearance.isCleared}
                  title={
                    clearance.isCleared
                      ? 'Download official No-Dues Clearance Certificate PDF'
                      : 'CLEARANCE BLOCKED — Settle pending dues and return all campus assets to unlock PDF'
                  }
                  onClick={() => {
                    if (!clearance.isCleared) return;
                    downloadNoDuesCertificatePdf(selectedStudent, clearance);
                    pushToast({
                      title: 'Graduation No-Dues Certificate Downloaded',
                      description: `Downloaded No-Dues-Certificate-${selectedStudent.rollNo}.pdf for ${selectedStudent.name}.`,
                      tone: 'success',
                    });
                  }}
                  className="btn-erp-primary text-[11px] disabled:cursor-not-allowed"
                >
                  Download No-Dues PDF
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-edge p-3.5">
                <div className="text-xs font-semibold">1. Library Clearance</div>
                <div className="mt-1 text-[11px] text-ink-secondary">
                  Unreturned Books: {clearance.unreturnedBooks.length} · Pending Fines: {clearance.pendingLibraryFees.length}
                </div>
                <div className="mt-2">
                  <StatusBadge
                    tone={
                      clearance.unreturnedBooks.length === 0 && clearance.pendingLibraryFees.length === 0
                        ? 'success'
                        : 'warning'
                    }
                  >
                    {clearance.unreturnedBooks.length === 0 && clearance.pendingLibraryFees.length === 0
                      ? 'Cleared'
                      : 'Pending Return/Fine'}
                  </StatusBadge>
                </div>
              </div>
              <div className="rounded-xl border border-edge p-3.5">
                <div className="text-xs font-semibold">2. Sports Gear Clearance</div>
                <div className="mt-1 text-[11px] text-ink-secondary">
                  Unreturned Equipment: {clearance.unreturnedGear.length} · Teams:{' '}
                  {selectedStudent.sportsTeams.join(', ') || 'None'}
                </div>
                <div className="mt-2">
                  <StatusBadge
                    tone={
                      clearance.unreturnedGear.length === 0 && clearance.pendingSportsFees.length === 0
                        ? 'success'
                        : 'warning'
                    }
                  >
                    {clearance.unreturnedGear.length === 0 && clearance.pendingSportsFees.length === 0
                      ? 'Cleared'
                      : 'Gear / Fine Pending'}
                  </StatusBadge>
                </div>
              </div>
              <div className="rounded-xl border border-edge p-3.5">
                <div className="text-xs font-semibold">3. Hostel Asset & Fines</div>
                <div className="mt-1 text-[11px] text-ink-secondary">
                  {selectedStudent.residenceType === 'Day Scholar'
                    ? 'Day Scholar — Non-Resident (Exempt)'
                    : `Room ${selectedStudent.hostelRoom} · Hostel Dues: ${clearance.pendingHostelFees.length}`}
                </div>
                <div className="mt-2">
                  <StatusBadge tone={clearance.pendingHostelFees.length > 0 ? 'danger' : 'success'}>
                    {selectedStudent.residenceType === 'Day Scholar'
                      ? 'Exempt (Cleared)'
                      : clearance.pendingHostelFees.length > 0
                      ? 'Fine Pending'
                      : 'Cleared'}
                  </StatusBadge>
                </div>
              </div>
              <div className="rounded-xl border border-edge p-3.5">
                <div className="text-xs font-semibold">4. Mess Prepaid Wallet</div>
                <div className="mt-1 text-[11px] text-ink-secondary">
                  Balance: {maskValue(`₹${selectedStudent.messWalletBalance}`)}
                </div>
                <div className="mt-2">
                  <StatusBadge tone={clearance.pendingMessFees.length > 0 ? 'warning' : 'success'}>
                    {clearance.pendingMessFees.length > 0 ? 'Mess Dues Pending' : 'Active / Settled'}
                  </StatusBadge>
                </div>
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title={viewMode === 'student' ? 'My Fee Ledger (All Modules)' : 'Central Student Fee Ledger (All Modules)'}
            subtitle={
              viewMode === 'student'
                ? `Showing fee, fine, and auto-rebate records strictly for ${activeStudent.name} (${activeStudent.rollNo})`
                : 'Settle dues in one click to unlock No-Dues Clearance'
            }
            rightSlot={
              viewMode === 'student' && clearance.pendingFees.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setActiveReceipt(null);
                    setPayModalItems(clearance.pendingFees);
                  }}
                  className="btn-erp-primary text-[11px]"
                >
                  <CreditCard className="h-3.5 w-3.5" /> Pay All Pending ({maskValue(`₹${clearance.monetaryDuesTotal}`)})
                </button>
              ) : undefined
            }
          >
            {visibleFeeLedger.length === 0 ? (
              <div className="rounded-xl border border-status-success-border bg-status-success-bg p-4 text-center text-xs font-medium text-status-success-text">
                No pending or historical fee entries recorded for {activeStudent.name} ({activeStudent.rollNo}).
              </div>
            ) : (
              <div className="space-y-2">
                {visibleFeeLedger.map((f) => (
                  <div
                    key={f.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-edge p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge tone="info">{f.module}</StatusBadge>
                        <span className="text-xs font-semibold text-ink-primary">{f.studentName}</span>
                        <StatusBadge tone={f.status === 'Pending' ? 'danger' : 'success'}>{f.status}</StatusBadge>
                      </div>
                      <div className="mt-0.5 break-words text-[11px] text-ink-secondary">
                        {maskFeeDescription(f, privacyMode)} · {f.date}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-xs font-bold tabular-nums">
                        {maskValue(`₹${Math.abs(f.amount)}`)}
                      </span>
                      {f.status === 'Pending' &&
                        (viewMode === 'student' ? (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveReceipt(null);
                              setPayModalItems([f]);
                            }}
                            className="btn-erp-primary px-2.5 py-1 text-[11px]"
                          >
                            <CreditCard className="h-3.5 w-3.5" /> Pay Now
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => payFeeItem(f.id)}
                            className="btn-erp-primary px-2.5 py-1 text-[11px]"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Pay & Clear
                          </button>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </div>
      )}

      {activeTab === 'student360' && (
        <div className="space-y-5">
          {/* 1. Unified Identity & Residence Summary */}
          <SectionCard
            title="Unified Student 360° Dossier"
            subtitle="Complete academic, residential, operational, and audit profile under one Unified Student ID"
            rightSlot={studentSelectorSlot('dossier-student-select', 'Select student profile for Student Dossier')}
          >
            <div className="flex flex-col gap-4 rounded-xl border border-edge bg-subtle/40 p-4 md:flex-row md:items-center md:justify-between">
              <div className="flex min-w-0 items-start gap-3.5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent-primary text-sm font-bold text-white">
                  {selectedStudent.initials}
                </span>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-ink-primary">{selectedStudent.name}</h3>
                    <StatusBadge tone="info">{selectedStudent.id}</StatusBadge>
                    <StatusBadge tone={selectedStudent.residenceType === 'Hosteller' ? 'info' : 'neutral'}>
                      {selectedStudent.residenceType}
                    </StatusBadge>
                  </div>
                  <div className="text-xs text-ink-secondary">
                    Roll: <strong>{selectedStudent.rollNo}</strong> · {selectedStudent.department} · {selectedStudent.program} (Year {selectedStudent.year})
                  </div>
                  <div className="text-[11px] text-ink-secondary">
                    Email: {maskPII(selectedStudent.email, 'email')} · Phone: {maskPII(selectedStudent.phone, 'phone')}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge tone={clearanceBadgeTone} dot>
                  {clearanceBadgeText}
                </StatusBadge>
                <button
                  type="button"
                  onClick={() => setActiveTab('nodues')}
                  className="btn-erp-secondary text-[11px]"
                >
                  Open No-Dues Clearance
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-edge p-3.5 text-xs">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Residence & Room</div>
                <div className="mt-1 font-semibold text-ink-primary">{selectedStudent.residenceType}</div>
                <div className="mt-0.5 text-[11px] text-ink-secondary">
                  {selectedStudent.residenceType === 'Hosteller'
                    ? `${selectedStudent.hostelBlock} · Room ${selectedStudent.hostelRoom} (${selectedStudent.hostelBed})`
                    : 'Room: N/A (Commuter)'}
                </div>
              </div>
              <div className="rounded-xl border border-edge p-3.5 text-xs">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Guardian Contact</div>
                <div className="mt-1 font-semibold text-ink-primary">{selectedStudent.guardianName}</div>
                <div className="mt-0.5 flex items-center gap-1 text-[11px] text-ink-secondary">
                  <Phone className="h-3 w-3 shrink-0" />
                  <span>{maskPII(selectedStudent.guardianPhone, 'phone')}</span>
                </div>
              </div>
              <div className="rounded-xl border border-edge p-3.5 text-xs">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Medical & Allergy Note</div>
                <div className="mt-1 font-semibold text-ink-primary">Blood Group: {selectedStudent.bloodGroup}</div>
                <div className="mt-0.5 text-[11px] text-ink-secondary">
                  {maskPII(selectedStudent.medicalNotes, 'medical')}
                </div>
              </div>
              <div className="rounded-xl border border-edge p-3.5 text-xs">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Academic & Co-Curricular</div>
                <div className="mt-1 font-semibold text-ink-primary">
                  {selectedStudent.libraryRole} · {selectedStudent.coCurricularCredits.toFixed(1)} Credits
                </div>
                <div className="mt-0.5 text-[11px] text-ink-secondary">
                  {selectedStudent.bookBankEligible ? 'Book-Bank Eligible ✓' : 'Standard Library Quota'}
                </div>
              </div>
            </div>
          </SectionCard>

          {/* 2. 4-Module Operational Snapshot */}
          <SectionCard
            title="4-Module Operational Snapshot"
            subtitle="Live operational footprint across Library, Sports & Fitness, Hostel, and Mess & Dining"
          >
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Library Snapshot */}
              <div className="rounded-xl border border-edge p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-accent-primary" />
                    <h4 className="text-sm font-semibold text-ink-primary">Library Operations</h4>
                  </div>
                  <StatusBadge tone={selectedStudent.libraryBlocked || dossierOverdueCount > 0 ? 'danger' : 'success'}>
                    {selectedStudent.libraryBlocked ? 'Borrowing Blocked' : 'Account Active'}
                  </StatusBadge>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                  <div className="rounded-lg bg-subtle/50 p-2">
                    <div className="text-[10px] text-ink-muted">Issued Books</div>
                    <div className="font-bold tabular-nums">{dossierLibraryLoans.length}</div>
                  </div>
                  <div className="rounded-lg bg-subtle/50 p-2">
                    <div className="text-[10px] text-ink-muted">Holds</div>
                    <div className="font-bold tabular-nums">{dossierLibraryHolds.length}</div>
                  </div>
                  <div className="rounded-lg bg-subtle/50 p-2">
                    <div className="text-[10px] text-ink-muted">Overdue</div>
                    <div className="font-bold tabular-nums">{dossierOverdueCount}</div>
                  </div>
                  <div className="rounded-lg bg-subtle/50 p-2">
                    <div className="text-[10px] text-ink-muted">Accrued Fines</div>
                    <div className="font-bold tabular-nums">{maskValue(`₹${dossierLibraryFines}`)}</div>
                  </div>
                </div>
                <div className="mt-3 space-y-1.5 text-[11px] text-ink-secondary">
                  {dossierLibraryLoans.length === 0 ? (
                    <div>No active issued books on account.</div>
                  ) : (
                    dossierLibraryLoans.map((l) => (
                      <div key={l.id} className="flex flex-wrap items-center justify-between gap-1 rounded-lg border border-edge px-2.5 py-1.5">
                        <span className="font-medium text-ink-primary">{l.bookTitle}</span>
                        <span>Due {l.dueDate} ({l.status})</span>
                      </div>
                    ))
                  )}
                  {dossierLibraryHolds.map((h) => (
                    <div key={h.id} className="flex flex-wrap items-center justify-between gap-1 rounded-lg border border-edge bg-subtle/30 px-2.5 py-1.5">
                      <span>Hold: {h.bookTitle}</span>
                      <StatusBadge tone={h.status === 'Ready for Pickup' ? 'success' : 'info'}>{h.status}</StatusBadge>
                    </div>
                  ))}
                </div>
              </div>

              {/* Sports & Fitness Snapshot */}
              <div className="rounded-xl border border-edge p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Dumbbell className="h-4 w-4 text-accent-primary" />
                    <h4 className="text-sm font-semibold text-ink-primary">Sports & Fitness</h4>
                  </div>
                  <StatusBadge tone={acwrStatus.tone}>{acwrStatus.label}</StatusBadge>
                </div>
                <div className="mt-3 space-y-2 text-xs">
                  <div className="rounded-lg bg-subtle/50 p-2.5">
                    <div className="text-[11px] text-ink-muted">Varsity Teams & Gym Pass</div>
                    <div className="mt-0.5 font-medium text-ink-primary">
                      {selectedStudent.sportsTeams.join(', ') || 'Open Recreation'} · Gym:{' '}
                      {selectedStudent.gymActive ? 'Active' : 'Inactive'}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-lg bg-subtle/50 p-2">
                      <div className="text-[10px] text-ink-muted">Checked-Out Gear</div>
                      <div className="font-bold tabular-nums">{clearance.unreturnedGear.length}</div>
                    </div>
                    <div className="rounded-lg bg-subtle/50 p-2">
                      <div className="text-[10px] text-ink-muted">Facility Bookings</div>
                      <div className="font-bold tabular-nums">{dossierSportsBookings.length}</div>
                    </div>
                  </div>
                  {clearance.unreturnedGear.map((g) => (
                    <div key={g.id} className="flex flex-wrap items-center justify-between gap-1 rounded-lg border border-edge px-2.5 py-1.5 text-[11px]">
                      <span className="font-medium text-ink-primary">{g.qty}× {g.equipmentName}</span>
                      <StatusBadge tone={g.status === 'Overdue' ? 'danger' : 'warning'}>{g.status}</StatusBadge>
                    </div>
                  ))}
                  {dossierInjuries.map((inj) => (
                    <div key={inj.id} className="rounded-lg border border-status-warning-border bg-status-warning-bg px-2.5 py-1.5 text-[11px]">
                      <span className="font-semibold text-ink-primary">
                        {inj.sport}: {maskPII(inj.injuryType, 'medical')}
                      </span>{' '}
                      · {inj.clearanceStatus}
                    </div>
                  ))}
                </div>
              </div>

              {/* Hostel Snapshot */}
              <div className="rounded-xl border border-edge p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-accent-primary" />
                    <h4 className="text-sm font-semibold text-ink-primary">Hostel & Gate Records</h4>
                  </div>
                  <StatusBadge tone={selectedStudent.residenceType === 'Day Scholar' ? 'neutral' : 'info'}>
                    {selectedStudent.residenceType === 'Day Scholar' ? 'Non-Resident' : `Room ${selectedStudent.hostelRoom}`}
                  </StatusBadge>
                </div>
                {selectedStudent.residenceType === 'Day Scholar' ? (
                  <div className="mt-3 rounded-lg border border-edge bg-subtle/40 p-3 text-xs text-ink-secondary">
                    Day Scholar commuter — exempt from Hostel room allotment, asset inspection, night roll-call, and curfew rules.
                  </div>
                ) : (
                  <div className="mt-3 space-y-2 text-xs">
                    <div className="grid grid-cols-3 gap-2">
                      <div className="rounded-lg bg-subtle/50 p-2">
                        <div className="text-[10px] text-ink-muted">Room Assets</div>
                        <div className="font-semibold text-ink-primary">{dossierRoom?.assetsCondition ?? 'Inspected OK'}</div>
                      </div>
                      <div className="rounded-lg bg-subtle/50 p-2">
                        <div className="text-[10px] text-ink-muted">Outpasses</div>
                        <div className="font-bold tabular-nums">{dossierGatePasses.length}</div>
                      </div>
                      <div className="rounded-lg bg-subtle/50 p-2">
                        <div className="text-[10px] text-ink-muted">Open Tickets</div>
                        <div className="font-bold tabular-nums">
                          {dossierTickets.filter((t) => t.status !== 'Resolved').length}
                        </div>
                      </div>
                    </div>
                    {dossierGatePasses.map((gp) => (
                      <div key={gp.id} className="flex flex-wrap items-center justify-between gap-1 rounded-lg border border-edge px-2.5 py-1.5 text-[11px]">
                        <span>{gp.type} ({gp.fromDate} → {gp.toDate})</span>
                        <StatusBadge tone={gp.status === 'Late Return' ? 'danger' : gp.status === 'Approved' ? 'success' : 'info'}>
                          {gp.status}
                        </StatusBadge>
                      </div>
                    ))}
                    {dossierDiscipline.length > 0 && (
                      <div className="space-y-1">
                        {dossierDiscipline.map((c) => (
                          <div key={c.id} className="flex flex-wrap items-center justify-between gap-1 rounded-lg border border-status-danger-border bg-status-danger-bg px-2.5 py-1.5 text-[11px]">
                            <span className="flex items-center gap-1 text-ink-primary">
                              <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-status-danger-text" />
                              {maskPII(c.incident, 'discipline')}
                            </span>
                            <StatusBadge tone="danger">{c.severity}</StatusBadge>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Mess & Dining Snapshot */}
              <div className="rounded-xl border border-edge p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <UtensilsCrossed className="h-4 w-4 text-accent-primary" />
                    <h4 className="text-sm font-semibold text-ink-primary">Mess & Dining</h4>
                  </div>
                  <StatusBadge tone="success">{selectedStudent.ecoCoins} Eco-Coins</StatusBadge>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-subtle/50 p-2.5">
                    <div className="text-[10px] text-ink-muted">Dietary Plan</div>
                    <div className="mt-0.5 font-semibold text-ink-primary">{selectedStudent.messPlan}</div>
                    <div className="text-[11px] text-ink-secondary">{selectedStudent.messSubscription}</div>
                  </div>
                  <div className="rounded-lg bg-subtle/50 p-2.5">
                    <div className="text-[10px] text-ink-muted">Prepaid Wallet</div>
                    <div className="mt-0.5 text-sm font-bold tabular-nums text-ink-primary">
                      {maskValue(`₹${selectedStudent.messWalletBalance.toLocaleString()}`)}
                    </div>
                    <div className="text-[11px] text-ink-secondary">
                      Auto-Rebates: {dossierMessRebates.length} ({maskValue(`₹${dossierMessRebateTotal}`)})
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </SectionCard>

          {/* 3. Student-Filtered Chronological Audit Timeline */}
          <SectionCard
            title={`Student Audit Timeline — ${selectedStudent.name}`}
            subtitle="Cross-module approvals, fines, welfare syncs, and waivers filtered to this student ID"
          >
            {studentAuditLogs.length === 0 ? (
              <div className="rounded-xl border border-edge bg-subtle/40 p-4 text-center text-xs text-ink-secondary">
                No cross-module audit timeline events recorded yet for {selectedStudent.name} ({selectedStudent.rollNo}).
              </div>
            ) : (
              <div className="space-y-2">
                {studentAuditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-edge px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <StatusBadge tone="info">{log.module}</StatusBadge>
                        <span className="break-all font-mono text-[11px] font-bold text-ink-primary sm:break-normal">
                          {log.action}
                        </span>
                        <span className="text-ink-secondary">
                          by {log.actor} ({log.role})
                        </span>
                      </div>
                      <div className="mt-1 break-words text-[11px] text-ink-secondary">
                        {maskAuditDetail(log.detail, privacyMode)}
                      </div>
                    </div>
                    <span className="shrink-0 text-[11px] tabular-nums text-ink-muted">{log.timestamp}</span>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </div>
      )}

      {activeTab === 'audit' && (
        <div className="space-y-5">
          <SectionCard
            title="Cross-Module Automation Rules & Simulator"
            subtitle="Toggle automations, tune thresholds, and run live simulated cascades across departments"
            rightSlot={
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge tone="info">
                  {activeRulesCount} / {automationRules.length} Active
                </StatusBadge>
                <button
                  type="button"
                  onClick={() => setRbacModalOpen(true)}
                  className="btn-erp-secondary text-[11px]"
                >
                  <ShieldCheck className="h-3.5 w-3.5" /> Role & Permissions Matrix
                </button>
              </div>
            }
          >
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {automationRules.map((rule) => (
                <div key={rule.id} className="flex flex-col justify-between rounded-xl border border-edge p-4">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-ink-primary">{rule.title}</span>
                      <button
                        type="button"
                        onClick={() => toggleAutomationRule(rule.id)}
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                          rule.enabled
                            ? 'border-status-success-border bg-status-success-bg text-status-success-text'
                            : 'border-edge bg-subtle text-ink-secondary'
                        }`}
                      >
                        {rule.enabled ? 'Active' : 'Paused'}
                      </button>
                    </div>
                    <p className="mt-1.5 text-[11px] text-ink-secondary">{rule.description}</p>
                    {(rule.thresholdLabel || rule.secondaryLabel) && (
                      <div className="mt-3 flex flex-wrap gap-3 text-[11px]">
                        {rule.thresholdLabel && (
                          <label className="flex items-center gap-1.5 text-ink-secondary">
                            <span>{rule.thresholdLabel}:</span>
                            <input
                              type="number"
                              step={rule.key === 'injury_welfare' ? '0.1' : '1'}
                              value={rule.thresholdValue ?? 0}
                              onChange={(e) =>
                                updateAutomationRuleThreshold(rule.id, 'thresholdValue', Number(e.target.value))
                              }
                              className="field-control h-7 w-16 px-2 text-center"
                            />
                          </label>
                        )}
                        {rule.secondaryLabel && (
                          <label className="flex items-center gap-1.5 text-ink-secondary">
                            <span>{rule.secondaryLabel}:</span>
                            <input
                              type="number"
                              value={rule.secondaryValue ?? 0}
                              onChange={(e) =>
                                updateAutomationRuleThreshold(rule.id, 'secondaryValue', Number(e.target.value))
                              }
                              className="field-control h-7 w-20 px-2 text-center"
                            />
                          </label>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="mt-3 flex justify-end">
                    <button
                      type="button"
                      onClick={() => simulateAutomationRule(rule.id)}
                      className="btn-erp-secondary px-3 py-1 text-[11px]"
                    >
                      <Play className="h-3 w-3" /> Simulate Trigger
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard
            title="Immutable Cross-ERP Audit Trail"
            subtitle="Every approval, waiver, fine, injury sync & safety checklist recorded"
            rightSlot={<StatusBadge tone="neutral">Storage: Client Demo (localStorage) · Backend Adapter Ready</StatusBadge>}
          >
            <div className="space-y-2">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-edge px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <StatusBadge tone="info">{log.module}</StatusBadge>
                      <span className="break-all font-mono text-[11px] font-bold text-ink-primary sm:break-normal">
                        {log.action}
                      </span>
                      <span className="text-ink-secondary">
                        by {log.actor} ({log.role})
                      </span>
                    </div>
                    <div className="mt-1 break-words text-[11px] text-ink-secondary">
                      {maskAuditDetail(log.detail, privacyMode)}
                    </div>
                  </div>
                  <span className="shrink-0 text-[11px] tabular-nums text-ink-muted">{log.timestamp}</span>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      )}

      {/* STUDENT SELF-SERVICE PAYMENT & RECEIPT MODAL */}
      <Modal
        open={!!payModalItems || !!activeReceipt}
        onClose={() => {
          setPayModalItems(null);
          setActiveReceipt(null);
        }}
        title={activeReceipt ? 'Payment Confirmed & Digital Receipt' : 'Settle Campus Fee Dues'}
        subtitle={
          activeReceipt
            ? `Transaction ${activeReceipt.transactionId} · ${activeReceipt.timestamp}`
            : `${selectedStudent.name} (${selectedStudent.rollNo})`
        }
      >
        {activeReceipt ? (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl border border-status-success-border bg-status-success-bg p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-status-success-text">PAYMENT VERIFIED ✓</span>
                <span className="font-mono text-[11px] font-semibold">{activeReceipt.transactionId}</span>
              </div>
              <div className="mt-1 text-[11px] text-ink-secondary">
                Paid <strong>{maskValue(`₹${activeReceipt.amount}`)}</strong> via <strong>{activeReceipt.method}</strong>
              </div>
            </div>
            <div className="space-y-1.5">
              {activeReceipt.items.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between rounded-lg border border-edge px-3 py-2">
                  <span>
                    <strong className="text-accent-primary">[{item.module}]</strong> {item.description}
                  </span>
                  <span className="font-semibold tabular-nums">{maskValue(`₹${item.amount}`)}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => downloadPaymentReceiptPdf(activeReceipt)}
                className="btn-erp-primary text-[11px]"
              >
                <Download className="h-3.5 w-3.5" /> Download Receipt
              </button>
            </div>
          </div>
        ) : payModalItems ? (
          <div className="space-y-4 text-xs">
            <div className="space-y-1.5">
              {payModalItems.map((item) => (
                <div key={item.id} className="flex items-center justify-between rounded-lg border border-edge px-3 py-2">
                  <span>
                    <strong className="text-accent-primary">[{item.module}]</strong> {item.description}
                  </span>
                  <span className="font-bold tabular-nums">{maskValue(`₹${item.amount}`)}</span>
                </div>
              ))}
              <div className="flex items-center justify-between rounded-lg bg-subtle/60 px-3 py-2 font-bold">
                <span>Total Payable</span>
                <span className="tabular-nums">{maskValue(`₹${payModalTotal}`)}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col justify-between rounded-xl border border-edge p-3.5">
                <div>
                  <div className="font-semibold text-ink-primary">1. UPI QR / Instant Pay</div>
                  <div className="mt-2 flex flex-col items-center rounded-lg border border-edge bg-white p-2.5 text-slate-900">
                    <QrCodeSvg value={`upi://pay?pa=kaaryan.erp@okicici&am=${payModalTotal}`} size={84} />
                    <span className="mt-1 font-mono text-[10px]">kaaryan.erp@okicici</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const receipt = settleStudentFees(
                      selectedStudent.id,
                      payModalItems.map((i) => i.id),
                      'UPI'
                    );
                    if (receipt) {
                      setPayModalItems(null);
                      setActiveReceipt(receipt);
                    }
                  }}
                  className="btn-erp-primary mt-3 w-full text-[11px]"
                >
                  Confirm UPI Payment
                </button>
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-edge p-3.5">
                <div>
                  <div className="flex items-center gap-1.5 font-semibold text-ink-primary">
                    <Wallet className="h-4 w-4 text-accent-primary" /> 2. Mess Prepaid Wallet
                  </div>
                  <div className="mt-2 rounded-lg bg-subtle/50 p-3">
                    <div className="text-[11px] text-ink-secondary">Available Wallet Balance</div>
                    <div className="mt-0.5 text-lg font-bold tabular-nums text-ink-primary">
                      {maskValue(`₹${selectedStudent.messWalletBalance}`)}
                    </div>
                  </div>
                  {selectedStudent.messWalletBalance < payModalTotal && (
                    <div className="mt-2 text-[11px] text-status-danger-text">
                      Insufficient wallet balance for this payment.
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  disabled={selectedStudent.messWalletBalance < payModalTotal}
                  onClick={() => {
                    const receipt = settleStudentFees(
                      selectedStudent.id,
                      payModalItems.map((i) => i.id),
                      'Mess Wallet'
                    );
                    if (receipt) {
                      setPayModalItems(null);
                      setActiveReceipt(receipt);
                    }
                  }}
                  className="btn-erp-secondary mt-3 w-full text-[11px] disabled:cursor-not-allowed"
                >
                  Deduct from Mess Wallet
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* ROLE & PERMISSIONS MATRIX MODAL */}
      <Modal
        open={rbacModalOpen}
        onClose={() => setRbacModalOpen(false)}
        title="RBAC Role & Permissions Matrix"
        subtitle="6 Unified Campus Personas · Storage: Client Demo (localStorage) · Backend Adapter Ready"
        maxWidth="max-w-3xl"
      >
        <div className="space-y-3">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-edge bg-subtle/60 text-[11px] font-semibold uppercase text-ink-secondary">
                  <th className="px-3 py-2">Role</th>
                  <th className="px-3 py-2">View</th>
                  <th className="px-3 py-2">Create / Edit</th>
                  <th className="px-3 py-2">Approve / Waive</th>
                  <th className="px-3 py-2">Export</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-edge">
                {RBAC_MATRIX.map((row) => (
                  <tr key={row.role}>
                    <td className="px-3 py-2 font-semibold text-ink-primary">
                      <div>{row.role}</div>
                      <div className="text-[10px] font-normal text-ink-muted">{row.scope}</div>
                    </td>
                    <td className="px-3 py-2 text-[11px] text-ink-secondary">{row.view}</td>
                    <td className="px-3 py-2 text-[11px] text-ink-secondary">{row.edit}</td>
                    <td className="px-3 py-2 text-[11px] text-ink-secondary">{row.approve}</td>
                    <td className="px-3 py-2 text-[11px] text-ink-secondary">{row.export}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Modal>
    </div>
  );
}
