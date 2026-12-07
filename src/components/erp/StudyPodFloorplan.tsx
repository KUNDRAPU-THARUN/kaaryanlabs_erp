import React, { useEffect, useState } from 'react';
import { Clock, Plug, Volume2, Wrench } from 'lucide-react';
import { StatusBadge } from '@/components/erp/UIComponents';
import { StudySeat } from '@/types/erp';
import { getSeatAvailabilityText, isSeatBookable } from '@/utils/erpHelpers';

function formatCountdown(secondsLeft: number): string {
  const clamped = Math.max(0, secondsLeft);
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function StudyPodFloorplan({
  seats,
  currentActorName,
  isStudentView,
  onToggleSeat,
  onToggleBreakHold,
}: {
  seats: StudySeat[];
  currentActorName: string;
  isStudentView: boolean;
  onToggleSeat: (seatId: string, occupantName?: string) => void;
  onToggleBreakHold: (seatId: string) => void;
}) {
  const [nowSec, setNowSec] = useState(() => Math.floor(Date.now() / 1000));

  useEffect(() => {
    const id = window.setInterval(() => setNowSec(Math.floor(Date.now() / 1000)), 1000);
    return () => window.clearInterval(id);
  }, []);

  const zones: StudySeat['zone'][] = ['Quiet Reading Hall', 'Group Study Pod', 'Digital Terminal'];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-edge bg-subtle/40 px-3.5 py-2.5 text-[11px]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-status-success-base" /> Available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-accent-primary" /> Occupied / Reserved
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-status-warning-base" /> 20m Break-Hold
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-status-danger-base" /> Maintenance (Locked)
          </span>
        </div>
        <span className="inline-flex items-center gap-1 font-medium text-ink-secondary">
          <Volume2 className="h-3.5 w-3.5 text-accent-primary" /> Live Acoustic Map: 30–52 dB
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {zones.map((zone) => {
          const zoneSeats = seats.filter((s) => s.zone === zone);
          return (
            <div key={zone} className="rounded-xl border border-edge bg-canvas/40 p-3.5">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-xs font-bold text-ink-primary">{zone}</span>
                <span className="text-[10px] text-ink-secondary">
                  {zoneSeats.filter((s) => s.status === 'Available').length}/{zoneSeats.length} free
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
                {zoneSeats.map((seat) => {
                  const bookable = isSeatBookable(seat);
                  const isHold = seat.status === 'Break-Hold (20m)';
                  const holdSeconds = isHold ? Math.max(60, 18 * 60 - (nowSec % 900)) : 0;
                  const heldByOther =
                    isStudentView &&
                    seat.status !== 'Available' &&
                    seat.occupantName !== currentActorName;

                  return (
                    <div
                      key={seat.id}
                      className={`rounded-xl border p-3 transition ${
                        seat.status === 'Available'
                          ? 'border-status-success-border bg-status-success-bg'
                          : isHold
                          ? 'border-status-warning-border bg-status-warning-bg'
                          : !bookable
                          ? 'border-status-danger-border bg-subtle opacity-75'
                          : 'border-accent-border bg-accent-tint'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-ink-primary">{seat.label}</span>
                        <StatusBadge
                          tone={
                            seat.status === 'Available'
                              ? 'success'
                              : isHold
                              ? 'warning'
                              : !bookable
                              ? 'danger'
                              : 'info'
                          }
                        >
                          {seat.status}
                        </StatusBadge>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-ink-secondary">
                        <span>Cap {seat.capacity}</span>
                        <span>· {seat.noiseDb ?? 35} dB</span>
                        {seat.hasPowerOutlet && (
                          <span className="inline-flex items-center gap-0.5">
                            <Plug className="h-2.5 w-2.5" /> Plug
                          </span>
                        )}
                      </div>

                      <div className="mt-1.5 text-[11px] font-medium text-ink-primary">
                        {getSeatAvailabilityText(seat)}
                      </div>

                      {isHold && (
                        <div className="mt-1 inline-flex items-center gap-1 rounded bg-card/80 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-status-warning-text">
                          <Clock className="h-3 w-3" /> Hold TTL: {formatCountdown(holdSeconds)}
                        </div>
                      )}

                      {!bookable ? (
                        <button
                          type="button"
                          disabled
                          title={`${seat.label} is under maintenance`}
                          className="btn-erp-secondary mt-2.5 w-full cursor-not-allowed py-1 text-[10px] opacity-60"
                        >
                          <Wrench className="h-3 w-3" /> Maintenance Locked
                        </button>
                      ) : (
                        <div className="mt-2.5 flex gap-1.5">
                          <button
                            type="button"
                            disabled={heldByOther}
                            onClick={() => onToggleSeat(seat.id, currentActorName)}
                            className="btn-erp-secondary flex-1 py-1 text-[10px] disabled:cursor-not-allowed"
                          >
                            {seat.status === 'Available'
                              ? isStudentView
                                ? 'Book Seat'
                                : 'Assign Seat'
                              : heldByOther
                              ? 'Occupied'
                              : 'Release'}
                          </button>
                          {(seat.status === 'Occupied' || isHold) &&
                            (!isStudentView || seat.occupantName === currentActorName) && (
                              <button
                                type="button"
                                onClick={() => onToggleBreakHold(seat.id)}
                                className="btn-erp-primary px-2 py-1 text-[10px]"
                              >
                                {isHold ? 'Resume' : '20m Hold'}
                              </button>
                            )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
