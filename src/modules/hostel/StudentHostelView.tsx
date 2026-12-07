import React, { useMemo, useState } from 'react';
import {
  BedDouble,
  BellRing,
  CalendarClock,
  CheckCircle2,
  Clock,
  KeyRound,
  MapPin,
  Package,
  QrCode,
  ShieldCheck,
  Trash2,
  Wrench,
} from 'lucide-react';
import { useERP } from '@/context/ERPContext';
import {
  AlertStripBanner,
  HeroBanner,
  KpiCard,
  Modal,
  SectionCard,
  StatusBadge,
} from '@/components/erp/UIComponents';
import { GatePassRequest, MaintenanceTicket } from '@/types/erp';

function computeDays(fromStr: string, toStr: string): number {
  const from = new Date(fromStr);
  const to = new Date(toStr);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return 1;
  const diff = Math.round((to.getTime() - from.getTime()) / 86400000) + 1;
  return Math.max(1, diff);
}

export function StudentHostelView() {
  const {
    activeTab,
    setActiveTab,
    setActiveWorkspace,
    activeStudent,
    hostelRooms,
    gatePasses,
    tickets,
    parcels,
    visitors,
    feeLedger,
    maskValue,
    applyGatePass,
    cancelGatePass,
    verifyGatePassOtp,
    createTicket,
    registerVisitor,
    requestRoomSwap,
    updateRoommatePrefs,
    triggerStudentSOS,
    payFeeItem,
    pushToast,
  } = useERP();

  // Outing & Hostel Leave form state
  const [gpType, setGpType] = useState<GatePassRequest['type']>('Day Out');
  const [gpFrom, setGpFrom] = useState('2026-12-07');
  const [gpTo, setGpTo] = useState('2026-12-07');
  const [gpExitTime, setGpExitTime] = useState('02:30 PM');
  const [gpReturnTime, setGpReturnTime] = useState('08:30 PM');
  const [gpDestination, setGpDestination] = useState('City Center / Indiranagar');
  const [gpReason, setGpReason] = useState('Evening city outing & personal errands');
  const [parentOtpSent, setParentOtpSent] = useState(false);
  const [parentVerified, setParentVerified] = useState(true);
  const [viewQrPass, setViewQrPass] = useState<GatePassRequest | null>(null);
  const [otpPass, setOtpPass] = useState<GatePassRequest | null>(null);
  const [otpInput, setOtpInput] = useState('');

  const [tktCat, setTktCat] = useState<MaintenanceTicket['category']>('Electrical');
  const [tktTitle, setTktTitle] = useState('');

  const [visName, setVisName] = useState('');
  const [visPurpose, setVisPurpose] = useState('Parent Visit');

  const [swapOpen, setSwapOpen] = useState(false);
  const [swapBlock, setSwapBlock] = useState('Block A (Boys) — Ground Floor');
  const [swapReason, setSwapReason] = useState('Prefer quiet ground-floor room near study hall');
  const [prefSleep, setPrefSleep] = useState(activeStudent.roommatePrefs.sleep);
  const [prefStudy, setPrefStudy] = useState(activeStudent.roommatePrefs.study);
  const [prefClean, setPrefClean] = useState(activeStudent.roommatePrefs.cleanliness);

  const computedDays = useMemo(() => computeDays(gpFrom, gpTo), [gpFrom, gpTo]);
  const isMultiDayLeave = gpType === 'Home Leave' || gpType === 'Night Out' || computedDays > 1;
  const eligibleMessRebate = gpType === 'Home Leave' && computedDays >= 3 ? computedDays * 140 : 0;

  const selectPassPreset = (preset: GatePassRequest['type']) => {
    setGpType(preset);
    if (preset === 'Day Out') {
      setGpFrom('2026-12-07');
      setGpTo('2026-12-07');
      setGpExitTime('02:30 PM');
      setGpReturnTime('08:30 PM');
      setGpDestination('City Center / Indiranagar');
      setGpReason('Day outing — returning before 10:00 PM curfew');
      setParentVerified(true);
    } else if (preset === 'Home Leave') {
      setGpFrom('2026-12-10');
      setGpTo('2026-12-14');
      setGpExitTime('08:00 AM');
      setGpReturnTime('07:00 PM');
      setGpDestination('Home — Jaipur (Parent Residence)');
      setGpReason('Family wedding leave (triggers Mess Auto-Rebate)');
      setParentVerified(false);
      setParentOtpSent(false);
    } else if (preset === 'Night Out') {
      setGpFrom('2026-12-08');
      setGpTo('2026-12-09');
      setGpExitTime('05:00 PM');
      setGpReturnTime('10:00 AM');
      setGpDestination('Local Guardian Address');
      setGpReason('Weekend stay with authorized local guardian');
      setParentVerified(false);
      setParentOtpSent(false);
    } else {
      setGpFrom('2026-12-08');
      setGpTo('2026-12-08');
      setGpExitTime('10:00 AM');
      setGpReturnTime('05:00 PM');
      setGpDestination('City Orthopedic Clinic / Sports Venue');
      setGpReason('Medical checkup / Sports duty');
      setParentVerified(true);
    }
  };

  const isDayScholar = activeStudent.residenceType === 'Day Scholar';

  const myRoom = useMemo(
    () => hostelRooms.find((r) => r.roomNo === activeStudent.hostelRoom) ?? hostelRooms[0],
    [hostelRooms, activeStudent.hostelRoom]
  );
  const myPasses = useMemo(
    () => gatePasses.filter((g) => g.studentId === activeStudent.id),
    [gatePasses, activeStudent.id]
  );
  const myTickets = useMemo(
    () => tickets.filter((t) => t.room === activeStudent.hostelRoom),
    [tickets, activeStudent.hostelRoom]
  );
  const myParcels = useMemo(
    () => parcels.filter((p) => p.room === activeStudent.hostelRoom),
    [parcels, activeStudent.hostelRoom]
  );
  const myHostelFees = useMemo(
    () => feeLedger.filter((f) => f.studentId === activeStudent.id && f.module === 'Hostel' && f.status === 'Pending'),
    [feeLedger, activeStudent.id]
  );

  if (isDayScholar) {
    return (
      <div className="space-y-5">
        <HeroBanner
          title={`Hostel Status — ${activeStudent.name} (Day Scholar)`}
          subtitle={`${activeStudent.program} · Non-Resident Commuter · No Hostel Room Allotted`}
          liveLabel="Day Scholar Exempt"
          liveTitle="Exempt from Hostel Curfew, Night Roll-Call & Hostel No-Dues"
          ctaLabel="Open Mess & Dining Pass"
          onCtaClick={() => setActiveWorkspace('mess')}
        />
        <SectionCard title="Day Scholar Hostel Exemption & Guest Stay Option">
          <div className="text-xs text-ink-secondary">
            You are registered as a <strong>Day Scholar (Commuter)</strong>. You do not require Hostel Gate Passes or Hostel Room allocation. Need temporary overnight stay during exams or fests? Contact the Warden Office for short-term Guest Room booking.
          </div>
        </SectionCard>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {activeTab === 'today' && (
        <>
          <HeroBanner
            title={`My Hostel — ${activeStudent.name} (Room ${activeStudent.hostelRoom})`}
            subtitle={`${activeStudent.hostelBlock} · ${activeStudent.hostelBed} · Night Curfew: 10:00 PM`}
            liveLabel="Hostel Resident Active"
            liveTitle={`${myPasses.filter((p) => p.status === 'Approved').length} Approved Outpass · ${myParcels.filter((p) => p.status === 'Waiting Pickup').length} Parcels Waiting`}
            ctaLabel="Apply Outing / Hostel Leave"
            onCtaClick={() => setActiveTab('gatepass')}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="My Room & Roommates"
              value={activeStudent.hostelRoom}
              subtitle={`${myRoom.type} · ${myRoom.occupied}/${myRoom.capacity} beds`}
              icon={BedDouble}
              tone="info"
              onClick={() => setSwapOpen(true)}
            />
            <KpiCard
              label="Outings & Leave Passes"
              value={myPasses.length}
              subtitle={myPasses[0] ? `Latest: ${myPasses[0].type} (${myPasses[0].status})` : 'Apply Day Out / Home Leave'}
              icon={KeyRound}
              tone="success"
              onClick={() => setActiveTab('gatepass')}
            />
            <KpiCard
              label="Room Complaints"
              value={myTickets.length}
              subtitle="Room-QR 10-second SLA tracking"
              icon={Wrench}
              tone={myTickets.some((t) => t.status !== 'Resolved') ? 'warning' : 'success'}
              onClick={() => setActiveTab('tickets')}
            />
            <KpiCard
              label="Parcels & Hostel Dues"
              value={`${myParcels.filter((p) => p.status === 'Waiting Pickup').length} pkg · ${maskValue(`₹${myHostelFees.reduce((s, f) => s + f.amount, 0)}`)}`}
              subtitle="Guard desk OTP pickup ready"
              icon={Package}
              tone="info"
              onClick={() => setActiveTab('parcels')}
            />
          </div>

          <AlertStripBanner
            tone="info"
            badgeText="HOSTEL ↔ MESS SMART SYNC"
            title="Home Leave passes ≥ 3 days automatically pause your Mess Meals & credit ₹140/day rebate once approved by the Warden."
            ctaLabel="Apply Home Leave"
            onCtaClick={() => {
              selectPassPreset('Home Leave');
              setActiveTab('gatepass');
            }}
          />

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              <SectionCard
                title="My Outing & Hostel Leave Passes"
                subtitle="Show approved QR code at the Main Campus Gate"
                rightSlot={
                  <button type="button" onClick={() => setActiveTab('gatepass')} className="btn-erp-primary px-3 py-1.5 text-[11px]">
                    + Apply Outing / Leave
                  </button>
                }
              >
                <div className="space-y-2.5">
                  {myPasses.map((gp) => (
                    <div key={gp.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-edge p-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-ink-primary">{gp.type} ({gp.daysCount}d)</span>
                          <StatusBadge tone={gp.status === 'Approved' ? 'success' : gp.status === 'Pending' ? 'warning' : gp.status === 'Rejected' ? 'danger' : 'info'}>
                            {gp.status}
                          </StatusBadge>
                        </div>
                        <div className="mt-0.5 text-[11px] text-ink-secondary">
                          {gp.fromDate} → {gp.toDate} {gp.destination ? `· ${gp.destination}` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setViewQrPass(gp)}
                        className="btn-erp-secondary px-2.5 py-1 text-[11px]"
                      >
                        <QrCode className="h-3.5 w-3.5" /> View Gate QR
                      </button>
                    </div>
                  ))}
                </div>
              </SectionCard>

              <SectionCard
                title={`Room ${myRoom.roomNo} Occupants & Assets`}
                rightSlot={
                  <button type="button" onClick={() => setSwapOpen(true)} className="btn-erp-secondary text-[11px]">
                    Request Room Swap
                  </button>
                }
              >
                <div className="space-y-2">
                  {myRoom.occupants.map((o) => (
                    <div key={o.studentId} className="flex items-center justify-between rounded-xl border border-edge p-3">
                      <span className="text-xs font-semibold text-ink-primary">{o.name} ({o.bed})</span>
                      <StatusBadge tone={o.present ? 'success' : 'warning'}>{o.present ? 'Inside Hostel' : 'On Leave'}</StatusBadge>
                    </div>
                  ))}
                </div>
              </SectionCard>
            </div>

            <div className="space-y-5 lg:col-span-5">
              <SectionCard title="Quick Student Actions" subtitle="One-tap hostel requests">
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      selectPassPreset('Day Out');
                      setActiveTab('gatepass');
                    }}
                    className="rounded-xl border border-edge bg-canvas/50 p-3 text-left transition hover:border-accent-border hover:bg-accent-tint"
                  >
                    <Clock className="h-4 w-4 text-accent-primary" />
                    <div className="mt-1.5 text-xs font-semibold text-ink-primary">Apply Day Outing</div>
                    <div className="text-[10px] text-ink-secondary">Same-day city pass</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      selectPassPreset('Home Leave');
                      setActiveTab('gatepass');
                    }}
                    className="rounded-xl border border-edge bg-canvas/50 p-3 text-left transition hover:border-accent-border hover:bg-accent-tint"
                  >
                    <CalendarClock className="h-4 w-4 text-accent-primary" />
                    <div className="mt-1.5 text-xs font-semibold text-ink-primary">Apply Hostel Leave</div>
                    <div className="text-[10px] text-ink-secondary">Home / Night Out + Rebate</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('tickets')}
                    className="rounded-xl border border-edge bg-canvas/50 p-3 text-left transition hover:border-accent-border hover:bg-accent-tint"
                  >
                    <Wrench className="h-4 w-4 text-accent-primary" />
                    <div className="mt-1.5 text-xs font-semibold text-ink-primary">Room Complaint</div>
                    <div className="text-[10px] text-ink-secondary">Electrical / Plumbing / Wi-Fi</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSwapOpen(true)}
                    className="rounded-xl border border-edge bg-canvas/50 p-3 text-left transition hover:border-accent-border hover:bg-accent-tint"
                  >
                    <BedDouble className="h-4 w-4 text-accent-primary" />
                    <div className="mt-1.5 text-xs font-semibold text-ink-primary">Room Swap</div>
                    <div className="text-[10px] text-ink-secondary">Request floor / bed change</div>
                  </button>
                </div>
              </SectionCard>

              <SectionCard title="24×7 Resident Emergency SOS" subtitle="Direct alert to Warden & Gate Security">
                <button
                  type="button"
                  onClick={() => triggerStudentSOS(activeStudent.id)}
                  className="w-full rounded-xl bg-red-600 py-3 text-xs font-bold text-white shadow-card transition hover:bg-red-700"
                >
                  <BellRing className="mr-1.5 inline h-4 w-4" /> Trigger Emergency SOS Alert
                </button>
                <div className="mt-2.5 text-[11px] text-ink-secondary">
                  Guardian on record: {activeStudent.guardianName} ({maskValue(activeStudent.guardianPhone)})
                </div>
              </SectionCard>
            </div>
          </div>
        </>
      )}

      {activeTab === 'gatepass' && (
        <div className="space-y-5">
          <SectionCard
            title="Apply for Campus Outing or Hostel Leave"
            subtitle="Choose Day Outing (same-day), Home Leave (auto Mess Rebate for ≥3d), Night Out, or Medical/Sports Duty"
          >
            {/* Pass Type Preset Cards */}
            <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {(
                [
                  { type: 'Day Out', label: 'Day Outing', sub: 'Same-day · Before 10 PM' },
                  { type: 'Home Leave', label: 'Home / Hostel Leave', sub: 'Multi-day + Mess Rebate' },
                  { type: 'Night Out', label: 'Night Out', sub: 'Local Guardian Stay' },
                  { type: 'Medical', label: 'Medical / Sports Duty', sub: 'Clinic or Match Travel' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.type}
                  type="button"
                  onClick={() => selectPassPreset(opt.type)}
                  className={`rounded-xl border p-3 text-left transition ${
                    gpType === opt.type
                      ? 'border-accent-primary bg-accent-tint'
                      : 'border-edge bg-card hover:bg-subtle'
                  }`}
                >
                  <div className="text-xs font-semibold text-ink-primary">{opt.label}</div>
                  <div className="mt-0.5 text-[10px] text-ink-secondary">{opt.sub}</div>
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                applyGatePass({
                  studentId: activeStudent.id,
                  studentName: activeStudent.name,
                  rollNo: activeStudent.rollNo,
                  room: activeStudent.hostelRoom,
                  type: gpType,
                  fromDate: gpFrom,
                  toDate: gpTo,
                  exitTime: gpExitTime,
                  returnTime: gpReturnTime,
                  destination: gpDestination,
                  daysCount: computedDays,
                  reason: gpReason,
                  parentVerified,
                });
              }}
              className="space-y-3"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-ink-secondary">
                    {isMultiDayLeave ? 'Leave Start Date' : 'Outing Date'}
                  </label>
                  <input
                    type="date"
                    value={gpFrom}
                    onChange={(e) => {
                      setGpFrom(e.target.value);
                      if (!isMultiDayLeave || e.target.value > gpTo) setGpTo(e.target.value);
                    }}
                    className="field-control h-9 w-full px-2.5"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-ink-secondary">
                    Return Date ({computedDays} {computedDays === 1 ? 'day' : 'days'})
                  </label>
                  <input
                    type="date"
                    value={gpTo}
                    min={gpFrom}
                    onChange={(e) => setGpTo(e.target.value)}
                    className="field-control h-9 w-full px-2.5"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-ink-secondary">Expected Exit Time</label>
                  <input
                    value={gpExitTime}
                    onChange={(e) => setGpExitTime(e.target.value)}
                    placeholder="e.g. 02:30 PM"
                    className="field-control h-9 w-full px-2.5"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-ink-secondary">Expected Return Time</label>
                  <input
                    value={gpReturnTime}
                    onChange={(e) => setGpReturnTime(e.target.value)}
                    placeholder="e.g. 08:30 PM"
                    className="field-control h-9 w-full px-2.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-ink-secondary">Destination / Place of Visit</label>
                  <div className="relative">
                    <MapPin className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-ink-muted" />
                    <input
                      value={gpDestination}
                      onChange={(e) => setGpDestination(e.target.value)}
                      placeholder="Where are you going?"
                      className="field-control h-9 w-full pl-8 pr-3"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-ink-secondary">Reason for Outing / Leave</label>
                  <input
                    value={gpReason}
                    onChange={(e) => setGpReason(e.target.value)}
                    placeholder="Reason..."
                    className="field-control h-9 w-full px-3"
                    required
                  />
                </div>
              </div>

              {/* Guardian Verification + Mess Rebate Preview Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-edge bg-subtle/40 p-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <ShieldCheck className={`h-4 w-4 ${parentVerified ? 'text-status-success-text' : 'text-status-warning-text'}`} />
                  <span>
                    Guardian Consent ({activeStudent.guardianName} · {maskValue(activeStudent.guardianPhone)}):
                  </span>
                  <StatusBadge tone={parentVerified ? 'success' : 'warning'}>
                    {parentVerified ? 'Parent OTP Verified ✓' : 'Parent Consent Pending'}
                  </StatusBadge>
                  {!parentVerified && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!parentOtpSent) {
                          setParentOtpSent(true);
                          pushToast({
                            title: 'OTP Sent to Guardian Phone',
                            description: `Verification SMS dispatched to ${maskValue(activeStudent.guardianPhone)}`,
                            tone: 'info',
                          });
                        } else {
                          setParentVerified(true);
                          pushToast({
                            title: 'Guardian Consent Verified ✓',
                            description: 'Approved for fast-track Warden review.',
                            tone: 'success',
                          });
                        }
                      }}
                      className="btn-erp-secondary px-2.5 py-1 text-[11px]"
                    >
                      {parentOtpSent ? 'Confirm Guardian OTP' : 'Send Parent OTP'}
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {eligibleMessRebate > 0 && (
                    <StatusBadge tone="success">
                      Auto-Mess Rebate: {maskValue(`₹${eligibleMessRebate}`)} on approval
                    </StatusBadge>
                  )}
                  <button type="submit" className="btn-erp-primary h-9 px-4">
                    Submit {gpType} to Warden
                  </button>
                </div>
              </div>
            </form>
          </SectionCard>

          <SectionCard title="My Outing & Leave History + Gate QR Codes">
            <div className="space-y-2.5">
              {myPasses.map((gp) => (
                <div key={gp.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-edge p-3.5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-ink-primary">{gp.type} ({gp.daysCount}d)</span>
                      <StatusBadge tone={gp.status === 'Approved' ? 'success' : gp.status === 'Pending' ? 'warning' : gp.status === 'Rejected' ? 'danger' : 'info'}>
                        {gp.status}
                      </StatusBadge>
                      <StatusBadge tone={gp.parentVerified ? 'success' : 'warning'}>
                        {gp.parentVerified ? 'Parent Verified' : 'Awaiting Parent'}
                      </StatusBadge>
                    </div>
                    <div className="mt-1 text-[11px] text-ink-secondary">
                      {gp.fromDate} → {gp.toDate}
                      {gp.exitTime ? ` (${gp.exitTime} – ${gp.returnTime})` : ''}
                      {gp.destination ? ` · ${gp.destination}` : ''} · {gp.reason}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {!gp.parentVerified && gp.status === 'Pending' && (
                      <button
                        type="button"
                        onClick={() => {
                          setOtpPass(gp);
                          setOtpInput(gp.parentOtpCode ?? '482910');
                        }}
                        className="btn-erp-primary px-2.5 py-1 text-[11px]"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" /> Verify Parent OTP
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setViewQrPass(gp)}
                      className="btn-erp-secondary px-2.5 py-1 text-[11px]"
                    >
                      <QrCode className="h-3.5 w-3.5" /> Show QR
                    </button>
                    {gp.status === 'Pending' && (
                      <button
                        type="button"
                        onClick={() => cancelGatePass(gp.id)}
                        className="rounded-lg border border-status-danger-border bg-status-danger-bg px-2.5 py-1 text-[11px] font-medium text-status-danger-text"
                      >
                        <Trash2 className="mr-1 inline h-3 w-3" /> Withdraw
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      )}

      {activeTab === 'tickets' && (
        <SectionCard title={`Room-QR Quick Complaint (${activeStudent.hostelRoom})`} subtitle="Auto-tagged to your room & routed to technician with SLA countdown">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!tktTitle.trim()) return;
              createTicket({
                room: activeStudent.hostelRoom,
                block: activeStudent.hostelBlock,
                category: tktCat,
                title: tktTitle,
                priority: 'Medium',
                assignedTo: 'Auto-Assigned Technician',
              });
              setTktTitle('');
            }}
            className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-4"
          >
            <select value={tktCat} onChange={(e) => setTktCat(e.target.value as MaintenanceTicket['category'])} className="field-control h-9 px-2.5">
              <option value="Electrical">Electrical</option>
              <option value="Plumbing">Plumbing</option>
              <option value="Carpentry">Carpentry</option>
              <option value="Wi-Fi">Wi-Fi</option>
              <option value="Cleaning">Cleaning</option>
            </select>
            <input value={tktTitle} onChange={(e) => setTktTitle(e.target.value)} placeholder="Describe issue in your room..." className="field-control h-9 px-3 sm:col-span-2" required />
            <button type="submit" className="btn-erp-primary h-9">Submit Ticket</button>
          </form>

          <div className="space-y-2">
            {myTickets.map((t) => (
              <div key={t.id} className="flex items-center justify-between rounded-xl border border-edge p-3">
                <div>
                  <div className="text-xs font-semibold">{t.category}: {t.title}</div>
                  <div className="text-[11px] text-ink-secondary">{t.assignedTo} · {t.createdAt}</div>
                </div>
                <StatusBadge tone={t.status === 'Resolved' ? 'success' : 'warning'}>{t.status}</StatusBadge>
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      {activeTab === 'parcels' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <SectionCard title="My Parcels & Guard Pickup OTP">
            {myParcels.length === 0 ? (
              <div className="text-xs text-ink-secondary">No parcels currently waiting for Room {activeStudent.hostelRoom}.</div>
            ) : (
              myParcels.map((p) => (
                <div key={p.id} className="mb-2 flex items-center justify-between rounded-xl border border-edge p-3">
                  <div>
                    <div className="text-xs font-semibold">{p.courier} ({p.trackingCode})</div>
                    <div className="text-[11px] text-ink-secondary">Arrived {p.arrivedAt} · Show OTP: <strong>{p.pickupOtp}</strong></div>
                  </div>
                  <StatusBadge tone={p.status === 'Waiting Pickup' ? 'warning' : 'success'}>{p.status}</StatusBadge>
                </div>
              ))
            )}
          </SectionCard>

          <SectionCard title="Pre-Register a Parent / Guest Visitor">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!visName.trim()) return;
                registerVisitor({
                  visitorName: visName,
                  idProof: 'Pre-Registered Gov ID',
                  phone: activeStudent.guardianPhone,
                  hostStudentName: activeStudent.name,
                  hostRoom: activeStudent.hostelRoom,
                  purpose: visPurpose,
                });
                setVisName('');
              }}
              className="space-y-2.5"
            >
              <input value={visName} onChange={(e) => setVisName(e.target.value)} placeholder="Visitor full name..." className="field-control h-9 w-full px-3" required />
              <input value={visPurpose} onChange={(e) => setVisPurpose(e.target.value)} placeholder="Relationship / Purpose..." className="field-control h-9 w-full px-3" />
              <button type="submit" className="btn-erp-primary w-full">Send Gate Pre-Approval</button>
            </form>
            <div className="mt-3 text-[11px] text-ink-secondary">
              Recent visitors for {activeStudent.hostelRoom}: {visitors.filter((v) => v.hostRoom === activeStudent.hostelRoom).length}
            </div>
          </SectionCard>
        </div>
      )}

      {activeTab === 'safety' && (
        <SectionCard title="My Hostel Fees & Emergency Controls">
          <div className="space-y-3">
            {myHostelFees.length === 0 ? (
              <div className="rounded-xl border border-status-success-border bg-status-success-bg p-4 text-xs text-status-success-text">
                <CheckCircle2 className="mr-1.5 inline h-4 w-4" /> Semester Hostel & Caution Deposit fully paid!
              </div>
            ) : (
              myHostelFees.map((f) => (
                <div key={f.id} className="flex items-center justify-between rounded-xl border border-edge p-3">
                  <span className="text-xs font-semibold">{f.description}</span>
                  <button type="button" onClick={() => payFeeItem(f.id)} className="btn-erp-primary text-[11px]">
                    Pay {maskValue(`₹${f.amount}`)}
                  </button>
                </div>
              ))
            )}
          </div>
        </SectionCard>
      )}

      {/* OUTPASS QR MODAL */}
      <Modal
        open={!!viewQrPass}
        onClose={() => setViewQrPass(null)}
        title="Digital Hostel Outpass & Gate QR"
      >
        {viewQrPass && (
          <div className="space-y-3 text-center">
            <div className="rounded-2xl bg-[#0F172A] p-5 text-white">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-400">
                  Kaaryan Campus Security Pass
                </span>
                <StatusBadge tone={viewQrPass.status === 'Approved' ? 'success' : 'warning'}>
                  {viewQrPass.status}
                </StatusBadge>
              </div>
              <div className="mt-4 flex flex-col items-center">
                <div className="rounded-xl bg-white p-3 text-slate-900">
                  <QrCode className="h-24 w-24" />
                </div>
                <div className="mt-3 font-mono text-xs font-bold text-blue-300">{viewQrPass.outpassQr}</div>
                <div className="mt-1 text-sm font-bold">{viewQrPass.studentName} ({viewQrPass.room})</div>
                <div className="mt-0.5 text-[11px] text-slate-300">
                  {viewQrPass.type} · {viewQrPass.fromDate} → {viewQrPass.toDate}
                </div>
                {viewQrPass.destination && (
                  <div className="mt-0.5 text-[11px] text-slate-400">Destination: {viewQrPass.destination}</div>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={swapOpen} onClose={() => setSwapOpen(false)} title="Room Swap & AI Compatibility Profile">
        <div className="space-y-3">
          <div className="rounded-xl border border-edge bg-subtle/40 p-3">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-accent-primary">
              AI Roommate Matching Preferences
            </div>
            <div className="grid grid-cols-3 gap-2">
              <select value={prefSleep} onChange={(e) => setPrefSleep(e.target.value as 'Early Bird' | 'Night Owl')} className="field-control h-8 px-2">
                <option value="Early Bird">Early Bird</option>
                <option value="Night Owl">Night Owl</option>
              </select>
              <select value={prefStudy} onChange={(e) => setPrefStudy(e.target.value as 'Pin-Drop Silent' | 'Lo-Fi / Group')} className="field-control h-8 px-2">
                <option value="Pin-Drop Silent">Pin-Drop Silent</option>
                <option value="Lo-Fi / Group">Lo-Fi / Group</option>
              </select>
              <select value={prefClean} onChange={(e) => setPrefClean(e.target.value as 'High' | 'Moderate')} className="field-control h-8 px-2">
                <option value="High">High Cleanliness</option>
                <option value="Moderate">Moderate</option>
              </select>
            </div>
          </div>
          <input value={swapBlock} onChange={(e) => setSwapBlock(e.target.value)} className="field-control h-9 w-full px-3" />
          <textarea value={swapReason} onChange={(e) => setSwapReason(e.target.value)} rows={2} className="field-control w-full p-2.5" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSwapOpen(false)} className="btn-erp-secondary">Cancel</button>
            <button
              type="button"
              onClick={() => {
                updateRoommatePrefs(activeStudent.id, { sleep: prefSleep, study: prefStudy, cleanliness: prefClean });
                requestRoomSwap(activeStudent.id, swapBlock, swapReason);
                setSwapOpen(false);
              }}
              className="btn-erp-primary"
            >
              Save Profile & Submit Swap
            </button>
          </div>
        </div>
      </Modal>

      {/* PARENT OTP VERIFICATION MODAL */}
      <Modal
        open={!!otpPass}
        onClose={() => setOtpPass(null)}
        title="Verify Parent / Guardian OTP"
        subtitle={otpPass ? `Outpass ${otpPass.id} · Guardian: ${activeStudent.guardianName} (${maskValue(activeStudent.guardianPhone)})` : ''}
      >
        {otpPass && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (verifyGatePassOtp(otpPass.id, otpInput)) {
                setOtpPass(null);
              }
            }}
            className="space-y-3 text-xs"
          >
            <div className="rounded-xl border border-accent-border bg-accent-tint p-3">
              <div className="text-[11px] font-semibold text-accent-primary">Simulated Guardian SMS Preview</div>
              <div className="mt-1 text-ink-primary">
                "Kaaryan Hostel Gate: Your ward {otpPass.studentName} requested {otpPass.type} ({otpPass.daysCount}d). Demo OTP:{' '}
                <strong className="font-mono">{otpPass.parentOtpCode ?? '482910'}</strong>"
              </div>
            </div>
            <div>
              <label htmlFor="student-parent-otp" className="mb-1 block font-medium text-ink-secondary">
                Enter 6-Digit Guardian OTP
              </label>
              <input
                id="student-parent-otp"
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value)}
                maxLength={6}
                placeholder="6-digit OTP"
                className="field-control h-9 w-full px-3 font-mono tracking-widest"
                required
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setOtpPass(null)} className="btn-erp-secondary">Cancel</button>
              <button type="submit" className="btn-erp-primary">Confirm Parent Consent</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
