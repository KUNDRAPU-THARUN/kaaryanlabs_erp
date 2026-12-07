import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  AcquisitionRequest,
  AuditLogEntry,
  BookReservation,
  BookTitle,
  CirculationLoan,
  DigitalResource,
  DisciplineCase,
  EquipmentLoan,
  FacilityBooking,
  FeeLedgerItem,
  GatePassRequest,
  HostelRoom,
  HygieneChecklistItem,
  InjuryRecord,
  MaintenanceTicket,
  MessFeedbackItem,
  MessInventoryItem,
  MessMenuDay,
  MessStaffShift,
  NotificationItem,
  ParcelItem,
  PickupMatch,
  SportEquipment,
  SportFacility,
  SportTeam,
  StudentRecord,
  StudySeat,
  TournamentEvent,
  UserRole,
  ViewMode,
  VisitorEntry,
  WastageEntry,
  WorkspaceId,
} from '@/types/erp';
import {
  SEED_ACQUISITIONS,
  SEED_AUDIT_LOGS,
  SEED_BOOKINGS,
  SEED_BOOKS,
  SEED_DIGITAL_RESOURCES,
  SEED_DISCIPLINE,
  SEED_EQ_LOANS,
  SEED_EQUIPMENT,
  SEED_FACILITIES,
  SEED_FEE_LEDGER,
  SEED_GATE_PASSES,
  SEED_HOSTEL_ROOMS,
  SEED_HYGIENE,
  SEED_INJURIES,
  SEED_LOANS,
  SEED_MESS_FEEDBACK,
  SEED_MESS_INVENTORY,
  SEED_MESS_MENU,
  SEED_MESS_STAFF,
  SEED_NOTIFICATIONS,
  SEED_PARCELS,
  SEED_PICKUP_MATCHES,
  SEED_RESERVATIONS,
  SEED_STUDENTS,
  SEED_STUDY_SEATS,
  SEED_TEAMS,
  SEED_TICKETS,
  SEED_TOURNAMENTS,
  SEED_VISITORS,
  SEED_WASTAGE,
} from '@/data/seedData';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'success' | 'info' | 'warning' | 'danger';
}

