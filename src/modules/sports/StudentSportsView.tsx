import React, { useMemo, useState } from 'react';
import {
  Award,
  CalendarClock,
  CheckCircle2,
  Dumbbell,
  HeartPulse,
  Medal,
  QrCode,
  Trophy,
} from 'lucide-react';
import { useERP } from '@/context/ERPContext';
import {
  HeroBanner,
  KpiCard,
  SectionCard,
  StatusBadge,
} from '@/components/erp/UIComponents';
import { FacilityBooking } from '@/types/erp';
import { isFacilityBookable, isIssuableEquipment } from '@/utils/erpHelpers';

export function StudentSportsView() {
  const {
    activeTab,
    setActiveTab,
    activeStudent,
    facilities,
    bookings,
    equipment,
    teams,
    tournaments,
    injuries,
    pickupMatches,
    bookFacilitySlot,
    joinPickupMatch,
    createPickupMatch,
    issueEquipment,
    maskPII,
    pushToast,
  } = useERP();

  const issuableEquipment = useMemo(() => equipment.filter(isIssuableEquipment), [equipment]);
  const [facId, setFacId] = useState(() => facilities.find(isFacilityBookable)?.id ?? 'FAC-BDM');
  const [slot, setSlot] = useState('07:00 PM – 08:00 PM');
  const [eqId, setEqId] = useState(() => issuableEquipment[0]?.id ?? 'EQ-1');
  const [joinedChallenge, setJoinedChallenge] = useState(false);
  const [matchSport, setMatchSport] = useState('Badminton Doubles');
  const [matchLevel, setMatchLevel] = useState<'Beginner' | 'Intermediate' | 'Varsity'>('Intermediate');

  const myBookings = useMemo(
    () => bookings.filter((b) => b.bookedBy.toLowerCase().includes(activeStudent.name.toLowerCase())),
    [bookings, activeStudent.name]
  );
  const myInjuries = useMemo(
    () => injuries.filter((i) => i.studentId === activeStudent.id),
    [injuries, activeStudent.id]
  );

  return (
    <div className="space-y-5">
      {activeTab === 'today' && (
        <>
          <HeroBanner
            title={`My Sports & Wellness — ${activeStudent.name}`}
            subtitle={`Teams: ${activeStudent.sportsTeams.join(', ') || 'Open Recreation'} · Medical Clearance: Valid`}
            liveLabel="Gym & Pool Pass"
            liveTitle={activeStudent.gymActive ? 'Gym Membership Active · Scan QR at Turnstile' : 'Gym Pass Inactive'}
            ctaLabel="Book Court / Slot"
            onCtaClick={() => setActiveTab('booking')}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="My Gym & Pool Pass"
              value={activeStudent.gymActive ? 'Active' : 'Inactive'}
              subtitle="Medical fitness cleared · RFID synced"
              icon={QrCode}
              tone={activeStudent.gymActive ? 'success' : 'warning'}
              onClick={() => setActiveTab('booking')}
            />
            <KpiCard
              label="My Upcoming Bookings"
              value={myBookings.length}
              subtitle="Badminton, Turf Ground & Pool lanes"
              icon={CalendarClock}
              tone="info"
              onClick={() => setActiveTab('booking')}
            />
            <KpiCard
              label="My Teams & Trials"
              value={activeStudent.sportsTeams.length}
              subtitle="Practice attendance: 92%"
              icon={Trophy}
              tone="success"
              onClick={() => setActiveTab('teams')}
            />
            <KpiCard
              label="Co-Curricular Credits"
              value={activeStudent.coCurricularCredits.toFixed(1)}
              subtitle="Verified for Academic Transcript"
              icon={Medal}
              tone="info"
              onClick={() => setActiveTab('events')}
            />
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              <SectionCard title="My Active Slot Bookings & Team Practices">
                <div className="space-y-2.5">
                  {myBookings.length === 0 ? (
                    <div className="rounded-xl border border-edge bg-subtle/40 p-4 text-center text-xs text-ink-secondary">
                      No court bookings today. Reserve a badminton court or swimming lane in 1 click!
                    </div>
                  ) : (
                    myBookings.map((b) => (
                      <div key={b.id} className="flex items-center justify-between rounded-xl border border-edge p-3">
                        <div>
                          <div className="text-xs font-semibold text-ink-primary">{b.facilityName}</div>
                          <div className="text-[11px] text-ink-secondary">{b.slotTime} · {b.priorityTier}</div>
                        </div>
                        <StatusBadge tone="success">{b.status}</StatusBadge>
                      </div>
                    ))
                  )}
                </div>
              </SectionCard>

              <SectionCard title="Live Campus Tournaments & Match Ticker">
                <div className="space-y-2.5">
                  {tournaments.map((t) => (
                    <div key={t.id} className="flex items-center justify-between rounded-xl border border-edge p-3">
                      <div>
                        <div className="text-xs font-semibold text-ink-primary">{t.title}</div>
                        <div className="text-[11px] text-ink-secondary">{t.dateRange} · {t.liveScore || t.level}</div>
                      </div>
                      <StatusBadge tone={t.status === 'Live' ? 'danger' : 'info'}>{t.status}</StatusBadge>
                    </div>
                  ))}
                </div>
              </SectionCard>
            </div>

            <div className="space-y-5 lg:col-span-5">
              <SectionCard title="Digital Sports Turnstile QR" subtitle="Valid for Gym, Pool & Equipment Desk">
                <div className="flex items-center justify-between rounded-2xl bg-[#0F172A] p-4 text-white">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-blue-400">Sports & Fitness ID</div>
                    <div className="mt-1 text-sm font-bold">{activeStudent.name}</div>
                    <div className="text-xs text-slate-300">{activeStudent.rollNo}</div>
                    <div className="mt-2"><StatusBadge tone="success">Medically Cleared</StatusBadge></div>
                  </div>
                  <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-white text-slate-900">
                    <QrCode className="h-12 w-12" />
                  </div>
                </div>
              </SectionCard>

              <SectionCard title="Campus 10K Steps & Fitness Challenge" subtitle="Weekly student leaderboard">
                <div className="flex items-center justify-between rounded-xl border border-edge p-3">
                  <div>
                    <div className="text-xs font-semibold">December 100KM Run Streak</div>
                    <div className="text-[11px] text-ink-secondary">312 students participating</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setJoinedChallenge(true);
                      pushToast({ title: 'Joined December 100KM Challenge!', tone: 'success' });
                    }}
                    className={joinedChallenge ? 'btn-erp-secondary text-[11px]' : 'btn-erp-primary text-[11px]'}
                  >
                    {joinedChallenge ? 'Joined ✓' : 'Join Challenge'}
                  </button>
                </div>
              </SectionCard>
            </div>
          </div>
        </>
      )}

      {activeTab === 'booking' && (
        <div className="space-y-5">
          <SectionCard title="Book a Sports Court / Swimming Lane" subtitle="Instant slot reservation synced with Facility Calendar">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <select aria-label="Select sports court or lane" value={facId} onChange={(e) => setFacId(e.target.value)} className="field-control h-9 px-2.5">
                {facilities.map((f) => (
                  <option key={f.id} value={f.id} disabled={!isFacilityBookable(f)}>
                    {f.name} ({!isFacilityBookable(f) ? 'Maintenance — Unavailable' : `${f.currentOccupancy}/${f.capacity} live`})
                  </option>
                ))}
              </select>
              <select value={slot} onChange={(e) => setSlot(e.target.value)} className="field-control h-9 px-2.5">
                <option value="06:00 AM – 07:00 AM">06:00 AM – 07:00 AM</option>
                <option value="05:00 PM – 06:00 PM">05:00 PM – 06:00 PM</option>
                <option value="07:00 PM – 08:00 PM">07:00 PM – 08:00 PM</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  const fac = facilities.find((f) => f.id === facId);
                  if (!fac) return;
                  bookFacilitySlot({
                    facilityId: fac.id,
                    facilityName: fac.name,
                    slotTime: slot,
                    bookedBy: `${activeStudent.name} (${activeStudent.rollNo})`,
                    priorityTier: 'Open Rec' as FacilityBooking['priorityTier'],
                    playersCount: 4,
                  });
                }}
                className="btn-erp-primary h-9"
              >
                Confirm Slot Booking
              </button>
            </div>
          </SectionCard>

          <SectionCard title="Sports Partner & Pickup Match Finder" subtitle="Find skill-matched campus partners for Badminton, Tennis, Football & Basketball">
            <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-4">
              <input
                value={matchSport}
                onChange={(e) => setMatchSport(e.target.value)}
                placeholder="Sport (e.g., Tennis Singles)..."
                className="field-control h-9 px-3"
              />
              <select
                value={matchLevel}
                onChange={(e) => setMatchLevel(e.target.value as 'Beginner' | 'Intermediate' | 'Varsity')}
                className="field-control h-9 px-2.5"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Varsity">Varsity</option>
              </select>
              <div className="flex items-center rounded-lg border border-edge bg-subtle/40 px-3 text-xs text-ink-secondary">
                Slot: Today 6:30 PM
              </div>
              <button
                type="button"
                onClick={() =>
                  createPickupMatch({
                    sport: matchSport,
                    facilityName: 'Badminton Court 1',
                    timeSlot: 'Today 6:30 PM',
                    skillLevel: matchLevel,
                    hostName: activeStudent.name,
                    spotsTotal: 4,
                  })
                }
                className="btn-erp-primary h-9"
              >
                Post "Looking for Players"
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {pickupMatches.map((m) => (
                <div key={m.id} className="flex flex-col justify-between rounded-xl border border-edge p-3.5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-ink-primary">{m.sport}</span>
                      <StatusBadge tone="info">{m.skillLevel}</StatusBadge>
                    </div>
                    <div className="mt-1 text-[11px] text-ink-secondary">
                      {m.facilityName} · {m.timeSlot}
                    </div>
                    <div className="mt-1 text-[11px] text-ink-secondary">
                      Host: {m.hostName} · <strong>{m.spotsFilled}/{m.spotsTotal} players</strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={m.joinedByMe || m.spotsFilled >= m.spotsTotal}
                    onClick={() => joinPickupMatch(m.id)}
                    className={`mt-3 w-full py-1.5 text-[11px] ${
                      m.joinedByMe ? 'btn-erp-secondary text-status-success-text' : 'btn-erp-primary'
                    }`}
                  >
                    {m.joinedByMe ? 'Joined Match ✓' : m.spotsFilled >= m.spotsTotal ? 'Full' : 'Join Match (+1)'}
                  </button>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Reserve Sports Equipment" subtitle="Pick up from Gear Counter with Student QR">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <select aria-label="Select sports equipment to reserve" value={eqId} onChange={(e) => setEqId(e.target.value)} className="field-control h-9 px-2.5">
                {issuableEquipment.filter((e) => e.availableQty > 0).map((e) => (
                  <option key={e.id} value={e.id}>{e.name} ({e.availableQty} avail)</option>
                ))}
              </select>
              <div className="flex items-center rounded-lg border border-edge bg-subtle/40 px-3 text-xs text-ink-secondary">
                Return deadline: Today 7:30 PM
              </div>
              <button
                type="button"
                onClick={() => issueEquipment(eqId, activeStudent.id, 1)}
                className="btn-erp-primary h-9"
              >
                Checkout 1× Equipment
              </button>
            </div>
          </SectionCard>
        </div>
      )}

      {activeTab === 'teams' && (
        <SectionCard title="University Teams & Open Trials" subtitle="Apply for varsity selection trials">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {teams.map((tm) => (
              <div key={tm.id} className="flex items-center justify-between rounded-xl border border-edge p-4">
                <div>
                  <div className="text-xs font-semibold text-ink-primary">{tm.name}</div>
                  <div className="mt-0.5 text-[11px] text-ink-secondary">{tm.coachName} · Practice: {tm.nextTraining}</div>
                </div>
                {tm.trialsOpen ? (
                  <button
                    type="button"
                    onClick={() =>
                      pushToast({
                        title: `Registered for ${tm.sport} Trials`,
                        description: `${tm.coachName} notified.`,
                        tone: 'success',
                      })
                    }
                    className="btn-erp-primary text-[11px]"
                  >
                    Register for Trial
                  </button>
                ) : (
                  <StatusBadge tone="neutral">{tm.winRecord}</StatusBadge>
                )}
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      {activeTab === 'fitness' && (
        <SectionCard title="My Workout Plan, Nutrition & Physio Status" subtitle="Assigned by Sports Coach & Campus Physiotherapist">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-edge p-4 text-xs">
              <div className="font-semibold text-ink-primary">Assigned Strength & Conditioning Split</div>
              <ul className="mt-2 space-y-1.5 text-ink-secondary">
                <li>• Mon / Thu: Lower Body Power + Sprint Drills (45m)</li>
                <li>• Tue / Fri: Upper Body + Core Mobility (40m)</li>
                <li>• Target Daily Protein: 110g · Mess Plan: <strong>{activeStudent.messPlan}</strong></li>
              </ul>
            </div>
            <div className="rounded-xl border border-edge p-4 text-xs">
              <div className="font-semibold text-ink-primary">My Injury & Physio Records</div>
              {myInjuries.length === 0 ? (
                <div className="mt-2 text-status-success-text">
                  <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" /> Fully fit & cleared for all varsity sports.
                </div>
              ) : (
                myInjuries.map((inj) => (
                  <div key={inj.id} className="mt-2 rounded-lg bg-status-warning-bg p-2.5">
                    <div className="font-semibold">{maskPII(inj.injuryType, 'medical')} ({inj.clearanceStatus})</div>
                    <div className="text-[11px]">Next Physio: {inj.physioNextSlot}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </SectionCard>
      )}

      {activeTab === 'events' && (
        <SectionCard title="My Certificates & Co-Curricular Credits">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-edge p-4">
            <div>
              <div className="text-sm font-bold text-ink-primary">Verified Sports Credits: {activeStudent.coCurricularCredits}</div>
              <div className="text-xs text-ink-secondary">Synced directly to your University Academic Transcript</div>
            </div>
            <button
              type="button"
              onClick={() => pushToast({ title: 'Downloaded Verifiable Sports Certificate PDF', tone: 'success' })}
              className="btn-erp-primary text-xs"
            >
              <Award className="h-3.5 w-3.5" /> Download Participation Certificate
            </button>
          </div>
        </SectionCard>
      )}
    </div>
  );
}
