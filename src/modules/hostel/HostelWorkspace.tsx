import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BedDouble,
  BellRing,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  KeyRound,
  Package,
  Plus,
  QrCode,
  ShieldAlert,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useERP } from '@/context/ERPContext';
import {
  AlertStripBanner,
  HeroBanner,
  KpiCard,
  Modal,
  SectionCard,
  StatusBadge,
} from '@/components/erp/UIComponents';
import { DisciplineCase, GatePassRequest, HostelRoom, MaintenanceTicket } from '@/types/erp';
import { getHostelResidents } from '@/utils/erpHelpers';
import { QrScanSimulatorModal } from '@/components/erp/QrScanSimulatorModal';

const OCCUPANCY_TREND = [
  { month: 'Aug', occupied: 96, leave: 4 },
  { month: 'Sep', occupied: 95, leave: 5 },
  { month: 'Oct', occupied: 91, leave: 9 },
  { month: 'Nov', occupied: 88, leave: 12 },
  { month: 'Dec', occupied: 94, leave: 6 },
];

const TICKET_MTTR = [
  { category: 'Electrical', hours: 3.2 },
  { category: 'Plumbing', hours: 4.5 },
  { category: 'Wi-Fi', hours: 2.1 },
  { category: 'Carpentry', hours: 8.4 },
  { category: 'Cleaning', hours: 1.5 },
];

type RollStatus = 'Present' | 'On Leave' | 'In Library' | 'Missing';

