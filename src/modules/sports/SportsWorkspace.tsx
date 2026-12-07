import React, { useMemo, useState } from 'react';
import {
  Activity,
  Award,
  CalendarClock,
  CheckCircle2,
  Dumbbell,
  HeartPulse,
  IndianRupee,
  Medal,
  Plus,
  QrCode,
  ShieldAlert,
  Stethoscope,
  Trophy,
  Users,
  Wrench,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useERP } from '@/context/ERPContext';
import {
  AlertStripBanner,
  HeroBanner,
  KpiCard,
  Modal,
  SectionCard,
  StatusBadge,
} from '@/components/erp/UIComponents';
import { FacilityBooking, InjuryRecord } from '@/types/erp';
import {
  canIssueTournamentCertificates,
  getFacilityAvailabilityText,
  isFacilityBookable,
  isIssuableEquipment,
} from '@/utils/erpHelpers';
import { QrScanSimulatorModal } from '@/components/erp/QrScanSimulatorModal';

const BMI_PROGRESS = [
  { month: 'Aug', avgBmi: 23.8, vo2: 41 },
  { month: 'Sep', avgBmi: 23.4, vo2: 43 },
  { month: 'Oct', avgBmi: 22.9, vo2: 45 },
  { month: 'Nov', avgBmi: 22.5, vo2: 47 },
  { month: 'Dec', avgBmi: 22.2, vo2: 49 },
];

const PARTICIPATION_DEPT = [
  { dept: 'CSE', men: 260, women: 185 },
  { dept: 'ECE', men: 190, women: 140 },
  { dept: 'ME', men: 210, women: 65 },
  { dept: 'BBA', men: 145, women: 155 },
  { dept: 'BT', men: 95, women: 130 },
];

