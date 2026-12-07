import {
  AuditLogEntry,
  CirculationLoan,
  EquipmentLoan,
  FeeLedgerItem,
  SportEquipment,
  SportFacility,
  StudentRecord,
  StudySeat,
  TournamentEvent,
} from '@/types/erp';

export type PrivacyFieldKind =
  | 'auto'
  | 'currency'
  | 'phone'
  | 'email'
  | 'aadhaar'
  | 'medical'
  | 'discipline';

/**
 * Redacts currency figures and sensitive student/visitor PII when Privacy Mode is enabled.
 */
export function redactSensitiveValue(
  value: string,
  privacyMode: boolean,
  kind: PrivacyFieldKind = 'auto'
): string {
  if (!privacyMode || !value) return value;

  const trimmed = value.trim();
  const resolvedKind: Exclude<PrivacyFieldKind, 'auto'> =
    kind !== 'auto'
      ? kind
      : trimmed.startsWith('₹')
      ? 'currency'
      : trimmed.includes('@')
      ? 'email'
      : /aadhaar|••••\s*\d{4}/i.test(trimmed)
      ? 'aadhaar'
      : /^\+?\d[\d\s\-()]{6,}$/.test(trimmed)
      ? 'phone'
      : 'discipline';

  switch (resolvedKind) {
    case 'currency':
      return '₹••••';
    case 'email':
      return '••••@kaaryan.edu.in';
    case 'phone':
      return '+91 ••••• •••••';
    case 'aadhaar':
      return /aadhaar/i.test(trimmed) ? 'Aadhaar •••• ••••' : 'ID •••• ••••';
    case 'medical':
      return '[Medical Info Redacted]';
    case 'discipline':
      return '[Disciplinary Detail Redacted]';
  }
}

export function maskFeeDescription(
  item: Pick<FeeLedgerItem, 'module' | 'description'>,
  privacyMode: boolean
): string {
  if (!privacyMode) return item.description;
  if (
    item.module === 'Hostel' &&
    /disciplinary|unauthorized|violation|curfew|kettle|penalty/i.test(item.description)
  ) {
    return '[Hostel Disciplinary Charge Redacted]';
  }
  return item.description;
}

export function maskAuditDetail(detail: string, privacyMode: boolean): string {
  if (!privacyMode) return detail;
  if (/sprain|injury|allergy|lactose|peanut|rehab|fracture|medical/i.test(detail)) {
    return '[Medical Welfare Sync Detail Redacted]';
  }
  if (/curfew|warning|discipline|kettle|violation|fine imposed/i.test(detail)) {
    return '[Disciplinary Audit Detail Redacted]';
  }
  return detail.replace(/₹[\d,]+(?:\.\d+)?/g, '₹••••');
}

export interface StudentClearanceSummary {
  pendingFees: FeeLedgerItem[];
  monetaryDuesTotal: number;
  unreturnedBooks: CirculationLoan[];
  unreturnedGear: EquipmentLoan[];
  unreturnedAssetCount: number;
  pendingLibraryFees: FeeLedgerItem[];
  pendingSportsFees: FeeLedgerItem[];
  pendingHostelFees: FeeLedgerItem[];
  pendingMessFees: FeeLedgerItem[];
  isCleared: boolean;
}

/**
 * Computes a student's unified clearance status across monetary dues and unreturned campus assets.
 */
export function computeStudentClearance(
  student: StudentRecord,
  feeLedger: FeeLedgerItem[],
  loans: CirculationLoan[],
  equipmentLoans: EquipmentLoan[]
): StudentClearanceSummary {
  const pendingFees = feeLedger.filter(
    (f) => f.studentId === student.id && f.status === 'Pending'
  );
  const monetaryDuesTotal = pendingFees.reduce(
    (sum, item) => sum + Math.max(0, item.amount),
    0
  );
  const unreturnedBooks = loans.filter(
    (l) => l.memberId === student.id && l.status !== 'Returned'
  );
  const unreturnedGear = equipmentLoans.filter(
    (e) => e.studentId === student.id && (e.status === 'Issued' || e.status === 'Overdue')
  );
  const unreturnedAssetCount = unreturnedBooks.length + unreturnedGear.length;

  const pendingLibraryFees = pendingFees.filter((f) => f.module === 'Library');
  const pendingSportsFees = pendingFees.filter((f) => f.module === 'Sports');
  const pendingHostelFees = pendingFees.filter((f) => f.module === 'Hostel');
  const pendingMessFees = pendingFees.filter((f) => f.module === 'Mess');

  const isCleared = pendingFees.length === 0 && unreturnedAssetCount === 0;

  return {
    pendingFees,
    monetaryDuesTotal,
    unreturnedBooks,
    unreturnedGear,
    unreturnedAssetCount,
    pendingLibraryFees,
    pendingSportsFees,
    pendingHostelFees,
    pendingMessFees,
    isCleared,
  };
}

export function formatClearanceBadgeText(
  summary: StudentClearanceSummary,
  maskValue: (val: string) => string
): string {
  if (summary.isCleared) {
    return 'NO-DUES CLEARED ✓';
  }
  const duesLabel = `${maskValue(`₹${summary.monetaryDuesTotal.toLocaleString()}`)} Monetary Dues`;
  const holdWord = summary.unreturnedAssetCount === 1 ? 'Asset Hold' : 'Asset Holds';
  return `${duesLabel} · ${summary.unreturnedAssetCount} ${holdWord} (Blocked)`;
}

/* ---------------- DOMAIN GUARDRAIL HELPERS ---------------- */

export function getHostelResidents(students: StudentRecord[]): StudentRecord[] {
  return students.filter((st) => st.residenceType === 'Hosteller');
}

export function isSeatBookable(seat: StudySeat): boolean {
  return seat.status !== 'Maintenance';
}

export function getSeatAvailabilityText(seat: StudySeat): string {
  if (seat.status === 'Maintenance') {
    return 'Out of service · Under maintenance';
  }
  if (seat.occupantName) {
    return seat.until ? `${seat.occupantName} (${seat.until})` : seat.occupantName;
  }
  return 'Open for instant booking';
}

export function isFacilityBookable(facility: SportFacility): boolean {
  return facility.status !== 'Maintenance';
}

export function getFacilityAvailabilityText(facility: SportFacility): string {
  if (facility.status === 'Maintenance') {
    return facility.nextMaintenance
      ? `Closed for maintenance · ${facility.nextMaintenance}`
      : 'Closed for maintenance · Booking locked';
  }
  if (facility.status === 'Varsity Reserved') {
    return 'Varsity reserved priority window';
  }
  return 'Open for slot booking';
}

export function isIssuableEquipment(eq: SportEquipment): boolean {
  return !eq.isFixedAsset && eq.sport !== 'Gym';
}

export function canIssueTournamentCertificates(tournament: TournamentEvent): boolean {
  return tournament.status === 'Completed';
}

export function getStudentAuditLogs(
  student: StudentRecord,
  auditLogs: AuditLogEntry[]
): AuditLogEntry[] {
  const nameLower = student.name.toLowerCase();
  const rollLower = student.rollNo.toLowerCase();
  const idLower = student.id.toLowerCase();
  const roomLower =
    student.hostelRoom && student.hostelRoom !== 'N/A'
      ? student.hostelRoom.toLowerCase()
      : null;

  return auditLogs.filter((log) => {
    const haystack = `${log.actor} ${log.detail}`.toLowerCase();
    return (
      haystack.includes(nameLower) ||
      haystack.includes(rollLower) ||
      haystack.includes(idLower) ||
      (roomLower !== null && haystack.includes(roomLower))
    );
  });
}
