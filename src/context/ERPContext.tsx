import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  isIssuableEquipment,
  PrivacyFieldKind,
  redactSensitiveValue,
} from '@/utils/erpHelpers';
import {
  AcquisitionRequest,
  AuditLogEntry,
  AutomationRule,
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
  PaymentReceipt,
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

export type MealSlot = 'breakfast' | 'lunch' | 'snacks' | 'dinner';
export type DemoScenarioId = 'default' | 'graduation' | 'exam';
export type EcoPerkType = 'guest_meal' | 'fine_waiver' | 'sports_pass' | 'custom';

const ERP_STORAGE_KEY = 'kaaryanlabs_erp_state_v1';

const SEED_AUTOMATION_RULES: AutomationRule[] = [
  {
    id: 'RULE-1',
    key: 'leave_rebate',
    title: 'Hostel Leave → Mess Auto-Rebate',
    description: 'Automatically credits Mess Fee Rebates & reduces kitchen forecast when Hostel leave meets minimum days.',
    enabled: true,
    thresholdLabel: 'Min Leave (days)',
    thresholdValue: 3,
    secondaryLabel: 'Rebate (₹/day)',
    secondaryValue: 140,
  },
  {
    id: 'RULE-2',
    key: 'injury_welfare',
    title: 'Sports Injury → Hostel Room & Mess Diet',
    description: 'Syncs Sports injury / ACWR overload alerts to Hostel Accessible Room & Mess High-Protein Recovery Diet.',
    enabled: true,
    thresholdLabel: 'ACWR Overload',
    thresholdValue: 1.4,
  },
  {
    id: 'RULE-3',
    key: 'library_rollcall',
    title: 'Library 24×7 Turnstile → Night Roll-Call Sync',
    description: 'Flags residents scanned inside the Library Reading Hall after curfew as "In Library" instead of "Missing".',
    enabled: true,
  },
  {
    id: 'RULE-4',
    key: 'overdue_gate',
    title: 'Overdue Hold → Outpass & No-Dues Gate',
    description: 'Blocks Graduation No-Dues clearance when overdue books or unreturned sports gear exceed grace period.',
    enabled: true,
    thresholdLabel: 'Grace (days)',
    thresholdValue: 15,
  },
];

interface PersistedERPState {
  isLoggedIn?: boolean;
  currentRole?: UserRole;
  viewMode?: ViewMode;
  activeStudentId?: string;
  activeWorkspace?: WorkspaceId;
  activeTab?: string;
  activeScenario?: DemoScenarioId;
  students?: StudentRecord[];
  feeLedger?: FeeLedgerItem[];
  notifications?: NotificationItem[];
  auditLogs?: AuditLogEntry[];
  books?: BookTitle[];
  loans?: CirculationLoan[];
  reservations?: BookReservation[];
  acquisitions?: AcquisitionRequest[];
  studySeats?: StudySeat[];
  bookings?: FacilityBooking[];
  equipment?: SportEquipment[];
  equipmentLoans?: EquipmentLoan[];
  tournaments?: TournamentEvent[];
  injuries?: InjuryRecord[];
  pickupMatches?: PickupMatch[];
  hostelRooms?: HostelRoom[];
  gatePasses?: GatePassRequest[];
  tickets?: MaintenanceTicket[];
  visitors?: VisitorEntry[];
  parcels?: ParcelItem[];
  disciplineCases?: DisciplineCase[];
  messInventory?: MessInventoryItem[];
  hygieneChecklist?: HygieneChecklistItem[];
  messFeedback?: MessFeedbackItem[];
  wastageLogs?: WastageEntry[];
  mealOptOuts?: Record<MealSlot, number>;
  dayScholarBookings?: Record<MealSlot, number>;
  studentMealOptOuts?: Record<string, Record<MealSlot, boolean>>;
  automationRules?: AutomationRule[];
  mealsServedToday?: number;
}

function loadPersistedERPState(): PersistedERPState | null {
  try {
    const raw = localStorage.getItem(ERP_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as PersistedERPState) : null;
  } catch {
    return null;
  }
}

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
  maskPII: (val: string, kind?: PrivacyFieldKind) => string;
  searchOpen: boolean;
  setSearchOpen: (v: boolean) => void;
  lastSyncedAt: string;
  triggerSync: () => void;
  toasts: ToastMessage[];
  pushToast: (t: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  resetDemoData: () => void;
  activeScenario: DemoScenarioId;
  applyDemoScenario: (scenario: DemoScenarioId) => void;

  // Shared records
  students: StudentRecord[];
  feeLedger: FeeLedgerItem[];
  notifications: NotificationItem[];
  auditLogs: AuditLogEntry[];
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  payFeeItem: (feeId: string) => void;
  settleStudentFees: (
    studentId: string,
    feeIds: string[],
    method: 'UPI' | 'Mess Wallet'
  ) => PaymentReceipt | null;
  automationRules: AutomationRule[];
  toggleAutomationRule: (ruleId: string) => void;
  updateAutomationRuleThreshold: (
    ruleId: string,
    field: 'thresholdValue' | 'secondaryValue',
    value: number
  ) => void;
  simulateAutomationRule: (ruleId: string) => void;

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
  scanSportsTurnstile: (studentId: string) => { allowed: boolean; message: string };

  // Hostel state & actions
  hostelRooms: HostelRoom[];
  gatePasses: GatePassRequest[];
  tickets: MaintenanceTicket[];
  visitors: VisitorEntry[];
  parcels: ParcelItem[];
  disciplineCases: DisciplineCase[];
  approveGatePass: (passId: string, approve: boolean) => void;
  verifyGatePassOtp: (passId: string, otpInput: string) => boolean;
  scanHostelGateQr: (codeOrPassId: string) => boolean;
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
  mealOptOuts: Record<MealSlot, number>;
  dayScholarBookings: Record<MealSlot, number>;
  studentMealOptOuts: Record<string, Record<MealSlot, boolean>>;
  mealsServedToday: number;
  scanMessEntry: (studentId: string) => void;
  toggleStudentMealOptOut: (meal: MealSlot, studentId?: string) => void;
  bookDayScholarMeal: (studentId: string, meal: 'breakfast' | 'lunch' | 'snacks' | 'dinner', price: number) => void;
  upgradeDayScholarPass: (studentId: string, pass: StudentRecord['messSubscription'], price: number) => void;
  issueMessStock: (itemId: string, qty: number) => void;
  restockMessItem: (itemId: string, qty: number) => void;
  verifyHygieneItem: (hygId: string) => void;
  submitMessFeedback: (fb: Omit<MessFeedbackItem, 'id' | 'timestamp' | 'escalated'>) => void;
  logWastage: (w: Omit<WastageEntry, 'id' | 'date'>) => void;
  issueExtraCoupon: (studentId: string, label: string, price: number) => void;
  topUpMessWallet: (studentId: string, amount: number) => void;
  redeemEcoCoins: (
    studentId: string,
    rewardLabel: string,
    cost: number,
    perkType?: EcoPerkType
  ) => void;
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
  const [persisted] = useState<PersistedERPState | null>(() => loadPersistedERPState());

  const [isLoggedIn, setIsLoggedIn] = useState(persisted?.isLoggedIn ?? true);
  const [currentRole, setCurrentRole] = useState<UserRole>(persisted?.currentRole ?? 'Chief Librarian');
  const [viewMode, setViewModeState] = useState<ViewMode>(persisted?.viewMode ?? 'admin');
  const [activeStudentId, setActiveStudentId] = useState<string>(persisted?.activeStudentId ?? 'STU-101');
  const [activeWorkspace, setActiveWorkspaceState] = useState<WorkspaceId>(persisted?.activeWorkspace ?? 'library');
  const [activeTab, setActiveTab] = useState<string>(persisted?.activeTab ?? 'today');
  const [activeScenario, setActiveScenario] = useState<DemoScenarioId>(persisted?.activeScenario ?? 'default');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('kaaryan_erp_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });
  const [privacyMode, setPrivacyMode] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState('Synced just now');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Core data states
  const [students, setStudents] = useState<StudentRecord[]>(persisted?.students ?? SEED_STUDENTS);
  const [feeLedger, setFeeLedger] = useState<FeeLedgerItem[]>(persisted?.feeLedger ?? SEED_FEE_LEDGER);
  const [notifications, setNotifications] = useState<NotificationItem[]>(persisted?.notifications ?? SEED_NOTIFICATIONS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(persisted?.auditLogs ?? SEED_AUDIT_LOGS);

  // Library
  const [books, setBooks] = useState<BookTitle[]>(persisted?.books ?? SEED_BOOKS);
  const [loans, setLoans] = useState<CirculationLoan[]>(persisted?.loans ?? SEED_LOANS);
  const [reservations, setReservations] = useState<BookReservation[]>(persisted?.reservations ?? SEED_RESERVATIONS);
  const [acquisitions, setAcquisitions] = useState<AcquisitionRequest[]>(persisted?.acquisitions ?? SEED_ACQUISITIONS);
  const [digitalResources] = useState<DigitalResource[]>(SEED_DIGITAL_RESOURCES);
  const [studySeats, setStudySeats] = useState<StudySeat[]>(persisted?.studySeats ?? SEED_STUDY_SEATS);

  // Sports
  const [facilities] = useState<SportFacility[]>(SEED_FACILITIES);
  const [bookings, setBookings] = useState<FacilityBooking[]>(persisted?.bookings ?? SEED_BOOKINGS);
  const [equipment, setEquipment] = useState<SportEquipment[]>(persisted?.equipment ?? SEED_EQUIPMENT);
  const [equipmentLoans, setEquipmentLoans] = useState<EquipmentLoan[]>(persisted?.equipmentLoans ?? SEED_EQ_LOANS);
  const [teams] = useState<SportTeam[]>(SEED_TEAMS);
  const [tournaments, setTournaments] = useState<TournamentEvent[]>(persisted?.tournaments ?? SEED_TOURNAMENTS);
  const [injuries, setInjuries] = useState<InjuryRecord[]>(persisted?.injuries ?? SEED_INJURIES);
  const [pickupMatches, setPickupMatches] = useState<PickupMatch[]>(persisted?.pickupMatches ?? SEED_PICKUP_MATCHES);

  // Hostel
  const [hostelRooms, setHostelRooms] = useState<HostelRoom[]>(persisted?.hostelRooms ?? SEED_HOSTEL_ROOMS);
  const [gatePasses, setGatePasses] = useState<GatePassRequest[]>(persisted?.gatePasses ?? SEED_GATE_PASSES);
  const [tickets, setTickets] = useState<MaintenanceTicket[]>(persisted?.tickets ?? SEED_TICKETS);
  const [visitors, setVisitors] = useState<VisitorEntry[]>(persisted?.visitors ?? SEED_VISITORS);
  const [parcels, setParcels] = useState<ParcelItem[]>(persisted?.parcels ?? SEED_PARCELS);
  const [disciplineCases, setDisciplineCases] = useState<DisciplineCase[]>(persisted?.disciplineCases ?? SEED_DISCIPLINE);

  // Mess
  const [messMenu] = useState<MessMenuDay[]>(SEED_MESS_MENU);
  const [messInventory, setMessInventory] = useState<MessInventoryItem[]>(persisted?.messInventory ?? SEED_MESS_INVENTORY);
  const [hygieneChecklist, setHygieneChecklist] = useState<HygieneChecklistItem[]>(persisted?.hygieneChecklist ?? SEED_HYGIENE);
  const [messFeedback, setMessFeedback] = useState<MessFeedbackItem[]>(persisted?.messFeedback ?? SEED_MESS_FEEDBACK);
  const [wastageLogs, setWastageLogs] = useState<WastageEntry[]>(persisted?.wastageLogs ?? SEED_WASTAGE);
  const [messStaff] = useState<MessStaffShift[]>(SEED_MESS_STAFF);
  const [mealOptOuts, setMealOptOuts] = useState<Record<MealSlot, number>>(
    persisted?.mealOptOuts ?? { breakfast: 84, lunch: 118, snacks: 142, dinner: 96 }
  );
  const [dayScholarBookings, setDayScholarBookings] = useState<Record<MealSlot, number>>(
    persisted?.dayScholarBookings ?? { breakfast: 48, lunch: 265, snacks: 140, dinner: 35 }
  );
  const [studentMealOptOuts, setStudentMealOptOuts] = useState<Record<string, Record<MealSlot, boolean>>>(
    persisted?.studentMealOptOuts ?? {}
  );
  const [automationRules, setAutomationRules] = useState<AutomationRule[]>(
    persisted?.automationRules ?? SEED_AUTOMATION_RULES
  );
  const [mealsServedToday, setMealsServedToday] = useState<number>(persisted?.mealsServedToday ?? 1482);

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
    try {
      const payload: PersistedERPState = {
        isLoggedIn,
        currentRole,
        viewMode,
        activeStudentId,
        activeWorkspace,
        activeTab,
        activeScenario,
        students,
        feeLedger,
        notifications,
        auditLogs,
        books,
        loans,
        reservations,
        acquisitions,
        studySeats,
        bookings,
        equipment,
        equipmentLoans,
        tournaments,
        injuries,
        pickupMatches,
        hostelRooms,
        gatePasses,
        tickets,
        visitors,
        parcels,
        disciplineCases,
        messInventory,
        hygieneChecklist,
        messFeedback,
        wastageLogs,
        mealOptOuts,
        dayScholarBookings,
        studentMealOptOuts,
        automationRules,
        mealsServedToday,
      };
      localStorage.setItem(ERP_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota / storage errors in restricted environments
    }
  }, [
    isLoggedIn,
    currentRole,
    viewMode,
    activeStudentId,
    activeWorkspace,
    activeTab,
    activeScenario,
    students,
    feeLedger,
    notifications,
    auditLogs,
    books,
    loans,
    reservations,
    acquisitions,
    studySeats,
    bookings,
    equipment,
    equipmentLoans,
    tournaments,
    injuries,
    pickupMatches,
    hostelRooms,
    gatePasses,
    tickets,
    visitors,
    parcels,
    disciplineCases,
    messInventory,
    hygieneChecklist,
    messFeedback,
    wastageLogs,
    mealOptOuts,
    dayScholarBookings,
    studentMealOptOuts,
    automationRules,
    mealsServedToday,
  ]);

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
    setViewModeState(nextRole === 'Student Portal' ? 'student' : 'admin');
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

  const maskPII = (val: string, kind: PrivacyFieldKind = 'auto') =>
    redactSensitiveValue(val, privacyMode, kind);

  const maskValue = (val: string) => maskPII(val, 'auto');

  const triggerSync = () => {
    setLastSyncedAt('Syncing...');
    setTimeout(() => {
      setLastSyncedAt(`Synced at ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
      pushToast({ title: 'Cross-ERP Ledger Synced', description: 'Library, Sports, Hostel & Mess records up to date.', tone: 'success' });
    }, 350);
  };

  const restoreSeedState = () => {
    setStudents(SEED_STUDENTS);
    setFeeLedger(SEED_FEE_LEDGER);
    setNotifications(SEED_NOTIFICATIONS);
    setAuditLogs(SEED_AUDIT_LOGS);
    setBooks(SEED_BOOKS);
    setLoans(SEED_LOANS);
    setReservations(SEED_RESERVATIONS);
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
    setStudentMealOptOuts({});
    setAutomationRules(SEED_AUTOMATION_RULES);
    setMealsServedToday(1482);
  };

  const resetDemoData = () => {
    try {
      localStorage.removeItem(ERP_STORAGE_KEY);
    } catch {
      // ignore
    }
    restoreSeedState();
    setActiveScenario('default');
    pushToast({ title: 'Demo Data Reset', description: 'All 5 workspaces restored to clean defaults & storage cleared.', tone: 'info' });
  };

  const applyDemoScenario = (scenario: DemoScenarioId) => {
    restoreSeedState();
    setActiveScenario(scenario);

    if (scenario === 'default') {
      pushToast({ title: 'Scenario: Default Campus Day', description: 'Loaded standard daily operations snapshot.', tone: 'info' });
      return;
    }

    if (scenario === 'graduation') {
      setFeeLedger([
        ...SEED_FEE_LEDGER,
        {
          id: 'FEE-GRAD-1',
          studentId: 'STU-102',
          studentName: 'Diya Patel',
          module: 'Sports',
          description: 'Pending Badminton Racket String Replacement',
          amount: 350,
          status: 'Pending',
          date: '2026-12-07',
        },
        {
          id: 'FEE-GRAD-2',
          studentId: 'STU-105',
          studentName: 'Kabir Khan',
          module: 'Hostel',
          description: 'Room B-102 Key & Smart Lock Clearance Fee',
          amount: 250,
          status: 'Pending',
          date: '2026-12-07',
        },
      ]);
      setAuditLogs((prev) => [
        {
          id: `AUD-SCEN-${Date.now()}`,
          actor: 'Dr. Meera Deshmukh',
          role: 'University Dean / Admin',
          module: 'Central',
          action: 'GRADUATION_RUSH_LOADED',
          detail: 'Loaded Graduation No-Dues Rush preset with multi-department clearance holds',
          timestamp: 'Just now',
        },
        ...prev,
      ]);
      if (viewMode === 'admin') {
        setActiveWorkspace('central', 'nodues');
      }
      pushToast({ title: 'Scenario: Graduation No-Dues Rush', description: 'Loaded high-volume clearance & ledger holds.', tone: 'warning' });
      return;
    }

    // Exam Week Surge
    setStudySeats(
      SEED_STUDY_SEATS.map((s, idx) =>
        s.status === 'Maintenance'
          ? s
          : idx === 1
          ? { ...s, status: 'Available', occupantName: undefined, until: undefined }
          : { ...s, status: 'Occupied', occupantName: s.occupantName || `Exam Scholar #${idx + 1}`, until: '11:30 PM' }
      )
    );
    setMealOptOuts({ breakfast: 42, lunch: 55, snacks: 38, dinner: 28 });
    setDayScholarBookings({ breakfast: 95, lunch: 340, snacks: 240, dinner: 185 });
    setAuditLogs((prev) => [
      {
        id: `AUD-SCEN-${Date.now()}`,
        actor: 'Ms. Konika Abid',
        role: 'Chief Librarian',
        module: 'Library',
        action: 'EXAM_WEEK_SURGE_LOADED',
        detail: 'Loaded Exam Week Surge preset: 24x7 Reading Hall near capacity & late-evening Mess demand',
        timestamp: 'Just now',
      },
      ...prev,
    ]);
    pushToast({ title: 'Scenario: Exam Week Surge', description: 'High Library occupancy and late-evening Mess demand active.', tone: 'info' });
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

  const settleStudentFees = (
    studentId: string,
    feeIds: string[],
    method: 'UPI' | 'Mess Wallet'
  ): PaymentReceipt | null => {
    const st = students.find((s) => s.id === studentId);
    const targetItems = feeLedger.filter(
      (f) => feeIds.includes(f.id) && f.studentId === studentId && f.status === 'Pending' && f.amount > 0
    );
    if (!st || targetItems.length === 0) return null;

    const total = targetItems.reduce((sum, item) => sum + item.amount, 0);
    if (method === 'Mess Wallet' && st.messWalletBalance < total) {
      pushToast({
        title: 'Insufficient Mess Wallet Balance',
        description: `Need ₹${total}, but Mess Wallet has ₹${st.messWalletBalance}.`,
        tone: 'warning',
      });
      return null;
    }

    const txnId = `TXN-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const timestamp = new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';

    if (method === 'Mess Wallet') {
      setStudents((prev) =>
        prev.map((s) =>
          s.id === studentId ? { ...s, messWalletBalance: Math.max(0, s.messWalletBalance - total) } : s
        )
      );
    }

    setFeeLedger((prev) =>
      prev.map((f) => (feeIds.includes(f.id) ? { ...f, status: 'Paid', amount: 0 } : f))
    );

    const hasRemainingLibPending = feeLedger.some(
      (f) => f.studentId === studentId && f.module === 'Library' && f.status === 'Pending' && !feeIds.includes(f.id)
    );
    if (!hasRemainingLibPending) {
      setStudents((prev) => prev.map((s) => (s.id === studentId ? { ...s, libraryBlocked: false } : s)));
      setLoans((prev) =>
        prev.map((l) => (l.memberId === studentId && l.fineAmount > 0 ? { ...l, fineAmount: 0 } : l))
      );
    }

    const receipt: PaymentReceipt = {
      transactionId: txnId,
      studentId: st.id,
      studentName: st.name,
      rollNo: st.rollNo,
      method,
      amount: total,
      timestamp,
      items: targetItems.map((i) => ({ module: i.module, description: i.description, amount: i.amount })),
    };

    appendAudit(
      'Central',
      'STUDENT_FEE_PAID',
      `${st.name} (${st.rollNo}) paid ₹${total} via ${method} [${txnId}] across ${targetItems
        .map((i) => i.module)
        .join(', ')}`
    );
    pushToast({
      title: `Payment Confirmed (${txnId})`,
      description: `₹${total} settled via ${method}. Receipt ready for download.`,
      tone: 'success',
    });

    return receipt;
  };

  const toggleAutomationRule = (ruleId: string) => {
    setAutomationRules((prev) =>
      prev.map((r) => {
        if (r.id !== ruleId) return r;
        const nextEnabled = !r.enabled;
        appendAudit(
          'Central',
          nextEnabled ? 'AUTOMATION_ENABLED' : 'AUTOMATION_PAUSED',
          `${r.title} set to ${nextEnabled ? 'Active' : 'Paused'}`
        );
        pushToast({
          title: `${r.title}: ${nextEnabled ? 'Active' : 'Paused'}`,
          tone: nextEnabled ? 'success' : 'info',
        });
        return { ...r, enabled: nextEnabled };
      })
    );
  };

  const updateAutomationRuleThreshold = (
    ruleId: string,
    field: 'thresholdValue' | 'secondaryValue',
    value: number
  ) => {
    setAutomationRules((prev) =>
      prev.map((r) => (r.id === ruleId ? { ...r, [field]: value } : r))
    );
  };

  const simulateAutomationRule = (ruleId: string) => {
    const rule = automationRules.find((r) => r.id === ruleId);
    if (!rule) return;
    if (!rule.enabled) {
      pushToast({
        title: 'Rule Currently Paused',
        description: `Enable "${rule.title}" first to simulate its cross-module trigger.`,
        tone: 'warning',
      });
      return;
    }

    if (rule.key === 'leave_rebate') {
      const days = rule.thresholdValue ?? 3;
      const rate = rule.secondaryValue ?? 140;
      const credit = days * rate;
      setFeeLedger((prev) => [
        {
          id: `FEE-SIM-${Date.now()}`,
          studentId: 'STU-101',
          studentName: 'Aarav Sharma',
          module: 'Mess',
          description: `[SIMULATED] Auto-Rebate: ${days}-day Hostel Leave @ ₹${rate}/day`,
          amount: -credit,
          status: 'Rebate Applied',
          date: new Date().toISOString().slice(0, 10),
        },
        ...prev,
      ]);
      appendAudit('Mess', '[SIMULATED] LEAVE_REBATE_SYNC', `Credited ₹${credit} Mess rebate for Aarav Sharma (${days}d @ ₹${rate}/d)`);
      pushToast({ title: `[SIMULATED] Hostel → Mess Rebate`, description: `Credited ₹${credit} to Aarav Sharma's ledger.`, tone: 'success' });
      return;
    }

    if (rule.key === 'injury_welfare') {
      setStudents((prev) =>
        prev.map((s) =>
          s.id === 'STU-104' ? { ...s, messPlan: 'Recovery High-Protein' } : s
        )
      );
      pushNotif({
        title: '[SIMULATED] Sports → Hostel & Mess Welfare Sync',
        message: `Sneha Nair exceeded ACWR ${rule.thresholdValue ?? 1.4}. Mess Recovery Diet & Hostel accessible room flagged.`,
        sourceModule: 'Sports',
        targetModule: 'hostel',
        severity: 'warning',
      });
      appendAudit('Sports', '[SIMULATED] INJURY_WELFARE_SYNC', `Triggered ACWR>${rule.thresholdValue ?? 1.4} welfare cascade for Sneha Nair`);
      pushToast({ title: '[SIMULATED] Welfare Sync Fired', description: 'Hostel & Mess updated for Sneha Nair.', tone: 'warning' });
      return;
    }

    if (rule.key === 'library_rollcall') {
      appendAudit('Hostel', '[SIMULATED] LIBRARY_ROLLCALL_SYNC', 'Verified Aarav Sharma (22CSE041) via Library 24x7 Turnstile -> Flagged "In Library"');
      pushToast({ title: '[SIMULATED] Library → Hostel Roll-Call', description: 'Aarav Sharma auto-marked "In Library" instead of "Missing".', tone: 'info' });
      return;
    }

    appendAudit('Central', '[SIMULATED] OVERDUE_NO_DUES_GATE', `Checked overdue items > ${rule.thresholdValue ?? 15}d grace period -> Clearance gates verified`);
    pushToast({ title: '[SIMULATED] Overdue Gate Check', description: `Evaluated ${rule.thresholdValue ?? 15}d grace period across Library & Sports holds.`, tone: 'info' });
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
    const target = studySeats.find((s) => s.id === seatId);
    if (!target) return;
    if (target.status === 'Maintenance') {
      pushToast({
        title: 'Seat Under Maintenance',
        description: `${target.label} is out of service and cannot be booked.`,
        tone: 'warning',
      });
      return;
    }

    const actorName = occupantName || 'Walk-in Patron';
    if (target.status === 'Available') {
      const existingSeat = studySeats.find(
        (s) =>
          s.id !== seatId &&
          (s.status === 'Occupied' || s.status === 'Break-Hold (20m)' || s.status === 'Reserved') &&
          s.occupantName?.toLowerCase() === actorName.toLowerCase()
      );
      if (existingSeat) {
        pushToast({
          title: 'Double-Booking Blocked',
          description: `${actorName} already holds ${existingSeat.label}. Release it before booking another seat.`,
          tone: 'warning',
        });
        return;
      }
      setStudySeats((prev) =>
        prev.map((seat) =>
          seat.id === seatId
            ? { ...seat, status: 'Occupied', occupantName: actorName, until: '04:00 PM' }
            : seat
        )
      );
      appendAudit('Library', 'SEAT_BOOKED', `${actorName} booked study seat ${target.label} (${target.zone})`);
      pushToast({ title: `Seat ${target.label} Reserved`, description: `Assigned to ${actorName} until 04:00 PM`, tone: 'success' });
      return;
    }

    setStudySeats((prev) =>
      prev.map((seat) =>
        seat.id === seatId
          ? { ...seat, status: 'Available', occupantName: undefined, until: undefined }
          : seat
      )
    );
    appendAudit('Library', 'SEAT_RELEASED', `Released study seat ${target.label}`);
    pushToast({ title: `Seat ${target.label} Released`, tone: 'info' });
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
    const fac = facilities.find((f) => f.id === b.facilityId);
    if (!fac) return;
    if (fac.status === 'Maintenance') {
      pushToast({
        title: 'Facility Under Maintenance',
        description: `${fac.name} is closed for maintenance and cannot be booked.`,
        tone: 'warning',
      });
      return;
    }

    const activeSlotBookings = bookings.filter(
      (bk) =>
        bk.facilityId === b.facilityId &&
        bk.slotTime === b.slotTime &&
        (bk.status === 'Confirmed' || bk.status === 'Checked In')
    );

    const hasDuplicate = activeSlotBookings.some(
      (bk) => bk.bookedBy.toLowerCase() === b.bookedBy.toLowerCase()
    );
    if (hasDuplicate) {
      pushToast({
        title: 'Double-Booking Blocked',
        description: `${b.bookedBy} already has an active booking for ${fac.name} at ${b.slotTime}.`,
        tone: 'warning',
      });
      return;
    }

    const currentPlayers = activeSlotBookings.reduce((sum, bk) => sum + bk.playersCount, 0);
    if (currentPlayers + b.playersCount > fac.capacity) {
      pushToast({
        title: 'Facility Capacity Reached',
        description: `${fac.name} (${b.slotTime}) has only ${Math.max(0, fac.capacity - currentPlayers)} spot(s) left.`,
        tone: 'warning',
      });
      return;
    }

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
    if (!eq || !st) return;
    if (!isIssuableEquipment(eq)) {
      pushToast({
        title: 'Fixed Facility Equipment',
        description: `${eq.name} is fixed facility hardware and cannot be checked out.`,
        tone: 'warning',
      });
      return;
    }
    if (eq.availableQty < qty) {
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

    const welfareRuleEnabled = automationRules.find((r) => r.key === 'injury_welfare')?.enabled ?? true;

    // Cross-ERP Student Welfare Sync
    if (welfareRuleEnabled && inj.needsRecoveryDiet) {
      setStudents((prev) =>
        prev.map((s) =>
          s.id === inj.studentId
            ? { ...s, messPlan: 'Recovery High-Protein', medicalNotes: `${inj.injuryType} (${inj.severity})` }
            : s
        )
      );
    }
    if (welfareRuleEnabled && (inj.needsAccessibleRoom || inj.needsRecoveryDiet)) {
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
    appendAudit('Sports', 'INJURY_LOGGED', `${inj.studentName} — ${inj.injuryType} (${welfareRuleEnabled ? 'Cross-ERP sync fired' : 'Welfare rule paused'})`);
    pushToast({
      title: welfareRuleEnabled ? 'Injury Logged & Welfare Synced' : 'Injury Logged',
      description: welfareRuleEnabled ? 'Hostel Warden & Mess Kitchen automatically notified.' : 'Automation rule is paused.',
      tone: 'warning',
    });
  };

  const scanSportsTurnstile = (studentId: string): { allowed: boolean; message: string } => {
    const st = students.find((s) => s.id === studentId);
    if (!st) return { allowed: false, message: 'Unknown student ID' };
    const activeInjury = injuries.find((i) => i.studentId === studentId && i.clearanceStatus === 'Active Rehab');
    if (activeInjury) {
      appendAudit('Sports', 'SPORTS_TURNSTILE_BLOCKED', `Blocked high-load entry for ${st.name} (${activeInjury.clearanceStatus})`);
      pushToast({
        title: `Turnstile Access Restricted — ${st.name}`,
        description: `Active Rehab flag (${activeInjury.injuryType}). Physio clearance required.`,
        tone: 'danger',
      });
      return { allowed: false, message: `Restricted: ${activeInjury.clearanceStatus}` };
    }
    appendAudit('Sports', 'SPORTS_TURNSTILE_SCAN', `${st.name} (${st.rollNo}) checked in via Sports QR Turnstile`);
    pushToast({
      title: `Turnstile Check-In Verified — ${st.name}`,
      description: 'Medical clearance valid · RFID/QR entry logged.',
      tone: 'success',
    });
    return { allowed: true, message: 'Medically Cleared · Checked In' };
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
    const rebateRule = automationRules.find((r) => r.key === 'leave_rebate');
    const ruleEnabled = rebateRule?.enabled ?? true;
    const minDays = rebateRule?.thresholdValue ?? 3;
    const rate = rebateRule?.secondaryValue ?? 140;

    if (approve && ruleEnabled && pass.daysCount >= minDays) {
      const rebate = pass.daysCount * rate;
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

  const verifyGatePassOtp = (passId: string, otpInput: string): boolean => {
    const pass = gatePasses.find((g) => g.id === passId);
    if (!pass) return false;
    const expected = pass.parentOtpCode ?? '123456';
    if (otpInput.trim() !== expected) {
      pushToast({
        title: 'Invalid Parent OTP',
        description: 'Please enter the 6-digit OTP sent to the guardian phone.',
        tone: 'danger',
      });
      return false;
    }
    setGatePasses((prev) =>
      prev.map((g) => (g.id === passId ? { ...g, parentVerified: true } : g))
    );
    appendAudit('Hostel', 'PARENT_OTP_VERIFIED', `Guardian consent OTP verified for ${pass.studentName} (${pass.id})`);
    pushToast({
      title: 'Parent Verified ✓',
      description: `Parental consent confirmed for ${pass.studentName}'s ${pass.type}.`,
      tone: 'success',
    });
    return true;
  };

  const scanHostelGateQr = (codeOrPassId: string): boolean => {
    const q = codeOrPassId.trim().toLowerCase();
    const pass = gatePasses.find(
      (g) =>
        g.id.toLowerCase() === q ||
        g.outpassQr.toLowerCase() === q ||
        g.studentId.toLowerCase() === q ||
        g.rollNo.toLowerCase() === q
    );
    if (!pass) {
      pushToast({ title: 'No Matching Gate Pass Found', description: `Scanned: ${codeOrPassId}`, tone: 'warning' });
      return false;
    }
    const nextStatus: GatePassRequest['status'] =
      pass.status === 'Approved'
        ? 'Checked Out'
        : pass.status === 'Checked Out' || pass.status === 'Late Return'
        ? 'Returned'
        : pass.status === 'Pending'
        ? 'Checked Out'
        : 'Returned';
    const stamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setGatePasses((prev) => prev.map((g) => (g.id === pass.id ? { ...g, status: nextStatus } : g)));
    appendAudit('Hostel', 'GATE_QR_SCAN', `${pass.studentName} (${pass.outpassQr}) -> ${nextStatus} at ${stamp}`);
    pushToast({
      title: `Gate QR Scanned: ${nextStatus}`,
      description: `${pass.studentName} (${pass.room}) · ${stamp}`,
      tone: 'success',
    });
    return true;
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
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    setGatePasses((prev) => [
      { ...pass, id, status: 'Pending', outpassQr: qr, parentOtpCode: otp },
      ...prev,
    ]);
    pushNotif({
      title: `New Gate Pass Request (${pass.type})`,
      message: `${pass.studentName} (${pass.room}) applied for ${pass.daysCount}d leave. ${
        pass.parentVerified ? 'Parent verified.' : 'Parent: Awaiting OTP.'
      }`,
      sourceModule: 'Hostel',
      targetModule: 'hostel',
      severity: 'info',
    });
    appendAudit('Hostel', 'STUDENT_GATEPASS_APPLIED', `${pass.studentName} applied for ${pass.type} (${pass.daysCount}d)`);
    pushToast({
      title: pass.parentVerified ? 'Gate Pass Submitted to Warden' : 'Gate Pass Submitted — Parent OTP Sent',
      description: pass.parentVerified
        ? `${pass.type} (${pass.daysCount}d) is now live in the Warden Approval Queue.`
        : `Demo SMS OTP ${otp} generated for guardian verification.`,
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

  const scanMessEntry = (studentId: string) => {
    const st = students.find((s) => s.id === studentId);
    if (!st) return;
    setMealsServedToday((prev) => prev + 1);
    appendAudit('Mess', 'MESS_ENTRY_SCAN', `Scanned Mess QR for ${st.name} (${st.residenceType}) · Meals Served incremented`);
    pushToast({
      title: `Mess QR Verified — ${st.name}`,
      description: `${st.messPlan} (${st.messSubscription}) · Meals Served count updated.`,
      tone: 'success',
    });
  };
  const toggleStudentMealOptOut = (meal: MealSlot, studentId?: string) => {
    const sid = studentId ?? (viewMode === 'student' ? activeStudentId : undefined);
    if (sid) {
      const targetStudent = students.find((s) => s.id === sid);
      const alreadySkipped = Boolean(studentMealOptOuts[sid]?.[meal]);
      const nextSkipped = !alreadySkipped;

      setStudentMealOptOuts((prev) => ({
        ...prev,
        [sid]: {
          breakfast: prev[sid]?.breakfast ?? false,
          lunch: prev[sid]?.lunch ?? false,
          snacks: prev[sid]?.snacks ?? false,
          dinner: prev[sid]?.dinner ?? false,
          [meal]: nextSkipped,
        },
      }));
      setMealOptOuts((prev) => ({
        ...prev,
        [meal]: Math.max(0, prev[meal] + (nextSkipped ? 1 : -1)),
      }));
      setStudents((prev) =>
        prev.map((s) =>
          s.id === sid ? { ...s, ecoCoins: Math.max(0, s.ecoCoins + (nextSkipped ? 10 : -10)) } : s
        )
      );
      appendAudit(
        'Mess',
        nextSkipped ? 'MEAL_OPTOUT_RECORDED' : 'MEAL_OPTOUT_UNDONE',
        `${targetStudent?.name ?? sid} ${nextSkipped ? 'skipped' : 'restored'} ${meal} · Kitchen forecast & BOM updated`
      );
      pushToast({
        title: nextSkipped
          ? `Meal Opt-Out Recorded (${meal.toUpperCase()}) · +10 Eco-Coins!`
          : `Meal Opt-Out Undone (${meal.toUpperCase()})`,
        description: nextSkipped
          ? 'Admin portion forecast & Kitchen BOM decremented.'
          : 'Restored plate count in Kitchen forecast & BOM.',
        tone: nextSkipped ? 'success' : 'info',
      });
      return;
    }

    setMealOptOuts((prev) => ({ ...prev, [meal]: prev[meal] + 1 }));
    appendAudit('Mess', 'MEAL_OPTOUT_SIMULATED', `Simulated ${meal} opt-out in Admin forecast`);
    pushToast({
      title: `Simulated Opt-Out (${meal.toUpperCase()})`,
      description: 'Kitchen portion forecast & BOM recalculated.',
      tone: 'info',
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

  const redeemEcoCoins = (
    studentId: string,
    rewardLabel: string,
    cost: number,
    perkType: EcoPerkType = 'custom'
  ) => {
    const st = students.find((s) => s.id === studentId);
    if (!st || st.ecoCoins < cost) {
      pushToast({ title: 'Not Enough Eco-Coins', description: `Need ${cost} Eco-Coins to unlock ${rewardLabel}.`, tone: 'warning' });
      return;
    }

    if (perkType === 'fine_waiver') {
      const pendingTarget = feeLedger.find(
        (f) =>
          f.studentId === studentId &&
          f.status === 'Pending' &&
          f.amount > 0 &&
          (f.module === 'Library' || f.module === 'Hostel')
      );
      setStudents((prev) =>
        prev.map((s) =>
          s.id === studentId
            ? {
                ...s,
                ecoCoins: s.ecoCoins - cost,
                messWalletBalance: pendingTarget ? s.messWalletBalance : s.messWalletBalance + 50,
              }
            : s
        )
      );
      if (pendingTarget) {
        const waived = Math.min(pendingTarget.amount, 50);
        setFeeLedger((prev) =>
          prev.map((f) => {
            if (f.id !== pendingTarget.id) return f;
            const remaining = Math.max(0, f.amount - waived);
            return {
              ...f,
              amount: remaining,
              status: remaining === 0 ? 'Waived' : 'Pending',
            };
          })
        );
        appendAudit(
          'Central',
          'ECOCOIN_FINE_WAIVER',
          `${st.name} redeemed ${cost} Eco-Coins for ₹${waived} ${pendingTarget.module} fine waiver`
        );
        pushToast({
          title: `₹${waived} ${pendingTarget.module} Fine Waived!`,
          description: `Deducted ${cost} Eco-Coins · Updated Central Fee Ledger.`,
          tone: 'success',
        });
      } else {
        appendAudit(
          'Mess',
          'ECOCOIN_WALLET_CREDIT',
          `${st.name} redeemed ${cost} Eco-Coins for ₹50 wallet credit (no pending fines)`
        );
        pushToast({
          title: '₹50 Wallet Credit Applied!',
          description: `No pending Library/Hostel fines found — credited ₹50 to Mess Wallet (-${cost} Eco-Coins).`,
          tone: 'success',
        });
      }
      return;
    }

    setStudents((prev) => prev.map((s) => (s.id === studentId ? { ...s, ecoCoins: s.ecoCoins - cost } : s)));
    appendAudit('Mess', 'ECOCOIN_REDEEMED', `${st.name} redeemed ${cost} Eco-Coins for ${rewardLabel}`);
    pushToast({ title: `Reward Unlocked: ${rewardLabel}`, description: `Digital QR Voucher issued · -${cost} Eco-Coins`, tone: 'success' });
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
        maskPII,
        searchOpen,
        setSearchOpen,
        lastSyncedAt,
        triggerSync,
        toasts,
        pushToast,
        dismissToast,
        resetDemoData,
        activeScenario,
        applyDemoScenario,
        students,
        feeLedger,
        notifications,
        auditLogs,
        markNotificationRead,
        markAllNotificationsRead,
        payFeeItem,
        settleStudentFees,
        automationRules,
        toggleAutomationRule,
        updateAutomationRuleThreshold,
        simulateAutomationRule,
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
        scanSportsTurnstile,
        hostelRooms,
        gatePasses,
        tickets,
        visitors,
        parcels,
        disciplineCases,
        approveGatePass,
        verifyGatePassOtp,
        scanHostelGateQr,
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
        studentMealOptOuts,
        mealsServedToday,
        scanMessEntry,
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