interface ERPContextValue {
  // Shell state
  isLoggedIn: boolean;
  loginUser: { name: string; initials: string; id: string; role: UserRole };
  login: (username: string, role?: UserRole) => void;
  logout: () => void;
  activeWorkspace: WorkspaceId;
  setActiveWorkspace: (ws: WorkspaceId, initialTab?: string) => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  activeStudentId: string;
  setActiveStudentId: (id: string) => void;
  activeStudent: StudentRecord;
  switchRole: (role: UserRole) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  privacyMode: boolean;
  togglePrivacyMode: () => void;
  maskValue: (val: string) => string;
  searchOpen: boolean;
  setSearchOpen: (v: boolean) => void;
  lastSyncedAt: string;
  triggerSync: () => void;
  toasts: ToastMessage[];
  pushToast: (t: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  resetDemoData: () => void;

  // Shared records
  students: StudentRecord[];
  feeLedger: FeeLedgerItem[];
  notifications: NotificationItem[];
  auditLogs: AuditLogEntry[];
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  payFeeItem: (feeId: string) => void;

  // Library state & actions
  books: BookTitle[];
  loans: CirculationLoan[];
  reservations: BookReservation[];
  acquisitions: AcquisitionRequest[];
  digitalResources: DigitalResource[];
  studySeats: StudySeat[];
  addBook: (book: Omit<BookTitle, 'id'>) => void;
  issueBook: (bookId: string, studentId: string, loanType: CirculationLoan['loanType']) => void;
  returnBook: (loanId: string) => void;
  renewBook: (loanId: string) => void;
  markBookLost: (loanId: string) => void;
  waiveFine: (loanId: string, reason: string) => void;
  collectFine: (loanId: string) => void;
  advanceAcquisition: (acqId: string) => void;
  toggleSeatStatus: (seatId: string, occupantName?: string) => void;
  toggleSeatBreakHold: (seatId: string) => void;
  reserveBook: (bookId: string, studentId: string) => void;
  submitBookRequest: (title: string, author: string, isbn: string, studentId: string) => void;

  // Sports state & actions
  facilities: SportFacility[];
  bookings: FacilityBooking[];
  equipment: SportEquipment[];
  equipmentLoans: EquipmentLoan[];
  teams: SportTeam[];
  tournaments: TournamentEvent[];
  injuries: InjuryRecord[];
  pickupMatches: PickupMatch[];
  bookFacilitySlot: (b: Omit<FacilityBooking, 'id' | 'status'>) => void;
  joinPickupMatch: (matchId: string) => void;
  createPickupMatch: (m: Omit<PickupMatch, 'id' | 'spotsFilled'>) => void;
  issueEquipment: (equipmentId: string, studentId: string, qty: number) => void;
  returnEquipment: (loanId: string, damaged: boolean) => void;
  logInjury: (inj: Omit<InjuryRecord, 'id' | 'loggedDate'>) => void;
  updateInjuryStatus: (injId: string, status: InjuryRecord['clearanceStatus']) => void;
  updateLiveScore: (tournamentId: string, score: string) => void;

  // Hostel state & actions
  hostelRooms: HostelRoom[];
  gatePasses: GatePassRequest[];
  tickets: MaintenanceTicket[];
  visitors: VisitorEntry[];
  parcels: ParcelItem[];
  disciplineCases: DisciplineCase[];
  approveGatePass: (passId: string, approve: boolean) => void;
  updateGatePassStatus: (passId: string, status: GatePassRequest['status']) => void;
  allocateAccessibleRoom: (studentId: string, targetRoomId: string) => void;
  updateTicketStatus: (ticketId: string, status: MaintenanceTicket['status']) => void;
  createTicket: (t: Omit<MaintenanceTicket, 'id' | 'createdAt' | 'slaMinutesLeft' | 'status'>) => void;
  registerVisitor: (v: Omit<VisitorEntry, 'id' | 'timeIn' | 'status'>) => void;
  checkoutVisitor: (visitorId: string) => void;
  handoverParcel: (parcelId: string) => void;
  addDisciplineCase: (c: Omit<DisciplineCase, 'id' | 'date' | 'status'>) => void;
  sendEmergencyBroadcast: (title: string, message: string) => void;
  applyGatePass: (pass: Omit<GatePassRequest, 'id' | 'status' | 'outpassQr'>) => void;
  cancelGatePass: (passId: string) => void;
  requestRoomSwap: (studentId: string, preferredBlock: string, reason: string) => void;
  updateRoommatePrefs: (studentId: string, prefs: StudentRecord['roommatePrefs']) => void;
  triggerStudentSOS: (studentId: string) => void;

  // Mess state & actions
  messMenu: MessMenuDay[];
  messInventory: MessInventoryItem[];
  hygieneChecklist: HygieneChecklistItem[];
  messFeedback: MessFeedbackItem[];
  wastageLogs: WastageEntry[];
  messStaff: MessStaffShift[];
  mealOptOuts: { breakfast: number; lunch: number; snacks: number; dinner: number };
  dayScholarBookings: { breakfast: number; lunch: number; snacks: number; dinner: number };
  toggleStudentMealOptOut: (meal: 'breakfast' | 'lunch' | 'snacks' | 'dinner') => void;
  bookDayScholarMeal: (studentId: string, meal: 'breakfast' | 'lunch' | 'snacks' | 'dinner', price: number) => void;
  upgradeDayScholarPass: (studentId: string, pass: StudentRecord['messSubscription'], price: number) => void;
  issueMessStock: (itemId: string, qty: number) => void;
  restockMessItem: (itemId: string, qty: number) => void;
  verifyHygieneItem: (hygId: string) => void;
  submitMessFeedback: (fb: Omit<MessFeedbackItem, 'id' | 'timestamp' | 'escalated'>) => void;
  logWastage: (w: Omit<WastageEntry, 'id' | 'date'>) => void;
  issueExtraCoupon: (studentId: string, label: string, price: number) => void;
  topUpMessWallet: (studentId: string, amount: number) => void;
  redeemEcoCoins: (studentId: string, rewardLabel: string, cost: number) => void;
}

const ERPContext = createContext<ERPContextValue | null>(null);

const ROLE_DEFAULT_WS: Record<UserRole, WorkspaceId> = {
  'Chief Librarian': 'library',
  'Sports Director': 'sports',
  'Hostel Warden': 'hostel',
  'Mess Manager': 'mess',
  'University Dean / Admin': 'central',
  'Student Portal': 'central',
};

const ROLE_PROFILES: Record<UserRole, { name: string; initials: string; id: string }> = {
  'Chief Librarian': { name: 'Ms. Konika Abid', initials: 'KA', id: 'FAC-13' },
  'Sports Director': { name: 'Dr. Vikram Rathore', initials: 'VR', id: 'SPT-01' },
  'Hostel Warden': { name: 'Prof. R. Pratap', initials: 'RP', id: 'HST-04' },
  'Mess Manager': { name: 'A. Sengupta', initials: 'AS', id: 'MES-02' },
  'University Dean / Admin': { name: 'Dr. Meera Deshmukh', initials: 'MD', id: 'ADM-01' },
  'Student Portal': { name: 'Aarav Sharma', initials: 'AS', id: '22CSE041' },
};

export const WORKSPACE_DEFAULT_TABS: Record<WorkspaceId, string> = {
  library: 'today',
  sports: 'today',
  hostel: 'today',
  mess: 'today',
  central: 'overview',
};

export function ERPProvider({ children }: { children: React.ReactNode }) {
  const [isLoggedIn, setIsLoggedIn] = useState(true);
  const [currentRole, setCurrentRole] = useState<UserRole>('Chief Librarian');
  const [viewMode, setViewModeState] = useState<ViewMode>('admin');
  const [activeStudentId, setActiveStudentId] = useState<string>('STU-101');
  const [activeWorkspace, setActiveWorkspaceState] = useState<WorkspaceId>('library');
  const [activeTab, setActiveTab] = useState<string>('today');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('kaaryan_erp_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });
  const [privacyMode, setPrivacyMode] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState('Synced just now');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Core data states
  const [students, setStudents] = useState<StudentRecord[]>(SEED_STUDENTS);
  const [feeLedger, setFeeLedger] = useState<FeeLedgerItem[]>(SEED_FEE_LEDGER);
  const [notifications, setNotifications] = useState<NotificationItem[]>(SEED_NOTIFICATIONS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(SEED_AUDIT_LOGS);

  // Library
  const [books, setBooks] = useState<BookTitle[]>(SEED_BOOKS);
  const [loans, setLoans] = useState<CirculationLoan[]>(SEED_LOANS);
  const [reservations, setReservations] = useState<BookReservation[]>(SEED_RESERVATIONS);
  const [acquisitions, setAcquisitions] = useState<AcquisitionRequest[]>(SEED_ACQUISITIONS);
  const [digitalResources] = useState<DigitalResource[]>(SEED_DIGITAL_RESOURCES);
  const [studySeats, setStudySeats] = useState<StudySeat[]>(SEED_STUDY_SEATS);

  // Sports
  const [facilities] = useState<SportFacility[]>(SEED_FACILITIES);
  const [bookings, setBookings] = useState<FacilityBooking[]>(SEED_BOOKINGS);
  const [equipment, setEquipment] = useState<SportEquipment[]>(SEED_EQUIPMENT);
  const [equipmentLoans, setEquipmentLoans] = useState<EquipmentLoan[]>(SEED_EQ_LOANS);
  const [teams] = useState<SportTeam[]>(SEED_TEAMS);
  const [tournaments, setTournaments] = useState<TournamentEvent[]>(SEED_TOURNAMENTS);
  const [injuries, setInjuries] = useState<InjuryRecord[]>(SEED_INJURIES);
  const [pickupMatches, setPickupMatches] = useState<PickupMatch[]>(SEED_PICKUP_MATCHES);

  // Hostel
  const [hostelRooms, setHostelRooms] = useState<HostelRoom[]>(SEED_HOSTEL_ROOMS);
  const [gatePasses, setGatePasses] = useState<GatePassRequest[]>(SEED_GATE_PASSES);
  const [tickets, setTickets] = useState<MaintenanceTicket[]>(SEED_TICKETS);
  const [visitors, setVisitors] = useState<VisitorEntry[]>(SEED_VISITORS);
  const [parcels, setParcels] = useState<ParcelItem[]>(SEED_PARCELS);
  const [disciplineCases, setDisciplineCases] = useState<DisciplineCase[]>(SEED_DISCIPLINE);

  // Mess
  const [messMenu] = useState<MessMenuDay[]>(SEED_MESS_MENU);
  const [messInventory, setMessInventory] = useState<MessInventoryItem[]>(SEED_MESS_INVENTORY);
  const [hygieneChecklist, setHygieneChecklist] = useState<HygieneChecklistItem[]>(SEED_HYGIENE);
  const [messFeedback, setMessFeedback] = useState<MessFeedbackItem[]>(SEED_MESS_FEEDBACK);
  const [wastageLogs, setWastageLogs] = useState<WastageEntry[]>(SEED_WASTAGE);
  const [messStaff] = useState<MessStaffShift[]>(SEED_MESS_STAFF);
  const [mealOptOuts, setMealOptOuts] = useState({ breakfast: 84, lunch: 118, snacks: 142, dinner: 96 });
  const [dayScholarBookings, setDayScholarBookings] = useState({ breakfast: 48, lunch: 265, snacks: 140, dinner: 35 });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('kaaryan_erp_theme', theme);
  }, [theme]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const pushToast = (t: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [{ ...t, id }, ...prev.slice(0, 3)]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
  };

  const dismissToast = (id: string) => setToasts((prev) => prev.filter((item) => item.id !== id));

  const appendAudit = (
    module: AuditLogEntry['module'],
    action: string,
    detail: string
  ) => {
    const profile = ROLE_PROFILES[currentRole];
    setAuditLogs((prev) => [
      {
        id: `AUD-${Date.now()}`,
        actor: profile.name,
        role: currentRole,
        module,
        action,
        detail,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
      ...prev,
    ]);
  };

  const pushNotif = (n: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>) => {
    setNotifications((prev) => [
      {
        ...n,
        id: `NTF-${Date.now()}`,
        timestamp: 'Just now',
        read: false,
      },
      ...prev,
    ]);
  };

  const setActiveWorkspace = (ws: WorkspaceId, initialTab?: string) => {
    setActiveWorkspaceState(ws);
    setActiveTab(initialTab ?? WORKSPACE_DEFAULT_TABS[ws]);
  };

  const setViewMode = (mode: ViewMode) => {
    setViewModeState(mode);
    setActiveTab(WORKSPACE_DEFAULT_TABS[activeWorkspace]);
    if (mode === 'student') {
      setCurrentRole('Student Portal');
      pushToast({
        title: 'Switched to Student Self-Service View',
        description: `Viewing portal as ${students.find((s) => s.id === activeStudentId)?.name ?? 'Student'}`,
        tone: 'info',
      });
    } else {
      const roleMap: Record<WorkspaceId, UserRole> = {
        library: 'Chief Librarian',
        sports: 'Sports Director',
        hostel: 'Hostel Warden',
        mess: 'Mess Manager',
        central: 'University Dean / Admin',
      };
      setCurrentRole(roleMap[activeWorkspace]);
      pushToast({
        title: 'Switched to Admin / Staff View',
        description: `Viewing ${roleMap[activeWorkspace]} operations desk`,
        tone: 'info',
      });
    }
  };

  const switchRole = (role: UserRole) => {
    setCurrentRole(role);
    if (role === 'Student Portal') {
      setViewModeState('student');
      setActiveTab(WORKSPACE_DEFAULT_TABS[activeWorkspace]);
    } else {
      setViewModeState('admin');
      const targetWs = ROLE_DEFAULT_WS[role];
      setActiveWorkspaceState(targetWs);
      setActiveTab(WORKSPACE_DEFAULT_TABS[targetWs]);
    }
    pushToast({
      title: `Switched to ${role}`,
      description: role === 'Student Portal' ? 'Student self-service portal active' : `Admin workspace active`,
      tone: 'info',
    });
  };

  const login = (username: string, role?: UserRole) => {
    const nextRole = role ?? 'Chief Librarian';
    setCurrentRole(nextRole);
    setActiveWorkspace(ROLE_DEFAULT_WS[nextRole]);
    setIsLoggedIn(true);
    pushToast({
      title: `Signed in as ${username || ROLE_PROFILES[nextRole].name}`,
      description: `${nextRole} workspace loaded`,
      tone: 'success',
    });
  };

  const logout = () => setIsLoggedIn(false);

  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  const togglePrivacyMode = () => {
    setPrivacyMode((prev) => {
      const next = !prev;
      pushToast({
        title: next ? 'Privacy Shield Enabled' : 'Privacy Shield Disabled',
        description: next ? 'PII, phone numbers, and fee amounts masked for presentations.' : 'Full values restored.',
        tone: 'info',
      });
      return next;
    });
  };

  const maskValue = (val: string) => {
    if (!privacyMode) return val;
    if (val.startsWith('₹')) return '₹••••';
    if (val.includes('@')) return '••••@kaaryan.edu.in';
    return val.slice(0, 2) + '••••' + val.slice(-2);
  };

  const triggerSync = () => {
    setLastSyncedAt('Syncing...');
    setTimeout(() => {
      setLastSyncedAt(`Synced at ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
      pushToast({ title: 'Cross-ERP Ledger Synced', description: 'Library, Sports, Hostel & Mess records up to date.', tone: 'success' });
    }, 350);
  };

  const resetDemoData = () => {
    setStudents(SEED_STUDENTS);
    setFeeLedger(SEED_FEE_LEDGER);
    setNotifications(SEED_NOTIFICATIONS);
    setAuditLogs(SEED_AUDIT_LOGS);
    setBooks(SEED_BOOKS);
    setLoans(SEED_LOANS);
    setAcquisitions(SEED_ACQUISITIONS);
    setStudySeats(SEED_STUDY_SEATS);
    setBookings(SEED_BOOKINGS);
    setEquipment(SEED_EQUIPMENT);
    setEquipmentLoans(SEED_EQ_LOANS);
    setTournaments(SEED_TOURNAMENTS);
    setInjuries(SEED_INJURIES);
    setPickupMatches(SEED_PICKUP_MATCHES);
    setHostelRooms(SEED_HOSTEL_ROOMS);
    setGatePasses(SEED_GATE_PASSES);
    setTickets(SEED_TICKETS);
    setVisitors(SEED_VISITORS);
    setParcels(SEED_PARCELS);
    setDisciplineCases(SEED_DISCIPLINE);
    setMessInventory(SEED_MESS_INVENTORY);
    setHygieneChecklist(SEED_HYGIENE);
    setMessFeedback(SEED_MESS_FEEDBACK);
    setWastageLogs(SEED_WASTAGE);
    setMealOptOuts({ breakfast: 84, lunch: 118, snacks: 142, dinner: 96 });
    setDayScholarBookings({ breakfast: 48, lunch: 265, snacks: 140, dinner: 35 });
    pushToast({ title: 'Demo Data Reset', description: 'All 4 modules restored to clean pitch defaults.', tone: 'info' });
  };

  /* -------- SHARED ACTIONS -------- */
  const markNotificationRead = (id: string) =>
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  const markAllNotificationsRead = () =>
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));

  const payFeeItem = (feeId: string) => {
    const item = feeLedger.find((f) => f.id === feeId);
    if (!item) return;
    setFeeLedger((prev) => prev.map((f) => (f.id === feeId ? { ...f, status: 'Paid', amount: 0 } : f)));
    appendAudit('Central', 'FEE_SETTLED', `Settled ₹${item.amount} (${item.module}) for ${item.studentName}`);
    pushToast({ title: 'Payment Recorded', description: `${item.studentName} — ${item.description} cleared.`, tone: 'success' });
  };

  /* -------- LIBRARY ACTIONS -------- */
  const addBook = (book: Omit<BookTitle, 'id'>) => {
    const newBook: BookTitle = { ...book, id: `BK-${Date.now()}` };
    setBooks((prev) => [newBook, ...prev]);
    appendAudit('Library', 'CATALOGUE_ADD', `Added "${book.title}" (${book.isbn})`);
    pushToast({ title: 'Title Added to Catalogue', description: `${book.title} (${book.accessionNo})`, tone: 'success' });
  };

  const issueBook = (bookId: string, studentId: string, loanType: CirculationLoan['loanType']) => {
    const book = books.find((b) => b.id === bookId);
    const student = students.find((s) => s.id === studentId);
    if (!book || !student) return;
    if (book.availableCopies <= 0) {
      pushToast({ title: 'No Copies Available', description: 'Place a reservation hold instead.', tone: 'warning' });
      return;
    }
    if (student.libraryBlocked) {
      pushToast({ title: 'Patron Blocked', description: `${student.name} has unpaid overdue fines.`, tone: 'danger' });
      return;
    }
    const dueDays = loanType === 'Book Bank' ? 120 : student.libraryRole === 'PhD Scholar' ? 30 : 14;
    const due = new Date(Date.now() + dueDays * 86400000).toISOString().slice(0, 10);
    const newLoan: CirculationLoan = {
      id: `LN-${Date.now()}`,
      bookId: book.id,
      accessionNo: book.accessionNo,
      bookTitle: book.title,
      memberId: student.id,
      memberName: student.name,
      memberRoll: student.rollNo,
      memberRole: student.libraryRole,
      issuedDate: new Date().toISOString().slice(0, 10),
      dueDate: due,
      renewalsUsed: 0,
      maxRenewals: loanType === 'Book Bank' ? 0 : 2,
      status: 'Active',
      fineAmount: 0,
      loanType,
    };
    setLoans((prev) => [newLoan, ...prev]);
    setBooks((prev) => prev.map((b) => (b.id === bookId ? { ...b, availableCopies: b.availableCopies - 1 } : b)));
    appendAudit('Library', 'BOOK_ISSUED', `Issued "${book.title}" to ${student.name} (${loanType})`);
    pushToast({ title: 'Book Issued', description: `${book.title} → ${student.name} (Due ${due})`, tone: 'success' });
  };

  const returnBook = (loanId: string) => {
    const loan = loans.find((l) => l.id === loanId);
    if (!loan || loan.status === 'Returned') return;
    setLoans((prev) => prev.map((l) => (l.id === loanId ? { ...l, status: 'Returned' } : l)));
    setBooks((prev) => prev.map((b) => (b.id === loan.bookId ? { ...b, availableCopies: b.availableCopies + 1 } : b)));
    appendAudit('Library', 'BOOK_RETURNED', `Returned "${loan.bookTitle}" from ${loan.memberName}`);
    pushToast({ title: 'Book Checked In', description: `${loan.bookTitle} returned to shelf · RFID EAS Armed.`, tone: 'success' });
  };

  const renewBook = (loanId: string) => {
    const loan = loans.find((l) => l.id === loanId);
    if (!loan || loan.renewalsUsed >= loan.maxRenewals) {
      pushToast({ title: 'Renewal Limit Reached', description: 'Maximum renewals exhausted for this role.', tone: 'warning' });
      return;
    }
    const nextDue = new Date(new Date(loan.dueDate).getTime() + 14 * 86400000).toISOString().slice(0, 10);
    setLoans((prev) =>
      prev.map((l) => (l.id === loanId ? { ...l, dueDate: nextDue, renewalsUsed: l.renewalsUsed + 1 } : l))
    );
    appendAudit('Library', 'BOOK_RENEWED', `Renewed "${loan.bookTitle}" for ${loan.memberName} until ${nextDue}`);
    pushToast({ title: 'Loan Renewed (+14 Days)', description: `New due date: ${nextDue}`, tone: 'info' });
  };

  const markBookLost = (loanId: string) => {
    const loan = loans.find((l) => l.id === loanId);
    if (!loan) return;
    const book = books.find((b) => b.id === loan.bookId);
    const charge = (book?.price ?? 800) + 150;
    setLoans((prev) => prev.map((l) => (l.id === loanId ? { ...l, status: 'Lost', fineAmount: charge } : l)));
    setFeeLedger((prev) => [
      {
        id: `FEE-${Date.now()}`,
        studentId: loan.memberId,
        studentName: loan.memberName,
        module: 'Library',
        description: `Lost book replacement + processing fee: ${loan.bookTitle}`,
        amount: charge,
        status: 'Pending',
        date: new Date().toISOString().slice(0, 10),
      },
      ...prev,
    ]);
    appendAudit('Library', 'BOOK_LOST', `Marked "${loan.bookTitle}" lost by ${loan.memberName}; billed ₹${charge}`);
    pushToast({ title: 'Lost Book Billed', description: `₹${charge} synced to Central Student Fee Ledger.`, tone: 'warning' });
  };

  const waiveFine = (loanId: string, reason: string) => {
    const loan = loans.find((l) => l.id === loanId);
    if (!loan) return;
    setLoans((prev) => prev.map((l) => (l.id === loanId ? { ...l, fineAmount: 0 } : l)));
    setFeeLedger((prev) =>
      prev.map((f) =>
        f.studentId === loan.memberId && f.module === 'Library' && f.status === 'Pending'
          ? { ...f, status: 'Waived', amount: 0 }
          : f
      )
    );
    setStudents((prev) => prev.map((s) => (s.id === loan.memberId ? { ...s, libraryBlocked: false } : s)));
    appendAudit('Library', 'FINE_WAIVED', `Waived ₹${loan.fineAmount} for ${loan.memberName} (${reason})`);
    pushToast({ title: 'Fine Waived & Patron Unblocked', description: `${loan.memberName} — Reason: ${reason}`, tone: 'success' });
  };

  const collectFine = (loanId: string) => {
    const loan = loans.find((l) => l.id === loanId);
    if (!loan) return;
    const paid = loan.fineAmount;
    setLoans((prev) => prev.map((l) => (l.id === loanId ? { ...l, fineAmount: 0 } : l)));
    setFeeLedger((prev) =>
      prev.map((f) =>
        f.studentId === loan.memberId && f.module === 'Library' && f.status === 'Pending'
          ? { ...f, status: 'Paid', amount: 0 }
          : f
      )
    );
    setStudents((prev) => prev.map((s) => (s.id === loan.memberId ? { ...s, libraryBlocked: false } : s)));
    appendAudit('Library', 'FINE_COLLECTED', `Collected ₹${paid} fine receipt for ${loan.memberName}`);
    pushToast({ title: 'Fine Receipt Issued', description: `₹${paid} collected & synced to Fee Module.`, tone: 'success' });
  };

  const advanceAcquisition = (acqId: string) => {
    const order: AcquisitionRequest['status'][] = ['Pending Approval', 'PO Issued', 'GRN Received', 'Catalogued'];
    setAcquisitions((prev) =>
      prev.map((a) => {
        if (a.id !== acqId) return a;
        const idx = order.indexOf(a.status);
        const next = order[Math.min(idx + 1, order.length - 1)];
        appendAudit('Library', 'ACQUISITION_STAGE', `${a.title} -> ${next}`);
        pushToast({ title: `Acquisition Updated: ${next}`, description: a.title, tone: 'info' });
        return { ...a, status: next };
      })
    );
  };

  const toggleSeatStatus = (seatId: string, occupantName?: string) => {
    setStudySeats((prev) =>
      prev.map((seat) => {
        if (seat.id !== seatId) return seat;
        if (seat.status === 'Available') {
          return { ...seat, status: 'Occupied', occupantName: occupantName || 'Walk-in Patron', until: '04:00 PM' };
        }
        return { ...seat, status: 'Available', occupantName: undefined, until: undefined };
      })
    );
  };

  const toggleSeatBreakHold = (seatId: string) => {
    setStudySeats((prev) =>
      prev.map((seat) => {
        if (seat.id !== seatId) return seat;
        if (seat.status === 'Occupied') {
          pushToast({
            title: `Seat ${seat.label} Locked on 20-Min Break-Hold`,
            description: 'Prevents seat-stealing while auto-releasing if you do not return in 20m.',
            tone: 'info',
          });
          return { ...seat, status: 'Break-Hold (20m)', until: '20m TTL' };
        }
        if (seat.status === 'Break-Hold (20m)') {
          pushToast({ title: `Welcome back to ${seat.label}`, tone: 'success' });
          return { ...seat, status: 'Occupied', until: '04:00 PM' };
        }
        return seat;
      })
    );
  };

  const reserveBook = (bookId: string, studentId: string) => {
    const book = books.find((b) => b.id === bookId);
    const student = students.find((s) => s.id === studentId);
    if (!book || !student) return;
    setReservations((prev) => [
      {
        id: `RES-${Date.now()}`,
        bookId: book.id,
        bookTitle: book.title,
        memberId: student.id,
        memberName: `${student.name} (${student.rollNo})`,
        requestedAt: 'Just now',
        status: 'Waiting',
      },
      ...prev,
    ]);
    appendAudit('Library', 'STUDENT_HOLD_PLACED', `${student.name} reserved "${book.title}"`);
    pushToast({
      title: 'Book Hold Placed',
      description: `You are #1 in queue for "${book.title}". Visible in Librarian Desk.`,
      tone: 'success',
    });
  };

  const submitBookRequest = (title: string, author: string, isbn: string, studentId: string) => {
    const student = students.find((s) => s.id === studentId);
    if (!student) return;
    setAcquisitions((prev) => [
      {
        id: `ACQ-${Date.now().toString().slice(-3)}`,
        title,
        isbn: isbn || '978-0000000000',
        author: author || 'Recommended Author',
        department: student.department,
        requestedBy: `${student.name} (Student)`,
        copies: 2,
        estimatedCost: 1800,
        vendor: 'Pending Vendor Selection',
        status: 'Pending Approval',
        date: new Date().toISOString().slice(0, 10),
      },
      ...prev,
    ]);
    pushNotif({
      title: 'New Student Book Purchase Request',
      message: `${student.name} requested "${title}" for ${student.department}.`,
      sourceModule: 'Library',
      targetModule: 'library',
      severity: 'info',
    });
    pushToast({ title: 'Purchase Suggestion Sent to Librarian', description: title, tone: 'success' });
  };

  /* -------- SPORTS ACTIONS -------- */
  const bookFacilitySlot = (b: Omit<FacilityBooking, 'id' | 'status'>) => {
    setBookings((prev) => [{ ...b, id: `BK-S-${Date.now()}`, status: 'Confirmed' }, ...prev]);
    appendAudit('Sports', 'SLOT_BOOKED', `${b.facilityName} (${b.slotTime}) for ${b.bookedBy}`);
    pushToast({ title: 'Facility Slot Booked', description: `${b.facilityName} · ${b.slotTime}`, tone: 'success' });
  };

  const joinPickupMatch = (matchId: string) => {
    setPickupMatches((prev) =>
      prev.map((m) => {
        if (m.id !== matchId || m.joinedByMe || m.spotsFilled >= m.spotsTotal) return m;
        pushToast({
          title: `Joined ${m.sport}!`,
          description: `${m.facilityName} · ${m.timeSlot} with ${m.hostName}`,
          tone: 'success',
        });
        return { ...m, spotsFilled: m.spotsFilled + 1, joinedByMe: true };
      })
    );
  };

  const createPickupMatch = (m: Omit<PickupMatch, 'id' | 'spotsFilled'>) => {
    setPickupMatches((prev) => [
      { ...m, id: `PM-${Date.now()}`, spotsFilled: 1, joinedByMe: true },
      ...prev,
    ]);
    pushToast({ title: `Posted Partner Finder: ${m.sport}`, description: `${m.timeSlot} · Looking for players`, tone: 'success' });
  };

  const issueEquipment = (equipmentId: string, studentId: string, qty: number) => {
    const eq = equipment.find((e) => e.id === equipmentId);
    const st = students.find((s) => s.id === studentId);
    if (!eq || !st || eq.availableQty < qty) {
      pushToast({ title: 'Insufficient Equipment Stock', tone: 'warning' });
      return;
    }
    setEquipment((prev) =>
      prev.map((e) =>
        e.id === equipmentId ? { ...e, availableQty: e.availableQty - qty, issuedQty: e.issuedQty + qty } : e
      )
    );
    setEquipmentLoans((prev) => [
      {
        id: `EQL-${Date.now()}`,
        equipmentId,
        equipmentName: eq.name,
        studentId,
        studentName: st.name,
        qty,
        issuedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        dueBy: 'Today 7:30 PM',
        conditionOut: 'Good',
        status: 'Issued',
      },
      ...prev,
    ]);
    appendAudit('Sports', 'GEAR_ISSUED', `Issued ${qty}x ${eq.name} to ${st.name}`);
    pushToast({ title: 'Equipment Issued', description: `${qty}× ${eq.name} → ${st.name}`, tone: 'success' });
  };

  const returnEquipment = (loanId: string, damaged: boolean) => {
    const loan = equipmentLoans.find((l) => l.id === loanId);
    if (!loan || loan.status === 'Returned') return;
    setEquipmentLoans((prev) =>
      prev.map((l) => (l.id === loanId ? { ...l, status: damaged ? 'Damaged' : 'Returned' } : l))
    );
    setEquipment((prev) =>
      prev.map((e) => {
        if (e.id !== loan.equipmentId) return e;
        return {
          ...e,
          issuedQty: Math.max(0, e.issuedQty - loan.qty),
          availableQty: damaged ? e.availableQty : e.availableQty + loan.qty,
          damagedQty: damaged ? e.damagedQty + loan.qty : e.damagedQty,
        };
      })
    );
    if (damaged) {
      setFeeLedger((prev) => [
        {
          id: `FEE-${Date.now()}`,
          studentId: loan.studentId,
          studentName: loan.studentName,
          module: 'Sports',
          description: `Damaged sports gear fee: ${loan.equipmentName}`,
          amount: 750,
          status: 'Pending',
          date: new Date().toISOString().slice(0, 10),
        },
        ...prev,
      ]);
    }
    appendAudit('Sports', damaged ? 'GEAR_DAMAGED' : 'GEAR_RETURNED', `${loan.equipmentName} by ${loan.studentName}`);
    pushToast({
      title: damaged ? 'Damage Logged & Billed (₹750)' : 'Equipment Returned',
      description: `${loan.equipmentName} — ${loan.studentName}`,
      tone: damaged ? 'warning' : 'success',
    });
  };

  const logInjury = (inj: Omit<InjuryRecord, 'id' | 'loggedDate'>) => {
    const newInj: InjuryRecord = {
      ...inj,
      id: `INJ-${Date.now()}`,
      loggedDate: new Date().toISOString().slice(0, 10),
    };
    setInjuries((prev) => [newInj, ...prev]);

    // Cross-ERP Student Welfare Sync
    if (inj.needsRecoveryDiet) {
      setStudents((prev) =>
        prev.map((s) =>
          s.id === inj.studentId
            ? { ...s, messPlan: 'Recovery High-Protein', medicalNotes: `${inj.injuryType} (${inj.severity})` }
            : s
        )
      );
    }
    if (inj.needsAccessibleRoom || inj.needsRecoveryDiet) {
      pushNotif({
        title: `Sports Welfare Sync: ${inj.studentName}`,
        message: `${inj.injuryType} logged. ${inj.needsAccessibleRoom ? 'Hostel: Ground-floor swap recommended. ' : ''}${
          inj.needsRecoveryDiet ? 'Mess: High-Protein Recovery Diet activated.' : ''
        }`,
        sourceModule: 'Sports',
        targetModule: 'hostel',
        severity: 'warning',
      });
    }
    appendAudit('Sports', 'INJURY_LOGGED', `${inj.studentName} — ${inj.injuryType} (Cross-ERP sync fired)`);
    pushToast({
      title: 'Injury Logged & Welfare Synced',
      description: 'Hostel Warden & Mess Kitchen automatically notified.',
      tone: 'warning',
    });
  };

  const updateInjuryStatus = (injId: string, status: InjuryRecord['clearanceStatus']) => {
    setInjuries((prev) => prev.map((i) => (i.id === injId ? { ...i, clearanceStatus: status } : i)));
    pushToast({ title: `Clearance Updated: ${status}`, tone: 'info' });
  };

  const updateLiveScore = (tournamentId: string, score: string) => {
    setTournaments((prev) => prev.map((t) => (t.id === tournamentId ? { ...t, liveScore: score } : t)));
    pushToast({ title: 'Live Score Broadcasted', description: score, tone: 'success' });
  };

  /* -------- HOSTEL ACTIONS -------- */
  const approveGatePass = (passId: string, approve: boolean) => {
    const pass = gatePasses.find((g) => g.id === passId);
    if (!pass) return;
    setGatePasses((prev) =>
      prev.map((g) => (g.id === passId ? { ...g, status: approve ? 'Approved' : 'Rejected' } : g))
    );
    if (approve && pass.daysCount >= 3) {
      const rebate = pass.daysCount * 140;
      setFeeLedger((prev) => [
        {
          id: `FEE-${Date.now()}`,
          studentId: pass.studentId,
          studentName: pass.studentName,
          module: 'Mess',
          description: `Auto-Rebate: Approved ${pass.daysCount}-day Hostel Leave (${pass.fromDate} to ${pass.toDate})`,
          amount: -rebate,
          status: 'Rebate Applied',
          date: new Date().toISOString().slice(0, 10),
        },
        ...prev,
      ]);
      setMealOptOuts((prev) => ({
        breakfast: prev.breakfast + 1,
        lunch: prev.lunch + 1,
        snacks: prev.snacks + 1,
        dinner: prev.dinner + 1,
      }));
      pushNotif({
        title: `Hostel → Mess Auto-Rebate Synced`,
        message: `${pass.studentName} (${pass.daysCount}d leave) approved. Mess forecast reduced & ₹${rebate} rebate credited.`,
        sourceModule: 'Hostel',
        targetModule: 'mess',
        severity: 'success',
      });
      pushToast({
        title: 'Gate Pass Approved + Mess Auto-Rebate!',
        description: `Outpass QR active & ₹${rebate} mess rebate auto-credited.`,
        tone: 'success',
      });
    } else {
      pushToast({
        title: approve ? 'Outpass Approved' : 'Outpass Rejected',
        description: `${pass.studentName} (${pass.type})`,
        tone: approve ? 'success' : 'danger',
      });
    }
    appendAudit('Hostel', approve ? 'GATEPASS_APPROVED' : 'GATEPASS_REJECTED', `${pass.studentName} — ${pass.type}`);
  };

  const updateGatePassStatus = (passId: string, status: GatePassRequest['status']) => {
    setGatePasses((prev) => prev.map((g) => (g.id === passId ? { ...g, status } : g)));
    pushToast({ title: `Gate Log Updated: ${status}`, tone: 'info' });
  };

  const allocateAccessibleRoom = (studentId: string, targetRoomId: string) => {
    const st = students.find((s) => s.id === studentId);
    const targetRoom = hostelRooms.find((r) => r.id === targetRoomId);
    if (!st || !targetRoom || targetRoom.occupied >= targetRoom.capacity) {
      pushToast({ title: 'Target Room Full or Invalid', tone: 'warning' });
      return;
    }
    setHostelRooms((prev) =>
      prev.map((r) => {
        // remove from old room
        const without = r.occupants.filter((o) => o.studentId !== studentId);
        if (r.id === targetRoomId) {
          const newOcc = [
            ...without,
            { studentId, name: st.name, bed: `Bed ${without.length + 1}`, present: true },
          ];
          return {
            ...r,
            occupants: newOcc,
            occupied: newOcc.length,
            status: newOcc.length >= r.capacity ? 'Occupied' : 'Partially Vacant',
          };
        }
        if (without.length !== r.occupants.length) {
          return {
            ...r,
            occupants: without,
            occupied: without.length,
            status: without.length === 0 ? 'Vacant' : 'Partially Vacant',
          };
        }
        return r;
      })
    );
    setStudents((prev) =>
      prev.map((s) =>
        s.id === studentId ? { ...s, hostelBlock: targetRoom.block, hostelRoom: targetRoom.roomNo } : s
      )
    );
    appendAudit('Hostel', 'ROOM_SWAPPED', `Moved ${st.name} to ${targetRoom.roomNo}`);
    pushToast({ title: 'Room Reallocated', description: `${st.name} shifted to ${targetRoom.roomNo}`, tone: 'success' });
  };

  const updateTicketStatus = (ticketId: string, status: MaintenanceTicket['status']) => {
    setTickets((prev) => prev.map((t) => (t.id === ticketId ? { ...t, status } : t)));
    appendAudit('Hostel', 'TICKET_UPDATED', `${ticketId} -> ${status}`);
    pushToast({ title: `Ticket ${ticketId}: ${status}`, tone: status === 'Resolved' ? 'success' : 'info' });
  };

  const createTicket = (t: Omit<MaintenanceTicket, 'id' | 'createdAt' | 'slaMinutesLeft' | 'status'>) => {
    const newT: MaintenanceTicket = {
      ...t,
      id: `TKT-${Date.now().toString().slice(-3)}`,
      createdAt: 'Just now',
      slaMinutesLeft: t.priority === 'Emergency' ? 60 : 240,
      status: 'Open',
    };
    setTickets((prev) => [newT, ...prev]);
    pushToast({ title: 'Maintenance Ticket Logged', description: `${newT.room} · ${newT.category}`, tone: 'info' });
  };

  const registerVisitor = (v: Omit<VisitorEntry, 'id' | 'timeIn' | 'status'>) => {
    setVisitors((prev) => [
      {
        ...v,
        id: `VIS-${Date.now()}`,
        timeIn: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        status: 'Inside Campus',
      },
      ...prev,
    ]);
    pushToast({ title: 'Visitor Pass Issued', description: `${v.visitorName} visiting ${v.hostRoom}`, tone: 'success' });
  };

  const checkoutVisitor = (visitorId: string) => {
    setVisitors((prev) =>
      prev.map((v) =>
        v.id === visitorId
          ? { ...v, status: 'Checked Out', timeOut: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
          : v
      )
    );
  };

  const handoverParcel = (parcelId: string) => {
    setParcels((prev) => prev.map((p) => (p.id === parcelId ? { ...p, status: 'Handed Over' } : p)));
    pushToast({ title: 'Parcel Handed Over', description: 'OTP verified & logged.', tone: 'success' });
  };

  const addDisciplineCase = (c: Omit<DisciplineCase, 'id' | 'date' | 'status'>) => {
    const newCase: DisciplineCase = {
      ...c,
      id: `DSC-${Date.now().toString().slice(-3)}`,
      date: new Date().toISOString().slice(0, 10),
      status: 'Open',
    };
    setDisciplineCases((prev) => [newCase, ...prev]);
    if (c.fineAmount > 0) {
      setFeeLedger((prev) => [
        {
          id: `FEE-${Date.now()}`,
          studentId: c.studentId,
          studentName: c.studentName,
          module: 'Hostel',
          description: `Disciplinary fine: ${c.incident}`,
          amount: c.fineAmount,
          status: 'Pending',
          date: new Date().toISOString().slice(0, 10),
        },
        ...prev,
      ]);
    }
    appendAudit('Hostel', 'DISCIPLINE_CASE', `${c.studentName} — ${c.severity} (₹${c.fineAmount})`);
    pushToast({ title: 'Discipline Entry Logged', description: `${c.studentName} · ${c.severity}`, tone: 'warning' });
  };

  const sendEmergencyBroadcast = (title: string, message: string) => {
    pushNotif({
      title: `SOS BROADCAST: ${title}`,
      message,
      sourceModule: 'Hostel',
      severity: 'danger',
    });
    appendAudit('Hostel', 'EMERGENCY_BROADCAST', `${title}: ${message}`);
    pushToast({ title: 'Emergency Broadcast Sent', description: 'Delivered to all Hostel residents & Security.', tone: 'danger' });
  };

  const applyGatePass = (pass: Omit<GatePassRequest, 'id' | 'status' | 'outpassQr'>) => {
    const id = `GP-${Date.now().toString().slice(-3)}`;
    const qr = `QR-${id}-${pass.rollNo}`;
    setGatePasses((prev) => [
      { ...pass, id, status: 'Pending', outpassQr: qr },
      ...prev,
    ]);
    pushNotif({
      title: `New Gate Pass Request (${pass.type})`,
      message: `${pass.studentName} (${pass.room}) applied for ${pass.daysCount}d leave. Pending Warden approval.`,
      sourceModule: 'Hostel',
      targetModule: 'hostel',
      severity: 'info',
    });
    appendAudit('Hostel', 'STUDENT_GATEPASS_APPLIED', `${pass.studentName} applied for ${pass.type} (${pass.daysCount}d)`);
    pushToast({
      title: 'Gate Pass Submitted to Warden',
      description: `${pass.type} (${pass.daysCount}d) is now live in the Warden Approval Queue.`,
      tone: 'success',
    });
  };

  const cancelGatePass = (passId: string) => {
    setGatePasses((prev) => prev.filter((g) => g.id !== passId));
    appendAudit('Hostel', 'STUDENT_GATEPASS_CANCELLED', `Student cancelled pending gate pass ${passId}`);
    pushToast({ title: 'Gate Pass Request Withdrawn', tone: 'info' });
  };

  const requestRoomSwap = (studentId: string, preferredBlock: string, reason: string) => {
    const st = students.find((s) => s.id === studentId);
    if (!st) return;
    pushNotif({
      title: `Room Swap Request: ${st.name}`,
      message: `Current ${st.hostelRoom} → Requested ${preferredBlock}. Reason: ${reason}`,
      sourceModule: 'Hostel',
      targetModule: 'hostel',
      severity: 'info',
    });
    appendAudit('Hostel', 'ROOM_SWAP_REQUESTED', `${st.name} requested swap to ${preferredBlock}`);
    pushToast({ title: 'Room Change Request Sent to Warden', tone: 'success' });
  };

  const updateRoommatePrefs = (studentId: string, prefs: StudentRecord['roommatePrefs']) => {
    setStudents((prev) => prev.map((s) => (s.id === studentId ? { ...s, roommatePrefs: prefs } : s)));
    pushToast({ title: 'Roommate Compatibility Profile Saved', description: `${prefs.sleep} · ${prefs.study}`, tone: 'success' });
  };

  const triggerStudentSOS = (studentId: string) => {
    const st = students.find((s) => s.id === studentId);
    if (!st) return;
    pushNotif({
      title: `URGENT STUDENT SOS: ${st.name} (${st.hostelRoom})`,
      message: `Panic button pressed from ${st.hostelBlock} ${st.hostelRoom}. Emergency contact: ${st.guardianPhone}`,
      sourceModule: 'Hostel',
      targetModule: 'hostel',
      severity: 'danger',
    });
    appendAudit('Hostel', 'STUDENT_SOS_TRIGGERED', `${st.name} triggered SOS panic alert`);
    pushToast({
      title: 'SOS Emergency Alert Sent!',
      description: 'Hostel Warden & Campus Security notified with your room location.',
      tone: 'danger',
    });
  };

  /* -------- MESS ACTIONS -------- */
  const toggleStudentMealOptOut = (meal: 'breakfast' | 'lunch' | 'snacks' | 'dinner') => {
    setMealOptOuts((prev) => ({ ...prev, [meal]: prev[meal] + 1 }));
    setStudents((prev) =>
      prev.map((s) => (s.id === activeStudentId ? { ...s, ecoCoins: s.ecoCoins + 10 } : s))
    );
    pushToast({
      title: `Meal Opt-Out Recorded (${meal.toUpperCase()}) · +10 Eco-Coins!`,
      description: 'Kitchen portion forecast reduced & Eco-Coins credited for zero waste.',
      tone: 'success',
    });
  };

  const bookDayScholarMeal = (
    studentId: string,
    meal: 'breakfast' | 'lunch' | 'snacks' | 'dinner',
    price: number
  ) => {
    const st = students.find((s) => s.id === studentId);
    if (!st) return;
    if (price > 0 && st.messWalletBalance < price) {
      pushToast({ title: 'Insufficient Wallet Balance', description: 'Please recharge your Mess Wallet first.', tone: 'warning' });
      return;
    }
    if (price > 0) {
      setStudents((prev) =>
        prev.map((s) => (s.id === studentId ? { ...s, messWalletBalance: s.messWalletBalance - price } : s))
      );
    }
    setDayScholarBookings((prev) => ({ ...prev, [meal]: prev[meal] + 1 }));
    appendAudit('Mess', 'DAY_SCHOLAR_TOKEN', `${st.name} booked ${meal} token (₹${price})`);
    pushToast({
      title: `Day Scholar ${meal.toUpperCase()} Token Booked`,
      description: price > 0 ? `₹${price} deducted from wallet · Added to Kitchen Forecast.` : 'Covered under Monthly Pass · Added to Kitchen Forecast.',
      tone: 'success',
    });
  };

  const upgradeDayScholarPass = (
    studentId: string,
    pass: StudentRecord['messSubscription'],
    price: number
  ) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === studentId ? { ...s, messSubscription: pass } : s))
    );
    setFeeLedger((prev) => [
      {
        id: `FEE-${Date.now()}`,
        studentId,
        studentName: students.find((s) => s.id === studentId)?.name ?? 'Student',
        module: 'Mess',
        description: `Monthly Commuter Subscription: ${pass}`,
        amount: price,
        status: 'Paid',
        date: new Date().toISOString().slice(0, 10),
      },
      ...prev,
    ]);
    appendAudit('Mess', 'DAY_SCHOLAR_PASS', `Activated ${pass} (₹${price}/mo)`);
    pushToast({ title: `Subscription Updated: ${pass}`, description: 'Express Dining QR activated!', tone: 'success' });
  };

  const issueMessStock = (itemId: string, qty: number) => {
    setMessInventory((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, stockQty: Math.max(0, item.stockQty - qty) } : item
      )
    );
    appendAudit('Mess', 'KITCHEN_ISSUE', `Issued ${qty} units from store (${itemId})`);
    pushToast({ title: 'Stock Issued to Kitchen', tone: 'info' });
  };

