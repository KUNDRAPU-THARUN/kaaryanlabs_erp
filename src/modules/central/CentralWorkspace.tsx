import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  GraduationCap,
  History,
  IndianRupee,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useERP } from '@/context/ERPContext';
import {
  HeroBanner,
  KpiCard,
  SectionCard,
  StatusBadge,
} from '@/components/erp/UIComponents';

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
    equipmentLoans,
    auditLogs,
    payFeeItem,
    maskValue,
    pushToast,
  } = useERP();

  const [selectedStudentId, setSelectedStudentId] = useState(students[5]?.id ?? 'STU-106');

  const pendingDuesTotal = useMemo(
    () => feeLedger.filter((f) => f.status === 'Pending').reduce((s, f) => s + f.amount, 0),
    [feeLedger]
  );

  const selectedStudent =
    viewMode === 'student'
      ? activeStudent
      : students.find((s) => s.id === selectedStudentId) ?? students[0];
  const studentPendingFees = feeLedger.filter(
    (f) => f.studentId === selectedStudent.id && f.status === 'Pending'
  );
  const studentUnreturnedBooks = loans.filter(
    (l) => l.memberId === selectedStudent.id && l.status !== 'Returned'
  );
  const studentUnreturnedGear = equipmentLoans.filter(
    (e) => e.studentId === selectedStudent.id && (e.status === 'Issued' || e.status === 'Overdue')
  );

  const noDuesCleared =
    studentPendingFees.length === 0 &&
    studentUnreturnedBooks.length === 0 &&
    studentUnreturnedGear.length === 0;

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
                ? `${activeStudent.program} · Room ${activeStudent.hostelRoom} · ${activeStudent.messPlan} · ${activeStudent.coCurricularCredits} Co-Curricular Credits`
                : 'Unified Student ID connecting Library, Sports & Fitness, Hostel Warden, and Mess & Dining'
            }
            liveLabel={viewMode === 'student' ? 'Unified Student ID' : 'All 4 Modules Synced'}
            liveTitle={
              viewMode === 'student'
                ? noDuesCleared
                  ? 'No-Dues Cleared ✓ · All 4 Campus Services Active'
                  : `${studentPendingFees.length} Pending Dues · Settle in 1 Click`
                : `${students.length} Sample Profiles · ${auditLogs.length} Audited Events · Zero Silos`
            }
            ctaLabel={viewMode === 'student' ? 'View My No-Dues & Fees' : 'Open No-Dues Clearance Engine'}
            onCtaClick={() => setActiveTab('nodues')}
          />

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
              value={`${students.filter((st) => feeLedger.every((f) => f.studentId !== st.id || f.status !== 'Pending')).length} / ${students.length}`}
              subtitle="Real-time graduation & transfer clearance"
              icon={FileCheck2}
              tone="success"
              onClick={() => setActiveTab('nodues')}
            />
            <KpiCard
              label="Cross-Module Automations"
              value="4 Active"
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

          <SectionCard title="Smart Campus Live Telemetry Pulse" subtitle="AI & IoT differentiators across all 4 university modules">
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

      {(activeTab === 'nodues' || activeTab === 'student360') && (
        <div className="space-y-5">
          <SectionCard
            title="Unified Student 360° & Graduation No-Dues Clearance"
            subtitle="Aggregates Library books/fines, Sports gear, Hostel room/fines, and Mess dues under one Student ID"
            rightSlot={
              viewMode === 'admin' ? (
                <select
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="field-control h-9 px-3"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.rollNo} — {s.name}
                    </option>
                  ))}
                </select>
              ) : (
                <StatusBadge tone="info">{activeStudent.rollNo}</StatusBadge>
              )
            }
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-edge bg-subtle/40 p-4">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent-primary text-sm font-bold text-white">
                  {selectedStudent.initials}
                </span>
                <div>
                  <div className="text-sm font-bold text-ink-primary">
                    {selectedStudent.name} ({selectedStudent.rollNo})
                  </div>
                  <div className="text-xs text-ink-secondary">
                    {selectedStudent.residenceType} · {selectedStudent.program} · {selectedStudent.residenceType === 'Hosteller' ? `Room ${selectedStudent.hostelRoom}` : 'Commuter'} · {selectedStudent.messSubscription}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge tone={noDuesCleared ? 'success' : 'danger'} dot>
                  {noDuesCleared ? 'NO-DUES CLEARED ✓' : 'CLEARANCE BLOCKED'}
                </StatusBadge>
                {noDuesCleared && (
                  <button
                    type="button"
                    onClick={() =>
                      pushToast({
                        title: 'Graduation No-Dues Certificate Generated',
                        description: `Signed digital certificate issued for ${selectedStudent.name}.`,
                        tone: 'success',
                      })
                    }
                    className="btn-erp-primary text-[11px]"
                  >
                    Download No-Dues PDF
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-edge p-3.5">
                <div className="text-xs font-semibold">1. Library Clearance</div>
                <div className="mt-1 text-[11px] text-ink-secondary">
                  Unreturned Books: {studentUnreturnedBooks.length} · Pending Fines:{' '}
                  {studentPendingFees.filter((f) => f.module === 'Library').length}
                </div>
                <div className="mt-2">
                  <StatusBadge tone={studentUnreturnedBooks.length === 0 ? 'success' : 'warning'}>
                    {studentUnreturnedBooks.length === 0 ? 'Cleared' : 'Pending Return/Fine'}
                  </StatusBadge>
                </div>
              </div>
              <div className="rounded-xl border border-edge p-3.5">
                <div className="text-xs font-semibold">2. Sports Gear Clearance</div>
                <div className="mt-1 text-[11px] text-ink-secondary">
                  Unreturned Equipment: {studentUnreturnedGear.length} · Teams: {selectedStudent.sportsTeams.join(', ')}
                </div>
                <div className="mt-2">
                  <StatusBadge tone={studentUnreturnedGear.length === 0 ? 'success' : 'warning'}>
                    {studentUnreturnedGear.length === 0 ? 'Cleared' : 'Gear Pending'}
                  </StatusBadge>
                </div>
              </div>
              <div className="rounded-xl border border-edge p-3.5">
                <div className="text-xs font-semibold">3. Hostel Asset & Fines</div>
                <div className="mt-1 text-[11px] text-ink-secondary">
                  {selectedStudent.residenceType === 'Day Scholar'
                    ? 'Day Scholar — Non-Resident (Exempt)'
                    : `Room ${selectedStudent.hostelRoom} · Hostel Dues: ${studentPendingFees.filter((f) => f.module === 'Hostel').length}`}
                </div>
                <div className="mt-2">
                  <StatusBadge
                    tone={studentPendingFees.some((f) => f.module === 'Hostel') ? 'danger' : 'success'}
                  >
                    {selectedStudent.residenceType === 'Day Scholar'
                      ? 'Exempt (Cleared)'
                      : studentPendingFees.some((f) => f.module === 'Hostel')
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
                  <StatusBadge tone="success">Active / Settled</StatusBadge>
                </div>
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Central Student Fee Ledger (All Modules)" subtitle="Settle dues in one click to unlock No-Dues Clearance">
            <div className="space-y-2">
              {feeLedger.map((f) => (
                <div key={f.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-edge p-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <StatusBadge tone="info">{f.module}</StatusBadge>
                      <span className="text-xs font-semibold text-ink-primary">{f.studentName}</span>
                      <StatusBadge tone={f.status === 'Pending' ? 'danger' : 'success'}>{f.status}</StatusBadge>
                    </div>
                    <div className="mt-0.5 text-[11px] text-ink-secondary">{f.description} · {f.date}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold tabular-nums">
                      {maskValue(`₹${Math.abs(f.amount)}`)}
                    </span>
                    {f.status === 'Pending' && (
                      <button type="button" onClick={() => payFeeItem(f.id)} className="btn-erp-primary px-2.5 py-1 text-[11px]">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Pay & Clear
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      )}

      {activeTab === 'audit' && (
        <SectionCard title="Immutable Cross-ERP Audit Trail" subtitle="Every approval, waiver, fine, injury sync & safety checklist recorded">
          <div className="space-y-2">
            {auditLogs.map((log) => (
              <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-edge px-3.5 py-2.5 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <StatusBadge tone="info">{log.module}</StatusBadge>
                    <span className="font-mono text-[11px] font-bold text-ink-primary">{log.action}</span>
                    <span className="text-ink-secondary">by {log.actor} ({log.role})</span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-ink-secondary">{log.detail}</div>
                </div>
                <span className="text-[11px] tabular-nums text-ink-muted">{log.timestamp}</span>
              </div>
            ))}
          </div>
        </SectionCard>
      )}
    </div>
  );
}
