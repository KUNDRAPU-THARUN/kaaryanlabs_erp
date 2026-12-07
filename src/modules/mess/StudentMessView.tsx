import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  IndianRupee,
  Leaf,
  QrCode,
  Ticket,
  UtensilsCrossed,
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
import { EcoPerkType } from '@/context/ERPContext';
import { MessFeedbackItem } from '@/types/erp';

export function StudentMessView() {
  const {
    activeTab,
    setActiveTab,
    activeStudent,
    messMenu,
    feeLedger,
    mealOptOuts,
    dayScholarBookings,
    studentMealOptOuts,
    maskValue,
    maskPII,
    privacyMode,
    toggleStudentMealOptOut,
    bookDayScholarMeal,
    upgradeDayScholarPass,
    issueExtraCoupon,
    topUpMessWallet,
    redeemEcoCoins,
    submitMessFeedback,
    pushToast,
  } = useERP();

  const isDayScholar = activeStudent.residenceType === 'Day Scholar';

  const skippedToday = studentMealOptOuts[activeStudent.id] ?? {
    breakfast: false,
    lunch: false,
    snacks: false,
    dinner: false,
  };
  const [ecoModalOpen, setEcoModalOpen] = useState(false);
  const [bookedTokens, setBookedTokens] = useState<{ breakfast: boolean; lunch: boolean; snacks: boolean; dinner: boolean }>({
    breakfast: false,
    lunch: activeStudent.messSubscription.includes('Lunch'),
    snacks: activeStudent.messSubscription.includes('Snacks'),
    dinner: false,
  });
  const [pollVotes, setPollVotes] = useState({ dosa: 198, pavBhaji: 164, chole: 142 });

  const [fbMeal, setFbMeal] = useState<MessFeedbackItem['meal']>('Lunch');
  const [fbCat, setFbCat] = useState<MessFeedbackItem['category']>('Taste');
  const [fbRating, setFbRating] = useState(5);
  const [fbComment, setFbComment] = useState('');

  const myRebates = useMemo(
    () => feeLedger.filter((f) => f.studentId === activeStudent.id && f.module === 'Mess' && f.status === 'Rebate Applied'),
    [feeLedger, activeStudent.id]
  );
  const totalRebate = myRebates.reduce((s, r) => s + Math.abs(r.amount), 0);

  return (
    <div className="space-y-5">
      {activeTab === 'today' && (
        <>
          <HeroBanner
            title={`My Dining & Mess — ${activeStudent.name} (${activeStudent.residenceType})`}
            subtitle={`${activeStudent.messSubscription} · Diet: ${activeStudent.messPlan} · Wallet: ${maskValue(`₹${activeStudent.messWalletBalance}`)}`}
            liveLabel={isDayScholar ? 'Day Scholar Express QR' : 'Hosteller Dining QR'}
            liveTitle={
              isDayScholar
                ? `${dayScholarBookings.lunch} Day Scholars Booked for Lunch · Express Lane Active`
                : `Lunch 12:30–2:30 PM · ${mealOptOuts.lunch} Hosteller Opt-Outs Cutting Waste`
            }
            ctaLabel={isDayScholar ? 'Manage Commuter Pass & Tokens' : 'Buy Extra / Guest Coupon'}
            onCtaClick={() => setActiveTab('wallet')}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="My Mess Wallet Balance"
              value={maskValue(`₹${activeStudent.messWalletBalance}`)}
              subtitle={isDayScholar ? 'Pay-per-meal tokens & snacks' : 'Guest thalis & add-on items'}
              icon={CreditCard}
              tone="info"
              onClick={() => setActiveTab('wallet')}
            />
            <KpiCard
              label="My Dining Plan & Type"
              value={activeStudent.residenceType}
              subtitle={`${activeStudent.messSubscription} (${activeStudent.messPlan})`}
              icon={UtensilsCrossed}
              tone="success"
              onClick={() => setActiveTab('menu')}
            />
            {isDayScholar ? (
              <KpiCard
                label="Today's Booked Meal Tokens"
                value={Object.values(bookedTokens).filter(Boolean).length}
                subtitle="Pre-booked for Express Lunch/Snacks"
                icon={Ticket}
                tone="success"
                onClick={() => setActiveTab('wallet')}
              />
            ) : (
              <KpiCard
                label="My Hostel-Leave Rebates"
                value={maskValue(`₹${totalRebate}`)}
                subtitle={`${myRebates.length} auto-rebate(s) synced`}
                icon={IndianRupee}
                tone="success"
                onClick={() => setActiveTab('rebates')}
              />
            )}
            <KpiCard
              label={isDayScholar ? 'Express Lane Queue' : 'Meals Skipped Today'}
              value={isDayScholar ? '< 2 mins' : Object.values(skippedToday).filter(Boolean).length}
              subtitle={isDayScholar ? 'Counter 3 dedicated to Day Scholars' : 'Cutting food waste before cooking!'}
              icon={Leaf}
              tone="info"
            />
          </div>

          <AlertStripBanner
            tone="info"
            badgeText={isDayScholar ? 'DAY SCHOLAR FLEXIBLE DINING' : 'SKIP MEALS & EARN ECO-COINS'}
            title={
              isDayScholar
                ? 'Stay back for evening labs or sports? Pre-book single meal tokens below or switch to a monthly Lunch+Snacks Pass!'
                : 'Skip upcoming meals before cooking starts to cut food waste and earn +10 Zero-Waste Eco-Coins per skipped meal!'
            }
            ctaLabel={isDayScholar ? 'View Monthly Passes' : 'View Menu & Eco-Rewards'}
            onCtaClick={() => setActiveTab(isDayScholar ? 'wallet' : 'menu')}
          />

          {(activeStudent.medicalNotes.toLowerCase().includes('lactose') ||
            activeStudent.medicalNotes.toLowerCase().includes('peanut')) && (
            <AlertStripBanner
              tone="warning"
              badgeText="PERSONAL ALLERGY GUARDIAN"
              title={
                privacyMode
                  ? `Medical Flag Active (${maskPII(activeStudent.medicalNotes, 'medical')}): Check allergen-free tags at Counter 2.`
                  : `Medical Flag Active (${activeStudent.medicalNotes}): ${
                      activeStudent.medicalNotes.toLowerCase().includes('peanut')
                        ? 'Confirm peanut-free preparation & check nut-oil allergen tags at Counter 2!'
                        : "Today's Lunch/Dinner includes Dairy items (Raita / Paneer). Check lactose-free tags at Counter 2!"
                    }`
              }
              ctaLabel="View Menu Allergens"
              onCtaClick={() => setActiveTab('menu')}
            />
          )}

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              {isDayScholar ? (
                <SectionCard
                  title="Day Scholar Meal Token Booking (Pre-Book for Today)"
                  subtitle="Covered free if included in your Monthly Pass, or deducted from Prepaid Wallet"
                >
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {(
                      [
                        { key: 'breakfast', label: 'Breakfast', time: '7:30–9:30 AM', price: 65, covered: false },
                        { key: 'lunch', label: 'Lunch', time: '12:30–2:30 PM', price: 85, covered: activeStudent.messSubscription.includes('Lunch') },
                        { key: 'snacks', label: 'Snacks', time: '5:00–6:00 PM', price: 35, covered: activeStudent.messSubscription.includes('Snacks') },
                        { key: 'dinner', label: 'Dinner', time: '7:30–9:30 PM', price: 85, covered: false },
                      ] as const
                    ).map((m) => (
                      <div key={m.key} className="rounded-xl border border-edge p-3">
                        <div className="text-xs font-semibold text-ink-primary">{m.label}</div>
                        <div className="text-[10px] text-ink-secondary">{m.time}</div>
                        <div className="mt-1 text-[11px] font-bold text-accent-primary">
                          {m.covered ? 'Included in Pass' : `₹${m.price} / token`}
                        </div>
                        <button
                          type="button"
                          disabled={bookedTokens[m.key]}
                          onClick={() => {
                            setBookedTokens((p) => ({ ...p, [m.key]: true }));
                            bookDayScholarMeal(activeStudent.id, m.key, m.covered ? 0 : m.price);
                          }}
                          className={`mt-2 w-full py-1.5 text-[11px] ${
                            bookedTokens[m.key] ? 'btn-erp-secondary text-status-success-text' : 'btn-erp-primary'
                          }`}
                        >
                          {bookedTokens[m.key] ? 'Token Ready ✓' : 'Book Token'}
                        </button>
                      </div>
                    ))}
                  </div>
                </SectionCard>
              ) : (
                <SectionCard title="1-Click Meal Opt-Out (Advance Skip — Hosteller)" subtitle="Updates Mess Manager kitchen demand live">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {(
                      [
                        { key: 'breakfast', label: 'Breakfast', time: '7:30–9:30 AM' },
                        { key: 'lunch', label: 'Lunch', time: '12:30–2:30 PM' },
                        { key: 'snacks', label: 'Snacks', time: '5:00–6:00 PM' },
                        { key: 'dinner', label: 'Dinner', time: '7:30–9:30 PM' },
                      ] as const
                    ).map((m) => (
                      <div key={m.key} className="rounded-xl border border-edge p-3">
                        <div className="text-xs font-semibold text-ink-primary">{m.label}</div>
                        <div className="text-[10px] text-ink-secondary">{m.time}</div>
                        <button
                          type="button"
                          onClick={() => toggleStudentMealOptOut(m.key, activeStudent.id)}
                          className={`mt-2.5 w-full py-1.5 text-[11px] ${
                            skippedToday[m.key] ? 'btn-erp-secondary text-status-success-text' : 'btn-erp-primary'
                          }`}
                        >
                          {skippedToday[m.key] ? 'Skipped ✓ (Undo)' : 'Skip Meal'}
                        </button>
                      </div>
                    ))}
                  </div>
                </SectionCard>
              )}
            </div>

            <div className="space-y-5 lg:col-span-5">
              <SectionCard title="Live Dining Crowd & Queue Wait Times" subtitle="Pick the fastest counter before walking over">
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between rounded-lg border border-edge p-2.5">
                    <span>Counter 1 (Hostel Veg)</span>
                    <StatusBadge tone="warning">~5 min wait</StatusBadge>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-edge p-2.5">
                    <span>Counter 2 (Jain & Non-Veg)</span>
                    <StatusBadge tone="success">~2 min wait</StatusBadge>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-edge p-2.5">
                    <span>Counter 3 (Day Scholar Express)</span>
                    <StatusBadge tone="success">~1 min wait</StatusBadge>
                  </div>
                </div>
              </SectionCard>

              <SectionCard
                title="Zero-Waste Eco-Coins & Rewards"
                subtitle={`Your Balance: ${activeStudent.ecoCoins} Eco-Coins`}
                rightSlot={
                  <button
                    type="button"
                    onClick={() => setEcoModalOpen(true)}
                    className="btn-erp-primary px-2.5 py-1 text-[11px]"
                  >
                    Redeem
                  </button>
                }
              >
                <div className="space-y-2 text-xs">
                  {(
                    [
                      { label: 'Guest Meal Token', cost: 50, perk: 'guest_meal' as EcoPerkType },
                      { label: '₹50 Library / Hostel Fine Waiver', cost: 80, perk: 'fine_waiver' as EcoPerkType },
                      { label: 'Priority Sports Guest Pass', cost: 60, perk: 'sports_pass' as EcoPerkType },
                    ]
                  ).map((item) => (
                    <div key={item.label} className="flex items-center justify-between gap-2 rounded-lg border border-edge p-2.5">
                      <span>
                        {item.label} ({item.cost} Coins)
                      </span>
                      <button
                        type="button"
                        disabled={activeStudent.ecoCoins < item.cost}
                        onClick={() => redeemEcoCoins(activeStudent.id, item.label, item.cost, item.perk)}
                        className="btn-erp-secondary shrink-0 px-2.5 py-1 text-[10px] disabled:cursor-not-allowed"
                      >
                        Redeem
                      </button>
                    </div>
                  ))}
                </div>
              </SectionCard>

              <SectionCard title="My Mess Entry QR Pass" subtitle={isDayScholar ? 'Scan at Counter 3 (Day Scholar Express)' : 'Scan at Main Hostel Mess Counter'}>
                <div className="flex items-center justify-between rounded-2xl bg-[#0F172A] p-4 text-white">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-blue-400">
                        {isDayScholar ? 'DAY SCHOLAR EXPRESS' : 'HOSTEL RESIDENT MESS'}
                      </span>
                    </div>
                    <div className="mt-1 text-sm font-bold">{activeStudent.name}</div>
                    <div className="text-xs text-slate-300">{activeStudent.rollNo} · {activeStudent.messPlan}</div>
                    <div className="mt-1.5">
                      <StatusBadge tone="info">{activeStudent.messSubscription}</StatusBadge>
                    </div>
                  </div>
                  <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-white text-slate-900">
                    <QrCode className="h-12 w-12" />
                  </div>
                </div>
              </SectionCard>
            </div>
          </div>
        </>
      )}

      {activeTab === 'menu' && (
        <div className="space-y-5">
          <SectionCard title="Weekly Dining Menu, Calories & Allergens">
            <div className="space-y-3">
              {messMenu.map((m) => (
                <div key={m.day} className="rounded-xl border border-edge p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold">{m.day}</span>
                      <StatusBadge tone="info">{m.caloriesAvg} kcal</StatusBadge>
                      {m.jainAvailable && <StatusBadge tone="success">Jain Option</StatusBadge>}
                    </div>
                    <span className="text-xs font-semibold text-amber-600">★ {m.vegRating}</span>
                  </div>
                  <div className="mt-2.5 grid grid-cols-1 gap-2 text-xs sm:grid-cols-4">
                    <div className="rounded-lg bg-subtle/50 p-2.5"><strong>Breakfast:</strong> {m.breakfast}</div>
                    <div className="rounded-lg bg-subtle/50 p-2.5"><strong>Lunch:</strong> {m.lunch}</div>
                    <div className="rounded-lg bg-subtle/50 p-2.5"><strong>Snacks:</strong> {m.snacks}</div>
                    <div className="rounded-lg bg-subtle/50 p-2.5"><strong>Dinner:</strong> {m.dinner}</div>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Vote for Sunday Special Menu" subtitle="Open to both Hostellers & Day Scholars">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                { key: 'dosa', label: 'Mysore Masala Dosa + Filter Coffee', votes: pollVotes.dosa },
                { key: 'pavBhaji', label: 'Mumbai Pav Bhaji + Pulao', votes: pollVotes.pavBhaji },
                { key: 'chole', label: 'Amritsari Chole Kulche + Lassi', votes: pollVotes.chole },
              ].map((opt) => (
                <div key={opt.key} className="rounded-xl border border-edge p-3.5">
                  <div className="text-xs font-semibold">{opt.label}</div>
                  <div className="mt-1 text-[11px] text-ink-secondary">{opt.votes} votes</div>
                  <button
                    type="button"
                    onClick={() => {
                      setPollVotes((p) => ({ ...p, [opt.key]: p[opt.key as keyof typeof p] + 1 }));
                      pushToast({ title: 'Vote Counted!', description: opt.label, tone: 'success' });
                    }}
                    className="btn-erp-secondary mt-2.5 w-full text-[11px]"
                  >
                    Vote Now
                  </button>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      )}

      {activeTab === 'wallet' && (
        <div className="space-y-5">
          {isDayScholar && (
            <SectionCard title="Day Scholar Monthly Meal Pass Plans" subtitle={`Current: ${activeStudent.messSubscription}`}>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {[
                  { name: 'Day Scholar Lunch Pass' as const, price: 2200, desc: 'Mon–Sat unlimited campus lunch thali' },
                  { name: 'Day Scholar Lunch+Snacks' as const, price: 2850, desc: 'Lunch + Evening Snacks & Chai/Coffee' },
                  { name: 'Pay-Per-Meal Token' as const, price: 0, desc: 'No fixed fee — pay only when you eat' },
                ].map((plan) => (
                  <div key={plan.name} className={`rounded-xl border p-4 ${activeStudent.messSubscription === plan.name ? 'border-accent-primary bg-accent-tint' : 'border-edge'}`}>
                    <div className="text-xs font-bold">{plan.name}</div>
                    <div className="mt-1 text-lg font-bold tabular-nums">{plan.price > 0 ? `₹${plan.price}/mo` : 'Pay-As-You-Go'}</div>
                    <div className="mt-1 text-[11px] text-ink-secondary">{plan.desc}</div>
                    <button
                      type="button"
                      disabled={activeStudent.messSubscription === plan.name}
                      onClick={() => upgradeDayScholarPass(activeStudent.id, plan.name, plan.price)}
                      className="btn-erp-primary mt-3 w-full py-1.5 text-[11px]"
                    >
                      {activeStudent.messSubscription === plan.name ? 'Active Plan ✓' : 'Select Plan'}
                    </button>
                  </div>
                ))}
              </div>
            </SectionCard>
          )}

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <SectionCard title="Mess Prepaid Wallet Recharge" subtitle={`Current Balance: ${maskValue(`₹${activeStudent.messWalletBalance}`)}`}>
              <div className="flex flex-wrap gap-2">
                {[250, 500, 1000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => topUpMessWallet(activeStudent.id, amt)}
                    className="btn-erp-primary"
                  >
                    + Add ₹{amt} via UPI
                  </button>
                ))}
              </div>
            </SectionCard>

            <SectionCard title="Buy Extra Add-On / Guest Meal Coupon">
              <div className="space-y-2">
                {[
                  { label: 'Guest Lunch Thali', price: 80 },
                  { label: 'Extra Paneer Butter Masala Bowl', price: 45 },
                  { label: 'Double Egg Omelet + Milk', price: 45 },
                ].map((item) => (
                  <div key={item.label} className="flex items-center justify-between rounded-xl border border-edge p-3">
                    <span className="text-xs font-semibold">{item.label} (₹{item.price})</span>
                    <button
                      type="button"
                      onClick={() => issueExtraCoupon(activeStudent.id, item.label, item.price)}
                      className="btn-erp-secondary px-3 py-1 text-[11px]"
                    >
                      Buy QR Coupon
                    </button>
                  </div>
                ))}
              </div>
            </SectionCard>
          </div>
        </div>
      )}

      {activeTab === 'feedback' && (
        <SectionCard
          title="Rate Today's Meal or Report Hygiene Issue"
          subtitle="Hygiene / Stale Food flags auto-escalate directly to Mess Manager, Chief Warden & FSSAI Audit Log"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!fbComment.trim()) return;
              submitMessFeedback({
                meal: fbMeal,
                studentName: activeStudent.name,
                studentType: activeStudent.residenceType,
                rating: fbRating,
                category: fbCat,
                comment: fbComment,
              });
              setFbComment('');
            }}
            className="grid grid-cols-1 gap-3 sm:grid-cols-5"
          >
            <select value={fbMeal} onChange={(e) => setFbMeal(e.target.value as MessFeedbackItem['meal'])} className="field-control h-9 px-2.5">
              <option value="Breakfast">Breakfast</option>
              <option value="Lunch">Lunch</option>
              <option value="Snacks">Snacks</option>
              <option value="Dinner">Dinner</option>
            </select>
            <select value={fbCat} onChange={(e) => setFbCat(e.target.value as MessFeedbackItem['category'])} className="field-control h-9 px-2.5">
              <option value="Taste">Taste</option>
              <option value="Quantity">Quantity</option>
              <option value="Hygiene">Hygiene (Auto-Escalate)</option>
              <option value="Stale Food">Stale Food (Auto-Escalate)</option>
            </select>
            <input type="number" min={1} max={5} value={fbRating} onChange={(e) => setFbRating(Number(e.target.value))} className="field-control h-9 px-2.5" />
            <input value={fbComment} onChange={(e) => setFbComment(e.target.value)} placeholder="Share feedback..." className="field-control h-9 px-3" required />
            <button type="submit" className="btn-erp-primary h-9">Submit Feedback</button>
          </form>
        </SectionCard>
      )}

      {activeTab === 'rebates' && (
        <SectionCard
          title={isDayScholar ? 'Day Scholar Dining Policy & Pass Receipts' : 'My Hostel-Leave Mess Rebates'}
          subtitle={
            isDayScholar
              ? 'Day Scholars use pre-booked tokens & monthly passes instead of Hostel Leave Rebates'
              : 'Automatically credited when your Hostel Home Leave ≥ 3 days is approved'
          }
        >
          {isDayScholar ? (
            <div className="rounded-xl border border-edge bg-subtle/40 p-4 text-xs text-ink-secondary">
              As a <strong>Day Scholar</strong> ({activeStudent.messSubscription}), you only pay for your monthly pass or pre-booked tokens—no residential mess rebate needed!
            </div>
          ) : myRebates.length === 0 ? (
            <div className="rounded-xl border border-edge bg-subtle/40 p-4 text-center text-xs text-ink-secondary">
              No mess rebates yet. Apply for a ≥3-day Home Leave in Hostel → Apply Gate Pass and get it approved!
            </div>
          ) : (
            <div className="space-y-2">
              {myRebates.map((r) => (
                <div key={r.id} className="flex items-center justify-between rounded-xl border border-status-success-border bg-status-success-bg p-3 text-xs">
                  <div><CheckCircle2 className="mr-1.5 inline h-3.5 w-3.5 text-status-success-text" />{r.description}</div>
                  <StatusBadge tone="success">{maskValue(`₹${Math.abs(r.amount)} Credited`)}</StatusBadge>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      )}

      <Modal
        open={ecoModalOpen}
        onClose={() => setEcoModalOpen(false)}
        title="Redeem Zero-Waste Eco-Coins"
        subtitle={`Available Balance: ${activeStudent.ecoCoins} Eco-Coins · Logged to Immutable Audit Trail`}
      >
        <div className="space-y-2.5 text-xs">
          {(
            [
              {
                label: 'Guest Meal Token',
                desc: '1-day express lunch or dinner token for a campus guest',
                cost: 50,
                perk: 'guest_meal' as EcoPerkType,
              },
              {
                label: '₹50 Library / Hostel Fine Waiver',
                desc: 'Deducts ₹50 from your oldest pending fine (or credits ₹50 to Mess Wallet)',
                cost: 80,
                perk: 'fine_waiver' as EcoPerkType,
              },
              {
                label: 'Priority Sports Guest Pass',
                desc: '1-hour prime-time guest entry for Badminton Court or Swimming Pool',
                cost: 60,
                perk: 'sports_pass' as EcoPerkType,
              },
            ]
          ).map((perk) => {
            const affordable = activeStudent.ecoCoins >= perk.cost;
            return (
              <div key={perk.label} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-edge p-3">
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-ink-primary">{perk.label}</div>
                  <div className="mt-0.5 text-[11px] text-ink-secondary">{perk.desc}</div>
                </div>
                <button
                  type="button"
                  disabled={!affordable}
                  onClick={() => {
                    redeemEcoCoins(activeStudent.id, perk.label, perk.cost, perk.perk);
                    setEcoModalOpen(false);
                  }}
                  className="btn-erp-primary shrink-0 px-3 py-1.5 text-[11px] disabled:cursor-not-allowed"
                >
                  {affordable ? `Redeem (${perk.cost} Coins)` : `Need ${perk.cost - activeStudent.ecoCoins} more`}
                </button>
              </div>
            );
          })}
        </div>
      </Modal>
    </div>
  );
}
