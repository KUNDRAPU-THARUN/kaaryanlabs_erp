export type WorkspaceId = 'library' | 'sports' | 'hostel' | 'mess' | 'central';

export type ViewMode = 'admin' | 'student';

export type UserRole =
  | 'Chief Librarian'
  | 'Sports Director'
  | 'Hostel Warden'
  | 'Mess Manager'
  | 'University Dean / Admin'
  | 'Student Portal';

export interface StudentRecord {
  id: string;
  rollNo: string;
  name: string;
  initials: string;
  department: string;
  program: string;
  year: number;
  residenceType: 'Hosteller' | 'Day Scholar';
  email: string;
  phone: string;
  guardianName: string;
  guardianPhone: string;
  bloodGroup: string;
  medicalNotes: string;
  libraryBlocked: boolean;
  libraryRole: 'UG Student' | 'PG Student' | 'PhD Scholar' | 'Faculty';
  bookBankEligible: boolean;
  hostelBlock: string;
  hostelRoom: string;
  hostelBed: string;
  messPlan: 'Veg Standard' | 'Non-Veg Plan' | 'Jain Special' | 'Recovery High-Protein';
  messSubscription: 'Full Hostel Mess (4 Meals)' | 'Day Scholar Lunch Pass' | 'Day Scholar Lunch+Snacks' | 'Pay-Per-Meal Token';
  messWalletBalance: number;
  sportsTeams: string[];
  gymActive: boolean;
  coCurricularCredits: number;
  ecoCoins: number;
  roommatePrefs: {
    sleep: 'Early Bird' | 'Night Owl';
    study: 'Pin-Drop Silent' | 'Lo-Fi / Group';
    cleanliness: 'High' | 'Moderate';
  };
}

/* ---------------- LIBRARY MODULE ---------------- */
export interface BookTitle {
  id: string;
  isbn: string;
  accessionNo: string;
  title: string;
  author: string;
  publisher: string;
  edition: string;
  category: string;
  callNumber: string;
  shelfLocation: string;
  format: 'Physical' | 'E-Book' | 'Journal' | 'Book Bank';
  rfidTag: string;
  totalCopies: number;
  availableCopies: number;
  price: number;
  rating: number;
  reviewsCount: number;
  courseTag?: string;
}

export interface CirculationLoan {
  id: string;
  bookId: string;
  accessionNo: string;
  bookTitle: string;
  memberId: string;
  memberName: string;
  memberRoll: string;
  memberRole: 'UG Student' | 'PG Student' | 'PhD Scholar' | 'Faculty';
  issuedDate: string;
  dueDate: string;
  renewalsUsed: number;
  maxRenewals: number;
  status: 'Active' | 'Overdue' | 'Returned' | 'Lost' | 'Recalled';
  fineAmount: number;
  loanType: 'General' | 'Book Bank' | 'Reference';
}

export interface BookReservation {
  id: string;
  bookId: string;
  bookTitle: string;
  memberId: string;
  memberName: string;
  requestedAt: string;
  status: 'Waiting' | 'Ready for Pickup' | 'Expired' | 'Fulfilled';
  holdExpiresAt?: string;
}

export interface AcquisitionRequest {
  id: string;
  title: string;
  isbn: string;
  author: string;
  department: string;
  requestedBy: string;
  copies: number;
  estimatedCost: number;
  vendor: string;
  status: 'Pending Approval' | 'PO Issued' | 'GRN Received' | 'Catalogued';
  date: string;
}

export interface DigitalResource {
  id: string;
  name: string;
  provider: 'NPTEL' | 'DELNET' | 'IEEE' | 'Springer' | 'Shodhganga' | 'Question Bank';
  category: string;
  accessType: 'SSO / EZproxy' | 'Open Access' | 'Campus Repository';
  monthlyHits: number;
  plagiarismScore?: number;
  department: string;
  year: string;
}

export interface StudySeat {
  id: string;
  zone: 'Quiet Reading Hall' | 'Group Study Pod' | 'Digital Terminal';
  label: string;
  capacity: number;
  status: 'Available' | 'Occupied' | 'Break-Hold (20m)' | 'Reserved' | 'Maintenance';
  occupantName?: string;
  until?: string;
  noiseDb?: number;
  hasPowerOutlet?: boolean;
}

