import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Barcode,
  BookCheck,
  BookOpen,
  BookPlus,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  IndianRupee,
  Layers,
  Mail,
  QrCode,
  RefreshCw,
  ScanLine,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Upload,
  Users,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useERP } from '@/context/ERPContext';
import {
  AlertStripBanner,
  HeroBanner,
  KpiCard,
  Modal,
  SectionCard,
  StatusBadge,
} from '@/components/erp/UIComponents';
import { BookTitle, CirculationLoan } from '@/types/erp';
import { getSeatAvailabilityText, isSeatBookable } from '@/utils/erpHelpers';
import { downloadBlobFile, toCsvString } from '@/utils/exportUtils';
import { QrCodeSvg } from '@/components/erp/QrCodeSvg';
import { QrScanSimulatorModal } from '@/components/erp/QrScanSimulatorModal';
import { CitationModal } from '@/components/erp/CitationModal';
import { StudyPodFloorplan } from '@/components/erp/StudyPodFloorplan';

const DEPT_USAGE_DATA = [
  { dept: 'CSE', issued: 482, digital: 910 },
  { dept: 'ECE', issued: 318, digital: 620 },
  { dept: 'ME', issued: 245, digital: 410 },
  { dept: 'BT', issued: 190, digital: 540 },
  { dept: 'BBA', issued: 164, digital: 290 },
];

const FOOTFALL_HOURS = [
  { hour: '9AM', count: 145 },
  { hour: '11AM', count: 290 },
  { hour: '1PM', count: 210 },
  { hour: '3PM', count: 342 },
  { hour: '5PM', count: 278 },
  { hour: '7PM', count: 195 },
  { hour: '9PM', count: 142 },
];

const ROLE_LIMITS = [
  { role: 'UG Student', maxBooks: 4, loanDays: 14, renewals: 2, fineSlab: '₹2/day (1-7d), ₹5/day after' },
  { role: 'PG Student', maxBooks: 6, loanDays: 21, renewals: 2, fineSlab: '₹2/day (1-7d), ₹5/day after' },
  { role: 'PhD Scholar', maxBooks: 10, loanDays: 30, renewals: 3, fineSlab: '₹2/day after 3d grace' },
  { role: 'Faculty', maxBooks: 15, loanDays: 60, renewals: 4, fineSlab: 'No daily fine · Recall enabled' },
  { role: 'Book Bank (EWS)', maxBooks: 6, loanDays: 120, renewals: 0, fineSlab: 'Semester end clearance' },
];