export function HostelWorkspace() {
  const {
    activeTab,
    setActiveTab,
    hostelRooms,
    gatePasses,
    tickets,
    visitors,
    parcels,
    disciplineCases,
    students,
    injuries,
    maskValue,
    maskPII,
    approveGatePass,
    verifyGatePassOtp,
    updateGatePassStatus,
    allocateAccessibleRoom,
    updateTicketStatus,
    createTicket,
    registerVisitor,
    checkoutVisitor,
    handoverParcel,
    addDisciplineCase,
    sendEmergencyBroadcast,
    pushToast,
  } = useERP();

  const [blockFilter, setBlockFilter] = useState<'All' | HostelRoom['block']>('All');
  const [selectedRoom, setSelectedRoom] = useState<HostelRoom | null>(null);
  const [qrPass, setQrPass] = useState<string | null>(null);
  const [scanModalOpen, setScanModalOpen] = useState(false);
  const [otpVerifyPass, setOtpVerifyPass] = useState<GatePassRequest | null>(null);
  const [otpInput, setOtpInput] = useState('');

  // Night roll-call state matching reference ERP segmented attendance UX
  const [rollStatus, setRollStatus] = useState<Record<string, RollStatus>>({
    'STU-101': 'Present',
    'STU-102': 'On Leave',
    'STU-103': 'Present',
    'STU-104': 'Present',
    'STU-105': 'In Library',
    'STU-106': 'Present',
  });

  // Ticket modal
  const [ticketOpen, setTicketOpen] = useState(false);
  const [tktRoom, setTktRoom] = useState('A-204');
  const [tktCat, setTktCat] = useState<MaintenanceTicket['category']>('Electrical');
  const [tktPriority, setTktPriority] = useState<MaintenanceTicket['priority']>('High');
  const [tktTitle, setTktTitle] = useState('');

  // Visitor form
  const [visName, setVisName] = useState('');
  const [visRoom, setVisRoom] = useState('A-204');
  const [visPhone, setVisPhone] = useState('+91 98111 22334');
  const [visPurpose, setVisPurpose] = useState('Parent Visit');

  // SOS / Broadcast modal
  const [sosOpen, setSosOpen] = useState(false);
  const [sosTitle, setSosTitle] = useState('Severe Weather & Hostel Curfew Advisory');
  const [sosMsg, setSosMsg] = useState('All residents requested to return inside blocks by 9:30 PM.');

  // Discipline modal
  const [discOpen, setDiscOpen] = useState(false);
  const [discStudentId, setDiscStudentId] = useState(students[2]?.id ?? 'STU-103');
  const [discSeverity, setDiscSeverity] = useState<DisciplineCase['severity']>('Fine Imposed');
  const [discFine, setDiscFine] = useState(500);
  const [discIncident, setDiscIncident] = useState('Noise violation after 11:30 PM quiet hours');

  const totalBeds = useMemo(() => hostelRooms.reduce((s, r) => s + r.capacity, 0), [hostelRooms]);
  const occupiedBeds = useMemo(() => hostelRooms.reduce((s, r) => s + r.occupied, 0), [hostelRooms]);
  const vacantBeds = totalBeds - occupiedBeds;
  const occupancyPct = Math.round((occupiedBeds / Math.max(1, totalBeds)) * 100);
  const pendingLeaves = gatePasses.filter((g) => g.status === 'Pending');
  const openTickets = tickets.filter((t) => t.status !== 'Resolved');
  const slaBreached = tickets.filter((t) => t.status === 'SLA Breached');

  const filteredRooms = hostelRooms.filter((r) => blockFilter === 'All' || r.block === blockFilter);
  const activeSportsRehab = injuries.find((i) => i.needsAccessibleRoom && i.clearanceStatus === 'Active Rehab');

  return (
    <div className="space-y-5">
      {activeTab === 'today' && (
        <>
          <HeroBanner
            title="Today — Chief Hostel Warden (Blocks A, B & C)"
            subtitle={`${occupiedBeds}/${totalBeds} sampled beds occupied (${occupancyPct}%) · Night Curfew: 10:00 PM`}
            liveLabel="Security & Gate Sync"
            liveTitle={`418 Present · ${pendingLeaves.length} Pending Passes · ${slaBreached.length} SLA Breached`}
            ctaLabel="Review Gate Passes"
            onCtaClick={() => setActiveTab('gatepass')}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="Occupancy & Vacant Beds"
              value={`${occupancyPct}% (${vacantBeds} free)`}
              subtitle="Block A: 94% · Block B: 91% · Block C: 97%"
              icon={Building2}
              tone="info"
              onClick={() => setActiveTab('rooms')}
            />
            <KpiCard
              label="Students Present vs. Out"
              value="418 / 42"
              subtitle="In Library (24x7): 14 · Late Return: 1 · Missing: 0"
              icon={UserCheck}
              tone="success"
              onClick={() => setActiveTab('gatepass')}
            />
            <KpiCard
              label="Pending Leave & Gate Passes"
              value={pendingLeaves.length}
              subtitle="Home leaves ≥3d auto-trigger Mess Fee Rebate"
              icon={KeyRound}
              tone={pendingLeaves.length > 0 ? 'warning' : 'success'}
              onClick={() => setActiveTab('gatepass')}
            />
            <KpiCard
              label="Open Complaints & Visitors"
              value={`${openTickets.length} tkt · ${visitors.filter((v) => v.status === 'Inside Campus').length} vis`}
              subtitle={`SLA breached: ${slaBreached.length} · Dues pending: ${maskValue('₹1.85L')}`}
              icon={Wrench}
              tone={slaBreached.length > 0 ? 'danger' : 'warning'}
              onClick={() => setActiveTab('tickets')}
            />
          </div>

          {activeSportsRehab && (
            <AlertStripBanner
              tone="warning"
              badgeText="SPORTS → HOSTEL ACCESSIBLE ROOM REQUEST"
              title={`${activeSportsRehab.studentName} logged ${maskPII(activeSportsRehab.injuryType, 'medical')}. Recommend temporary Ground-Floor accessible room (A-102 Vacant).`}
              ctaLabel="Allocate A-102 (1-Click)"
              onCtaClick={() => allocateAccessibleRoom(activeSportsRehab.studentId, 'RM-A102')}
            />
          )}

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              <SectionCard
                title="Pending Gate Passes & Auto-Mess Rebates"
                subtitle="Approving ≥3-day Home Leave automatically pauses Mess billing & credits student ledger"
              >
                <div className="space-y-2.5">
                  {gatePasses.map((gp) => (
                    <div key={gp.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-edge p-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-ink-primary">
                            {gp.studentName} ({gp.room})
                          </span>
                          <StatusBadge tone="info">{gp.type}</StatusBadge>
                          <StatusBadge
                            tone={
                              gp.status === 'Approved' || gp.status === 'Returned'
                                ? 'success'
                                : gp.status === 'Late Return' || gp.status === 'Rejected'
                                ? 'danger'
                                : 'warning'
                            }
                          >
                            {gp.status}
                          </StatusBadge>
                          {gp.daysCount >= 3 && <StatusBadge tone="success">Mess Rebate Eligible</StatusBadge>}
                        </div>
                        <div className="mt-0.5 text-[11px] text-ink-secondary">
                          {gp.fromDate} → {gp.toDate} ({gp.daysCount}d)
                          {gp.exitTime ? ` · ${gp.exitTime}–${gp.returnTime}` : ''}
                          {gp.destination ? ` · ${gp.destination}` : ''} · {gp.reason} · Parent:{' '}
                          {gp.parentVerified ? 'Verified ✓' : 'Awaiting OTP'}
                        </div>
                      </div>
                      {gp.status === 'Pending' && (
                        <div className="flex flex-wrap gap-1.5">
                          {!gp.parentVerified && (
                            <button
                              type="button"
                              onClick={() => {
                                setOtpVerifyPass(gp);
                                setOtpInput(gp.parentOtpCode ?? '482910');
                              }}
                              className="btn-erp-secondary px-2.5 py-1 text-[11px]"
                            >
                              Verify Parent OTP
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => approveGatePass(gp.id, false)}
                            className="btn-erp-secondary px-2.5 py-1 text-[11px]"
                          >
                            Reject
                          </button>
                          <button
                            type="button"
                            onClick={() => approveGatePass(gp.id, true)}
                            className="btn-erp-primary px-2.5 py-1 text-[11px]"
                          >
                            Approve {gp.daysCount >= 3 ? '+ Rebate' : ''}
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </SectionCard>

              <SectionCard
                title="Needs My Attention (SLA & Safety)"
                rightSlot={<StatusBadge tone="danger">{slaBreached.length + 2} alerts</StatusBadge>}
              >
                <div className="space-y-2">
                  {slaBreached.map((t) => (
                    <div key={t.id} className="flex items-center justify-between rounded-lg border border-status-danger-border bg-status-danger-bg px-3 py-2 text-xs">
                      <span><strong>SLA Breached ({t.room}):</strong> {t.title} — {t.assignedTo}</span>
                      <button type="button" onClick={() => setActiveTab('tickets')} className="font-semibold text-status-danger-text hover:underline">
                        Escalate
                      </button>
                    </div>
                  ))}
                  <div className="flex items-center justify-between rounded-lg border border-status-warning-border bg-status-warning-bg px-3 py-2 text-xs">
                    <span><strong>Parcels Waiting Pickup:</strong> {parcels.filter((p) => p.status === 'Waiting Pickup').length} packages at Guard Desk</span>
                    <button type="button" onClick={() => setActiveTab('visitors')} className="font-semibold text-status-warning-text hover:underline">
                      Parcel Desk
                    </button>
                  </div>
                </div>
              </SectionCard>
            </div>

            <div className="space-y-5 lg:col-span-5">
              <SectionCard title="Quick Actions" subtitle="Warden command shortcuts">
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: 'Visual Bed Grid', desc: 'Map, swaps & checkout', icon: BedDouble, fn: () => setActiveTab('rooms') },
                    { label: 'Night Roll-Call', desc: 'Biometric + Library sync', icon: ClipboardList, fn: () => setActiveTab('gatepass') },
                    { label: 'Room-QR Ticket', desc: 'Log plumbing / electrical', icon: Wrench, fn: () => setTicketOpen(true) },
                    { label: 'SOS / Broadcast', desc: 'Emergency resident alert', icon: BellRing, fn: () => setSosOpen(true) },
                  ].map((qa) => {
                    const Icon = qa.icon;
                    return (
                      <button
                        key={qa.label}
                        type="button"
                        onClick={qa.fn}
                        className="rounded-xl border border-edge bg-canvas/50 p-3.5 text-left transition hover:border-accent-border hover:bg-accent-tint"
                      >
                        <Icon className="h-4 w-4 text-accent-primary" />
                        <div className="mt-2 text-xs font-semibold text-ink-primary">{qa.label}</div>
                        <div className="mt-0.5 text-[11px] text-ink-secondary">{qa.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </SectionCard>

              <SectionCard title="Night-Duty Warden & Guard Roster" subtitle="Active shift">
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between rounded-lg bg-subtle/50 px-3 py-2">
                    <span className="font-medium">Block A & B Caretaker</span>
                    <span className="text-ink-secondary">S. Rathore · 9:00 PM – 6:00 AM</span>
                  </div>
                  <div className="flex justify-between rounded-lg bg-subtle/50 px-3 py-2">
                    <span className="font-medium">Block C Lady Warden</span>
                    <span className="text-ink-secondary">Dr. Kavita Rao · On Call</span>
                  </div>
                  <div className="flex justify-between rounded-lg bg-subtle/50 px-3 py-2">
                    <span className="font-medium">Main Gate QR Scanner</span>
                    <StatusBadge tone="success">Online</StatusBadge>
                  </div>
                </div>
              </SectionCard>
            </div>
          </div>
        </>
      )}

      {/* TAB 2: VISUAL BED GRID + AI ROOMMATE MATCHER */}
      {activeTab === 'rooms' && (
        <div className="space-y-5">
        <SectionCard
          title="Interactive Block, Floor & Bed Allocation Grid"
          subtitle="Click any room card to view roommates, assets, or perform 1-click bed allocation / swap"
          rightSlot={
            <div className="flex flex-wrap gap-1.5">
              {(['All', 'Block A (Boys)', 'Block B (Boys)', 'Block C (Girls)'] as const).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBlockFilter(b)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                    blockFilter === b ? 'bg-accent-primary text-white' : 'border border-edge bg-subtle text-ink-secondary'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
          }
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {filteredRooms.map((rm) => (
              <button
                key={rm.id}
                type="button"
                onClick={() => setSelectedRoom(rm)}
                className={`rounded-xl border p-4 text-left transition hover:shadow-card ${
                  rm.status === 'Vacant'
                    ? 'border-status-success-border bg-status-success-bg'
                    : rm.status === 'Under Maintenance'
                    ? 'border-status-danger-border bg-status-danger-bg'
                    : rm.status === 'Partially Vacant'
                    ? 'border-status-warning-border bg-status-warning-bg'
                    : 'border-edge bg-card'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-ink-primary">{rm.roomNo}</span>
                  <StatusBadge
                    tone={
                      rm.status === 'Vacant'
                        ? 'success'
                        : rm.status === 'Under Maintenance'
                        ? 'danger'
                        : rm.status === 'Partially Vacant'
                        ? 'warning'
                        : 'info'
                    }
                  >
                    {rm.occupied}/{rm.capacity} beds
                  </StatusBadge>
                </div>
                <div className="mt-1 text-[11px] text-ink-secondary">
                  {rm.block} · Floor {rm.floor} · {rm.type}
                </div>
                {rm.accessible && (
                  <div className="mt-1.5">
                    <StatusBadge tone="info">Ground / Accessible</StatusBadge>
                  </div>
                )}
                <div className="mt-2.5 flex flex-wrap gap-1">
                  {rm.occupants.map((occ) => (
                    <span key={occ.studentId} className="rounded bg-subtle px-1.5 py-0.5 text-[10px] font-medium text-ink-primary">
                      {occ.name}
                    </span>
                  ))}
                  {rm.occupants.length === 0 && (
                    <span className="text-[11px] italic text-ink-muted">{rm.status}</span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="AI Roommate Compatibility Matcher (Zero-Conflict Allotment)"
          subtitle="Matches vacant beds against student sleep schedule, study noise & cleanliness profiles"
        >
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {[
              { pair: 'Aarav Sharma ↔ Siddharth Rao (A-101 Vacant Bed)', score: '96% Match', traits: 'Both Early Bird · Pin-Drop Silent Study · High Cleanliness' },
              { pair: 'Diya Patel ↔ Sneha Nair (Block C)', score: '92% Match', traits: 'Aligned sleep cycle · Varsity athletes · Quiet study' },
              { pair: 'Rohan Verma ↔ Kabir Khan (Block A/B)', score: '78% Match', traits: 'Both Night Owl · Minor study noise difference (Lo-Fi vs Silent)' },
            ].map((m) => (
              <div key={m.pair} className="rounded-xl border border-edge p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ink-primary">{m.pair}</span>
                  <StatusBadge tone="success">{m.score}</StatusBadge>
                </div>
                <div className="mt-1.5 text-[11px] text-ink-secondary">{m.traits}</div>
              </div>
            ))}
          </div>
        </SectionCard>
        </div>
      )}

      {/* TAB 3: ATTENDANCE & GATE PASS */}
      {activeTab === 'gatepass' && (
        <div className="space-y-5">
          <SectionCard
            title="Night Roll-Call Register (Biometric + QR + 24×7 Library Sync)"
            subtitle="Hosteller residents only (Day Scholars excluded) · Students in Library Reading Room after curfew are flagged 'In Library'"
            rightSlot={<StatusBadge tone="info">{getHostelResidents(students).length} Hostellers</StatusBadge>}
          >
            <div className="space-y-2">
              {getHostelResidents(students).map((st, idx) => {
                const current = rollStatus[st.id] ?? 'Present';
                return (
                  <div key={st.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-edge px-3.5 py-2.5">
                    <div className="flex items-center gap-3">
                      <span className="w-5 text-[11px] font-semibold tabular-nums text-ink-muted">0{idx + 1}</span>
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-subtle text-xs font-semibold text-ink-primary">
                        {st.initials}
                      </span>
                      <div>
                        <div className="text-xs font-semibold text-ink-primary">{st.name}</div>
                        <div className="text-[11px] text-ink-secondary">
                          {st.rollNo} · {st.hostelRoom} · Guardian: {maskValue(st.guardianPhone)}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {(['Present', 'On Leave', 'In Library', 'Missing'] as RollStatus[]).map((opt) => {
                        const active = current === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => {
                              setRollStatus((p) => ({ ...p, [st.id]: opt }));
                              if (opt === 'Missing') {
                                pushToast({
                                  title: `Curfew Alert Queued: ${st.name}`,
                                  description: `Auto-SMS prepared for guardian ${maskValue(st.guardianPhone)}.`,
                                  tone: 'danger',
                                });
                              }
                            }}
                            className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                              active
                                ? opt === 'Missing'
                                  ? 'border-status-danger-border bg-status-danger-bg text-status-danger-text'
                                  : opt === 'Present' || opt === 'In Library'
                                  ? 'border-status-success-border bg-status-success-bg text-status-success-text'
                                  : 'border-status-warning-border bg-status-warning-bg text-status-warning-text'
                                : 'border-edge bg-card text-ink-secondary hover:bg-subtle'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </SectionCard>

          <SectionCard
            title="Outpass QR & Gate Security Movement Log"
            rightSlot={
              <button type="button" onClick={() => setScanModalOpen(true)} className="btn-erp-primary text-[11px]">
                <QrCode className="h-3.5 w-3.5" /> Scan QR / RFID
              </button>
            }
          >
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-edge bg-subtle/60 text-[11px] font-semibold uppercase text-ink-secondary">
                    <th className="px-3 py-2.5">Student</th>
                    <th className="px-3 py-2.5">Leave Window</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5 text-right">Gate Actions & QR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-edge">
                  {gatePasses.map((gp) => (
                    <tr key={gp.id}>
                      <td className="px-3 py-2.5">
                        <div className="font-semibold">{gp.studentName} ({gp.room})</div>
                        <div className="text-[11px] text-ink-secondary">{gp.type} · {gp.reason}</div>
                      </td>
                      <td className="px-3 py-2.5 tabular-nums">{gp.fromDate} → {gp.toDate} ({gp.daysCount}d)</td>
                      <td className="px-3 py-2.5">
                        <StatusBadge tone={gp.status === 'Late Return' ? 'danger' : gp.status === 'Approved' ? 'success' : 'info'}>
                          {gp.status}
                        </StatusBadge>
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <div className="inline-flex gap-1.5">
                          <button type="button" onClick={() => setQrPass(gp.outpassQr)} className="btn-erp-secondary px-2 py-1 text-[11px]">
                            <QrCode className="h-3.5 w-3.5" /> Outpass QR
                          </button>
                          {gp.status === 'Approved' && (
                            <button type="button" onClick={() => updateGatePassStatus(gp.id, 'Checked Out')} className="btn-erp-primary px-2 py-1 text-[11px]">
                              Scan Exit
                            </button>
                          )}
                          {(gp.status === 'Checked Out' || gp.status === 'Late Return') && (
                            <button type="button" onClick={() => updateGatePassStatus(gp.id, 'Returned')} className="btn-erp-primary px-2 py-1 text-[11px]">
                              Mark Returned
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </div>
      )}

      {/* TAB 4: COMPLAINTS & ASSETS */}
      {activeTab === 'tickets' && (
        <div className="space-y-5">
          <SectionCard
            title="Complaints & Maintenance SLA Desk (Room-QR Enabled)"
            subtitle="Auto-routed to Electrical / Plumbing / Carpentry / IT technicians with SLA escalation timers"
            rightSlot={
              <button type="button" onClick={() => setTicketOpen(true)} className="btn-erp-primary">
                <Plus className="h-3.5 w-3.5" /> Log Room Ticket
              </button>
            }
          >
            <div className="mb-4 rounded-xl border border-status-warning-border bg-status-warning-bg p-3 text-xs">
              <strong>Preventive Maintenance Anomaly Alert:</strong> Room <strong>A-312 Plumbing</strong> has recorded <strong>3 recurring leaks in 45 days</strong> — scheduled preventive riser valve inspection instead of reactive patching.
            </div>
            <div className="space-y-2.5">
              {tickets.map((t) => (
                <div key={t.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-edge p-3.5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-ink-muted">{t.id}</span>
                      <span className="text-xs font-semibold text-ink-primary">{t.room} — {t.title}</span>
                      <StatusBadge tone={t.status === 'SLA Breached' ? 'danger' : t.status === 'Resolved' ? 'success' : 'warning'}>
                        {t.status}
                      </StatusBadge>
                      <StatusBadge tone="neutral">{t.category}</StatusBadge>
                    </div>
                    <div className="mt-1 text-[11px] text-ink-secondary">
                      Assigned: {t.assignedTo} · Priority: {t.priority} · SLA:{' '}
                      {t.slaMinutesLeft < 0 ? `${Math.abs(t.slaMinutesLeft)}m overdue` : `${t.slaMinutesLeft}m left`}
                    </div>
                  </div>
                  {t.status !== 'Resolved' && (
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateTicketStatus(t.id, 'In Progress')}
                        className="btn-erp-secondary px-2.5 py-1 text-[11px]"
                      >
                        In Progress
                      </button>
                      <button
                        type="button"
                        onClick={() => updateTicketStatus(t.id, 'Resolved')}
                        className="btn-erp-primary px-2.5 py-1 text-[11px]"
                      >
                        Resolve
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Room Furniture & Appliance Inspection Ledger" subtitle="Move-in / move-out condition checklists">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {hostelRooms.slice(0, 4).map((rm) => (
                <div key={rm.id} className="rounded-xl border border-edge p-3">
                  <div className="flex justify-between">
                    <span className="text-xs font-bold">{rm.roomNo}</span>
                    <StatusBadge tone={rm.assetsCondition === 'Inspected OK' ? 'success' : 'warning'}>
                      {rm.assetsCondition}
                    </StatusBadge>
                  </div>
                  <div className="mt-1.5 text-[11px] text-ink-secondary">
                    Bed ×{rm.capacity}, Study Desk ×{rm.capacity}, Chair ×{rm.capacity}, Ceiling Fan, Almirah, Wi-Fi AP
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      )}

      {/* TAB 5: VISITORS, PARCELS & LAUNDRY */}
      {activeTab === 'visitors' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <SectionCard title="Visitor Registration & Gate Security" subtitle="Photo/ID capture, time-out & blacklist screening">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!visName.trim()) return;
                registerVisitor({
                  visitorName: visName,
                  idProof: 'Aadhaar Verified',
                  phone: visPhone,
                  hostStudentName: 'Resident',
                  hostRoom: visRoom,
                  purpose: visPurpose,
                });
                setVisName('');
              }}
              className="mb-4 grid grid-cols-2 gap-2"
            >
              <input
                value={visName}
                onChange={(e) => setVisName(e.target.value)}
                placeholder="Visitor full name..."
                className="field-control h-8 px-2.5"
              />
              <input
                value={visRoom}
                onChange={(e) => setVisRoom(e.target.value)}
                placeholder="Host room (e.g. A-204)"
                className="field-control h-8 px-2.5"
              />
              <input
                value={visPurpose}
                onChange={(e) => setVisPurpose(e.target.value)}
                placeholder="Purpose of visit..."
                className="field-control h-8 px-2.5"
              />
              <button type="submit" className="btn-erp-primary h-8">Issue Visitor Pass</button>
            </form>

            <div className="space-y-2">
              {visitors.map((v) => (
                <div key={v.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-edge p-3">
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-ink-primary">{v.visitorName}</div>
                    <div className="text-[11px] text-ink-secondary">
                      {maskPII(v.idProof, 'aadhaar')} · {maskPII(v.phone, 'phone')} · Visiting {v.hostRoom} ({v.purpose}) · In {v.timeIn}
                    </div>
                  </div>
                  {v.status === 'Inside Campus' ? (
                    <button type="button" onClick={() => checkoutVisitor(v.id)} className="btn-erp-secondary px-2.5 py-1 text-[11px]">
                      Check Out
                    </button>
                  ) : (
                    <StatusBadge tone="neutral">Out {v.timeOut}</StatusBadge>
                  )}
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Parcel OCR Desk & Smart Laundry Status" subtitle="Eliminates guard register queues & lost packages">
            <div className="space-y-2.5">
              {parcels.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-xl border border-edge p-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Package className="h-3.5 w-3.5 text-accent-primary" />
                      <span className="text-xs font-semibold text-ink-primary">{p.studentName} ({p.room})</span>
                      <StatusBadge tone={p.status === 'Waiting Pickup' ? 'warning' : 'success'}>{p.status}</StatusBadge>
                    </div>
                    <div className="mt-0.5 text-[11px] text-ink-secondary">
                      {p.courier} · {p.trackingCode} · OTP: <strong>{p.pickupOtp}</strong> · {p.arrivedAt}
                    </div>
                  </div>
                  {p.status === 'Waiting Pickup' && (
                    <button type="button" onClick={() => handoverParcel(p.id)} className="btn-erp-primary px-2.5 py-1 text-[11px]">
                      Hand Over
                    </button>
                  )}
                </div>
              ))}
            </div>
            <div className="mt-4 rounded-xl border border-edge bg-subtle/50 p-3 text-xs">
              <div className="font-semibold text-ink-primary">Smart Laundry Block Status</div>
              <div className="mt-1 text-[11px] text-ink-secondary">
                Block A Washers: 4/6 Available · Block C Washers: 3/6 Available · Vendor Turnaround: 24h
              </div>
            </div>
          </SectionCard>
        </div>
      )}

      {/* TAB 6: DISCIPLINE & SAFETY */}
      {activeTab === 'safety' && (
        <div className="space-y-5">
          <SectionCard
            title="Emergency Broadcast, SOS & Fire Drill Compliance"
            rightSlot={
              <button type="button" onClick={() => setSosOpen(true)} className="rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700">
                <BellRing className="mr-1.5 inline h-3.5 w-3.5" /> Send Emergency Broadcast
              </button>
            }
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-status-success-border bg-status-success-bg p-3.5">
                <div className="text-xs font-semibold text-status-success-text">SOS Panic Button Status</div>
                <div className="mt-1 text-lg font-bold text-ink-primary">0 Active Alerts</div>
                <div className="text-[11px] text-ink-secondary">24×7 Security & Warden response &lt; 2 mins</div>
              </div>
              <div className="rounded-xl border border-edge p-3.5">
                <div className="text-xs font-semibold text-ink-primary">Last Fire Evacuation Drill</div>
                <div className="mt-1 text-lg font-bold text-ink-primary">Nov 18, 2026</div>
                <div className="text-[11px] text-ink-secondary">452 residents evacuated in 3m 40s</div>
              </div>
              <div className="rounded-xl border border-edge p-3.5">
                <div className="text-xs font-semibold text-ink-primary">Anti-Ragging Squad Patrols</div>
                <div className="mt-1 text-lg font-bold text-ink-primary">Verified Nightly</div>
                <div className="text-[11px] text-ink-secondary">Anonymous helpline active in Student App</div>
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="Discipline Log, Fines & Committee Escalation"
            rightSlot={
              <button type="button" onClick={() => setDiscOpen(true)} className="btn-erp-secondary">
                <Plus className="h-3.5 w-3.5" /> Log Incident
              </button>
            }
          >
            <div className="space-y-2.5">
              {disciplineCases.map((c) => (
                <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-edge p-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-ink-primary">{c.studentName} ({c.room})</span>
                      <StatusBadge tone={c.severity === 'Minor Warning' ? 'warning' : 'danger'}>{c.severity}</StatusBadge>
                    </div>
                    <div className="mt-0.5 text-[11px] text-ink-secondary">{maskPII(c.incident, 'discipline')} · {c.date}</div>
                  </div>
                  {c.fineAmount > 0 && (
                    <StatusBadge tone="danger">Fine Synced: {maskValue(`₹${c.fineAmount}`)}</StatusBadge>
                  )}
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      )}

      {/* TAB 7: FEES & REPORTS */}
      {activeTab === 'reports' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <SectionCard title="Monthly Hostel Occupancy vs. Leave Trend (%)" subtitle="Semester occupancy analytics">
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={OCCUPANCY_TREND}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--chart-tick)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--chart-tick)' }} />
                  <Tooltip />
                  <Bar dataKey="occupied" name="Occupied %" fill="#2563eb" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="leave" name="On Approved Leave %" fill="#0284c7" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </SectionCard>

          <SectionCard title="Complaint Mean Time to Resolution (Hours)" subtitle="SLA accountability by category">
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={TICKET_MTTR}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                  <XAxis dataKey="category" tick={{ fontSize: 11, fill: 'var(--chart-tick)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--chart-tick)' }} />
                  <Tooltip />
                  <Bar dataKey="hours" name="Avg Resolution (hrs)" fill="#2563eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </SectionCard>
        </div>
      )}

      {/* ROOM INSPECTOR MODAL */}
      <Modal open={!!selectedRoom} onClose={() => setSelectedRoom(null)} title={`Room ${selectedRoom?.roomNo ?? ''} Details`}>
        {selectedRoom && (
          <div className="space-y-3 text-xs">
            <div className="rounded-xl bg-subtle/50 p-3">
              <div><strong>Block:</strong> {selectedRoom.block} (Floor {selectedRoom.floor})</div>
              <div><strong>Type:</strong> {selectedRoom.type} · <strong>Status:</strong> {selectedRoom.status}</div>
              <div><strong>Assets:</strong> {selectedRoom.assetsCondition}</div>
            </div>
            <div>
              <div className="mb-1.5 font-semibold text-ink-primary">Current Occupants:</div>
              {selectedRoom.occupants.length === 0 ? (
                <div className="text-ink-secondary">Room is currently vacant.</div>
              ) : (
                selectedRoom.occupants.map((o) => (
                  <div key={o.studentId} className="flex justify-between rounded-lg border border-edge p-2 mb-1">
                    <span>{o.name} ({o.bed})</span>
                    <StatusBadge tone={o.present ? 'success' : 'warning'}>{o.present ? 'Inside' : 'Out'}</StatusBadge>
                  </div>
                ))
              )}
            </div>
            {selectedRoom.occupied < selectedRoom.capacity && selectedRoom.status !== 'Under Maintenance' && (
              <button
                type="button"
                onClick={() => {
                  allocateAccessibleRoom('STU-103', selectedRoom.id);
                  setSelectedRoom(null);
                }}
                className="btn-erp-primary w-full"
              >
                Allocate Injured Athlete (Rohan Verma) Here
              </button>
            )}
          </div>
        )}
      </Modal>

      {/* OUTPASS QR MODAL */}
      <Modal open={!!qrPass} onClose={() => setQrPass(null)} title="Security Gate Outpass QR">
        <div className="flex flex-col items-center p-4 text-center">
          <div className="rounded-2xl border border-edge bg-white p-5 text-slate-900 shadow-card">
            <QrCode className="h-28 w-28" />
          </div>
          <div className="mt-3 font-mono text-xs font-bold text-ink-primary">{qrPass}</div>
          <div className="mt-1 text-[11px] text-ink-secondary">Verified for Main Campus Gate Scanner</div>
        </div>
      </Modal>

      {/* CREATE TICKET MODAL */}
      <Modal open={ticketOpen} onClose={() => setTicketOpen(false)} title="Log Room-QR Maintenance Ticket">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!tktTitle.trim()) return;
            createTicket({
              room: tktRoom,
              block: 'Block A (Boys)',
              category: tktCat,
              title: tktTitle,
              priority: tktPriority,
              assignedTo: 'Auto-Assigned Technician',
            });
            setTicketOpen(false);
            setTktTitle('');
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-3 gap-2">
            <input value={tktRoom} onChange={(e) => setTktRoom(e.target.value)} className="field-control h-9 px-2.5" placeholder="Room" />
            <select value={tktCat} onChange={(e) => setTktCat(e.target.value as MaintenanceTicket['category'])} className="field-control h-9 px-2">
              <option value="Electrical">Electrical</option>
              <option value="Plumbing">Plumbing</option>
              <option value="Carpentry">Carpentry</option>
              <option value="Cleaning">Cleaning</option>
              <option value="Wi-Fi">Wi-Fi</option>
            </select>
            <select value={tktPriority} onChange={(e) => setTktPriority(e.target.value as MaintenanceTicket['priority'])} className="field-control h-9 px-2">
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Emergency">Emergency</option>
            </select>
          </div>
          <input value={tktTitle} onChange={(e) => setTktTitle(e.target.value)} placeholder="Describe issue..." className="field-control h-9 w-full px-3" required />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setTicketOpen(false)} className="btn-erp-secondary">Cancel</button>
            <button type="submit" className="btn-erp-primary">Submit & Start SLA</button>
          </div>
        </form>
      </Modal>

      {/* SOS BROADCAST MODAL */}
      <Modal open={sosOpen} onClose={() => setSosOpen(false)} title="Emergency Broadcast to All Hostel Blocks">
        <div className="space-y-3">
          <input value={sosTitle} onChange={(e) => setSosTitle(e.target.value)} className="field-control h-9 w-full px-3" />
          <textarea value={sosMsg} onChange={(e) => setSosMsg(e.target.value)} rows={3} className="field-control w-full p-3" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSosOpen(false)} className="btn-erp-secondary">Cancel</button>
            <button
              type="button"
              onClick={() => {
                sendEmergencyBroadcast(sosTitle, sosMsg);
                setSosOpen(false);
              }}
              className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
            >
              Broadcast Push + SMS Alert
            </button>
          </div>
        </div>
      </Modal>

      {/* DISCIPLINE MODAL */}
      <QrScanSimulatorModal open={scanModalOpen} onClose={() => setScanModalOpen(false)} desk="hostel" />

      <Modal
        open={!!otpVerifyPass}
        onClose={() => setOtpVerifyPass(null)}
        title="Verify Parent / Guardian OTP"
        subtitle={otpVerifyPass ? `${otpVerifyPass.studentName} (${otpVerifyPass.type} · ${otpVerifyPass.daysCount}d)` : ''}
      >
        {otpVerifyPass && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (verifyGatePassOtp(otpVerifyPass.id, otpInput)) {
                setOtpVerifyPass(null);
              }
            }}
            className="space-y-3 text-xs"
          >
            <div className="rounded-xl border border-accent-border bg-accent-tint p-3">
              <div className="text-[11px] font-semibold text-accent-primary">Simulated Guardian SMS OTP Preview</div>
              <div className="mt-1 text-ink-primary">
                Demo OTP for {otpVerifyPass.studentName}: <strong className="font-mono">{otpVerifyPass.parentOtpCode ?? '482910'}</strong>
              </div>
            </div>
            <div>
              <label htmlFor="warden-parent-otp" className="mb-1 block font-medium text-ink-secondary">
                6-Digit Guardian OTP
              </label>
              <input
                id="warden-parent-otp"
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value)}
                maxLength={6}
                className="field-control h-9 w-full px-3 font-mono tracking-widest"
                required
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setOtpVerifyPass(null)} className="btn-erp-secondary">Cancel</button>
              <button type="submit" className="btn-erp-primary">Verify Parent OTP</button>
            </div>
          </form>
        )}
      </Modal>
      <Modal open={discOpen} onClose={() => setDiscOpen(false)} title="Log Hostel Discipline Case">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const st = students.find((s) => s.id === discStudentId);
            if (!st) return;
            addDisciplineCase({
              studentId: st.id,
              studentName: st.name,
              room: st.hostelRoom,
              incident: discIncident,
              severity: discSeverity,
              fineAmount: discSeverity === 'Minor Warning' ? 0 : discFine,
            });
            setDiscOpen(false);
          }}
          className="space-y-3"
        >
          <select aria-label="Select resident for discipline case" value={discStudentId} onChange={(e) => setDiscStudentId(e.target.value)} className="field-control h-9 w-full px-2.5">
            {getHostelResidents(students).map((s) => (
              <option key={s.id} value={s.id}>{s.name} ({s.hostelRoom})</option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <select value={discSeverity} onChange={(e) => setDiscSeverity(e.target.value as DisciplineCase['severity'])} className="field-control h-9 px-2.5">
              <option value="Minor Warning">Minor Warning</option>
              <option value="Fine Imposed">Fine Imposed</option>
              <option value="Committee Escalation">Committee Escalation</option>
            </select>
            <input type="number" value={discFine} onChange={(e) => setDiscFine(Number(e.target.value))} className="field-control h-9 px-3" />
          </div>
          <input value={discIncident} onChange={(e) => setDiscIncident(e.target.value)} className="field-control h-9 w-full px-3" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setDiscOpen(false)} className="btn-erp-secondary">Cancel</button>
            <button type="submit" className="btn-erp-primary">Record & Sync Fine</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
