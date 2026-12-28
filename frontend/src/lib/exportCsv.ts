import ExcelJS from 'exceljs';
import type { Book, Loan } from '@/types/library';
import { getDaysDelta, isLoanOverdue } from '@/lib/loanHelpers';

function formatDateTime(iso?: string, isEn = false): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(isEn ? 'en-GB' : 'id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
    .format(d)
    .replace(',', '');
}

function translateStatus(status: string, isEn: boolean): string {
  if (isEn) {
    switch (status) {
      case 'PENDING_APPROVAL':
        return 'Pending Approval';
      case 'ACTIVE':
        return 'Active';
      case 'EXTENSION_REQUESTED':
        return 'Extension Requested';
      case 'OVERDUE':
        return 'Overdue';
      case 'RETURNED':
        return 'Returned';
      case 'REJECTED':
        return 'Rejected';
      default:
        return status;
    }
  }
  switch (status) {
    case 'PENDING_APPROVAL':
      return 'Menunggu Persetujuan';
    case 'ACTIVE':
      return 'Dipinjam';
    case 'EXTENSION_REQUESTED':
      return 'Menunggu Perpanjangan';
    case 'OVERDUE':
      return 'Terlambat';
    case 'RETURNED':
      return 'Dikembalikan';
    case 'REJECTED':
      return 'Ditolak';
    default:
      return status;
  }
}

export async function exportLoansToCsv(
  loans: Loan[],
  bookMap: Map<string, Book>,
  finePerDay: number,
  isEn = false
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'PustakaFlow';
  workbook.created = new Date();

  const sheetName = isEn ? 'Loan Report' : 'Laporan Peminjaman';
  const sheet = workbook.addWorksheet(sheetName, {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  const headers = isEn
    ? [
        'Loan ID',
        'Book Title',
        'Member',
        'Member Code',
        'Status',
        'Requested At',
        'Borrowed At',
        'Due Date',
        'Returned At',
        'Extensions',
        'Est. Fine (IDR)',
      ]
    : [
        'ID Pinjaman',
        'Judul Buku',
        'Peminjam',
        'Kode Anggota',
        'Status',
        'Tanggal Diajukan',
        'Tanggal Dipinjam',
        'Jatuh Tempo',
        'Tanggal Kembali',
        'Perpanjangan',
        'Estimasi Denda (Rp)',
      ];

  const rows = loans.map((loan) => {
    const book = bookMap.get(loan.bookId);
    const overdue = isLoanOverdue(loan);
    const effectiveStatus = overdue ? 'OVERDUE' : loan.status;
    const fine =
      overdue && loan.dueDate
        ? Math.max(1, Math.abs(getDaysDelta(loan.dueDate))) * finePerDay
        : 0;
    return [
      loan.id,
      book?.title ?? loan.bookId,
      loan.userName,
      loan.memberCode,
      translateStatus(effectiveStatus, isEn),
      formatDateTime(loan.requestedAt, isEn),
      formatDateTime(loan.borrowedAt, isEn),
      formatDateTime(loan.dueDate, isEn),
      formatDateTime(loan.returnedAt, isEn),
      loan.extensionCount,
      fine,
    ];
  });

  const headerRow = sheet.addRow(headers);
  headerRow.height = 28;
  headerRow.eachCell((cell) => {
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0066CC' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      bottom: { style: 'medium', color: { argb: 'FF004C99' } },
    };
  });

  rows.forEach((values, idx) => {
    const row = sheet.addRow(values);
    row.height = 22;
    const isAlt = idx % 2 === 1;
    row.eachCell((cell, colNumber) => {
      cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF1D1D1F' } };
      if (isAlt) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F7FA' } };
      }
      cell.border = {
        bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
      };
      if (colNumber === 5 || colNumber === 10) {
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      } else if (colNumber === 11) {
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
        cell.numFmt = '#,##0';
      } else {
        cell.alignment = { vertical: 'middle', horizontal: 'left' };
      }
    });
  });

  sheet.columns.forEach((col, colIdx) => {
    let maxLen = headers[colIdx].length;
    for (const r of rows) {
      const len = String(r[colIdx] ?? '').length;
      if (len > maxLen) maxLen = len;
    }
    col.width = Math.min(48, Math.max(14, maxLen + 4));
  });

  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: Math.max(1, rows.length + 1), column: headers.length },
  };

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const dateStr = new Date().toISOString().slice(0, 10);
  link.download = `${isEn ? 'loan-report' : 'laporan-peminjaman'}-${dateStr}.xlsx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
