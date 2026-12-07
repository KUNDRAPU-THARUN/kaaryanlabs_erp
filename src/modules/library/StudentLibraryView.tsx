import React, { useMemo, useState } from 'react';
import {
  BookCheck,
  BookOpen,
  BookPlus,
  CheckCircle2,
  ExternalLink,
  IndianRupee,
  Layers,
  QrCode,
  Search,
  Star,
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
import { getSeatAvailabilityText, isSeatBookable } from '@/utils/erpHelpers';
import { CitationModal } from '@/components/erp/CitationModal';
import { StudyPodFloorplan } from '@/components/erp/StudyPodFloorplan';

export function StudentLibraryView() {
  const {
    activeTab,
    setActiveTab,
    activeStudent,
    books,
    loans,
    reservations,
    digitalResources,
    studySeats,
    feeLedger,
    maskValue,
    renewBook,
    reserveBook,
    submitBookRequest,
    toggleSeatStatus,
    toggleSeatBreakHold,
    payFeeItem,
    pushToast,
  } = useERP();

  const [opacQuery, setOpacQuery] = useState('');
  const [citeBook, setCiteBook] = useState<(typeof books)[0] | null>(null);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [sugTitle, setSugTitle] = useState('');
  const [sugAuthor, setSugAuthor] = useState('');
  const [sugIsbn, setSugIsbn] = useState('');
  const [seatViewMode, setSeatViewMode] = useState<'floorplan' | 'list'>('floorplan');

  const myLoans = useMemo(
    () => loans.filter((l) => l.memberId === activeStudent.id && l.status !== 'Returned'),
    [loans, activeStudent.id]
  );
  const myReservations = useMemo(
    () => reservations.filter((r) => r.memberId === activeStudent.id),
    [reservations, activeStudent.id]
  );
  const myLibraryFines = useMemo(
    () =>
      feeLedger.filter(
        (f) => f.studentId === activeStudent.id && f.module === 'Library' && f.status === 'Pending'
      ),
    [feeLedger, activeStudent.id]
  );
  const totalFine = myLibraryFines.reduce((s, f) => s + f.amount, 0);

  const filteredBooks = useMemo(() => {
    const q = opacQuery.trim().toLowerCase();
    return books.filter(
      (b) =>
        !q ||
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.isbn.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q)
    );
  }, [books, opacQuery]);

  const maxAllowed = activeStudent.libraryRole === 'PhD Scholar' ? 10 : 4;

  return (
    <div className="space-y-5">
      {activeTab === 'today' && (
        <>
          <HeroBanner
            title={`My Library — ${activeStudent.name} (${activeStudent.rollNo})`}
            subtitle={`${activeStudent.program} · ${activeStudent.libraryRole} Quota (${myLoans.length}/${maxAllowed} books issued)`}
            liveLabel="Digital Library Card Active"
            liveTitle={
              activeStudent.libraryBlocked
                ? 'Borrowing Paused — Pending Overdue Fine'
                : `24×7 Reading Room Open · ${studySeats.filter((s) => s.status === 'Available').length} Seats Free`
            }
            ctaLabel="Search OPAC Catalogue"
            onCtaClick={() => setActiveTab('opac')}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="My Borrowed Books"
              value={`${myLoans.length} / ${maxAllowed}`}
              subtitle={myLoans[0] ? `Next due: ${myLoans[0].dueDate}` : 'No active loans'}
              icon={BookOpen}
              tone="info"
              onClick={() => setActiveTab('opac')}
            />
            <KpiCard
              label="Holds & Reservations"
              value={myReservations.length}
              subtitle={
                myReservations.some((r) => r.status === 'Ready for Pickup')
                  ? 'Ready at Hold Shelf!'
                  : 'Place holds on checked-out books'
              }
              icon={BookCheck}
              tone="success"
              onClick={() => setActiveTab('opac')}
            />
            <KpiCard
              label="My Pending Fines"
              value={maskValue(`₹${totalFine}`)}
              subtitle={totalFine > 0 ? 'Pay online to unblock borrowing' : 'Clear — No overdue fines'}
              icon={IndianRupee}
              tone={totalFine > 0 ? 'danger' : 'success'}
              onClick={() => setActiveTab('fines')}
            />
            <KpiCard
              label="Study Pod & E-Resources"
              value={`${studySeats.filter((s) => s.status === 'Available').length} Free`}
              subtitle="NPTEL, DELNET, IEEE & Exam Papers"
              icon={Layers}
              tone="info"
              onClick={() => setActiveTab('seats')}
            />
          </div>

          {totalFine > 0 && (
            <AlertStripBanner
              tone="danger"
              badgeText="BORROWING BLOCKED"
              title={`You have ${maskValue(`₹${totalFine}`)} in unpaid library overdue fines. Settle online to unlock new book issues.`}
              ctaLabel="Pay Fine Now"
              onCtaClick={() => setActiveTab('fines')}
            />
          )}

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              <SectionCard
                title="My Currently Issued Books"
                subtitle="1-click self-renewal (if not reserved by another student)"
              >
                {myLoans.length === 0 ? (
                  <div className="rounded-xl border border-edge bg-subtle/40 p-5 text-center text-xs text-ink-secondary">
                    You have no books currently checked out. Browse the OPAC to borrow or reserve!
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {myLoans.map((l) => (
                      <div key={l.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-edge p-3.5">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-ink-primary">{l.bookTitle}</span>
                            <StatusBadge tone={l.status === 'Overdue' ? 'danger' : 'info'}>{l.status}</StatusBadge>
                            {l.loanType === 'Book Bank' && <StatusBadge tone="success">Book Bank</StatusBadge>}
                          </div>
                          <div className="mt-0.5 text-[11px] text-ink-secondary">
                            Accession: {l.accessionNo} · Due: {l.dueDate} · Renewals: {l.renewalsUsed}/{l.maxRenewals}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => renewBook(l.id)}
                          disabled={l.renewalsUsed >= l.maxRenewals}
                          className="btn-erp-primary px-3 py-1.5 text-[11px]"
                        >
                          Renew (+14d)
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </SectionCard>

              <SectionCard title="Course Syllabus Reading Lists" subtitle="Pinned by your Faculty in My Teaching">
                <div className="space-y-2">
                  {books
                    .filter((b) => b.courseTag)
                    .slice(0, 3)
                    .map((b) => (
                      <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-edge p-3 text-xs">
                        <div>
                          <div className="flex items-center gap-2">
                            <StatusBadge tone="info">{b.courseTag}</StatusBadge>
                            <span className="font-semibold text-ink-primary">{b.title}</span>
                          </div>
                          <div className="mt-0.5 text-[11px] text-ink-secondary">{b.shelfLocation}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge tone={b.availableCopies > 0 ? 'success' : 'warning'}>
                            {b.availableCopies > 0 ? `${b.availableCopies} on shelf` : 'Checked out'}
                          </StatusBadge>
                          <button
                            type="button"
                            onClick={() => setCiteBook(b)}
                            className="btn-erp-secondary px-2 py-1 text-[10px]"
                          >
                            Cite
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </SectionCard>
            </div>

            <div className="space-y-5 lg:col-span-5">
              <SectionCard title="My Digital Library QR Card" subtitle="Scan at turnstile or self-checkout kiosk">
                <div className="rounded-2xl bg-[#0F172A] p-4 text-white">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-400">
                      Kaaryan Central Library
                    </span>
                    <StatusBadge tone="info">{activeStudent.libraryRole}</StatusBadge>
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-bold">{activeStudent.name}</div>
                      <div className="font-mono text-xs text-slate-300">{activeStudent.rollNo}</div>
                      <div className="mt-1 text-[11px] text-slate-400">
                        {activeStudent.bookBankEligible ? 'Book Bank Eligible ✓' : 'Standard Member'}
                      </div>
                    </div>
                    <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-white text-slate-900">
                      <QrCode className="h-12 w-12" />
                    </div>
                  </div>
                </div>
              </SectionCard>

              <SectionCard title="Quick Student Services">
                <div className="grid grid-cols-2 gap-2.5">
                  <button type="button" onClick={() => setActiveTab('opac')} className="rounded-xl border border-edge p-3 text-left hover:border-accent-border hover:bg-accent-tint">
                    <Search className="h-4 w-4 text-accent-primary" />
                    <div className="mt-1.5 text-xs font-semibold">Search OPAC</div>
                    <div className="text-[10px] text-ink-secondary">Reserve & locate racks</div>
                  </button>
                  <button type="button" onClick={() => setActiveTab('seats')} className="rounded-xl border border-edge p-3 text-left hover:border-accent-border hover:bg-accent-tint">
                    <Layers className="h-4 w-4 text-accent-primary" />
                    <div className="mt-1.5 text-xs font-semibold">Book Study Pod</div>
                    <div className="text-[10px] text-ink-secondary">Quiet hall & pods</div>
                  </button>
                  <button type="button" onClick={() => setActiveTab('digital')} className="rounded-xl border border-edge p-3 text-left hover:border-accent-border hover:bg-accent-tint">
                    <BookOpen className="h-4 w-4 text-accent-primary" />
                    <div className="mt-1.5 text-xs font-semibold">Question Papers</div>
                    <div className="text-[10px] text-ink-secondary">NPTEL & past exams</div>
                  </button>
                  <button type="button" onClick={() => setSuggestOpen(true)} className="rounded-xl border border-edge p-3 text-left hover:border-accent-border hover:bg-accent-tint">
                    <BookPlus className="h-4 w-4 text-accent-primary" />
                    <div className="mt-1.5 text-xs font-semibold">Suggest a Book</div>
                    <div className="text-[10px] text-ink-secondary">Request purchase</div>
                  </button>
                </div>
              </SectionCard>
            </div>
          </div>
        </>
      )}

      {activeTab === 'opac' && (
        <SectionCard
          title="Library OPAC — Search Books, E-Books & Journals"
          subtitle="Check real-time shelf availability or place an instant reservation hold"
          rightSlot={
            <button type="button" onClick={() => setSuggestOpen(true)} className="btn-erp-secondary">
              <BookPlus className="h-3.5 w-3.5" /> Request New Book
            </button>
          }
        >
          <div className="relative mb-4 max-w-md">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-ink-muted" />
            <input
              value={opacQuery}
              onChange={(e) => setOpacQuery(e.target.value)}
              placeholder="Search by title, author, subject, or ISBN..."
              className="field-control h-9 w-full pl-8 pr-3"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {filteredBooks.map((b) => (
              <div key={b.id} className="flex flex-col justify-between rounded-xl border border-edge p-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-ink-primary">{b.title}</div>
                      <div className="text-[11px] text-ink-secondary">{b.author} · {b.edition}</div>
                    </div>
                    <StatusBadge tone={b.availableCopies > 0 ? 'success' : 'warning'}>
                      {b.availableCopies > 0 ? `${b.availableCopies} Available` : 'Checked Out'}
                    </StatusBadge>
                  </div>
                  <div className="mt-2 text-[11px] text-ink-secondary">
                    Shelf: <strong>{b.shelfLocation}</strong> · Call No: {b.callNumber}
                  </div>
                  <div className="mt-1 flex items-center gap-1 text-[11px] text-amber-600">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {b.rating} ({b.reviewsCount} reviews)
                  </div>
                </div>
                <div className="mt-3 flex gap-2">
                  {b.availableCopies === 0 ? (
                    <button
                      type="button"
                      onClick={() => reserveBook(b.id, activeStudent.id)}
                      className="btn-erp-primary flex-1 py-1.5 text-[11px]"
                    >
                      Place Hold / Reserve
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        pushToast({
                          title: `Shelf Location Copied`,
                          description: `Visit ${b.shelfLocation} (Call ${b.callNumber}) to self-checkout.`,
                          tone: 'info',
                        })
                      }
                      className="btn-erp-secondary flex-1 py-1.5 text-[11px]"
                    >
                      Locate on Rack
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setCiteBook(b)}
                    className="btn-erp-secondary py-1.5 px-2.5 text-[11px]"
                  >
                    Cite (APA/IEEE)
                  </button>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      {activeTab === 'seats' && (
        <SectionCard
          title="Book Study Seat + 20-Min Lunch Break-Hold & Acoustic Map"
          subtitle="Visual floorplan & list view · Reserve quiet seats or lock a 20m Break-Hold"
          rightSlot={
            <div className="inline-flex rounded-lg border border-edge bg-subtle p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setSeatViewMode('floorplan')}
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  seatViewMode === 'floorplan' ? 'bg-card text-ink-primary shadow-subtle' : 'text-ink-secondary'
                }`}
              >
                Floorplan
              </button>
              <button
                type="button"
                onClick={() => setSeatViewMode('list')}
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  seatViewMode === 'list' ? 'bg-card text-ink-primary shadow-subtle' : 'text-ink-secondary'
                }`}
              >
                List
              </button>
            </div>
          }
        >
          {seatViewMode === 'floorplan' ? (
            <StudyPodFloorplan
              seats={studySeats}
              currentActorName={activeStudent.name}
              isStudentView
              onToggleSeat={toggleSeatStatus}
              onToggleBreakHold={toggleSeatBreakHold}
            />
          ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {studySeats.map((seat) => (
              <div
                key={seat.id}
                className={`rounded-xl border p-3.5 text-left transition ${
                  seat.status === 'Available'
                    ? 'border-status-success-border bg-status-success-bg'
                    : seat.status === 'Break-Hold (20m)'
                    ? 'border-status-warning-border bg-status-warning-bg'
                    : seat.occupantName === activeStudent.name
                    ? 'border-accent-primary bg-accent-tint'
                    : 'border-edge bg-subtle opacity-80'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">{seat.label}</span>
                  <StatusBadge
                    tone={
                      seat.status === 'Available'
                        ? 'success'
                        : seat.status === 'Break-Hold (20m)'
                        ? 'warning'
                        : seat.status === 'Maintenance'
                        ? 'danger'
                        : 'info'
                    }
                  >
                    {seat.status}
                  </StatusBadge>
                </div>
                <div className="mt-1 text-[11px] text-ink-secondary">
                  {seat.zone} · {seat.noiseDb ?? 35} dB {seat.hasPowerOutlet ? '· Plug ✓' : ''}
                </div>
                <div className="mt-1.5 text-[11px] font-medium">
                  {getSeatAvailabilityText(seat)}
                </div>
                {!isSeatBookable(seat) ? (
                  <div className="mt-2.5">
                    <button
                      type="button"
                      disabled
                      title={`${seat.label} is under maintenance and cannot be reserved`}
                      className="btn-erp-secondary w-full cursor-not-allowed py-1 text-[10px] opacity-60"
                    >
                      Unavailable (Maintenance)
                    </button>
                  </div>
                ) : (
                  <div className="mt-2.5 flex gap-1.5">
                    <button
                      type="button"
                      disabled={seat.status !== 'Available' && seat.occupantName !== activeStudent.name}
                      title={
                        seat.status !== 'Available' && seat.occupantName !== activeStudent.name
                          ? `Currently held by ${seat.occupantName ?? 'another patron'}`
                          : undefined
                      }
                      onClick={() => toggleSeatStatus(seat.id, activeStudent.name)}
                      className="btn-erp-secondary flex-1 py-1 text-[10px] disabled:cursor-not-allowed"
                    >
                      {seat.status === 'Available'
                        ? 'Reserve Seat'
                        : seat.occupantName === activeStudent.name
                        ? 'Check Out'
                        : 'Occupied'}
                    </button>
                    {(seat.status === 'Occupied' || seat.status === 'Break-Hold (20m)') &&
                      seat.occupantName === activeStudent.name && (
                        <button
                          type="button"
                          onClick={() => toggleSeatBreakHold(seat.id)}
                          className="btn-erp-primary py-1 px-2 text-[10px]"
                        >
                          {seat.status === 'Break-Hold (20m)' ? 'Return' : 'Break-Hold'}
                        </button>
                      )}
                  </div>
                )}
              </div>
            ))}
          </div>
          )}
        </SectionCard>
      )}

      {activeTab === 'digital' && (
        <SectionCard title="NPTEL, DELNET, E-Journals & Past Question Papers" subtitle="Instant campus single sign-on">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {digitalResources.map((d) => (
              <div key={d.id} className="flex flex-col justify-between rounded-xl border border-edge p-3.5">
                <div>
                  <StatusBadge tone="info">{d.provider}</StatusBadge>
                  <div className="mt-2 text-xs font-semibold text-ink-primary">{d.name}</div>
                  <div className="mt-1 text-[11px] text-ink-secondary">{d.category} · {d.year}</div>
                </div>
                <button
                  type="button"
                  onClick={() => pushToast({ title: `Opened ${d.provider}`, description: d.name, tone: 'info' })}
                  className="btn-erp-secondary mt-3 w-full text-[11px]"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Access Now
                </button>
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      {activeTab === 'fines' && (
        <SectionCard title="My Library Fines & Receipts" subtitle="Instant online settlement clears Central No-Dues automatically">
          {myLibraryFines.length === 0 ? (
            <div className="rounded-xl border border-status-success-border bg-status-success-bg p-4 text-center text-xs font-medium text-status-success-text">
              Zero pending library fines for {activeStudent.name}!
            </div>
          ) : (
            <div className="space-y-2.5">
              {myLibraryFines.map((f) => (
                <div key={f.id} className="flex items-center justify-between rounded-xl border border-edge p-3.5">
                  <div>
                    <div className="text-xs font-semibold">{f.description}</div>
                    <div className="text-[11px] text-ink-secondary">{f.date}</div>
                  </div>
                  <button type="button" onClick={() => payFeeItem(f.id)} className="btn-erp-primary text-[11px]">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Pay {maskValue(`₹${f.amount}`)}
                  </button>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      )}

      <CitationModal book={citeBook} onClose={() => setCiteBook(null)} />

      <Modal open={suggestOpen} onClose={() => setSuggestOpen(false)} title="Suggest a Book for Library Purchase">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!sugTitle.trim()) return;
            submitBookRequest(sugTitle, sugAuthor, sugIsbn, activeStudent.id);
            setSuggestOpen(false);
            setSugTitle('');
            setSugAuthor('');
            setSugIsbn('');
          }}
          className="space-y-3"
        >
          <input required value={sugTitle} onChange={(e) => setSugTitle(e.target.value)} placeholder="Book title..." className="field-control h-9 w-full px-3" />
          <input value={sugAuthor} onChange={(e) => setSugAuthor(e.target.value)} placeholder="Author name..." className="field-control h-9 w-full px-3" />
          <input value={sugIsbn} onChange={(e) => setSugIsbn(e.target.value)} placeholder="ISBN (optional)..." className="field-control h-9 w-full px-3" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSuggestOpen(false)} className="btn-erp-secondary">Cancel</button>
            <button type="submit" className="btn-erp-primary">Submit Request</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
