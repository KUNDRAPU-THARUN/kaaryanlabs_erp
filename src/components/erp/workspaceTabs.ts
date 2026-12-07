import {
  Activity,
  Award,
  BedDouble,
  BookMarked,
  BookOpen,
  Building2,
  CalendarClock,
  ClipboardCheck,
  CreditCard,
  Dumbbell,
  FileCheck2,
  Flame,
  GraduationCap,
  HeartPulse,
  IndianRupee,
  KeyRound,
  LayoutDashboard,
  Package,
  QrCode,
  Search,
  ShieldAlert,
  Sparkles,
  Users,
  UtensilsCrossed,
  Wrench,
} from 'lucide-react';
import { ViewMode, WorkspaceId } from '@/types/erp';
import { SubTabOption } from '@/components/erp/UIComponents';

export const WORKSPACE_TABS: Record<WorkspaceId, SubTabOption[]> = {
  library: [
    { id: 'today', label: 'Today', icon: LayoutDashboard },
    { id: 'circulation', label: 'Circulation', icon: QrCode },
    { id: 'catalogue', label: 'Catalogue', icon: BookOpen },
    { id: 'acquisition', label: 'Acquisitions', icon: Package },
    { id: 'digital', label: 'Digital & Seats', icon: BookMarked },
    { id: 'members', label: 'Members & Fines', icon: Users },
    { id: 'reports', label: 'Reports & NAAC', icon: Activity },
  ],
  sports: [
    { id: 'today', label: 'Today', icon: LayoutDashboard },
    { id: 'facilities', label: 'Facilities & Slots', icon: CalendarClock },
    { id: 'equipment', label: 'Gear & Members', icon: Dumbbell },
    { id: 'teams', label: 'Teams & Events', icon: Award },
    { id: 'fitness', label: 'Fitness & Health', icon: HeartPulse },
    { id: 'coaches', label: 'Coaches & Quota', icon: Activity },
    { id: 'reports', label: 'Finance & Reports', icon: ClipboardCheck },
  ],
  hostel: [
    { id: 'today', label: 'Today', icon: LayoutDashboard },
    { id: 'rooms', label: 'Rooms & Bed Grid', icon: Building2 },
    { id: 'gatepass', label: 'Attendance & Gate', icon: KeyRound },
    { id: 'tickets', label: 'Complaints & Assets', icon: Wrench },
    { id: 'visitors', label: 'Visitors & Parcels', icon: Users },
    { id: 'safety', label: 'Discipline & SOS', icon: ShieldAlert },
    { id: 'reports', label: 'Fees & Reports', icon: IndianRupee },
  ],
  mess: [
    { id: 'today', label: 'Today', icon: LayoutDashboard },
    { id: 'menu', label: 'Menu & Kitchen', icon: UtensilsCrossed },
    { id: 'billing', label: 'Attendance & Billing', icon: CreditCard },
    { id: 'inventory', label: 'Stock & Vendors', icon: Package },
    { id: 'hygiene', label: 'Hygiene & FSSAI', icon: ClipboardCheck },
    { id: 'feedback', label: 'Feedback & Waste', icon: Flame },
    { id: 'reports', label: 'Staff & Reports', icon: Activity },
  ],
  central: [
    { id: 'overview', label: 'Executive 360°', icon: LayoutDashboard },
    { id: 'nodues', label: 'No-Dues Clearance', icon: FileCheck2 },
    { id: 'student360', label: 'Student Dossier', icon: GraduationCap },
    { id: 'audit', label: 'Audit & Automations', icon: Sparkles },
  ],
};

export const STUDENT_WORKSPACE_TABS: Record<WorkspaceId, SubTabOption[]> = {
  library: [
    { id: 'today', label: 'My Library', icon: LayoutDashboard },
    { id: 'opac', label: 'Search OPAC', icon: Search },
    { id: 'seats', label: 'Book Study Seat', icon: BookMarked },
    { id: 'digital', label: 'E-Books & Papers', icon: BookOpen },
    { id: 'fines', label: 'My Fines & QR Card', icon: QrCode },
  ],
  sports: [
    { id: 'today', label: 'My Sports & Pass', icon: LayoutDashboard },
    { id: 'booking', label: 'Book Court / Gear', icon: CalendarClock },
    { id: 'teams', label: 'Teams & Trials', icon: Award },
    { id: 'fitness', label: 'Fitness & Physio', icon: HeartPulse },
    { id: 'events', label: 'Events & Credits', icon: Dumbbell },
  ],
  hostel: [
    { id: 'today', label: 'My Room & Hostel', icon: BedDouble },
    { id: 'gatepass', label: 'Apply Gate Pass', icon: KeyRound },
    { id: 'tickets', label: 'Room-QR Complaints', icon: Wrench },
    { id: 'parcels', label: 'Parcels & Visitors', icon: Package },
    { id: 'safety', label: 'Fees & SOS', icon: ShieldAlert },
  ],
  mess: [
    { id: 'today', label: 'Today & Meal Opt-Out', icon: UtensilsCrossed },
    { id: 'menu', label: 'Weekly Menu & Poll', icon: ClipboardCheck },
    { id: 'wallet', label: 'QR Pass & Coupons', icon: CreditCard },
    { id: 'feedback', label: 'Rate Meal & Hygiene', icon: Flame },
    { id: 'rebates', label: 'My Leave Rebates', icon: IndianRupee },
  ],
  central: [
    { id: 'overview', label: 'My 360° Campus Hub', icon: GraduationCap },
    { id: 'nodues', label: 'My No-Dues & Fees', icon: FileCheck2 },
  ],
};

export function getTabsForView(ws: WorkspaceId, viewMode: ViewMode): SubTabOption[] {
  return viewMode === 'student' ? STUDENT_WORKSPACE_TABS[ws] : WORKSPACE_TABS[ws];
}