export function LibraryWorkspace() {
  const {
    activeTab,
    setActiveTab,
    books,
    loans,
    reservations,
    acquisitions,
    digitalResources,
    studySeats,
    students,
    maskValue,
    addBook,
    issueBook,
    returnBook,
    renewBook,
    markBookLost,
    waiveFine,
    collectFine,
    advanceAcquisition,
    toggleSeatStatus,
    toggleSeatBreakHold,
    pushToast,
  } = useERP();

  // Circulation Desk state
  const [scanBookId, setScanBookId] = useState(books[0]?.id ?? '');
  const [scanStudentId, setScanStudentId] = useState(students[0]?.id ?? '');
  const [scanLoanType, setScanLoanType] = useState<CirculationLoan['loanType']>('General');
  const [loanFilter, setLoanFilter] = useState<'All' | 'Active' | 'Overdue' | 'Book Bank'>('All');

  // Catalogue state
  const [catQuery, setCatQuery] = useState('');
  const [formatFilter, setFormatFilter] = useState<'All' | BookTitle['format']>('All');
  const [addBookOpen, setAddBookOpen] = useState(false);
  const [isbnLookupInput, setIsbnLookupInput] = useState('978-0135957059');
  const [newTitle, setNewTitle] = useState('');
  const [newAuthor, setNewAuthor] = useState('');
  const [newPublisher, setNewPublisher] = useState('');
  const [newCategory, setNewCategory] = useState('Computer Science');
  const [newFormat, setNewFormat] = useState<BookTitle['format']>('Physical');
  const [barcodePreviewBook, setBarcodePreviewBook] = useState<BookTitle | null>(null);
  const [citeBook, setCiteBook] = useState<BookTitle | null>(null);
  const [scanModalOpen, setScanModalOpen] = useState(false);
  const [seatViewMode, setSeatViewMode] = useState<'floorplan' | 'list'>('floorplan');

  // Members & QR Card modal
  const [qrStudentId, setQrStudentId] = useState<string | null>(null);
  const [waiverLoan, setWaiverLoan] = useState<CirculationLoan | null>(null);
  const [waiverReason, setWaiverReason] = useState('Medical leave verified by Campus Clinic');
  const spineQrRef = useRef<SVGSVGElement>(null);

  // Stock Audit simulation
  const [auditProgress, setAuditProgress] = useState({ scanned: 54120, verified: 54082, missing: 38 });

  const totalCopies = useMemo(() => books.reduce((sum, b) => sum + b.totalCopies, 0), [books]);
  const overdueLoans = useMemo(() => loans.filter((l) => l.status === 'Overdue'), [loans]);
  const pendingFinesTotal = useMemo(() => loans.reduce((sum, l) => sum + l.fineAmount, 0), [loans]);
  const activeLoans = useMemo(() => loans.filter((l) => l.status !== 'Returned'), [loans]);
  const occupiedSeats = studySeats.filter((s) => s.status === 'Occupied').length;

  const handleExportNaacCsv = () => {
    const availableCopies = books.reduce((s, b) => s + b.availableCopies, 0);
    const totalDigitalHits = digitalResources.reduce((s, d) => s + d.monthlyHits, 0);
    const seatsFree = studySeats.filter((s) => s.status === 'Available').length;
    const totalFootfall = FOOTFALL_HOURS.reduce((s, h) => s + h.count, 0);

    const rows: (string | number)[][] = [
      ['KPI Summary', 'Total Catalogue Titles', books.length, 'Unique titles in catalogue'],
      ['KPI Summary', 'Total Copies', totalCopies, `${availableCopies} currently available`],
      ['KPI Summary', 'Active Loans', activeLoans.length, 'Checked-out general & book bank loans'],
      ['KPI Summary', 'Overdue Loans', overdueLoans.length, `Pending Fines: INR ${pendingFinesTotal}`],
      ['KPI Summary', 'Study Seats Available', `${seatsFree} / ${studySeats.length}`, 'Quiet Hall, Group Pods & Digital'],
      ['KPI Summary', 'Monthly Digital Hits', totalDigitalHits, 'NPTEL, DELNET, IEEE, Shodhganga, Exam Bank'],
      ['KPI Summary', 'Daily Turnstile Footfall', totalFootfall, 'Aggregated hourly check-ins'],
      ...DEPT_USAGE_DATA.map((d) => [
        'Department Usage',
        d.dept,
        `Physical: ${d.issued} | Digital: ${d.digital}`,
        'Academic Term 2026',
      ]),
      ...FOOTFALL_HOURS.map((h) => [
        'Hourly Footfall',
        h.hour,
        h.count,
        'Turnstile & Wi-Fi check-ins',
      ]),
    ];

    const csv = toCsvString(['Section', 'Metric / Category', 'Value', 'Notes'], rows);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadBlobFile(`Kaaryan_NAAC_Criterion_4_2_Report_${stamp}.csv`, csv, 'text/csv;charset=utf-8;');
    pushToast({
      title: 'NAAC Criterion 4.2 Report Exported',
      description: `Downloaded Kaaryan_NAAC_Criterion_4_2_Report_${stamp}.csv`,
      tone: 'success',
    });
  };

  const handleDownloadSpineSvg = () => {
    if (!barcodePreviewBook || !spineQrRef.current) return;
    const svgXml = new XMLSerializer().serializeToString(spineQrRef.current);
    downloadBlobFile(
      `${barcodePreviewBook.accessionNo}-spine-qr.svg`,
      svgXml,
      'image/svg+xml;charset=utf-8;'
    );
    pushToast({ title: 'Spine QR SVG Downloaded', description: barcodePreviewBook.accessionNo, tone: 'success' });
  };

  const handleDownloadSpinePng = () => {
    if (!barcodePreviewBook || !spineQrRef.current) return;
    const svgXml = new XMLSerializer().serializeToString(spineQrRef.current);
    const svgBlob = new Blob([svgXml], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 240;
      canvas.height = 240;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 12, 12, 216, 216);
        canvas.toBlob((pngBlob) => {
          if (pngBlob) {
            downloadBlobFile(`${barcodePreviewBook.accessionNo}-spine-qr.png`, pngBlob, 'image/png');
            pushToast({ title: 'Spine QR PNG Downloaded', description: barcodePreviewBook.accessionNo, tone: 'success' });
          }
        }, 'image/png');
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const handlePrintSpineLabel = () => {
    if (!barcodePreviewBook) return;
    const svgHtml = spineQrRef.current ? new XMLSerializer().serializeToString(spineQrRef.current) : '';
    const win = window.open('', '_blank', 'width=460,height=520');
    if (win) {
      win.document.write(
        `<!doctype html><html><head><title>Spine Label ${barcodePreviewBook.accessionNo}</title><style>body{font-family:system-ui,sans-serif;padding:24px;text-align:center}.card{border:2px dashed #94a3b8;border-radius:12px;padding:20px;max-width:340px;margin:0 auto}.meta{font-size:12px;color:#475569;margin:6px 0}h2{font-size:15px;margin:8px 0}code{font-family:monospace;font-size:12px}</style></head><body><div class="card"><div style="font-size:11px;font-weight:700;letter-spacing:1px">KAARYAN CENTRAL LIBRARY</div><h2>${barcodePreviewBook.title}</h2><div style="margin:12px auto">${svgHtml}</div><div class="meta"><strong>Call No:</strong> ${barcodePreviewBook.callNumber}</div><div class="meta"><strong>Shelf:</strong> ${barcodePreviewBook.shelfLocation}</div><div class="meta"><strong>Accession:</strong> <code>${barcodePreviewBook.accessionNo}</code> · <strong>RFID:</strong> <code>${barcodePreviewBook.rfidTag}</code></div></div><script>window.onload=function(){window.print();}</script></body></html>`
      );
      win.document.close();
    } else {
      window.print();
    }
    pushToast({ title: 'Thermal Spine Label Sent to Print', description: barcodePreviewBook.accessionNo, tone: 'success' });
  };

  const filteredBooks = useMemo(() => {
    const q = catQuery.trim().toLowerCase();
    return books
      .filter((b) => formatFilter === 'All' || b.format === formatFilter)
      .filter(
        (b) =>
          !q ||
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.isbn.toLowerCase().includes(q) ||
          b.accessionNo.toLowerCase().includes(q)
      );
  }, [books, catQuery, formatFilter]);

  const filteredLoans = useMemo(() => {
    if (loanFilter === 'All') return loans;
    if (loanFilter === 'Book Bank') return loans.filter((l) => l.loanType === 'Book Bank');
    return loans.filter((l) => l.status === loanFilter);
  }, [loans, loanFilter]);

  const handleIsbnAutoFetch = () => {
    setNewTitle('The Pragmatic Programmer (20th Anniversary Edition)');
    setNewAuthor('David Thomas, Andrew Hunt');
    setNewPublisher('Addison-Wesley Professional');
    setNewCategory('Software Engineering');
    pushToast({
      title: 'MARC21 / Z39.50 ISBN Lookup Complete',
      description: `Fetched bibliographic metadata for ISBN ${isbnLookupInput}`,
      tone: 'success',
    });
  };

  const handleCreateBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const accNum = `ACC-${Math.floor(49000 + Math.random() * 900)}`;
    addBook({
      isbn: isbnLookupInput,
      accessionNo: accNum,
      title: newTitle,
      author: newAuthor || 'University Press Author',
      publisher: newPublisher || 'Academic Press',
      edition: '1st Edition',
      category: newCategory,
      callNumber: '005.1 PRG',
      shelfLocation: 'Floor 2 · Rack B3 · Shelf 1',
      format: newFormat,
      rfidTag: `RFID-${accNum}`,
      totalCopies: 5,
      availableCopies: 5,
      price: 980,
      rating: 4.8,
      reviewsCount: 1,
    });
    setAddBookOpen(false);
    setNewTitle('');
    setNewAuthor('');
  };

  const qrStudent = students.find((s) => s.id === qrStudentId);

  return (
    <div className="space-y-5">
      {/* TODAY / COMMAND CENTER */}
      {activeTab === 'today' && (
        <>
          <HeroBanner
            title="Today — Chief Librarian (Central Knowledge Hub)"
            subtitle={`${books.length} catalogued sample series · ${totalCopies} copies active · RFID EAS Gate Online`}
            liveLabel="Reading Room Live"
            liveTitle={`${occupiedSeats}/${studySeats.length} Study Pods Active · 1,148 Footfall Today`}
            ctaLabel="Open Circulation Desk"
            onCtaClick={() => setActiveTab('circulation')}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="Total Titles & Copies"
              value={`18,420 / ${(54770 + totalCopies).toLocaleString()}`}
              subtitle={`E-Books: 4,210 · Journals: 185 · Book Bank: 3,400`}
              icon={BookOpen}
              tone="info"
              onClick={() => setActiveTab('catalogue')}
            />
            <KpiCard
              label="Issued & Active Loans"
              value={`${210 + activeLoans.length}`}
              subtitle={`Active counter: ${activeLoans.length} · Returned today: 168 · Renewed: 41`}
              icon={ScanLine}
              tone="success"
              onClick={() => setActiveTab('circulation')}
            />
            <KpiCard
              label="Overdue & Fines Pending"
              value={`${overdueLoans.length} / ${maskValue(`₹${pendingFinesTotal}`)}`}
              subtitle={`Reservations waiting: ${reservations.length} · New members: 38`}
              icon={IndianRupee}
              tone={overdueLoans.length > 0 ? 'warning' : 'success'}
              onClick={() => setActiveTab('members')}
            />
            <KpiCard
              label="Footfall Today"
              value="1,148"
              subtitle={`Live turnstile inside: 142 · Peak: 3:00 PM · Audit: 99.9%`}
              icon={Users}
              tone="info"
              onClick={() => setActiveTab('reports')}
            />
          </div>

          <AlertStripBanner
            badgeText="NAAC / IQAC COMPLIANCE & E-RESOURCE SYNC"
            title="AQAR Annual Library Utilization, Footfall Heatmap & Plagiarism Repository Reports Ready"
            ctaLabel="Open NAAC & Reports"
            onCtaClick={() => setActiveTab('reports')}
          />

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left 7 cols */}
            <div className="space-y-5 lg:col-span-7">
              <SectionCard
                title="Live Circulation & Hold Queue"
                subtitle="One-click check-in, renewal, or overdue action"
                rightSlot={
                  <button
                    type="button"
                    onClick={() => setActiveTab('circulation')}
                    className="text-xs font-medium text-accent-primary hover:underline"
                  >
                    Full desk →
                  </button>
                }
              >
                <div className="space-y-2.5">
                  {loans.slice(0, 4).map((loan) => (
                    <div
                      key={loan.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-edge bg-canvas/50 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-ink-primary">{loan.bookTitle}</span>
                          <StatusBadge
                            tone={
                              loan.status === 'Overdue'
                                ? 'danger'
                                : loan.status === 'Returned'
                                ? 'neutral'
                                : 'info'
                            }
                          >
                            {loan.status}
                          </StatusBadge>
                          {loan.loanType === 'Book Bank' && <StatusBadge tone="success">Book Bank</StatusBadge>}
                        </div>
                        <div className="mt-0.5 text-[11px] text-ink-secondary">
                          {loan.memberName} ({loan.memberRoll}) · Due: {loan.dueDate}
                          {loan.fineAmount > 0 && (
                            <span className="ml-2 font-semibold text-status-danger-text">
                              Fine: {maskValue(`₹${loan.fineAmount}`)}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {loan.status !== 'Returned' && (
                          <>
                            <button
                              type="button"
                              onClick={() => renewBook(loan.id)}
                              className="btn-erp-secondary px-2.5 py-1 text-[11px]"
                            >
                              Renew
                            </button>
                            <button
                              type="button"
                              onClick={() => returnBook(loan.id)}
                              className="btn-erp-primary px-2.5 py-1 text-[11px]"
                            >
                              Return
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </SectionCard>

              <SectionCard
                title="Needs My Attention (Ranked)"
                rightSlot={<StatusBadge tone="danger">{overdueLoans.length + 2} action items</StatusBadge>}
              >
                <div className="space-y-2">
                  {overdueLoans.map((l) => (
                    <div
                      key={l.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-status-danger-border bg-status-danger-bg px-3 py-2"
                    >
                      <div className="text-xs">
                        <span className="font-semibold text-ink-primary">{l.memberName}</span> — Overdue:{' '}
                        {l.bookTitle} ({maskValue(`₹${l.fineAmount}`)})
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('members')}
                        className="text-[11px] font-semibold text-status-danger-text hover:underline"
                      >
                        Resolve
                      </button>
                    </div>
                  ))}
                  {acquisitions
                    .filter((a) => a.status === 'Pending Approval')
                    .map((a) => (
                      <div
                        key={a.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-status-warning-border bg-status-warning-bg px-3 py-2"
                      >
                        <div className="text-xs">
                          <span className="font-semibold text-ink-primary">Purchase Request:</span> {a.title} (
                          {a.copies} copies · {maskValue(`₹${a.estimatedCost}`)})
                        </div>
                        <button
                          type="button"
                          onClick={() => advanceAcquisition(a.id)}
                          className="text-[11px] font-semibold text-status-warning-text hover:underline"
                        >
                          Approve PO
                        </button>
                      </div>
                    ))}
                </div>
              </SectionCard>
            </div>

            {/* Right 5 cols */}
            <div className="space-y-5 lg:col-span-5">
              <SectionCard title="Quick Actions" subtitle="High-frequency library desk workflows">
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: 'Barcode Issue/Return', desc: 'Scan ID & RFID/Accession', icon: QrCode, tab: 'circulation' },
                    { label: 'ISBN / MARC21 Add', desc: 'Auto-fetch & print spine QR', icon: BookPlus, tab: 'catalogue', action: () => setAddBookOpen(true) },
                    { label: 'Study Room Booking', desc: 'Quiet hall & group pods', icon: Layers, tab: 'digital' },
                    { label: 'Fine Waivers & Dues', desc: 'Approve & sync Fee Module', icon: IndianRupee, tab: 'members' },
                  ].map((qa) => {
                    const Icon = qa.icon;
                    return (
                      <button
                        key={qa.label}
                        type="button"
                        onClick={() => {
                          if (qa.action) qa.action();
                          else setActiveTab(qa.tab);
                        }}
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

              <SectionCard title="Reservations Waiting & Hold Shelf" subtitle="Auto-SMS & 48h pickup TTL">
                <div className="space-y-2.5">
                  {reservations.map((res) => (
                    <div key={res.id} className="rounded-xl border border-edge p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-ink-primary">{res.bookTitle}</span>
                        <StatusBadge tone={res.status === 'Ready for Pickup' ? 'success' : 'warning'}>
                          {res.status}
                        </StatusBadge>
                      </div>
                      <div className="mt-1 text-[11px] text-ink-secondary">
                        {res.memberName} · Requested {res.requestedAt}
                      </div>
                      {res.holdExpiresAt && (
                        <div className="mt-1 text-[10px] font-medium text-status-success-text">
                          Hold shelf expires: {res.holdExpiresAt}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </SectionCard>
            </div>
          </div>
        </>
      )}

      {/* TAB 2: CIRCULATION */}
      {activeTab === 'circulation' && (
        <div className="space-y-5">
          <SectionCard
            title="Barcode / RFID Circulation Counter"
            subtitle="Scan member ID & book accession/RFID tag for instant issue, book-bank assignment, or return"
            rightSlot={
              <button
                type="button"
                onClick={() => setScanModalOpen(true)}
                className="btn-erp-secondary text-[11px]"
              >
                <QrCode className="h-3.5 w-3.5" /> Scan QR / RFID
              </button>
            }
          >
            <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-ink-secondary">
                  Member ID / QR Scan
                </label>
                <select
                  value={scanStudentId}
                  onChange={(e) => setScanStudentId(e.target.value)}
                  className="field-control h-9 w-full px-2.5"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.rollNo} — {s.name} ({s.libraryRole})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-ink-secondary">
                  Book Accession / RFID Scan
                </label>
                <select
                  value={scanBookId}
                  onChange={(e) => setScanBookId(e.target.value)}
                  className="field-control h-9 w-full px-2.5"
                >
                  {books.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.accessionNo} — {b.title} ({b.availableCopies} avail)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-ink-secondary">
                  Loan Scheme
                </label>
                <select
                  value={scanLoanType}
                  onChange={(e) => setScanLoanType(e.target.value as CirculationLoan['loanType'])}
                  className="field-control h-9 w-full px-2.5"
                >
                  <option value="General">General Loan (14–30d)</option>
                  <option value="Book Bank">Book-Bank Scheme (Full Semester)</option>
                  <option value="Reference">Reference (Overnight Only)</option>
                </select>
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => issueBook(scanBookId, scanStudentId, scanLoanType)}
                  className="btn-erp-primary h-9 w-full"
                >
                  <ScanLine className="h-4 w-4" /> Issue Book Now
                </button>
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="Active, Overdue & Book-Bank Loans"
            rightSlot={
              <div className="flex flex-wrap gap-1.5">
                {(['All', 'Active', 'Overdue', 'Book Bank'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setLoanFilter(f)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                      loanFilter === f
                        ? 'bg-accent-primary text-white'
                        : 'border border-edge bg-subtle text-ink-secondary'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            }
          >
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-edge bg-subtle/60 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                    <th className="px-3 py-2.5">Accession & Title</th>
                    <th className="px-3 py-2.5">Member</th>
                    <th className="px-3 py-2.5">Type</th>
                    <th className="px-3 py-2.5">Due Date</th>
                    <th className="px-3 py-2.5">Status / Fine</th>
                    <th className="px-3 py-2.5 text-right">Desk Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-edge">
                  {filteredLoans.map((l) => (
                    <tr key={l.id} className="hover:bg-subtle/40">
                      <td className="px-3 py-2.5">
                        <div className="font-semibold text-ink-primary">{l.bookTitle}</div>
                        <div className="text-[11px] text-ink-secondary">{l.accessionNo}</div>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="font-medium text-ink-primary">{l.memberName}</div>
                        <div className="text-[11px] text-ink-secondary">
                          {l.memberRoll} · {l.memberRole}
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusBadge tone={l.loanType === 'Book Bank' ? 'success' : 'neutral'}>
                          {l.loanType}
                        </StatusBadge>
                      </td>
                      <td className="px-3 py-2.5 tabular-nums">{l.dueDate}</td>
                      <td className="px-3 py-2.5">
                        <StatusBadge
                          tone={
                            l.status === 'Overdue' || l.status === 'Lost'
                              ? 'danger'
                              : l.status === 'Returned'
                              ? 'neutral'
                              : 'info'
                          }
                        >
                          {l.status} {l.fineAmount > 0 ? `· ${maskValue(`₹${l.fineAmount}`)}` : ''}
                        </StatusBadge>
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <div className="inline-flex gap-1.5">
                          {l.status !== 'Returned' && l.status !== 'Lost' && (
                            <>
                              <button
                                type="button"
                                onClick={() => renewBook(l.id)}
                                className="btn-erp-secondary px-2 py-1 text-[11px]"
                              >
                                Renew
                              </button>
                              <button
                                type="button"
                                onClick={() => returnBook(l.id)}
                                className="btn-erp-primary px-2 py-1 text-[11px]"
                              >
                                Return
                              </button>
                              <button
                                type="button"
                                onClick={() => markBookLost(l.id)}
                                className="rounded-lg border border-status-danger-border bg-status-danger-bg px-2 py-1 text-[11px] font-medium text-status-danger-text"
                              >
                                Lost
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>

          <SectionCard title="Role-Based Circulation Limits & Fine Rules" subtitle="Synced with SIS & HR">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
              {ROLE_LIMITS.map((r) => (
                <div key={r.role} className="rounded-xl border border-edge bg-canvas/40 p-3">
                  <div className="text-xs font-semibold text-ink-primary">{r.role}</div>
                  <div className="mt-1.5 text-[11px] text-ink-secondary">
                    Max Books: <strong className="text-ink-primary">{r.maxBooks}</strong> · {r.loanDays} days
                  </div>
                  <div className="mt-0.5 text-[11px] text-ink-secondary">Renewals: {r.renewals}</div>
                  <div className="mt-1 text-[10px] text-accent-primary">{r.fineSlab}</div>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      )}

      {/* TAB 3: CATALOGUE */}
      {activeTab === 'catalogue' && (
        <SectionCard
          title="Library Catalogue (MARC21 / RFID / E-Books / Serials)"
          subtitle="Search by ISBN, title, author, or accession number; print barcode/QR tags or bulk import CSV"
          rightSlot={
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  pushToast({
                    title: 'CSV Bulk Import Template Validated',
                    description: 'Ready for batch accession upload (MARC21 & DDC mapped).',
                    tone: 'info',
                  })
                }
                className="btn-erp-secondary"
              >
                <Upload className="h-3.5 w-3.5" /> Bulk CSV Import
              </button>
              <button type="button" onClick={() => setAddBookOpen(true)} className="btn-erp-primary">
                <BookPlus className="h-3.5 w-3.5" /> Add via ISBN / Z39.50
              </button>
            </div>
          }
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-ink-muted" />
              <input
                value={catQuery}
                onChange={(e) => setCatQuery(e.target.value)}
                placeholder="Search title, ISBN, author, accession..."
                className="field-control h-8 w-full pl-8 pr-3"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(['All', 'Physical', 'E-Book', 'Journal', 'Book Bank'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFormatFilter(f)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                    formatFilter === f
                      ? 'bg-accent-primary text-white'
                      : 'border border-edge bg-subtle text-ink-secondary'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-edge bg-subtle/60 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                  <th className="px-3 py-2.5">Title & Author</th>
                  <th className="px-3 py-2.5">ISBN / Accession / RFID</th>
                  <th className="px-3 py-2.5">Shelf & Call No</th>
                  <th className="px-3 py-2.5">Copies</th>
                  <th className="px-3 py-2.5">Rating & Course</th>
                  <th className="px-3 py-2.5 text-right">Tags</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-edge">
                {filteredBooks.map((b) => (
                  <tr key={b.id} className="hover:bg-subtle/40">
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-ink-primary">{b.title}</div>
                      <div className="text-[11px] text-ink-secondary">
                        {b.author} · {b.publisher} ({b.edition})
                      </div>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[11px]">
                      <div>{b.isbn}</div>
                      <div className="text-ink-secondary">
                        {b.accessionNo} · {b.rfidTag}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-medium text-ink-primary">{b.callNumber}</div>
                      <div className="text-[11px] text-ink-secondary">{b.shelfLocation}</div>
                    </td>
                    <td className="px-3 py-2.5 tabular-nums">
                      <StatusBadge tone={b.availableCopies === 0 ? 'danger' : 'success'}>
                        {b.availableCopies} / {b.totalCopies} avail
                      </StatusBadge>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1 text-[11px] font-semibold text-amber-600">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {b.rating} ({b.reviewsCount})
                      </div>
                      {b.courseTag && <StatusBadge tone="info">{b.courseTag}</StatusBadge>}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setCiteBook(b)}
                          className="btn-erp-secondary px-2.5 py-1 text-[11px]"
                        >
                          Cite
                        </button>
                        <button
                          type="button"
                          onClick={() => setBarcodePreviewBook(b)}
                          className="btn-erp-secondary px-2.5 py-1 text-[11px]"
                        >
                          <Barcode className="h-3.5 w-3.5" /> Spine QR/RFID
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

      {/* TAB 4: ACQUISITIONS & STOCK AUDIT */}
      {activeTab === 'acquisition' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              { dept: 'CSE & Software Engg', spent: 420000, budget: 550000 },
              { dept: 'Electronics & Comm (ECE)', spent: 285000, budget: 400000 },
              { dept: 'Biotech & Sciences', spent: 195000, budget: 300000 },
            ].map((d) => {
              const pct = Math.round((d.spent / d.budget) * 100);
              return (
                <div key={d.dept} className="rounded-xl border border-edge bg-card p-4 shadow-card">
                  <div className="text-xs font-semibold text-ink-primary">{d.dept}</div>
                  <div className="mt-1 text-[11px] text-ink-secondary">
                    {maskValue(`₹${d.spent.toLocaleString()}`)} spent of {maskValue(`₹${d.budget.toLocaleString()}`)}
                  </div>
                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-subtle">
                    <div className="h-full rounded-full bg-accent-primary" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          <SectionCard
            title="Purchase Requests, POs & Accession Register"
            subtitle="Advance faculty/student requests through PO → GRN → Accession Catalogue"
          >
            <div className="space-y-2.5">
              {acquisitions.map((a) => (
                <div
                  key={a.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-edge p-3.5"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-ink-primary">{a.title}</span>
                      <StatusBadge
                        tone={
                          a.status === 'Catalogued'
                            ? 'success'
                            : a.status === 'Pending Approval'
                            ? 'warning'
                            : 'info'
                        }
                      >
                        {a.status}
                      </StatusBadge>
                    </div>
                    <div className="mt-1 text-[11px] text-ink-secondary">
                      {a.author} · ISBN {a.isbn} · Vendor: {a.vendor} · Requested by {a.requestedBy} ·{' '}
                      {a.copies} copies ({maskValue(`₹${a.estimatedCost}`)})
                    </div>
                  </div>
                  {a.status !== 'Catalogued' && (
                    <button
                      type="button"
                      onClick={() => advanceAcquisition(a.id)}
                      className="btn-erp-primary px-3 py-1.5 text-[11px]"
                    >
                      Advance Stage →
                    </button>
                  )}
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard
            title="Stock Verification, Weathering & Weeding Audit"
            subtitle="Handheld RFID / Barcode shelf sweep comparison against active catalogue"
            rightSlot={
              <button
                type="button"
                onClick={() => {
                  setAuditProgress((p) => ({
                    scanned: p.scanned + 18,
                    verified: p.verified + 18,
                    missing: Math.max(0, p.missing - 2),
                  }));
                  pushToast({
                    title: 'RFID Shelf Batch Verified',
                    description: '18 additional physical volumes reconciled with Rack A4.',
                    tone: 'success',
                  });
                }}
                className="btn-erp-primary"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Sync Handheld Audit Batch
              </button>
            }
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-edge bg-subtle/40 p-3.5">
                <div className="text-[11px] text-ink-secondary">Total Scanned</div>
                <div className="mt-1 text-xl font-bold tabular-nums">{auditProgress.scanned.toLocaleString()}</div>
              </div>
              <div className="rounded-xl border border-status-success-border bg-status-success-bg p-3.5">
                <div className="text-[11px] text-status-success-text">Verified On Shelf</div>
                <div className="mt-1 text-xl font-bold tabular-nums text-status-success-text">
                  {auditProgress.verified.toLocaleString()}
                </div>
              </div>
              <div className="rounded-xl border border-status-warning-border bg-status-warning-bg p-3.5">
                <div className="text-[11px] text-status-warning-text">Missing / Weeding Queue</div>
                <div className="mt-1 text-xl font-bold tabular-nums text-status-warning-text">
                  {auditProgress.missing} items
                </div>
              </div>
            </div>
          </SectionCard>
        </div>
      )}

      {/* TAB 5: DIGITAL & STUDY SEATS */}
      {activeTab === 'digital' && (
        <div className="space-y-5">
          <SectionCard
            title="Digital E-Resources, Thesis & Plagiarism Repository"
            subtitle="SSO / EZproxy access to NPTEL, DELNET, IEEE, Shodhganga & Exam Question Bank"
          >
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {digitalResources.map((d) => (
                <div key={d.id} className="flex flex-col justify-between rounded-xl border border-edge p-3.5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge tone="info">{d.provider}</StatusBadge>
                      <span className="text-[11px] font-semibold tabular-nums text-ink-secondary">
                        {d.monthlyHits.toLocaleString()} hits/mo
                      </span>
                    </div>
                    <div className="mt-2 text-xs font-semibold text-ink-primary">{d.name}</div>
                    <div className="mt-1 text-[11px] text-ink-secondary">
                      {d.category} · {d.department} ({d.year})
                    </div>
                    {d.plagiarismScore !== undefined && (
                      <div className="mt-2">
                        <StatusBadge tone="success">
                          Turnitin Plagiarism Check: {d.plagiarismScore}% (Passed)
                        </StatusBadge>
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      pushToast({
                        title: `Launched ${d.provider} SSO Session`,
                        description: d.name,
                        tone: 'info',
                      })
                    }
                    className="btn-erp-secondary mt-3 w-full text-[11px]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Open Portal ({d.accessType})
                  </button>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard
            title="Study Seat & Group Discussion Room Booking (With 20m Break-Hold & Noise Telemetry)"
            subtitle="Visual floorplan & list view · Live dB acoustic level, 20m Break-Hold timer & Maintenance locks"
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
                currentActorName="Walk-in Student"
                isStudentView={false}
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
                      : seat.status === 'Occupied'
                      ? 'border-accent-border bg-accent-tint'
                      : 'border-edge bg-subtle opacity-80'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-ink-primary">{seat.label}</span>
                    <StatusBadge
                      tone={
                        seat.status === 'Available'
                          ? 'success'
                          : seat.status === 'Break-Hold (20m)'
                          ? 'warning'
                          : seat.status === 'Occupied'
                          ? 'info'
                          : 'neutral'
                      }
                    >
                      {seat.status}
                    </StatusBadge>
                  </div>
                  <div className="mt-1 text-[11px] text-ink-secondary">
                    {seat.zone} · Cap {seat.capacity} · {seat.noiseDb ?? 35} dB {seat.hasPowerOutlet ? '· Plug ✓' : ''}
                  </div>
                  <div className="mt-1.5 text-[11px] font-medium text-ink-primary">
                    {getSeatAvailabilityText(seat)}
                  </div>
                  {!isSeatBookable(seat) ? (
                    <div className="mt-2.5">
                      <button
                        type="button"
                        disabled
                        title={`${seat.label} is under maintenance and cannot be booked`}
                        className="btn-erp-secondary w-full cursor-not-allowed py-1 text-[10px] opacity-60"
                      >
                        Unavailable (Maintenance)
                      </button>
                    </div>
                  ) : (
                    <div className="mt-2.5 flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleSeatStatus(seat.id, 'Walk-in Student')}
                        className="btn-erp-secondary flex-1 py-1 text-[10px]"
                      >
                        {seat.status === 'Available' ? 'Assign Seat' : 'Release'}
                      </button>
                      {(seat.status === 'Occupied' || seat.status === 'Break-Hold (20m)') && (
                        <button
                          type="button"
                          onClick={() => toggleSeatBreakHold(seat.id)}
                          className="btn-erp-primary py-1 px-2 text-[10px]"
                        >
                          {seat.status === 'Break-Hold (20m)' ? 'Resume' : '20m Hold'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
            )}
          </SectionCard>
        </div>
      )}

      {/* TAB 6: MEMBERS & FINES */}
      {activeTab === 'members' && (
        <div className="space-y-5">
          <SectionCard
            title="Patron Directory & Digital QR Library Cards"
            subtitle="Synced with University SIS · Includes Book-Bank eligibility & Central Fee block status"
          >
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-edge bg-subtle/60 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                    <th className="px-3 py-2.5">Student / Patron</th>
                    <th className="px-3 py-2.5">Department & Role</th>
                    <th className="px-3 py-2.5">Scheme Flags</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5 text-right">Library Card</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-edge">
                  {students.map((st) => (
                    <tr key={st.id} className="hover:bg-subtle/40">
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-subtle text-[11px] font-semibold text-ink-primary">
                            {st.initials}
                          </span>
                          <div>
                            <div className="font-semibold text-ink-primary">{st.name}</div>
                            <div className="text-[11px] text-ink-secondary">{st.rollNo}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <div>{st.department}</div>
                        <div className="text-[11px] text-ink-secondary">{st.libraryRole}</div>
                      </td>
                      <td className="px-3 py-2.5">
                        {st.bookBankEligible ? (
                          <StatusBadge tone="success">Book-Bank Eligible</StatusBadge>
                        ) : (
                          <StatusBadge tone="neutral">Standard Quota</StatusBadge>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusBadge tone={st.libraryBlocked ? 'danger' : 'success'} dot>
                          {st.libraryBlocked ? 'Blocked (Overdue Fine)' : 'Active'}
                        </StatusBadge>
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => setQrStudentId(st.id)}
                          className="btn-erp-secondary px-2.5 py-1 text-[11px]"
                        >
                          <QrCode className="h-3.5 w-3.5" /> View QR Card
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>

          <SectionCard
            title="Fine Collection & Waiver Approval Desk"
            subtitle="Auto-calculated excluding university holidays; syncs instantly to Central Fee Module"
          >
            <div className="space-y-2.5">
              {loans
                .filter((l) => l.fineAmount > 0)
                .map((l) => (
                  <div
                    key={l.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-edge p-3.5"
                  >
                    <div>
                      <div className="text-xs font-semibold text-ink-primary">
                        {l.memberName} ({l.memberRoll}) — {l.bookTitle}
                      </div>
                      <div className="mt-0.5 text-[11px] text-ink-secondary">
                        Due: {l.dueDate} · Accrued Fine:{' '}
                        <strong className="text-status-danger-text">{maskValue(`₹${l.fineAmount}`)}</strong>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setWaiverLoan(l)}
                        className="btn-erp-secondary px-3 py-1.5 text-[11px]"
                      >
                        Approve Waiver
                      </button>
                      <button
                        type="button"
                        onClick={() => collectFine(l.id)}
                        className="btn-erp-primary px-3 py-1.5 text-[11px]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Collect & Issue Receipt
                      </button>
                    </div>
                  </div>
                ))}
              {loans.every((l) => l.fineAmount === 0) && (
                <div className="rounded-xl border border-status-success-border bg-status-success-bg p-4 text-center text-xs font-medium text-status-success-text">
                  All overdue library fines are settled or waived. No pending dues!
                </div>
              )}
            </div>
          </SectionCard>
        </div>
      )}

      {/* TAB 7: REPORTS & NAAC */}
      {activeTab === 'reports' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <SectionCard
              title="Department-Wise Usage (Physical vs. Digital)"
              subtitle="Academic Term 2026"
              rightSlot={
                <div className="flex items-center gap-3 text-[11px] text-ink-secondary">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#2563eb]" />
                    Physical
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#0284c7]" />
                    Digital
                  </span>
                </div>
              }
            >
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={DEPT_USAGE_DATA}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                    <XAxis dataKey="dept" tick={{ fontSize: 11, fill: 'var(--chart-tick)' }} />
                    <YAxis tick={{ fontSize: 11, fill: 'var(--chart-tick)' }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="issued" name="Physical Loans" fill="#2563eb" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="digital" name="Digital (E-Resources)" fill="#0284c7" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </SectionCard>

            <SectionCard title="Hourly Library Footfall Heatmap" subtitle="Turnstile & Wi-Fi check-in distribution">
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={FOOTFALL_HOURS}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                    <XAxis dataKey="hour" tick={{ fontSize: 11, fill: 'var(--chart-tick)' }} />
                    <YAxis tick={{ fontSize: 11, fill: 'var(--chart-tick)' }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Visitors" fill="#2563eb" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </SectionCard>
          </div>

          <SectionCard
            title="Accreditation Exports (NAAC / NIRF) & Automated Alerts"
            rightSlot={
              <button
                type="button"
                onClick={handleExportNaacCsv}
                className="btn-erp-primary"
              >
                <Download className="h-3.5 w-3.5" /> Export NAAC Compliance Pack
              </button>
            }
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                { title: 'Due-Date Reminders (T-2d & T-0)', channel: 'Email + In-App + SMS', status: 'Active · 42 sent today' },
                { title: 'Reservation Ready Alerts', channel: 'Push + SMS (48h TTL)', status: 'Active · 6 sent today' },
                { title: 'Overdue Escalation (T+15d)', channel: 'Parent + HOD Notice', status: 'Active · 2 escalated' },
              ].map((rule) => (
                <div key={rule.title} className="rounded-xl border border-edge p-3.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-ink-primary">
                    <Mail className="h-3.5 w-3.5 text-accent-primary" /> {rule.title}
                  </div>
                  <div className="mt-1 text-[11px] text-ink-secondary">{rule.channel}</div>
                  <div className="mt-2">
                    <StatusBadge tone="success">{rule.status}</StatusBadge>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      )}

      <QrScanSimulatorModal
        open={scanModalOpen}
        onClose={() => setScanModalOpen(false)}
        desk="library"
        onLibraryMatch={(stId, bkId) => {
          setScanStudentId(stId);
          if (bkId) setScanBookId(bkId);
        }}
      />
      <CitationModal book={citeBook} onClose={() => setCiteBook(null)} />

      {/* ADD BOOK / ISBN MODAL */}
      <Modal
        open={addBookOpen}
        onClose={() => setAddBookOpen(false)}
        title="Add Title to Catalogue (ISBN / MARC21 / Z39.50)"
        subtitle="Auto-populate metadata via ISBN lookup and assign RFID & shelf coordinates"
      >
        <form onSubmit={handleCreateBook} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-secondary">ISBN-10 / ISBN-13</label>
            <div className="flex gap-2">
              <input
                value={isbnLookupInput}
                onChange={(e) => setIsbnLookupInput(e.target.value)}
                className="field-control h-9 flex-1 px-3"
              />
              <button type="button" onClick={handleIsbnAutoFetch} className="btn-erp-secondary shrink-0">
                <Sparkles className="h-3.5 w-3.5 text-accent-primary" /> Lookup ISBN
              </button>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-secondary">Book Title</label>
            <input
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Click Lookup ISBN or enter title..."
              className="field-control h-9 w-full px-3"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-secondary">Author(s)</label>
              <input
                value={newAuthor}
                onChange={(e) => setNewAuthor(e.target.value)}
                className="field-control h-9 w-full px-3"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-secondary">Format</label>
              <select
                value={newFormat}
                onChange={(e) => setNewFormat(e.target.value as BookTitle['format'])}
                className="field-control h-9 w-full px-2.5"
              >
                <option value="Physical">Physical</option>
                <option value="Book Bank">Book Bank</option>
                <option value="E-Book">E-Book</option>
                <option value="Journal">Journal</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddBookOpen(false)} className="btn-erp-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-erp-primary">
              Save & Generate RFID Tag
            </button>
          </div>
        </form>
      </Modal>

      {/* SPINE QR/BARCODE PREVIEW MODAL */}
      <Modal
        open={!!barcodePreviewBook}
        onClose={() => setBarcodePreviewBook(null)}
        title="Printable Spine Barcode, QR & RFID Label"
      >
        {barcodePreviewBook && (
          <div className="space-y-4">
            <div className="rounded-xl border border-dashed border-edge-strong bg-subtle/40 p-5 text-center">
              <div className="text-xs font-bold uppercase tracking-wider text-ink-secondary">
                Kaaryan Central Library
              </div>
              <div className="mt-1 text-sm font-bold text-ink-primary">{barcodePreviewBook.title}</div>
              <div className="mt-3 inline-flex flex-col items-center gap-2 rounded-lg border border-edge bg-white px-5 py-3 text-slate-900">
                <QrCodeSvg
                  ref={spineQrRef}
                  value={`${barcodePreviewBook.accessionNo}|${barcodePreviewBook.rfidTag}|${barcodePreviewBook.callNumber}`}
                  size={104}
                />
                <div className="font-mono text-xs font-semibold">{barcodePreviewBook.accessionNo}</div>
              </div>
              <div className="mt-3 space-y-0.5 text-[11px] text-ink-secondary">
                <div>
                  Call No: <strong className="text-ink-primary">{barcodePreviewBook.callNumber}</strong> · RFID:{' '}
                  <code>{barcodePreviewBook.rfidTag}</code>
                </div>
                <div>Shelf / Rack: {barcodePreviewBook.shelfLocation}</div>
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" onClick={handleDownloadSpineSvg} className="btn-erp-secondary text-[11px]">
                <Download className="h-3.5 w-3.5" /> Download SVG
              </button>
              <button type="button" onClick={handleDownloadSpinePng} className="btn-erp-secondary text-[11px]">
                <Download className="h-3.5 w-3.5" /> Download PNG
              </button>
              <button type="button" onClick={handlePrintSpineLabel} className="btn-erp-primary text-[11px]">
                Print Label
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* DIGITAL LIBRARY QR CARD MODAL */}
      <Modal
        open={!!qrStudent}
        onClose={() => setQrStudentId(null)}
        title="Digital Library Membership Card"
      >
        {qrStudent && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-[#0F172A] p-5 text-white shadow-elevated">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-400">
                  Kaaryan University Library
                </span>
                <StatusBadge tone="info">{qrStudent.libraryRole}</StatusBadge>
              </div>
              <div className="mt-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-lg font-bold">{qrStudent.name}</div>
                  <div className="font-mono text-xs text-slate-300">{qrStudent.rollNo}</div>
                  <div className="mt-1 text-[11px] text-slate-400">{qrStudent.department}</div>
                </div>
                <div className="flex h-20 w-20 items-center justify-center rounded-xl bg-white p-2 text-slate-900">
                  <QrCode className="h-14 w-14" />
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* WAIVER APPROVAL MODAL */}
      <Modal
        open={!!waiverLoan}
        onClose={() => setWaiverLoan(null)}
        title="Approve Library Fine Waiver"
        subtitle="Requires Chief Librarian approval · Logged in immutable Audit Trail"
      >
        {waiverLoan && (
          <div className="space-y-3">
            <div className="rounded-lg bg-subtle p-3 text-xs">
              <strong>{waiverLoan.memberName}</strong> · Fine:{' '}
              <strong>{maskValue(`₹${waiverLoan.fineAmount}`)}</strong> ({waiverLoan.bookTitle})
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-secondary">Approval Reason</label>
              <input
                value={waiverReason}
                onChange={(e) => setWaiverReason(e.target.value)}
                className="field-control h-9 w-full px-3"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setWaiverLoan(null)} className="btn-erp-secondary">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  waiveFine(waiverLoan.id, waiverReason);
                  setWaiverLoan(null);
                }}
                className="btn-erp-primary"
              >
                Confirm Waiver & Unblock Patron
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
