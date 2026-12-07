import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChefHat,
  ClipboardCheck,
  CreditCard,
  Flame,
  IndianRupee,
  Leaf,
  Package,
  QrCode,
  ShieldCheck,
  Star,
  TrendingDown,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useERP } from '@/context/ERPContext';
import {
  AlertStripBanner,
  HeroBanner,
  KpiCard,
  SectionCard,
  StatusBadge,
} from '@/components/erp/UIComponents';
import { MessFeedbackItem } from '@/types/erp';
import { downloadBlobFile, toCsvString } from '@/utils/exportUtils';
import { QrScanSimulatorModal } from '@/components/erp/QrScanSimulatorModal';

const TOTAL_RESIDENTS = 840;

export function MessWorkspace() {
  const {
    activeTab,
    setActiveTab,
    messMenu,
    messInventory,
    hygieneChecklist,
    messFeedback,
    wastageLogs,
    messStaff,
    mealOptOuts,
    dayScholarBookings,
    mealsServedToday,
    students,
    feeLedger,
    maskValue,
    toggleStudentMealOptOut,
    bookDayScholarMeal,
    upgradeDayScholarPass,
    issueMessStock,
    restockMessItem,
    verifyHygieneItem,
    submitMessFeedback,
    logWastage,
    issueExtraCoupon,
    pushToast,
  } = useERP();

  const [dietFilter, setDietFilter] = useState<'All' | 'Veg' | 'Jain' | 'Recovery'>('All');
  const [studentTypeFilter, setStudentTypeFilter] = useState<'All' | 'Hosteller' | 'Day Scholar'>('All');
  const [dsStudentId, setDsStudentId] = useState('STU-107');
  const [dsMeal, setDsMeal] = useState<'breakfast' | 'lunch' | 'snacks' | 'dinner'>('lunch');
  const [pollVotes, setPollVotes] = useState({ chole: 142, dosa: 198, pavBhaji: 164 });
  const [couponStudentId, setCouponStudentId] = useState(students[0]?.id ?? 'STU-101');
  const [couponItem, setCouponItem] = useState('Guest Lunch Thali (₹80)');
  const [couponPrice, setCouponPrice] = useState(80);

  const [fbMeal, setFbMeal] = useState<MessFeedbackItem['meal']>('Lunch');
  const [fbCategory, setFbCategory] = useState<MessFeedbackItem['category']>('Taste');
  const [fbRating, setFbRating] = useState(4);
  const [fbComment, setFbComment] = useState('');

  const [wstMeal, setWstMeal] = useState<'Breakfast' | 'Lunch' | 'Dinner'>('Lunch');
  const [wstPrep, setWstPrep] = useState(5.2);
  const [wstPlate, setWstPlate] = useState(9.8);
  const [wstDonated, setWstDonated] = useState(4.0);
  const [scanModalOpen, setScanModalOpen] = useState(false);

  const lowStockItems = useMemo(
    () => messInventory.filter((i) => i.stockQty <= i.reorderLevel || i.daysToExpiry <= 3),
    [messInventory]
  );
  const messRebates = useMemo(
    () => feeLedger.filter((f) => f.module === 'Mess' && f.status === 'Rebate Applied'),
    [feeLedger]
  );
  const avgFeedback = useMemo(() => {
    if (messFeedback.length === 0) return '4.2';
    const avg = messFeedback.reduce((s, f) => s + f.rating, 0) / messFeedback.length;
    return avg.toFixed(1);
  }, [messFeedback]);

  const expectedHostellerLunch = TOTAL_RESIDENTS - mealOptOuts.lunch;
  const expectedLunchDiners = expectedHostellerLunch + dayScholarBookings.lunch;
  const costPerPlate = 54.2;
  const latestWastage = wastageLogs[wastageLogs.length - 1];
  const todayWasteKg = (latestWastage.prepWasteKg + latestWastage.plateWasteKg).toFixed(1);

  return (
    <div className="space-y-5">
      {activeTab === 'today' && (
        <>
          <HeroBanner
            title="Today — Mess & Dining Operations (Central Mess Hall 1)"
            subtitle={`${TOTAL_RESIDENTS} Hostellers + ${dayScholarBookings.lunch} Day Scholar Lunch Passes/Tokens · FSSAI Audit Verified`}
            liveLabel="Lunch Service Live"
            liveTitle={`${expectedLunchDiners} Forecasted Plates (${expectedHostellerLunch} Hostellers + ${dayScholarBookings.lunch} Day Scholars)`}
            ctaLabel="Open Kitchen Forecast & Menu"
            onCtaClick={() => setActiveTab('menu')}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="Meals Served Today & Attendance"
              value={`${(mealsServedToday + dayScholarBookings.lunch).toLocaleString()}`}
              subtitle={`Hostellers: ${expectedHostellerLunch} · Day Scholars: ${dayScholarBookings.lunch} · Opt-outs: ${mealOptOuts.lunch}`}
              icon={UtensilsCrossed}
              tone="info"
              onClick={() => setActiveTab('billing')}
            />
            <KpiCard
              label="Today's Wastage & Sustainability"
              value={`${todayWasteKg} kg`}
              subtitle={`Prep: ${latestWastage.prepWasteKg}kg · Plate: ${latestWastage.plateWasteKg}kg · Donated: ${latestWastage.surplusDonatedKg}kg`}
              icon={Leaf}
              tone="success"
              onClick={() => setActiveTab('feedback')}
            />
            <KpiCard
              label="Cost Per Plate & Mess Dues"
              value={`${maskValue(`₹${costPerPlate}`)} · ${maskValue('₹2.14L')}`}
              subtitle={`Target: ₹56.00 · Auto-Rebates synced: ${messRebates.length}`}
              icon={IndianRupee}
              tone="info"
              onClick={() => setActiveTab('billing')}
            />
            <KpiCard
              label="Feedback Score & Low-Stock"
              value={`${avgFeedback} ★ · ${lowStockItems.length} alerts`}
              subtitle="Expiring soon: Milk (1d), Paneer (2d), Tomatoes (3d)"
              icon={AlertTriangle}
              tone={lowStockItems.length > 0 ? 'warning' : 'success'}
              onClick={() => setActiveTab('inventory')}
            />
          </div>

          <AlertStripBanner
            tone="warning"
            badgeText="INVENTORY EXPIRY & HOSTEL LEAVE SYNC"
            title={`Whole Milk (110 L) expires in 24 hrs (FIFO Priority) · ${messRebates.length} Hostel-Leave Auto-Rebates synced`}
            ctaLabel="Inspect Stock & Rebates"
            onCtaClick={() => setActiveTab('inventory')}
          />

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              <SectionCard
                title="AI Portion Forecast (Hostellers + Day Scholars)"
                subtitle="Expected plates = (Hostellers − Opt-Outs) + Day Scholar Passes & Pre-Booked Tokens"
              >
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {(
                    [
                      { key: 'breakfast', label: 'Breakfast', opt: mealOptOuts.breakfast, ds: dayScholarBookings.breakfast },
                      { key: 'lunch', label: 'Lunch', opt: mealOptOuts.lunch, ds: dayScholarBookings.lunch },
                      { key: 'snacks', label: 'Snacks', opt: mealOptOuts.snacks, ds: dayScholarBookings.snacks },
                      { key: 'dinner', label: 'Dinner', opt: mealOptOuts.dinner, ds: dayScholarBookings.dinner },
                    ] as const
                  ).map((m) => (
                    <div key={m.key} className="rounded-xl border border-edge p-3">
                      <div className="text-[11px] font-medium text-ink-secondary">{m.label}</div>
                      <div className="mt-1 text-xl font-bold tabular-nums text-ink-primary">
                        {TOTAL_RESIDENTS - m.opt + m.ds}
                      </div>
                      <div className="text-[10px] text-status-success-text">
                        {TOTAL_RESIDENTS - m.opt} Hostellers · +{m.ds} Day Scholars
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleStudentMealOptOut(m.key)}
                        className="btn-erp-secondary mt-2 w-full py-1 text-[10px]"
                      >
                        Simulate Opt-Out
                      </button>
                    </div>
                  ))}
                </div>
              </SectionCard>

              <SectionCard
                title="Needs My Attention (Expiry & FSSAI Hygiene)"
                rightSlot={<StatusBadge tone="warning">{lowStockItems.length} stock alerts</StatusBadge>}
              >
                <div className="space-y-2">
                  {lowStockItems.map((item) => (
                    <div key={item.id} className="flex items-center justify-between rounded-lg border border-status-warning-border bg-status-warning-bg px-3 py-2 text-xs">
                      <span>
                        <strong>{item.name}</strong> — {item.stockQty} {item.unit} left · Expires in {item.daysToExpiry}d
                      </span>
                      <button type="button" onClick={() => restockMessItem(item.id, 50)} className="font-semibold text-status-warning-text hover:underline">
                        +50 GRN
                      </button>
                    </div>
                  ))}
                </div>
              </SectionCard>
            </div>

            <div className="space-y-5 lg:col-span-5">
              <SectionCard title="Quick Actions" subtitle="Daily dining & kitchen tools">
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: 'Issue Kitchen Stock', desc: 'Daily store requisition', icon: Package, tab: 'inventory' },
                    { label: 'FSSAI Checklists', desc: 'Temp, TDS & pest audit', icon: ClipboardCheck, tab: 'hygiene' },
                    { label: 'Log Meal Wastage', desc: 'Prep, plate & NGO surplus', icon: Leaf, tab: 'feedback' },
                    { label: 'Guest & Extra Coupons', desc: 'Prepaid wallet billing', icon: QrCode, tab: 'billing' },
                  ].map((qa) => {
                    const Icon = qa.icon;
                    return (
                      <button
                        key={qa.label}
                        type="button"
                        onClick={() => setActiveTab(qa.tab)}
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

              <SectionCard title="Live Dining Hall Queue & Crowd Wait Meter" subtitle="Real-time turnstile throughput per counter">
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between rounded-lg border border-edge p-2.5">
                    <span>Counter 1 (Hosteller Veg Line)</span>
                    <StatusBadge tone="warning">~5 min wait · Moderate</StatusBadge>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-edge p-2.5">
                    <span>Counter 2 (Non-Veg & Jain)</span>
                    <StatusBadge tone="success">~2 min wait · Fast</StatusBadge>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-edge p-2.5">
                    <span>Counter 3 (Day Scholar Express QR)</span>
                    <StatusBadge tone="success">~1 min wait · Clear</StatusBadge>
                  </div>
                </div>
              </SectionCard>

              <SectionCard title="Special Dietary Plans Active" subtitle="Synced with Student Profiles & Sports Rehab">
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between rounded-lg border border-edge p-2.5">
                    <span>Jain Special Counter (No Onion/Garlic)</span>
                    <StatusBadge tone="success">46 students</StatusBadge>
                  </div>
                  <div className="flex justify-between rounded-lg border border-edge p-2.5">
                    <span>Recovery High-Protein (Sports Injury Sync)</span>
                    <StatusBadge tone="info">
                      {students.filter((s) => s.messPlan === 'Recovery High-Protein').length} athlete(s)
                    </StatusBadge>
                  </div>
                </div>
              </SectionCard>
            </div>
          </div>
        </>
      )}

      {/* TAB 2: MENU & KITCHEN */}
      {activeTab === 'menu' && (
        <div className="space-y-5">
          <SectionCard
            title="Cyclic Weekly Menu, Nutrition & Allergens"
            rightSlot={
              <div className="flex gap-1.5">
                {(['All', 'Veg', 'Jain', 'Recovery'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setDietFilter(f)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                      dietFilter === f ? 'bg-accent-primary text-white' : 'border border-edge bg-subtle text-ink-secondary'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            }
          >
            <div className="space-y-3">
              {messMenu.map((m) => (
                <div key={m.day} className="rounded-xl border border-edge p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-ink-primary">{m.day}</span>
                      <StatusBadge tone="info">{m.caloriesAvg} kcal avg</StatusBadge>
                      {m.jainAvailable && <StatusBadge tone="success">Jain Counter</StatusBadge>}
                      {m.allergens.map((a) => (
                        <StatusBadge key={a} tone="warning">Allergen: {a}</StatusBadge>
                      ))}
                    </div>
                    <span className="text-xs font-semibold text-amber-600">★ {m.vegRating}</span>
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-lg bg-subtle/50 p-2.5"><strong className="block text-[11px] text-ink-secondary">Breakfast</strong>{m.breakfast}</div>
                    <div className="rounded-lg bg-subtle/50 p-2.5"><strong className="block text-[11px] text-ink-secondary">Lunch</strong>{m.lunch}</div>
                    <div className="rounded-lg bg-subtle/50 p-2.5"><strong className="block text-[11px] text-ink-secondary">Snacks</strong>{m.snacks}</div>
                    <div className="rounded-lg bg-subtle/50 p-2.5"><strong className="block text-[11px] text-ink-secondary">Dinner</strong>{m.dinner}</div>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <SectionCard title="Student-Voted Sunday Special Poll" subtitle="Live Mess Committee voting">
              <div className="space-y-2.5">
                {[
                  { key: 'dosa', label: 'Mysore Masala Dosa + Filter Coffee', votes: pollVotes.dosa },
                  { key: 'pavBhaji', label: 'Mumbai Pav Bhaji + Pulao', votes: pollVotes.pavBhaji },
                  { key: 'chole', label: 'Amritsari Chole Kulche + Lassi', votes: pollVotes.chole },
                ].map((opt) => (
                  <div key={opt.key} className="flex items-center justify-between rounded-xl border border-edge p-3">
                    <div>
                      <div className="text-xs font-semibold text-ink-primary">{opt.label}</div>
                      <div className="text-[11px] text-ink-secondary">{opt.votes} student votes</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setPollVotes((p) => ({ ...p, [opt.key]: p[opt.key as keyof typeof p] + 1 }));
                        pushToast({ title: 'Menu Vote Recorded', description: opt.label, tone: 'success' });
                      }}
                      className="btn-erp-secondary px-3 py-1 text-[11px]"
                    >
                      +1 Vote
                    </button>
                  </div>
                ))}
              </div>
            </SectionCard>

            <SectionCard title="Scaled Kitchen BOM (For Next Lunch)" subtitle={`Auto-calculated for ${expectedLunchDiners} expected diners`}>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between rounded-lg bg-subtle/50 px-3 py-2">
                  <span>Basmati Rice (85g/plate)</span>
                  <strong className="tabular-nums">{(expectedLunchDiners * 0.085).toFixed(1)} kg</strong>
                </div>
                <div className="flex justify-between rounded-lg bg-subtle/50 px-3 py-2">
                  <span>Toor Dal (45g/plate)</span>
                  <strong className="tabular-nums">{(expectedLunchDiners * 0.045).toFixed(1)} kg</strong>
                </div>
                <div className="flex justify-between rounded-lg bg-subtle/50 px-3 py-2">
                  <span>Cooking Oil (14mL/plate)</span>
                  <strong className="tabular-nums">{(expectedLunchDiners * 0.014).toFixed(1)} L</strong>
                </div>
                <div className="flex justify-between rounded-lg border border-accent-border bg-accent-tint px-3 py-2 font-semibold text-accent-primary">
                  <span>Estimated Batch Cost ({expectedLunchDiners} plates)</span>
                  <span>{maskValue(`₹${Math.round(expectedLunchDiners * costPerPlate).toLocaleString()}`)}</span>
                </div>
              </div>
            </SectionCard>
          </div>
        </div>
      )}

      {/* TAB 3: ATTENDANCE, REBATES & WALLET */}
      {activeTab === 'billing' && (
        <div className="space-y-5">
          {/* Hosteller vs Day Scholar Policy & Roster Comparison */}
          <SectionCard
            title="Diners by Residence Type — Hostellers vs. Day Scholars"
            subtitle="Separate billing models, dining lanes & pre-booking rules for residents and commuters"
            rightSlot={
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setScanModalOpen(true)}
                  className="btn-erp-primary px-2.5 py-1 text-[11px]"
                >
                  <QrCode className="h-3.5 w-3.5" /> Scan QR / RFID
                </button>
                {(['All', 'Hosteller', 'Day Scholar'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setStudentTypeFilter(t)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                      studentTypeFilter === t ? 'bg-accent-primary text-white' : 'border border-edge bg-subtle text-ink-secondary'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            }
          >
            <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="rounded-xl border border-accent-border bg-accent-tint p-3.5 text-xs">
                <div className="font-bold text-ink-primary">Hostellers (840 Residential Diners)</div>
                <div className="mt-1 text-[11px] text-ink-secondary">
                  • Full 4-meal residential plan (Breakfast, Lunch, Snacks, Dinner)<br />
                  • Eligible for <strong>Hostel-Leave Auto-Rebate (₹140/day for ≥3d)</strong> & Meal Opt-Out
                </div>
              </div>
              <div className="rounded-xl border border-status-success-border bg-status-success-bg p-3.5 text-xs">
                <div className="font-bold text-ink-primary">Day Scholars (310 Commuters · Express QR Lane)</div>
                <div className="mt-1 text-[11px] text-ink-secondary">
                  • Flexible <strong>Lunch Pass (₹2,200/mo)</strong>, <strong>Lunch+Snacks (₹2,850/mo)</strong>, or <strong>Pay-Per-Meal Token (₹85)</strong><br />
                  • Pre-book tokens before 10:00 AM for kitchen portion accuracy
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-edge bg-subtle/60 text-[11px] font-semibold uppercase text-ink-secondary">
                    <th className="px-3 py-2">Student</th>
                    <th className="px-3 py-2">Type</th>
                    <th className="px-3 py-2">Mess Subscription</th>
                    <th className="px-3 py-2">Dietary Track</th>
                    <th className="px-3 py-2 text-right">Wallet / Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-edge">
                  {students
                    .filter((s) => studentTypeFilter === 'All' || s.residenceType === studentTypeFilter)
                    .map((s) => (
                      <tr key={s.id}>
                        <td className="px-3 py-2 font-medium">{s.name} ({s.rollNo})</td>
                        <td className="px-3 py-2">
                          <StatusBadge tone={s.residenceType === 'Hosteller' ? 'info' : 'success'}>
                            {s.residenceType}
                          </StatusBadge>
                        </td>
                        <td className="px-3 py-2">{s.messSubscription}</td>
                        <td className="px-3 py-2">{s.messPlan}</td>
                        <td className="px-3 py-2 text-right">
                          <span className="mr-2 font-semibold tabular-nums">{maskValue(`₹${s.messWalletBalance}`)}</span>
                          {s.residenceType === 'Day Scholar' && (
                            <button
                              type="button"
                              onClick={() => upgradeDayScholarPass(s.id, 'Day Scholar Lunch+Snacks', 2850)}
                              className="btn-erp-secondary px-2 py-1 text-[10px]"
                            >
                              Renew Pass
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </SectionCard>

          <SectionCard title="Day Scholar Meal Token Counter (Walk-In & Express Lane)" subtitle="Issue single-meal QR tokens to commuter students and update lunch/dinner kitchen count">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
              <select value={dsStudentId} onChange={(e) => setDsStudentId(e.target.value)} className="field-control h-9 px-2.5">
                {students.filter((s) => s.residenceType === 'Day Scholar').map((s) => (
                  <option key={s.id} value={s.id}>{s.name} ({s.messSubscription})</option>
                ))}
              </select>
              <select value={dsMeal} onChange={(e) => setDsMeal(e.target.value as 'breakfast' | 'lunch' | 'snacks' | 'dinner')} className="field-control h-9 px-2.5">
                <option value="breakfast">Breakfast Token (₹65)</option>
                <option value="lunch">Lunch Token (₹85)</option>
                <option value="snacks">Evening Snacks Token (₹35)</option>
                <option value="dinner">Late-Lab Dinner Token (₹85)</option>
              </select>
              <div className="flex items-center rounded-lg border border-edge bg-subtle/40 px-3 text-xs">
                Express Lane QR: Active
              </div>
              <button
                type="button"
                onClick={() =>
                  bookDayScholarMeal(dsStudentId, dsMeal, dsMeal === 'lunch' || dsMeal === 'dinner' ? 85 : dsMeal === 'breakfast' ? 65 : 35)
                }
                className="btn-erp-primary h-9"
              >
                Issue Day Scholar Token
              </button>
            </div>
          </SectionCard>

          <SectionCard title="Extra Items & Guest Meal Coupon Counter" subtitle="Deducts instantly from student Mess Prepaid Wallet">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
              <select value={couponStudentId} onChange={(e) => setCouponStudentId(e.target.value)} className="field-control h-9 w-full px-2.5 py-1 leading-normal">
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} (Wallet: ₹{s.messWalletBalance})
                  </option>
                ))}
              </select>
              <select
                value={couponItem}
                onChange={(e) => {
                  setCouponItem(e.target.value);
                  setCouponPrice(e.target.value.includes('80') ? 80 : 45);
                }}
                className="field-control h-9 w-full px-2.5 py-1 leading-normal"
              >
                <option value="Guest Lunch Thali (₹80)">Guest Lunch Thali (₹80)</option>
                <option value="Extra Kadai Paneer Bowl (₹45)">Extra Kadai Paneer Bowl (₹45)</option>
                <option value="Double Egg Omelet + Milk (₹45)">Double Egg Omelet + Milk (₹45)</option>
              </select>
              <div className="flex items-center rounded-lg border border-edge bg-subtle/40 px-3 text-xs">
                Charge: <strong className="ml-1.5">{maskValue(`₹${couponPrice}`)}</strong>
              </div>
              <button
                type="button"
                onClick={() => issueExtraCoupon(couponStudentId, couponItem, couponPrice)}
                className="btn-erp-primary h-9"
              >
                <QrCode className="h-4 w-4" /> Issue Digital Coupon
              </button>
            </div>
          </SectionCard>

          <SectionCard title="Automated Hostel-Leave Mess Rebates" subtitle="Synced automatically when Hostel Warden approves ≥3-day leave">
            {messRebates.length === 0 ? (
              <div className="rounded-xl border border-edge bg-subtle/40 p-4 text-center text-xs text-ink-secondary">
                No rebates applied yet. Approve Aarav Sharma's 5-day Home Leave in Hostel Warden to watch a live ₹700 Mess Rebate appear here!
              </div>
            ) : (
              <div className="space-y-2">
                {messRebates.map((r) => (
                  <div key={r.id} className="flex items-center justify-between rounded-xl border border-status-success-border bg-status-success-bg p-3 text-xs">
                    <div>
                      <strong>{r.studentName}</strong> — {r.description}
                    </div>
                    <StatusBadge tone="success">{maskValue(`₹${Math.abs(r.amount)} Credited`)}</StatusBadge>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </div>
      )}

      {/* TAB 4: INVENTORY & PROCUREMENT */}
      {activeTab === 'inventory' && (
        <SectionCard title="Mess Store Ledger, Expiry Control & Kitchen Issues" subtitle="FIFO batch tracking, GRN restock & daily kitchen issue">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-edge bg-subtle/60 text-[11px] font-semibold uppercase text-ink-secondary">
                  <th className="px-3 py-2.5">Item & Vendor</th>
                  <th className="px-3 py-2.5">Stock Level</th>
                  <th className="px-3 py-2.5">Expiry / FIFO</th>
                  <th className="px-3 py-2.5">Rate</th>
                  <th className="px-3 py-2.5 text-right">Kitchen Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-edge">
                {messInventory.map((item) => (
                  <tr key={item.id}>
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-ink-primary">{item.name}</div>
                      <div className="text-[11px] text-ink-secondary">{item.category} · {item.vendor}</div>
                    </td>
                    <td className="px-3 py-2.5 tabular-nums">
                      <StatusBadge tone={item.stockQty <= item.reorderLevel ? 'danger' : 'success'}>
                        {item.stockQty} {item.unit} (Min {item.reorderLevel})
                      </StatusBadge>
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge tone={item.daysToExpiry <= 3 ? 'warning' : 'neutral'}>
                        {item.daysToExpiry}d left ({item.expiryDate})
                      </StatusBadge>
                    </td>
                    <td className="px-3 py-2.5 tabular-nums">{maskValue(`₹${item.unitPrice}`)}/{item.unit}</td>
                    <td className="px-3 py-2.5 text-right">
                      <div className="inline-flex gap-1.5">
                        <button type="button" onClick={() => issueMessStock(item.id, 5)} className="btn-erp-secondary px-2 py-1 text-[11px]">
                          -5 Issue
                        </button>
                        <button type="button" onClick={() => restockMessItem(item.id, 25)} className="btn-erp-primary px-2 py-1 text-[11px]">
                          +25 GRN
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}

      {/* TAB 5: HYGIENE & FSSAI */}
      {activeTab === 'hygiene' && (
        <SectionCard title="FSSAI Compliance, Water Quality & Daily Sanitation Checklists" subtitle="Immutable timestamped records for food safety audits">
          <div className="space-y-2.5">
            {hygieneChecklist.map((h) => (
              <div key={h.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-edge p-3.5">
                <div>
                  <div className="flex items-center gap-2">
                    <StatusBadge tone="info">{h.fssaiTag}</StatusBadge>
                    <span className="text-xs font-semibold text-ink-primary">{h.area} — {h.task}</span>
                  </div>
                  <div className="mt-1 text-[11px] text-ink-secondary">
                    Checked by: {h.checkedBy} · {h.timestamp}
                  </div>
                </div>
                {h.status === 'Verified' ? (
                  <StatusBadge tone="success" dot>Verified</StatusBadge>
                ) : (
                  <button type="button" onClick={() => verifyHygieneItem(h.id)} className="btn-erp-primary px-3 py-1.5 text-[11px]">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Verify & Sign Off
                  </button>
                )}
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      {/* TAB 6: FEEDBACK & WASTAGE */}
      {activeTab === 'feedback' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <SectionCard title="7-Day Food Wastage & Campus Sustainability Impact" subtitle="412 kg CO₂e saved this month via student Opt-Outs & NGO surplus rescue">
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={wastageLogs}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--chart-tick)' }} />
                    <YAxis tick={{ fontSize: 11, fill: 'var(--chart-tick)' }} />
                    <Tooltip />
                    <Bar dataKey="plateWasteKg" name="Plate Waste (kg)" fill="#2563eb" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="prepWasteKg" name="Prep Waste (kg)" fill="#0284c7" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </SectionCard>

            <SectionCard title="Log Post-Meal Wastage" subtitle="Updates live sustainability metrics">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  logWastage({
                    meal: wstMeal,
                    prepWasteKg: wstPrep,
                    plateWasteKg: wstPlate,
                    surplusDonatedKg: wstDonated,
                    dinersCount: expectedLunchDiners,
                  });
                }}
                className="space-y-3"
              >
                <select value={wstMeal} onChange={(e) => setWstMeal(e.target.value as 'Breakfast' | 'Lunch' | 'Dinner')} className="field-control h-9 w-full px-2.5">
                  <option value="Breakfast">Breakfast</option>
                  <option value="Lunch">Lunch</option>
                  <option value="Dinner">Dinner</option>
                </select>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="mb-1 block text-[11px] text-ink-secondary">Prep Waste (kg)</label>
                    <input type="number" step="0.1" value={wstPrep} onChange={(e) => setWstPrep(Number(e.target.value))} className="field-control h-9 w-full px-2.5" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-ink-secondary">Plate Waste (kg)</label>
                    <input type="number" step="0.1" value={wstPlate} onChange={(e) => setWstPlate(Number(e.target.value))} className="field-control h-9 w-full px-2.5" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-ink-secondary">NGO Donated (kg)</label>
                    <input type="number" step="0.1" value={wstDonated} onChange={(e) => setWstDonated(Number(e.target.value))} className="field-control h-9 w-full px-2.5" />
                  </div>
                </div>
                <button type="submit" className="btn-erp-primary w-full">Save Wastage Log</button>
              </form>
            </SectionCard>
          </div>

          <SectionCard title="Per-Meal Ratings & Auto-Escalating Food Safety Box" subtitle="Selecting 'Stale Food' or 'Hygiene' automatically alerts Mess Manager & Chief Warden">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!fbComment.trim()) return;
                submitMessFeedback({
                  meal: fbMeal,
                  studentName: 'Aarav Sharma',
                  rating: fbRating,
                  category: fbCategory,
                  comment: fbComment,
                });
                setFbComment('');
              }}
              className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-5"
            >
              <select value={fbMeal} onChange={(e) => setFbMeal(e.target.value as MessFeedbackItem['meal'])} className="field-control h-9 px-2.5">
                <option value="Breakfast">Breakfast</option>
                <option value="Lunch">Lunch</option>
                <option value="Snacks">Snacks</option>
                <option value="Dinner">Dinner</option>
              </select>
              <select value={fbCategory} onChange={(e) => setFbCategory(e.target.value as MessFeedbackItem['category'])} className="field-control h-9 px-2.5">
                <option value="Taste">Taste</option>
                <option value="Quantity">Quantity</option>
                <option value="Hygiene">Hygiene (Auto-Escalate)</option>
                <option value="Stale Food">Stale Food (Auto-Escalate)</option>
              </select>
              <input type="number" min={1} max={5} value={fbRating} onChange={(e) => setFbRating(Number(e.target.value))} className="field-control h-9 px-2.5" />
              <input value={fbComment} onChange={(e) => setFbComment(e.target.value)} placeholder="Feedback or complaint..." className="field-control h-9 px-2.5" />
              <button type="submit" className="btn-erp-primary h-9">Submit Rating</button>
            </form>

            <div className="space-y-2">
              {messFeedback.map((fb) => (
                <div key={fb.id} className="flex items-center justify-between rounded-xl border border-edge p-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-ink-primary">{fb.studentName} ({fb.meal})</span>
                      {fb.studentType && <StatusBadge tone={fb.studentType === 'Day Scholar' ? 'success' : 'neutral'}>{fb.studentType}</StatusBadge>}
                      <StatusBadge tone={fb.escalated ? 'danger' : 'info'}>{fb.category}</StatusBadge>
                      {fb.escalated && <StatusBadge tone="danger">FSSAI Escalated</StatusBadge>}
                    </div>
                    <div className="mt-0.5 text-[11px] text-ink-secondary">{fb.comment} · {fb.timestamp}</div>
                  </div>
                  <span className="text-xs font-bold text-amber-600">{fb.rating} ★</span>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      )}

      {/* TAB 7: STAFF & REPORTS */}
      {activeTab === 'reports' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <SectionCard
            title="Cook & Server Shift Roster & Health Cards"
            rightSlot={
              <button
                type="button"
                onClick={() => {
                  const rows: (string | number)[][] = [
                    ...messStaff.map((st) => [
                      'Staff Roster',
                      st.id,
                      st.name,
                      st.role,
                      st.shift,
                      st.presentToday ? 'On Shift' : 'Absent',
                      st.healthCardExpiry,
                    ]),
                    ['Settlement Summary', 'MTD_MEALS', 'Total Verified Meals Served (MTD)', '42810 plates', '-', '-', '-'],
                    ['Settlement Summary', 'GROSS_SPEND', 'Gross Grocery & Dairy Spend', 'INR 16,84,200', '-', '-', '-'],
                    ['Settlement Summary', 'AUTO_REBATES', 'Hostel-Leave Auto Rebates Deducted', 'INR 1,14,800', '-', '-', '-'],
                    ['Settlement Summary', 'COST_PER_PLATE', 'Average Actual Cost Per Plate', 'INR 54.20', '-', '-', '-'],
                  ];
                  const csv = toCsvString(
                    ['Section', 'Record ID', 'Name / Metric', 'Role / Value', 'Shift', 'Attendance', 'Health Card Expiry'],
                    rows
                  );
                  const stamp = new Date().toISOString().slice(0, 10);
                  downloadBlobFile(`Kaaryan_Mess_Payroll_${stamp}.csv`, csv, 'text/csv;charset=utf-8;');
                  pushToast({
                    title: 'Payroll CSV Downloaded',
                    description: `Downloaded Kaaryan_Mess_Payroll_${stamp}.csv (${messStaff.length} staff + settlement totals).`,
                    tone: 'success',
                  });
                }}
                className="btn-erp-primary text-[11px]"
              >
                Export Payroll CSV
              </button>
            }
          >
            <div className="space-y-2.5">
              {messStaff.map((st) => (
                <div key={st.id} className="flex items-center justify-between rounded-xl border border-edge p-3">
                  <div>
                    <div className="text-xs font-semibold text-ink-primary">{st.name} — {st.role}</div>
                    <div className="text-[11px] text-ink-secondary">{st.shift} · Health Card Exp: {st.healthCardExpiry}</div>
                  </div>
                  <StatusBadge tone={st.presentToday ? 'success' : 'danger'}>
                    {st.presentToday ? 'On Shift' : 'Absent'}
                  </StatusBadge>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Monthly Mess Accounts & Contractor Settlement" subtitle="Transparent cost-per-student breakdown">
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between rounded-lg bg-subtle/50 p-3"><span>Total Verified Meals Served (MTD)</span><strong>42,810 plates</strong></div>
              <div className="flex justify-between rounded-lg bg-subtle/50 p-3"><span>Gross Grocery & Dairy Spend</span><strong>{maskValue('₹16,84,200')}</strong></div>
              <div className="flex justify-between rounded-lg bg-subtle/50 p-3"><span>Hostel-Leave Auto Rebates Deducted</span><strong className="text-status-success-text">{maskValue('₹1,14,800')}</strong></div>
              <div className="flex justify-between rounded-lg border border-accent-border bg-accent-tint p-3 font-semibold text-accent-primary">
                <span>Average Actual Cost Per Plate</span>
                <span>{maskValue('₹54.20 / plate')}</span>
              </div>
            </div>
          </SectionCard>
        </div>
      )}
      <QrScanSimulatorModal open={scanModalOpen} onClose={() => setScanModalOpen(false)} desk="mess" />
    </div>
  );
}