  const restockMessItem = (itemId: string, qty: number) => {
    setMessInventory((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, stockQty: item.stockQty + qty } : item))
    );
    pushToast({ title: 'GRN Stock Received', description: `Added +${qty} units to store ledger.`, tone: 'success' });
  };

  const verifyHygieneItem = (hygId: string) => {
    setHygieneChecklist((prev) =>
      prev.map((h) =>
        h.id === hygId
          ? {
              ...h,
              status: 'Verified',
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            }
          : h
      )
    );
    appendAudit('Mess', 'FSSAI_ITEM_VERIFIED', `Verified FSSAI task ${hygId}`);
    pushToast({ title: 'FSSAI Checklist Item Verified', tone: 'success' });
  };

  const submitMessFeedback = (fb: Omit<MessFeedbackItem, 'id' | 'timestamp' | 'escalated'>) => {
    const isCritical = fb.category === 'Stale Food' || fb.category === 'Hygiene';
    const nextList: MessFeedbackItem[] = [
      {
        ...fb,
        id: `FB-${Date.now()}`,
        timestamp: 'Just now',
        escalated: isCritical,
      },
      ...messFeedback,
    ];
    setMessFeedback(nextList);
    if (isCritical) {
      pushNotif({
        title: `FSSAI Hygiene Escalation (${fb.meal})`,
        message: `Food safety flag "${fb.category}" reported: "${fb.comment}". Auto-logged for Mess Committee & Warden inspection.`,
        sourceModule: 'Mess',
        targetModule: 'mess',
        severity: 'danger',
      });
      pushToast({
        title: 'FSSAI Auto-Escalation Triggered',
        description: 'Mess Manager & Chief Warden notified immediately.',
        tone: 'danger',
      });
    } else {
      pushToast({ title: 'Meal Feedback Submitted', tone: 'success' });
    }
  };

  const logWastage = (w: Omit<WastageEntry, 'id' | 'date'>) => {
    setWastageLogs((prev) => [...prev, { ...w, id: `WST-${Date.now()}`, date: 'Today' }]);
    appendAudit('Mess', 'WASTAGE_LOGGED', `${w.meal}: Prep ${w.prepWasteKg}kg, Plate ${w.plateWasteKg}kg`);
    pushToast({ title: 'Wastage Entry Logged', tone: 'info' });
  };

  const issueExtraCoupon = (studentId: string, label: string, price: number) => {
    setStudents((prev) =>
      prev.map((s) =>
        s.id === studentId ? { ...s, messWalletBalance: Math.max(0, s.messWalletBalance - price) } : s
      )
    );
    pushToast({
      title: `Digital Coupon Issued: ${label}`,
      description: `₹${price} deducted from Mess Prepaid Wallet.`,
      tone: 'success',
    });
  };

  const topUpMessWallet = (studentId: string, amount: number) => {
    setStudents((prev) =>
      prev.map((s) =>
        s.id === studentId ? { ...s, messWalletBalance: s.messWalletBalance + amount } : s
      )
    );
    appendAudit('Mess', 'WALLET_TOPUP', `Added ₹${amount} via UPI to student wallet ${studentId}`);
    pushToast({
      title: `Wallet Recharged (+₹${amount})`,
      description: 'Updated prepaid dining balance immediately.',
      tone: 'success',
    });
  };

  const redeemEcoCoins = (studentId: string, rewardLabel: string, cost: number) => {
    const st = students.find((s) => s.id === studentId);
    if (!st || st.ecoCoins < cost) {
      pushToast({ title: 'Not Enough Eco-Coins', description: `Need ${cost} Eco-Coins to unlock ${rewardLabel}.`, tone: 'warning' });
      return;
    }
    setStudents((prev) => prev.map((s) => (s.id === studentId ? { ...s, ecoCoins: s.ecoCoins - cost } : s)));
    appendAudit('Mess', 'ECOCOIN_REDEEMED', `${st.name} redeemed ${cost} Eco-Coins for ${rewardLabel}`);
    pushToast({ title: `Reward Unlocked: ${rewardLabel}`, description: `QR Voucher issued · -${cost} Eco-Coins`, tone: 'success' });
  };

  const activeStudent = useMemo(
    () => students.find((s) => s.id === activeStudentId) ?? students[0],
    [students, activeStudentId]
  );

  const loginUser = useMemo(() => {
    if (viewMode === 'student') {
      return {
        name: activeStudent.name,
        initials: activeStudent.initials,
        id: activeStudent.rollNo,
        role: 'Student Portal' as UserRole,
      };
    }
    return {
      ...ROLE_PROFILES[currentRole],
      role: currentRole,
    };
  }, [currentRole, viewMode, activeStudent]);

  return (
    <ERPContext.Provider
      value={{
        isLoggedIn,
        loginUser,
        login,
        logout,
        activeWorkspace,
        setActiveWorkspace,
        activeTab,
        setActiveTab,
        viewMode,
        setViewMode,
        activeStudentId,
        setActiveStudentId,
        activeStudent,
        switchRole,
        theme,
        toggleTheme,
        privacyMode,
        togglePrivacyMode,
        maskValue,
        searchOpen,
        setSearchOpen,
        lastSyncedAt,
        triggerSync,
        toasts,
        pushToast,
        dismissToast,
        resetDemoData,
        students,
        feeLedger,
        notifications,
        auditLogs,
        markNotificationRead,
        markAllNotificationsRead,
        payFeeItem,
        books,
        loans,
        reservations,
        acquisitions,
        digitalResources,
        studySeats,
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
        reserveBook,
        submitBookRequest,
        facilities,
        bookings,
        equipment,
        equipmentLoans,
        teams,
        tournaments,
        injuries,
        pickupMatches,
        bookFacilitySlot,
        joinPickupMatch,
        createPickupMatch,
        issueEquipment,
        returnEquipment,
        logInjury,
        updateInjuryStatus,
        updateLiveScore,
        hostelRooms,
        gatePasses,
        tickets,
        visitors,
        parcels,
        disciplineCases,
        approveGatePass,
        updateGatePassStatus,
        allocateAccessibleRoom,
        updateTicketStatus,
        createTicket,
        registerVisitor,
        checkoutVisitor,
        handoverParcel,
        addDisciplineCase,
        sendEmergencyBroadcast,
        applyGatePass,
        cancelGatePass,
        requestRoomSwap,
        updateRoommatePrefs,
        triggerStudentSOS,
        messMenu,
        messInventory,
        hygieneChecklist,
        messFeedback,
        wastageLogs,
        messStaff,
        mealOptOuts,
        dayScholarBookings,
        toggleStudentMealOptOut,
        bookDayScholarMeal,
        upgradeDayScholarPass,
        issueMessStock,
        restockMessItem,
        verifyHygieneItem,
        submitMessFeedback,
        logWastage,
        issueExtraCoupon,
        topUpMessWallet,
        redeemEcoCoins,
      }}
    >
      {children}
    </ERPContext.Provider>
  );
}

export function useERP() {
  const ctx = useContext(ERPContext);
  if (!ctx) throw new Error('useERP must be used within ERPProvider');
  return ctx;
}
