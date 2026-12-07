import React, { useRef, useState } from 'react';
import {
  BookPlus,
  CalendarPlus,
  ClipboardCheck,
  KeyRound,
  Plus,
  QrCode,
  Search,
  ShieldAlert,
  Utensils,
  X,
} from 'lucide-react';
import { useERP } from '@/context/ERPContext';
import { useDismissable } from '@/utils/useDismissable';

export function FloatingActionFab() {
  const { activeWorkspace, setActiveTab, setSearchOpen, viewMode } = useERP();
  const [open, setOpen] = useState(false);
  const fabRef = useRef<HTMLDivElement>(null);

  useDismissable(open, () => setOpen(false), fabRef);

  const actionsByWs =
    viewMode === 'student'
      ? {
          library: [
            { label: 'Search OPAC Catalogue', tab: 'opac', icon: Search },
            { label: 'Book Study Seat', tab: 'seats', icon: ClipboardCheck },
            { label: 'My QR Card & Fines', tab: 'fines', icon: QrCode },
          ],
          sports: [
            { label: 'Book Court / Slot', tab: 'booking', icon: CalendarPlus },
            { label: 'Register Team Trials', tab: 'teams', icon: ClipboardCheck },
            { label: 'Fitness & Physio', tab: 'fitness', icon: ShieldAlert },
          ],
          hostel: [
            { label: 'Apply Gate Pass', tab: 'gatepass', icon: KeyRound },
            { label: 'Room-QR Complaint', tab: 'tickets', icon: ShieldAlert },
            { label: 'Parcels & Visitors', tab: 'parcels', icon: ClipboardCheck },
          ],
          mess: [
            { label: 'Skip / Opt-Out Meal', tab: 'today', icon: Utensils },
            { label: 'Buy Extra Coupon', tab: 'wallet', icon: QrCode },
            { label: 'Rate Meal / Hygiene', tab: 'feedback', icon: ShieldAlert },
          ],
          central: [
            { label: 'My No-Dues Clearance', tab: 'nodues', icon: ClipboardCheck },
          ],
        }[activeWorkspace]
      : {
          library: [
            { label: 'Scan Issue / Return', tab: 'circulation', icon: QrCode },
            { label: 'Add Title via ISBN', tab: 'catalogue', icon: BookPlus },
            { label: 'Approve Acquisitions', tab: 'acquisition', icon: ClipboardCheck },
          ],
          sports: [
            { label: 'Book Court / Ground', tab: 'facilities', icon: CalendarPlus },
            { label: 'Issue / Return Gear', tab: 'equipment', icon: QrCode },
            { label: 'Log Injury & Physio', tab: 'fitness', icon: ShieldAlert },
          ],
          hostel: [
            { label: 'Approve Gate Passes', tab: 'gatepass', icon: KeyRound },
            { label: 'Visual Bed Allocation', tab: 'rooms', icon: CalendarPlus },
            { label: 'Room-QR Tickets & SOS', tab: 'safety', icon: ShieldAlert },
          ],
          mess: [
            { label: 'Kitchen Forecast & Menu', tab: 'menu', icon: Utensils },
            { label: 'Issue Store Stock', tab: 'inventory', icon: ClipboardCheck },
            { label: 'FSSAI Daily Audit', tab: 'hygiene', icon: ShieldAlert },
          ],
          central: [
            { label: 'No-Dues Clearance Desk', tab: 'nodues', icon: ClipboardCheck },
            { label: 'Student 360° Dossier', tab: 'student360', icon: QrCode },
          ],
        }[activeWorkspace];

  return (
    <div ref={fabRef} className="fixed bottom-[72px] right-4 z-40 xl:bottom-6 xl:right-6">
      {open && (
        <div className="mb-3 w-56 rounded-2xl border border-edge bg-card p-1.5 shadow-elevated">
          <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
            Quick Actions
          </div>
          {actionsByWs.map((act) => {
            const Icon = act.icon;
            return (
              <button
                key={act.label}
                type="button"
                onClick={() => {
                  setActiveTab(act.tab);
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-ink-primary hover:bg-subtle"
              >
                <Icon className="h-3.5 w-3.5 text-accent-primary" />
                <span>{act.label}</span>
              </button>
            );
          })}
          <div className="my-1 border-t border-edge" />
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setSearchOpen(true);
            }}
            className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium text-ink-secondary hover:bg-subtle hover:text-ink-primary"
          >
            <span className="flex items-center gap-2">
              <Search className="h-3.5 w-3.5" /> Quick Search
            </span>
            <kbd className="rounded bg-subtle px-1.5 py-0.5 text-[10px]">Ctrl K</kbd>
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex h-12 w-12 items-center justify-center rounded-full bg-[#2563EB] text-white shadow-elevated transition-transform hover:scale-105 hover:bg-[#1D4ED8] active:scale-95"
        aria-label="Quick actions"
        aria-expanded={open}
      >
        {open ? <X className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
      </button>
    </div>
  );
}
