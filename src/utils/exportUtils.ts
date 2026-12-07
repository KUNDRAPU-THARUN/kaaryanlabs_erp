import { PaymentReceipt, StudentRecord } from '@/types/erp';
import { StudentClearanceSummary } from '@/utils/erpHelpers';

export function downloadBlobFile(
  filename: string,
  content: BlobPart,
  mimeType: string
) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function escapeCsvCell(value: string | number | boolean): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function toCsvString(headers: string[], rows: (string | number | boolean)[][]): string {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ];
  return lines.join('\r\n');
}

function escapePdfText(text: string): string {
  return text
    .replace(/[^\x20-\x7E]/g, (ch) => {
      if (ch === '₹') return 'INR ';
      if (ch === '✓') return '[OK]';
      if (ch === '·') return '|';
      if (ch === '—' || ch === '–') return '-';
      return ' ';
    })
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

/**
 * Generates a valid single-page PDF-1.4 document with exact xref byte offsets.
 */
function buildSimplePdfBlob(lines: { text: string; size: number; bold?: boolean; y: number; x?: number }[]): Blob {
  const streamCommands = [
    '0.15 0.24 0.55 RG',
    '1.5 w',
    '40 760 515 -680 re S',
    '40 706 m 555 706 l S',
    '40 520 m 555 520 l S',
    '40 245 m 555 245 l S',
  ];

  for (const line of lines) {
    const fontRef = line.bold ? '/F2' : '/F1';
    const x = line.x ?? 56;
    streamCommands.push(
      `BT ${fontRef} ${line.size} Tf 0.08 0.12 0.20 rg ${x} ${line.y} Td (${escapePdfText(line.text)}) Tj ET`
    );
  }

  const streamContent = streamCommands.join('\n');
  const encoder = new TextEncoder();
  const streamByteLen = encoder.encode(streamContent).length;

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${streamByteLen} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];

  for (const obj of objects) {
    offsets.push(encoder.encode(pdf).length);
    pdf += obj;
  }

  const xrefOffset = encoder.encode(pdf).length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
}

export function downloadNoDuesCertificatePdf(
  student: StudentRecord,
  clearance: StudentClearanceSummary
) {
  const now = new Date();
  const stamp = now.toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
  const certId = `NDC-${student.rollNo}-${now.toISOString().slice(0, 10).replace(/-/g, '')}`;
  const verifyCode = `KL-VER-${student.id}-${student.rollNo}`;

  const lines = [
    { text: 'KAARYAN LABS UNIVERSITY ERP', size: 16, bold: true, y: 734 },
    { text: 'OFFICIAL GRADUATION & TRANSFER NO-DUES CLEARANCE CERTIFICATE', size: 10, bold: true, y: 716 },
    { text: `Certificate ID: ${certId}`, size: 9, y: 684 },
    { text: `Generated At: ${stamp}`, size: 9, y: 684, x: 330 },
    { text: `Unified Student ID: ${student.id}   |   Roll No: ${student.rollNo}`, size: 10, bold: true, y: 662 },
    { text: `Student Name: ${student.name}`, size: 10, y: 642 },
    { text: `Department & Program: ${student.department} - ${student.program} (Year ${student.year})`, size: 10, y: 624 },
    {
      text: `Residence Status: ${student.residenceType} (${
        student.residenceType === 'Hosteller'
          ? `${student.hostelBlock}, Room ${student.hostelRoom}`
          : 'Day Scholar - Commuter'
      })`,
      size: 10,
      y: 606,
    },
    { text: `Overall Status: NO-DUES CLEARED (INR 0 Pending | 0 Asset Holds)`, size: 11, bold: true, y: 580 },

    { text: 'DEPARTMENTAL CLEARANCE SUMMARY (ALL 4 PILLARS)', size: 11, bold: true, y: 536 },
    {
      text: `1. Library Operations:       Unreturned Books: ${clearance.unreturnedBooks.length}   |   Fines: INR 0   |   STATUS: CLEARED`,
      size: 9.5,
      y: 492,
    },
    {
      text: `2. Sports & Fitness:         Unreturned Gear: ${clearance.unreturnedGear.length}    |   Fines: INR 0   |   STATUS: CLEARED`,
      size: 9.5,
      y: 468,
    },
    {
      text: `3. Hostel Asset & Fines:     ${
        student.residenceType === 'Day Scholar' ? 'Non-Resident Exempt' : `Room ${student.hostelRoom} Verified`
      }   |   Dues: INR 0   |   STATUS: CLEARED`,
      size: 9.5,
      y: 444,
    },
    {
      text: `4. Mess & Dining Wallet:     Balance: INR ${student.messWalletBalance}   |   Plan: ${student.messPlan}   |   STATUS: SETTLED`,
      size: 9.5,
      y: 420,
    },

    { text: `Digital Verification Code: ${verifyCode}`, size: 9.5, bold: true, y: 215 },
    { text: 'Verify authenticity via Central 360 Audit Portal using Certificate ID above.', size: 8.5, y: 197 },
    { text: 'Authorized Signatory: University Dean / Central ERP Admin', size: 10, bold: true, y: 145 },
    { text: 'Kaaryan Labs University ERP - Automated Cross-Module Clearance Engine', size: 8.5, y: 127 },
  ];

  const blob = buildSimplePdfBlob(lines);
  downloadBlobFile(`No-Dues-Certificate-${student.rollNo}.pdf`, blob, 'application/pdf');
}

export function downloadPaymentReceiptPdf(receipt: PaymentReceipt) {
  const lines: { text: string; size: number; bold?: boolean; y: number; x?: number }[] = [
    { text: 'KAARYAN LABS UNIVERSITY ERP', size: 16, bold: true, y: 734 },
    { text: 'OFFICIAL FEE SETTLEMENT & PAYMENT RECEIPT', size: 10, bold: true, y: 716 },
    { text: `Transaction ID: ${receipt.transactionId}`, size: 10, bold: true, y: 684 },
    { text: `Timestamp: ${receipt.timestamp}`, size: 9, y: 684, x: 330 },
    { text: `Student: ${receipt.studentName} (${receipt.rollNo})`, size: 10, y: 658 },
    { text: `Unified Student ID: ${receipt.studentId}   |   Payment Mode: ${receipt.method}`, size: 10, y: 638 },
    { text: `Total Amount Paid: INR ${receipt.amount.toLocaleString()}   |   Status: PAID & SETTLED`, size: 11, bold: true, y: 608 },
    { text: 'ITEMIZED CLEARED DUES', size: 11, bold: true, y: 540 },
  ];

  receipt.items.slice(0, 8).forEach((item, idx) => {
    lines.push({
      text: `${idx + 1}. [${item.module}] ${item.description.slice(0, 52)} - INR ${item.amount}`,
      size: 9.5,
      y: 496 - idx * 24,
    });
  });

  lines.push({ text: 'Digital Receipt - Verified by Central ERP Fee Ledger', size: 9, bold: true, y: 195 });
  lines.push({ text: 'Kaaryan Labs University ERP - Automated Cross-Module Settlement', size: 8.5, y: 175 });

  const blob = buildSimplePdfBlob(lines);
  downloadBlobFile(`Receipt-${receipt.transactionId}.pdf`, blob, 'application/pdf');
}