export function SportsWorkspace() {
  const {
    activeTab,
    setActiveTab,
    facilities,
    bookings,
    equipment,
    equipmentLoans,
    teams,
    tournaments,
    injuries,
    pickupMatches,
    students,
    maskValue,
    maskPII,
    bookFacilitySlot,
    issueEquipment,
    returnEquipment,
    logInjury,
    updateInjuryStatus,
    updateLiveScore,
    pushToast,
  } = useERP();

  const issuableEquipment = useMemo(() => equipment.filter(isIssuableEquipment), [equipment]);
  const [scanModalOpen, setScanModalOpen] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [slotFacilityId, setSlotFacilityId] = useState(
    () => facilities.find(isFacilityBookable)?.id ?? 'FAC-BDM'
  );
  const [slotTime, setSlotTime] = useState('07:00 PM – 08:00 PM');
  const [slotUser, setSlotUser] = useState('Aarav Sharma (22CSE041)');
  const [slotTier, setSlotTier] = useState<FacilityBooking['priorityTier']>('Open Rec');

  const [gearEqId, setGearEqId] = useState(() => issuableEquipment[0]?.id ?? '');
  const [gearStudentId, setGearStudentId] = useState(students[0]?.id ?? '');
  const [gearQty, setGearQty] = useState(1);

  const [injuryOpen, setInjuryOpen] = useState(false);
  const [injStudentId, setInjStudentId] = useState(students[0]?.id ?? '');
  const [injSport, setInjSport] = useState('Basketball');
  const [injType, setInjType] = useState('Right Knee Ligament Strain');
  const [injSeverity, setInjSeverity] = useState<InjuryRecord['severity']>('Moderate');
  const [injRoomFlag, setInjRoomFlag] = useState(true);
  const [injDietFlag, setInjDietFlag] = useState(true);

  const [scoreDraft, setScoreDraft] = useState('CSE United 3 – 1 ECE Strikers (82′)');

  const activeInside = useMemo(() => facilities.reduce((s, f) => s + f.currentOccupancy, 0), [facilities]);
  const totalGearAvail = useMemo(() => equipment.reduce((s, e) => s + e.availableQty, 0), [equipment]);
  const totalGearIssued = useMemo(() => equipment.reduce((s, e) => s + e.issuedQty, 0), [equipment]);
  const activeInjuries = injuries.filter((i) => i.clearanceStatus === 'Active Rehab');

  const handleBookSlot = (e: React.FormEvent) => {
    e.preventDefault();
    const fac = facilities.find((f) => f.id === slotFacilityId);
    if (!fac) return;
    bookFacilitySlot({
      facilityId: fac.id,
      facilityName: fac.name,
      slotTime,
      bookedBy: slotUser,
      priorityTier: slotTier,
      playersCount: 4,
    });
    setBookingOpen(false);
  };

  const handleCreateInjury = (e: React.FormEvent) => {
    e.preventDefault();
    const st = students.find((s) => s.id === injStudentId);
    if (!st) return;
    logInjury({
      studentId: st.id,
      studentName: `${st.name} (${st.rollNo})`,
      sport: injSport,
      injuryType: injType,
      severity: injSeverity,
      physioNextSlot: 'Today 4:30 PM (Dr. Meenakshi)',
      clearanceStatus: 'Active Rehab',
      needsAccessibleRoom: injRoomFlag,
      needsRecoveryDiet: injDietFlag,
    });
    setInjuryOpen(false);
  };

  return (
    <div className="space-y-5">
      {activeTab === 'today' && (
        <>
          <HeroBanner
            title="Today — Director of Sports & Campus Wellness"
            subtitle={`${facilities.length} major sports venues · ${teams.length} active varsity teams · Priority scheduling active`}
            liveLabel="Turnstile Live"
            liveTitle={`${activeInside} Athletes Inside · Live Football Match (CSE 2–1 ECE)`}
            ctaLabel="Open Gear & Turnstile Desk"
            onCtaClick={() => setActiveTab('equipment')}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="Active Members & Live Inside"
              value={`1,420 / ${activeInside}`}
              subtitle="Gym: 48/80 · Pool: 16/40 · RFID Entry Active"
              icon={Users}
              tone="info"
              onClick={() => setActiveTab('equipment')}
            />
            <KpiCard
              label="Today's Facility Bookings"
              value={`${bookings.length + 24}`}
              subtitle="92% prime-time utilized · 1 maintenance block"
              icon={CalendarClock}
              tone="success"
              onClick={() => setActiveTab('facilities')}
            />
            <KpiCard
              label="Equipment Avail vs. Issued"
              value={`${totalGearAvail} / ${totalGearIssued}`}
              subtitle={`Damaged/Repair: ${equipment.reduce((s, e) => s + e.damagedQty, 0)} · Low stock alerts: 1`}
              icon={Dumbbell}
              tone="warning"
              onClick={() => setActiveTab('equipment')}
            />
            <KpiCard
              label="Injuries Logged & Active Teams"
              value={`${activeInjuries.length} / ${teams.length}`}
              subtitle={`Upcoming events: ${tournaments.filter((t) => t.status !== 'Completed').length} · Physio synced`}
              icon={HeartPulse}
              tone={activeInjuries.length > 0 ? 'danger' : 'success'}
              onClick={() => setActiveTab('fitness')}
            />
          </div>

          {activeInjuries.length > 0 && (
            <AlertStripBanner
              tone="warning"
              badgeText="CROSS-ERP ATHLETE WELFARE AUTOMATION"
              title={`${activeInjuries[0].studentName} in Active Rehab → Hostel Accessible Room & Mess High-Protein Diet Synced`}
              ctaLabel="Manage Injury & Physio"
              onCtaClick={() => setActiveTab('fitness')}
            />
          )}

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              <SectionCard
                title="Today's Multi-Zone Facility Timeline"
                subtitle="Priority Engine: Academic PE > Varsity > Tournaments > Club > Open Rec"
                rightSlot={
                  <button type="button" onClick={() => setBookingOpen(true)} className="btn-erp-primary px-3 py-1.5 text-[11px]">
                    <Plus className="h-3.5 w-3.5" /> Book Slot
                  </button>
                }
              >
                <div className="space-y-2.5">
                  {bookings.map((b) => (
                    <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-edge p-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-ink-primary">{b.facilityName}</span>
                          <StatusBadge tone={b.priorityTier === 'Varsity Practice' ? 'info' : 'neutral'}>
                            {b.priorityTier}
                          </StatusBadge>
                        </div>
                        <div className="mt-0.5 text-[11px] text-ink-secondary">
                          {b.slotTime} · {b.bookedBy} · {b.playersCount} players
                        </div>
                      </div>
                      <StatusBadge tone={b.status === 'Checked In' ? 'success' : 'info'}>{b.status}</StatusBadge>
                    </div>
                  ))}
                </div>
              </SectionCard>

              <SectionCard
                title="Needs My Attention (CMMS & Gear Alerts)"
                rightSlot={<StatusBadge tone="danger">3 items</StatusBadge>}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between rounded-lg border border-status-danger-border bg-status-danger-bg px-3 py-2 text-xs">
                    <span><strong>CMMS Work Order:</strong> Treadmill #04 belt motor error (Gym)</span>
                    <button type="button" onClick={() => setActiveTab('equipment')} className="font-semibold text-status-danger-text hover:underline">
                      Inspect
                    </button>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-status-warning-border bg-status-warning-bg px-3 py-2 text-xs">
                    <span><strong>Low Stock Reorder:</strong> Feather Shuttlecock Tubes below threshold (7/10)</span>
                    <button type="button" onClick={() => setActiveTab('equipment')} className="font-semibold text-status-warning-text hover:underline">
                      Reorder
                    </button>
                  </div>
                </div>
              </SectionCard>
            </div>

            <div className="space-y-5 lg:col-span-5">
              <SectionCard title="Quick Actions" subtitle="Sports operations & welfare triggers">
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: 'Book Court / Pool', desc: 'Priority slot scheduler', icon: CalendarClock, fn: () => setBookingOpen(true) },
                    { label: 'Issue / Return Gear', desc: 'Scan student ID & kit', icon: QrCode, fn: () => setActiveTab('equipment') },
                    { label: 'Log Injury + Welfare', desc: 'Auto-sync Hostel & Mess', icon: Stethoscope, fn: () => setInjuryOpen(true) },
                    { label: 'Tournament Brackets', desc: 'Live scores & medals', icon: Trophy, fn: () => setActiveTab('teams') },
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

              <SectionCard title="Live Match Broadcast" subtitle="Inter-Department Premier League">
                {tournaments
                  .filter((t) => t.status === 'Live')
                  .map((t) => (
                    <div key={t.id} className="rounded-xl border border-accent-border bg-accent-tint p-3.5">
                      <div className="flex items-center justify-between">
                        <StatusBadge tone="danger" dot>LIVE MATCH</StatusBadge>
                        <span className="text-[11px] text-ink-secondary">{t.sport}</span>
                      </div>
                      <div className="mt-2 text-sm font-bold text-ink-primary">{t.liveScore}</div>
                      <div className="mt-2 flex gap-2">
                        <input
                          value={scoreDraft}
                          onChange={(e) => setScoreDraft(e.target.value)}
                          className="field-control h-8 flex-1 px-2.5"
                        />
                        <button
                          type="button"
                          onClick={() => updateLiveScore(t.id, scoreDraft)}
                          className="btn-erp-primary px-2.5 py-1 text-[11px]"
                        >
                          Update
                        </button>
                      </div>
                    </div>
                  ))}
              </SectionCard>
            </div>
          </div>
        </>
      )}

      {/* TAB 2: FACILITIES */}
      {activeTab === 'facilities' && (
        <div className="space-y-5">
        <SectionCard
          title="Campus Venues, Capacity & Maintenance Blocks"
          subtitle="Courts, Grounds, Indoor Gym, Swimming Pool & Priority Booking Rules"
          rightSlot={
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setScanModalOpen(true)} className="btn-erp-secondary">
                <QrCode className="h-3.5 w-3.5" /> Scan QR / RFID
              </button>
              <button type="button" onClick={() => setBookingOpen(true)} className="btn-erp-primary">
                <Plus className="h-3.5 w-3.5" /> New Facility Booking
              </button>
            </div>
          }
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {facilities.map((fac) => {
              const pct = Math.round((fac.currentOccupancy / fac.capacity) * 100);
              return (
                <div key={fac.id} className="rounded-xl border border-edge p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-accent-primary">
                        {fac.category}
                      </span>
                      <div className="text-sm font-semibold text-ink-primary">{fac.name}</div>
                    </div>
                    <StatusBadge
                      tone={
                        fac.status === 'Open'
                          ? 'success'
                          : fac.status === 'Maintenance'
                          ? 'danger'
                          : 'info'
                      }
                    >
                      {fac.status}
                    </StatusBadge>
                  </div>
                  <div className="mt-3 flex justify-between text-[11px] text-ink-secondary">
                    <span>Live Occupancy</span>
                    <span className="font-semibold tabular-nums">
                      {fac.currentOccupancy} / {fac.capacity} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-subtle">
                    <div className="h-full rounded-full bg-accent-primary" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="mt-3 text-[11px] text-ink-secondary">{fac.rules}</div>
                  <div className="mt-2 text-[10px] font-medium text-ink-secondary">
                    {fac.status === 'Maintenance' ? (
                      <span className="text-status-danger-text">
                        <Wrench className="mr-1 inline h-3 w-3" /> {getFacilityAvailabilityText(fac)}
                      </span>
                    ) : fac.nextMaintenance ? (
                      <span className="text-status-warning-text">
                        <Wrench className="mr-1 inline h-3 w-3" /> {fac.nextMaintenance}
                      </span>
                    ) : (
                      <span>{getFacilityAvailabilityText(fac)}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={!isFacilityBookable(fac)}
                    title={
                      isFacilityBookable(fac)
                        ? `Book a slot at ${fac.name}`
                        : getFacilityAvailabilityText(fac)
                    }
                    onClick={() => {
                      if (!isFacilityBookable(fac)) return;
                      setSlotFacilityId(fac.id);
                      setBookingOpen(true);
                    }}
                    className="btn-erp-secondary mt-3 w-full py-1.5 text-[11px] disabled:cursor-not-allowed"
                  >
                    {isFacilityBookable(fac) ? 'Book Venue Slot' : 'Booking Disabled (Maintenance)'}
                  </button>
                </div>
              );
            })}
          </div>
        </SectionCard>

        <SectionCard title="Live Student Pickup Matches (Partner Finder)" subtitle="Auto-fills open court slots & boosts campus recreation participation">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {pickupMatches.map((m) => (
              <div key={m.id} className="rounded-xl border border-edge p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-ink-primary">{m.sport}</span>
                  <StatusBadge tone="info">{m.spotsFilled}/{m.spotsTotal} joined</StatusBadge>
                </div>
                <div className="mt-1 text-[11px] text-ink-secondary">{m.facilityName} · {m.timeSlot} ({m.skillLevel})</div>
              </div>
            ))}
          </div>
        </SectionCard>
        </div>
      )}

      {/* TAB 3: EQUIPMENT & MEMBERSHIPS */}
      {activeTab === 'equipment' && (
        <div className="space-y-5">
          <SectionCard
            title="Quick Equipment Issue Desk"
            subtitle="Scan Student QR & Gear Code"
            rightSlot={
              <button type="button" onClick={() => setScanModalOpen(true)} className="btn-erp-secondary text-[11px]">
                <QrCode className="h-3.5 w-3.5" /> Scan QR / RFID
              </button>
            }
          >
            <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
              <select
                value={gearStudentId}
                onChange={(e) => setGearStudentId(e.target.value)}
                className="field-control h-9 px-2.5"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.rollNo} — {s.name}
                  </option>
                ))}
              </select>
              <select
                aria-label="Select sports equipment to issue"
                value={gearEqId}
                onChange={(e) => setGearEqId(e.target.value)}
                className="field-control h-9 px-2.5"
              >
                {issuableEquipment.map((eq) => (
                  <option key={eq.id} value={eq.id}>
                    {eq.name} ({eq.availableQty} avail)
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                max={5}
                value={gearQty}
                onChange={(e) => setGearQty(Number(e.target.value))}
                className="field-control h-9 px-3"
              />
              <button
                type="button"
                onClick={() => issueEquipment(gearEqId, gearStudentId, gearQty)}
                className="btn-erp-primary h-9"
              >
                Issue Sports Gear
              </button>
            </div>
          </SectionCard>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <SectionCard title="Equipment Inventory & Reorder Status" subtitle="Serial & condition tracking">
              <div className="space-y-2.5">
                {equipment.map((eq) => (
                  <div key={eq.id} className="flex items-center justify-between rounded-xl border border-edge p-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-ink-primary">{eq.name}</span>
                        {eq.availableQty <= eq.reorderThreshold && (
                          <StatusBadge tone="warning">Low Stock</StatusBadge>
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] text-ink-secondary">
                        Avail: {eq.availableQty} · Issued: {eq.issuedQty} · Damaged: {eq.damagedQty} · Condition:{' '}
                        {eq.condition}
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-ink-muted">{eq.code}</span>
                  </div>
                ))}
              </div>
            </SectionCard>

            <SectionCard title="Active Equipment Check-Outs" subtitle="Return OK or log damage charge to Fee Module">
              <div className="space-y-2.5">
                {equipmentLoans.map((l) => (
                  <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-edge p-3">
                    <div>
                      <div className="text-xs font-semibold text-ink-primary">
                        {l.qty}× {l.equipmentName}
                      </div>
                      <div className="text-[11px] text-ink-secondary">
                        {l.studentName} · Out {l.issuedAt} · Due {l.dueBy}
                      </div>
                    </div>
                    {l.status === 'Issued' || l.status === 'Overdue' ? (
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => returnEquipment(l.id, false)}
                          className="btn-erp-primary px-2.5 py-1 text-[11px]"
                        >
                          Return OK
                        </button>
                        <button
                          type="button"
                          onClick={() => returnEquipment(l.id, true)}
                          className="rounded-lg border border-status-danger-border bg-status-danger-bg px-2.5 py-1 text-[11px] font-medium text-status-danger-text"
                        >
                          Damaged
                        </button>
                      </div>
                    ) : (
                      <StatusBadge tone={l.status === 'Damaged' ? 'danger' : 'success'}>{l.status}</StatusBadge>
                    )}
                  </div>
                ))}
              </div>
            </SectionCard>
          </div>
        </div>
      )}

      {/* TAB 4: TEAMS & TOURNAMENTS */}
      {activeTab === 'teams' && (
        <div className="space-y-5">
          <SectionCard title="University Varsity Teams & Trials" subtitle="Rosters, coaches & training schedules">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {teams.map((tm) => (
                <div key={tm.id} className="rounded-xl border border-edge p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-ink-primary">{tm.name}</span>
                    <StatusBadge tone={tm.trialsOpen ? 'success' : 'neutral'}>
                      {tm.trialsOpen ? 'Trials Open' : tm.winRecord}
                    </StatusBadge>
                  </div>
                  <div className="mt-1.5 text-[11px] text-ink-secondary">
                    {tm.coachName} · Captain: <strong>{tm.captainName}</strong> · {tm.rosterCount} players
                  </div>
                  <div className="mt-2 text-[11px] font-medium text-accent-primary">
                    Next Practice: {tm.nextTraining}
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Intra- & Inter-College Tournaments, Medals & Certificates">
            <div className="space-y-3">
              {tournaments.map((trn) => (
                <div key={trn.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-edge p-3.5">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-ink-primary">{trn.title}</span>
                      <StatusBadge tone={trn.status === 'Live' ? 'danger' : trn.status === 'Upcoming' ? 'info' : 'success'}>
                        {trn.status}
                      </StatusBadge>
                    </div>
                    <div className="mt-0.5 text-[11px] text-ink-secondary">
                      {trn.level} · {trn.sport} · {trn.dateRange} · {trn.teamsCount} Teams
                    </div>
                    {trn.liveScore && <div className="mt-1 text-xs font-bold text-accent-primary">{trn.liveScore}</div>}
                    {trn.medalsAwarded && (
                      <div className="mt-1 text-[11px] font-medium text-ink-primary">
                        Medals: 🥇 {trn.medalsAwarded.gold} · 🥈 {trn.medalsAwarded.silver} · 🥉 {trn.medalsAwarded.bronze}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <button
                      type="button"
                      disabled={!canIssueTournamentCertificates(trn)}
                      title={
                        canIssueTournamentCertificates(trn)
                          ? 'Issue verifiable QR certificates'
                          : 'Certificates unlock after tournament completion'
                      }
                      onClick={() => {
                        if (!canIssueTournamentCertificates(trn)) return;
                        pushToast({
                          title: 'Verifiable QR Certificates Generated',
                          description: `Issued digital certificates for ${trn.title}.`,
                          tone: 'success',
                        });
                      }}
                      className="btn-erp-secondary text-[11px] disabled:cursor-not-allowed"
                    >
                      <Award className="h-3.5 w-3.5" /> Issue QR Certificates
                    </button>
                    {!canIssueTournamentCertificates(trn) && (
                      <span className="text-[10px] text-ink-muted">
                        Certificates unlock after completion
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      )}

      {/* TAB 5: FITNESS & INJURY */}
      {activeTab === 'fitness' && (
        <div className="space-y-5">
          <SectionCard
            title="Medical Clearance, Injury Log & Cross-ERP Welfare Sync"
            subtitle="Logging a mobility injury automatically notifies Hostel Warden (Accessible Room) & Mess Kitchen (Recovery Diet)"
            rightSlot={
              <button type="button" onClick={() => setInjuryOpen(true)} className="btn-erp-primary">
                <ShieldAlert className="h-3.5 w-3.5" /> Log Athlete Injury
              </button>
            }
          >
            <div className="space-y-3">
              {injuries.map((inj) => (
                <div key={inj.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-edge p-3.5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-ink-primary">{inj.studentName}</span>
                      <StatusBadge tone={inj.clearanceStatus === 'Active Rehab' ? 'warning' : 'success'}>
                        {inj.clearanceStatus}
                      </StatusBadge>
                      {inj.needsAccessibleRoom && <StatusBadge tone="info">Hostel Room Swap Synced</StatusBadge>}
                      {inj.needsRecoveryDiet && <StatusBadge tone="info">Mess High-Protein Synced</StatusBadge>}
                    </div>
                    <div className="mt-1 text-[11px] text-ink-secondary">
                      {inj.sport} · {maskPII(inj.injuryType, 'medical')} ({inj.severity}) · Physio: {inj.physioNextSlot}
                    </div>
                  </div>
                  {inj.clearanceStatus === 'Active Rehab' && (
                    <button
                      type="button"
                      onClick={() => updateInjuryStatus(inj.id, 'Cleared')}
                      className="btn-erp-secondary text-[11px]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-status-success-text" /> Mark Medically Cleared
                    </button>
                  )}
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Athlete Workload & Overtraining Injury Risk Guard" subtitle="ACWR (Acute:Chronic Workload Ratio) prevents overuse injuries before tournaments">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                { name: 'Aarav Sharma (Basketball)', load: '11.5 hrs/wk', acwr: '1.12 · Optimal Zone', tone: 'success' as const },
                { name: 'Sneha Nair (400m Hurdles)', load: '18.0 hrs/wk', acwr: '1.46 · High Strain — Taper Advised', tone: 'warning' as const },
                { name: 'Rohan Verma (Football XI)', load: '2.5 hrs/wk (Rehab)', acwr: 'Restricted — Physio Clearance Req.', tone: 'danger' as const },
              ].map((w) => (
                <div key={w.name} className="rounded-xl border border-edge p-3.5">
                  <div className="text-xs font-semibold text-ink-primary">{w.name}</div>
                  <div className="mt-1 text-[11px] text-ink-secondary">Weekly Load: {w.load}</div>
                  <div className="mt-2"><StatusBadge tone={w.tone}>{w.acwr}</StatusBadge></div>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Athlete Cohort BMI & VO2 Max Progress" subtitle="5-month sports science trend">
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={BMI_PROGRESS}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--chart-tick)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--chart-tick)' }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="vo2" name="Avg VO2 Max" stroke="#2563eb" strokeWidth={2.5} />
                  <Line type="monotone" dataKey="avgBmi" name="Avg BMI" stroke="#0284c7" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </SectionCard>
        </div>
      )}

      {/* TAB 6: COACHES & QUOTA */}
      {activeTab === 'coaches' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <SectionCard title="Hall of Fame & Sports Quota Scholarships" subtitle="Synced with Student Co-Curricular Transcript">
            <div className="space-y-2.5">
              {[
                { name: 'Sneha Nair (21ME054)', achievement: 'Gold Medal — All-India Inter-University 400m Hurdles', scholarship: '100% Tuition + Hostel Quota', credits: '+6.0 Credits' },
                { name: 'Diya Patel (22CSE089)', achievement: 'Silver Medal — North Zone Badminton Singles', scholarship: '50% Sports Fee Waiver', credits: '+5.5 Credits' },
                { name: 'Aarav Sharma (22CSE041)', achievement: 'MVP — Inter-College Basketball Championship', scholarship: '25% Sports Merit Grant', credits: '+4.0 Credits' },
              ].map((h) => (
                <div key={h.name} className="rounded-xl border border-edge p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-ink-primary">{h.name}</span>
                    <StatusBadge tone="success">{h.credits}</StatusBadge>
                  </div>
                  <div className="mt-1 text-[11px] text-ink-secondary">{h.achievement}</div>
                  <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-accent-primary">
                    <Medal className="h-3.5 w-3.5" /> {h.scholarship}
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Coaches, Referees & Staff Roster" subtitle="NIS Certifications & Weekly Schedules">
            <div className="space-y-2.5">
              {[
                { name: 'Coach Vikram Singh', role: 'Head Football Coach · AFC B License', schedule: 'Mon–Sat 4:30–7:00 PM', rating: '4.9 ★' },
                { name: 'Coach Priya Nair', role: 'Badminton Coach · NIS Certified', schedule: 'Mon–Sat 3:30–6:30 PM', rating: '4.8 ★' },
                { name: 'Dr. Meenakshi Rao', role: 'Sports Physiotherapist · MPT Sports', schedule: 'Mon–Fri 2:00–6:00 PM', rating: '5.0 ★' },
              ].map((c) => (
                <div key={c.name} className="flex items-center justify-between rounded-xl border border-edge p-3.5">
                  <div>
                    <div className="text-xs font-semibold text-ink-primary">{c.name}</div>
                    <div className="text-[11px] text-ink-secondary">{c.role}</div>
                    <div className="mt-0.5 text-[11px] text-accent-primary">{c.schedule}</div>
                  </div>
                  <StatusBadge tone="info">{c.rating}</StatusBadge>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      )}

      {/* TAB 7: FINANCE & REPORTS */}
      {activeTab === 'reports' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <KpiCard label="Annual Sports Budget" value={maskValue('₹28.5L')} subtitle="Spent: ₹19.2L · Remaining: ₹9.3L" icon={IndianRupee} tone="info" />
            <KpiCard label="Corporate Sponsorships" value={maskValue('₹6.4L')} subtitle="3 active sponsors · Kits & Tournaments" icon={Trophy} tone="success" />
            <KpiCard label="Prize Money Disbursed" value={maskValue('₹2.1L')} subtitle="100% direct bank transfer audit" icon={Award} tone="warning" />
          </div>

          <SectionCard title="Campus Participation by Department & Gender" subtitle="NAAC / Equity Utilization Analytics">
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={PARTICIPATION_DEPT}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                  <XAxis dataKey="dept" tick={{ fontSize: 11, fill: 'var(--chart-tick)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--chart-tick)' }} />
                  <Tooltip />
                  <Bar dataKey="men" name="Men Participants" fill="#2563eb" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="women" name="Women Participants" fill="#0284c7" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </SectionCard>
        </div>
      )}

      {/* BOOK FACILITY MODAL */}
      <QrScanSimulatorModal open={scanModalOpen} onClose={() => setScanModalOpen(false)} desk="sports" />
      <Modal open={bookingOpen} onClose={() => setBookingOpen(false)} title="Book Sports Facility Slot">
        <form onSubmit={handleBookSlot} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-secondary">Facility</label>
            <select aria-label="Select sports facility" value={slotFacilityId} onChange={(e) => setSlotFacilityId(e.target.value)} className="field-control h-9 w-full px-2.5">
              {facilities.map((f) => (
                <option key={f.id} value={f.id} disabled={!isFacilityBookable(f)}>
                  {f.name}{!isFacilityBookable(f) ? ' (Maintenance — Unavailable)' : ''}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-secondary">Time Slot</label>
              <input value={slotTime} onChange={(e) => setSlotTime(e.target.value)} className="field-control h-9 w-full px-3" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-secondary">Priority Tier</label>
              <select value={slotTier} onChange={(e) => setSlotTier(e.target.value as FacilityBooking['priorityTier'])} className="field-control h-9 w-full px-2.5">
                <option value="Open Rec">Open Rec</option>
                <option value="Club">Club</option>
                <option value="Varsity Practice">Varsity Practice</option>
                <option value="Academic PE">Academic PE</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-secondary">Booked By</label>
            <input value={slotUser} onChange={(e) => setSlotUser(e.target.value)} className="field-control h-9 w-full px-3" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setBookingOpen(false)} className="btn-erp-secondary">Cancel</button>
            <button type="submit" className="btn-erp-primary">Confirm Booking</button>
          </div>
        </form>
      </Modal>

      {/* LOG INJURY & CROSS-ERP WELFARE MODAL */}
      <Modal
        open={injuryOpen}
        onClose={() => setInjuryOpen(false)}
        title="Log Sports Injury & Cross-ERP Welfare Sync"
        subtitle="Automatically alerts Hostel Warden & Mess Manager when enabled"
      >
        <form onSubmit={handleCreateInjury} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-secondary">Student Athlete</label>
            <select value={injStudentId} onChange={(e) => setInjStudentId(e.target.value)} className="field-control h-9 w-full px-2.5">
              {students.map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({s.rollNo})</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-secondary">Sport</label>
              <input value={injSport} onChange={(e) => setInjSport(e.target.value)} className="field-control h-9 w-full px-3" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-secondary">Severity</label>
              <select value={injSeverity} onChange={(e) => setInjSeverity(e.target.value as InjuryRecord['severity'])} className="field-control h-9 w-full px-2.5">
                <option value="Mild">Mild</option>
                <option value="Moderate">Moderate</option>
                <option value="Severe">Severe</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-secondary">Diagnosis / Injury Details</label>
            <input value={injType} onChange={(e) => setInjType(e.target.value)} className="field-control h-9 w-full px-3" />
          </div>
          <div className="space-y-2 rounded-xl border border-edge bg-subtle/40 p-3">
            <label className="flex items-center gap-2 text-xs text-ink-primary">
              <input type="checkbox" checked={injRoomFlag} onChange={(e) => setInjRoomFlag(e.target.checked)} />
              Notify Hostel Warden for temporary Ground-Floor Accessible Room
            </label>
            <label className="flex items-center gap-2 text-xs text-ink-primary">
              <input type="checkbox" checked={injDietFlag} onChange={(e) => setInjDietFlag(e.target.checked)} />
              Switch Mess Plan to High-Protein Recovery Diet
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setInjuryOpen(false)} className="btn-erp-secondary">Cancel</button>
            <button type="submit" className="btn-erp-primary">Log Injury & Trigger Sync</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