export interface PickupMatch {
  id: string;
  sport: string;
  facilityName: string;
  timeSlot: string;
  skillLevel: 'Beginner' | 'Intermediate' | 'Varsity';
  hostName: string;
  spotsFilled: number;
  spotsTotal: number;
  joinedByMe?: boolean;
}

/* ---------------- SPORTS & FITNESS MODULE ---------------- */
export interface SportFacility {
  id: string;
  name: string;
  category: 'Court' | 'Ground' | 'Gym' | 'Pool' | 'Studio';
  capacity: number;
  currentOccupancy: number;
  status: 'Open' | 'Maintenance' | 'Varsity Reserved';
  nextMaintenance?: string;
  rules: string;
}

export interface FacilityBooking {
  id: string;
  facilityId: string;
  facilityName: string;
  slotTime: string;
  bookedBy: string;
  priorityTier: 'Academic PE' | 'Varsity Practice' | 'Tournament' | 'Club' | 'Open Rec';
  playersCount: number;
  status: 'Confirmed' | 'Checked In' | 'Completed' | 'Cancelled';
}

export interface SportEquipment {
  id: string;
  code: string;
  name: string;
  sport: string;
  totalQty: number;
  availableQty: number;
  issuedQty: number;
  damagedQty: number;
  reorderThreshold: number;
  condition: 'Good' | 'Fair' | 'Needs Repair';
  unitCost: number;
  isFixedAsset?: boolean;
}

export interface EquipmentLoan {
  id: string;
  equipmentId: string;
  equipmentName: string;
  studentId: string;
  studentName: string;
  qty: number;
  issuedAt: string;
  dueBy: string;
  conditionOut: 'Good' | 'Fair';
  status: 'Issued' | 'Returned' | 'Overdue' | 'Damaged';
}

export interface SportTeam {
  id: string;
  name: string;
  sport: string;
  coachName: string;
  captainName: string;
  rosterCount: number;
  nextTraining: string;
  winRecord: string;
  trialsOpen: boolean;
}

export interface TournamentEvent {
  id: string;
  title: string;
  level: 'Intra-College' | 'Inter-University' | 'State Invitational';
  sport: string;
  dateRange: string;
  teamsCount: number;
  status: 'Live' | 'Upcoming' | 'Completed';
  liveScore?: string;
  medalsAwarded?: { gold: number; silver: number; bronze: number };
}

export interface InjuryRecord {
  id: string;
  studentId: string;
  studentName: string;
  sport: string;
  injuryType: string;
  severity: 'Mild' | 'Moderate' | 'Severe';
  loggedDate: string;
  physioNextSlot: string;
  clearanceStatus: 'Active Rehab' | 'Cleared' | 'Restricted';
  needsAccessibleRoom: boolean;
  needsRecoveryDiet: boolean;
}

/* ---------------- HOSTEL WARDEN MODULE ---------------- */
export interface HostelRoom {
  id: string;
  block: 'Block A (Boys)' | 'Block B (Boys)' | 'Block C (Girls)';
  floor: number;
  roomNo: string;
  type: 'Single AC' | 'Double Non-AC' | 'Triple Non-AC';
  capacity: number;
  occupied: number;
  status: 'Occupied' | 'Partially Vacant' | 'Vacant' | 'Under Maintenance';
  accessible: boolean;
  occupants: { studentId: string; name: string; bed: string; present: boolean }[];
  assetsCondition: 'Inspected OK' | 'Repair Pending';
}

export interface GatePassRequest {
  id: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  room: string;
  type: 'Day Out' | 'Home Leave' | 'Night Out' | 'Medical' | 'Sports Duty';
  fromDate: string;
  toDate: string;
  exitTime?: string;
  returnTime?: string;
  destination?: string;
  daysCount: number;
  reason: string;
  parentVerified: boolean;
  parentOtpCode?: string;
  status: 'Pending' | 'Approved' | 'Checked Out' | 'Returned' | 'Late Return' | 'Rejected';
  outpassQr: string;
}

export interface MaintenanceTicket {
  id: string;
  room: string;
  block: string;
  category: 'Electrical' | 'Plumbing' | 'Carpentry' | 'Cleaning' | 'Wi-Fi' | 'Pest Control';
  title: string;
  priority: 'Low' | 'Medium' | 'High' | 'Emergency';
  assignedTo: string;
  createdAt: string;
  slaMinutesLeft: number;
  status: 'Open' | 'In Progress' | 'Parts Ordered' | 'Resolved' | 'SLA Breached';
}

