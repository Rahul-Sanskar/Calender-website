import type { HolidayItem } from '../calendar/types';
import type { NotesMap } from '../storage/calendarStorage';

function escapeIcsText(str: string): string {
  return str
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function toIcsDate(dateKey: string): string {
  return dateKey.replace(/-/g, '');
}

function nextIcsDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + 1));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}${mm}${dd}`;
}

export function buildIcsContent(
  calendarName: string,
  notes: NotesMap,
  holidays: HolidayItem[] = []
): string {
  const nowStamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Daypress//Printable Calendar Platform//EN',
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${escapeIcsText(calendarName)}`,
  ];

  for (const [dateKey, text] of Object.entries(notes)) {
    const trimmed = text.trim();
    if (!trimmed) continue;
    const firstLine = trimmed.split('\n')[0];
    lines.push(
      'BEGIN:VEVENT',
      `UID:note-${dateKey}@daypress.app`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART;VALUE=DATE:${toIcsDate(dateKey)}`,
      `DTEND;VALUE=DATE:${nextIcsDate(dateKey)}`,
      `SUMMARY:${escapeIcsText(firstLine)}`,
      `DESCRIPTION:${escapeIcsText(trimmed)}`,
      'END:VEVENT'
    );
  }

  for (const h of holidays) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:holiday-${h.id}@daypress.app`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART;VALUE=DATE:${toIcsDate(h.date)}`,
      `DTEND;VALUE=DATE:${nextIcsDate(h.date)}`,
      `SUMMARY:${escapeIcsText(h.name)}`,
      `DESCRIPTION:${escapeIcsText(h.description)}`,
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function bytesToBlob(bytes: Uint8Array, mimeType: string): Blob {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy.buffer], { type: mimeType });
}

export function triggerFileDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
