import React, { useState } from 'react';
import { QrCode, ScanLine } from 'lucide-react';
import { Modal, StatusBadge } from '@/components/erp/UIComponents';
import { useERP } from '@/context/ERPContext';

export type ScanDesk = 'library' | 'sports' | 'hostel' | 'mess';

export function QrScanSimulatorModal({
  open,
  onClose,
  desk,
  onLibraryMatch,
}: {
  open: boolean;
  onClose: () => void;
  desk: ScanDesk;
  onLibraryMatch?: (studentId: string, bookId?: string) => void;
}) {
  const {
    students,
    books,
    gatePasses,
    scanSportsTurnstile,
    scanHostelGateQr,
    scanMessEntry,
    pushToast,
  } = useERP();

  const [manualCode, setManualCode] = useState('');

  const deskMeta: Record<ScanDesk, { title: string; subtitle: string; placeholder: string }> = {
    library: {
      title: 'Library Circulation QR / RFID Scanner',
      subtitle: 'Scan a Student Digital QR or Book Accession/RFID tag to auto-populate Issue/Return Desk',
      placeholder: 'Enter Roll No, Student ID, or Accession (e.g. 22CSE041 or ACC-48210)...',
    },
    sports: {
      title: 'Sports Turnstile QR Scanner',
      subtitle: 'Verify athlete medical clearance & log facility entry',
      placeholder: 'Enter Roll No or Student ID (e.g. 23ECE017 or STU-101)...',
    },
    hostel: {
      title: 'Hostel Gate Outpass QR Scanner',
      subtitle: 'Scan Outpass QR to toggle Checked Out / Returned with live timestamp',
      placeholder: 'Enter Outpass QR or Roll No (e.g. QR-GP-502-DIYA or 22CSE089)...',
    },
    mess: {
      title: 'Mess Turnstile & Token QR Scanner',
      subtitle: 'Scan Student Mess QR or Day Scholar token to log served meal',
      placeholder: 'Enter Roll No or Student ID (e.g. 22CSE041 or 23BT021)...',
    },
  };

  const handleManualScan = (e: React.FormEvent) => {
    e.preventDefault();
    const q = manualCode.trim().toLowerCase();
    if (!q) return;

    if (desk === 'hostel') {
      if (scanHostelGateQr(manualCode)) {
        setManualCode('');
        onClose();
      }
      return;
    }

    const matchedStudent = students.find(
      (s) => s.id.toLowerCase() === q || s.rollNo.toLowerCase() === q || s.name.toLowerCase().includes(q)
    );
    const matchedBook = books.find(
      (b) => b.accessionNo.toLowerCase() === q || b.rfidTag.toLowerCase() === q || b.isbn.toLowerCase() === q
    );

    if (desk === 'library') {
      if (matchedStudent || matchedBook) {
        onLibraryMatch?.(matchedStudent?.id ?? students[0].id, matchedBook?.id);
        pushToast({
          title: 'QR / RFID Scanned',
          description: matchedBook
            ? `Loaded "${matchedBook.title}" (${matchedBook.accessionNo})`
            : `Loaded patron ${matchedStudent?.name}`,
          tone: 'success',
        });
        setManualCode('');
        onClose();
      } else {
        pushToast({ title: 'No Matching Patron or Book Tag', tone: 'warning' });
      }
      return;
    }

    if (!matchedStudent) {
      pushToast({ title: 'No Matching Student QR Found', tone: 'warning' });
      return;
    }

    if (desk === 'sports') {
      scanSportsTurnstile(matchedStudent.id);
      setManualCode('');
      onClose();
      return;
    }

    scanMessEntry(matchedStudent.id);
    setManualCode('');
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={deskMeta[desk].title}
      subtitle={deskMeta[desk].subtitle}
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4">
        <form onSubmit={handleManualScan} className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <QrCode className="absolute left-3 top-2.5 h-4 w-4 text-ink-muted" />
            <input
              aria-label="Manual QR or RFID code"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder={deskMeta[desk].placeholder}
              className="field-control h-9 w-full pl-9 pr-3"
            />
          </div>
          <button type="submit" className="btn-erp-primary h-9 shrink-0">
            <ScanLine className="h-3.5 w-3.5" /> Scan Code
          </button>
        </form>

        <div>
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            1-Click Simulate Scan (8 Sample Students)
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {students.map((st) => {
              const studentPass = gatePasses.find((g) => g.studentId === st.id);
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    if (desk === 'library') {
                      onLibraryMatch?.(st.id);
                      pushToast({
                        title: `Patron QR Scanned: ${st.name}`,
                        description: `${st.rollNo} auto-populated in Circulation Desk`,
                        tone: 'success',
                      });
                      onClose();
                    } else if (desk === 'sports') {
                      scanSportsTurnstile(st.id);
                      onClose();
                    } else if (desk === 'hostel') {
                      scanHostelGateQr(studentPass?.outpassQr ?? st.id);
                      onClose();
                    } else {
                      scanMessEntry(st.id);
                      onClose();
                    }
                  }}
                  className="flex items-center justify-between gap-2 rounded-xl border border-edge bg-card p-2.5 text-left transition hover:border-accent-primary hover:bg-accent-tint"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-ink-primary">{st.name}</div>
                    <div className="text-[10px] text-ink-secondary">
                      {st.rollNo} · {st.residenceType}
                      {desk === 'hostel' && studentPass ? ` · ${studentPass.outpassQr}` : ''}
                    </div>
                  </div>
                  <StatusBadge tone="info">Simulate Scan</StatusBadge>
                </button>
              );
            })}
          </div>
        </div>

        {desk === 'library' && (
          <div>
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              1-Click Simulate Book RFID Tag Scan
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {books.slice(0, 4).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    onLibraryMatch?.(students[0].id, b.id);
                    pushToast({
                      title: `RFID Scanned: ${b.accessionNo}`,
                      description: `${b.title} loaded in Circulation Desk`,
                      tone: 'success',
                    });
                    onClose();
                  }}
                  className="flex items-center justify-between gap-2 rounded-xl border border-edge bg-subtle/40 p-2.5 text-left transition hover:border-accent-primary hover:bg-accent-tint"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-ink-primary">{b.title}</div>
                    <div className="font-mono text-[10px] text-ink-secondary">
                      {b.accessionNo} · {b.rfidTag}
                    </div>
                  </div>
                  <StatusBadge tone="neutral">RFID</StatusBadge>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