export interface VisitorEntry {
  id: string;
  visitorName: string;
  idProof: string;
  phone: string;
  hostStudentName: string;
  hostRoom: string;
  purpose: string;
  timeIn: string;
  timeOut?: string;
  status: 'Inside Campus' | 'Checked Out' | 'Blacklisted Blocked';
}

export interface ParcelItem {
  id: string;
  courier: string;
  trackingCode: string;
  studentName: string;
  room: string;
  arrivedAt: string;
  pickupOtp: string;
  status: 'Waiting Pickup' | 'Handed Over';
}

export interface DisciplineCase {
  id: string;
  studentId: string;
  studentName: string;
  room: string;
  incident: string;
  severity: 'Minor Warning' | 'Fine Imposed' | 'Committee Escalation';
  fineAmount: number;
  date: string;
  status: 'Open' | 'Action Taken' | 'Closed';
}

/* ---------------- MESS & DINING MODULE ---------------- */
export interface MessMenuDay {
  day: string;
  breakfast: string;
  lunch: string;
  snacks: string;
  dinner: string;
  caloriesAvg: number;
  allergens: string[];
  vegRating: number;
  jainAvailable: boolean;
}

export interface MessInventoryItem {
  id: string;
  name: string;
  category: 'Dry Staples' | 'Perishables' | 'Dairy & Oil' | 'Packaging';
  stockQty: number;
  unit: string;
  reorderLevel: number;
  unitPrice: number;
  expiryDate: string;
  daysToExpiry: number;
  vendor: string;
}

export interface HygieneChecklistItem {
  id: string;
  area: 'Cooking Line' | 'Cold Storage' | 'Water & RO' | 'Pest Control' | 'Staff Health Cards';
  task: string;
  checkedBy: string;
  timestamp: string;
  status: 'Verified' | 'Pending' | 'Action Needed';
  fssaiTag: string;
}

export interface MessFeedbackItem {
  id: string;
  meal: 'Breakfast' | 'Lunch' | 'Snacks' | 'Dinner';
  studentName: string;
  studentType?: 'Hosteller' | 'Day Scholar';
  rating: number;
  category: 'Taste' | 'Hygiene' | 'Quantity' | 'Stale Food';
  comment: string;
  timestamp: string;
  escalated: boolean;
}

export interface WastageEntry {
  id: string;
  date: string;
  meal: 'Breakfast' | 'Lunch' | 'Dinner';
  prepWasteKg: number;
  plateWasteKg: number;
  surplusDonatedKg: number;
  dinersCount: number;
}

export interface MessStaffShift {
  id: string;
  name: string;
  role: 'Head Cook' | 'Assistant Cook' | 'Server' | 'Storekeeper' | 'Cleaner';
  shift: 'Morning (5:30 AM – 2:00 PM)' | 'Evening (1:30 PM – 10:00 PM)';
  presentToday: boolean;
  healthCardExpiry: string;
}

/* ---------------- CROSS-MODULE SHARED ---------------- */
export interface FeeLedgerItem {
  id: string;
  studentId: string;
  studentName: string;
  module: 'Library' | 'Sports' | 'Hostel' | 'Mess';
  description: string;
  amount: number; // positive = due, negative = rebate/credit
  status: 'Pending' | 'Paid' | 'Waived' | 'Rebate Applied';
  date: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  sourceModule: 'Library' | 'Sports' | 'Hostel' | 'Mess' | 'Central';
  targetModule?: WorkspaceId;
  severity: 'info' | 'warning' | 'danger' | 'success';
  timestamp: string;
  read: boolean;
}

export interface AuditLogEntry {
  id: string;
  actor: string;
  role: string;
  module: 'Library' | 'Sports' | 'Hostel' | 'Mess' | 'Central';
  action: string;
  detail: string;
  timestamp: string;
}

export interface AutomationRule {
  id: string;
  key: 'leave_rebate' | 'injury_welfare' | 'library_rollcall' | 'overdue_gate';
  title: string;
  description: string;
  enabled: boolean;
  thresholdLabel?: string;
  thresholdValue?: number;
  secondaryLabel?: string;
  secondaryValue?: number;
}

export interface PaymentReceipt {
  transactionId: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  method: 'UPI' | 'Mess Wallet';
  amount: number;
  timestamp: string;
  items: { module: string; description: string; amount: number }[];
}
