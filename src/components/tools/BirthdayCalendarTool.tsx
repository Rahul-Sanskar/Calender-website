import React, { useEffect, useState } from 'react';
import { CalendarHeart, Download, Plus, Printer, Sliders, Trash2 } from 'lucide-react';
import { MONTH_NAMES } from '../../lib/calendar/dateEngine';
import { bytesToBlob, triggerFileDownload } from '../../lib/export/icsExporter';

const STORAGE_KEY = 'daypress_birthday_calendar_v1';

interface BirthdayEntry {
  id: string;
  month: number; // 1-12
  day: number; // 1-31
  name: string;
  category: 'Birthday' | 'Anniversary';
  birthYear?: number;
}

const SAMPLE_ENTRIES: BirthdayEntry[] = [
  { id: 'b-1', month: 1, day: 14, name: 'Maya Chen', category: 'Birthday', birthYear: 1994 },
  { id: 'b-2', month: 3, day: 22, name: 'Mom & Dad', category: 'Anniversary', birthYear: 1989 },
  { id: 'b-3', month: 6, day: 8, name: 'Lucas Rivera', category: 'Birthday', birthYear: 2019 },
  { id: 'b-4', month: 9, day: 19, name: 'Elena Morales', category: 'Birthday', birthYear: 1991 },
  { id: 'b-5', month: 11, day: 4, name: 'Grandpa Arthur', category: 'Birthday', birthYear: 1948 },
];

export const BirthdayCalendarTool: React.FC = () => {
  const [entries, setEntries] = useState<BirthdayEntry[]>(SAMPLE_ENTRIES);
  const [targetYear, setTargetYear] = useState(2027);
  const [month, setMonth] = useState(1);
  const [day, setDay] = useState(15);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<'Birthday' | 'Anniversary'>('Birthday');
  const [birthYear, setBirthYear] = useState('');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setEntries(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  const persist = (next: BirthdayEntry[]) => {
    setEntries(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const yr = Number(birthYear);
    persist([
      ...entries,
      {
        id: `b-${Date.now()}`,
        month,
        day: Math.min(31, Math.max(1, day)),
        name: name.trim(),
        category,
        birthYear: yr >= 1900 && yr <= 2100 ? yr : undefined,
      },
    ]);
    setName('');
    setBirthYear('');
  };

  const handleExportPdf = async () => {
    setExporting(true);
    try {
      const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
      const pdf = await PDFDocument.create();
      const page = pdf.addPage([612, 792]); // US Letter Portrait
      const serif = await pdf.embedFont(StandardFonts.TimesRomanBold);
      const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
      const reg = await pdf.embedFont(StandardFonts.Helvetica);

      const m = 34;
      const ink = rgb(0.08, 0.08, 0.08);
      const vermilion = rgb(0.78, 0.24, 0.17);
      const gray = rgb(0.84, 0.82, 0.78);

      page.drawText(`Perpetual Birthday & Anniversary Calendar (${targetYear})`, {
        x: m,
        y: 792 - m - 22,
        size: 19,
        font: serif,
        color: ink,
      });
      page.drawLine({
        start: { x: m, y: 792 - m - 32 },
        end: { x: 612 - m, y: 792 - m - 32 },
        thickness: 1.5,
        color: vermilion,
      });

      const cols = 3;
      const rows = 4;
      const gap = 14;
      const cw = (612 - m * 2 - gap * (cols - 1)) / cols;
      const ch = (792 - m * 2 - 46 - gap * (rows - 1)) / rows;

      MONTH_NAMES.en.forEach((mName, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const bx = m + col * (cw + gap);
        const by = 792 - m - 46 - (row + 1) * ch - row * gap;

        page.drawRectangle({ x: bx, y: by, width: cw, height: ch, borderColor: gray, borderWidth: 0.7 });
        page.drawText(mName.toUpperCase(), {
          x: bx + 8,
          y: by + ch - 18,
          size: 9.5,
          font: bold,
          color: vermilion,
        });

        const monthItems = entries
          .filter((e) => e.month === idx + 1)
          .sort((a, b) => a.day - b.day);

        let ly = by + ch - 34;
        monthItems.slice(0, 7).forEach((item) => {
          const age = item.birthYear ? ` (${targetYear - item.birthYear})` : '';
          const line = `${String(item.day).padStart(2, '0')} · ${item.name}${age}`.replace(/[^\x20-\xFF]/g, '');
          page.drawText(line.slice(0, 26), {
            x: bx + 8,
            y: ly,
            size: 8.5,
            font: reg,
            color: ink,
          });
          ly -= 15;
        });
      });

      const bytes = await pdf.save();
      triggerFileDownload(bytesToBlob(bytes, 'application/pdf'), `daypress-birthday-calendar-${targetYear}.pdf`);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Add Entry Form + Actions */}
      <div className="no-print bg-white rounded-2xl border border-[#E4DFD5] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CalendarHeart className="w-4 h-4 text-[#C83E2B]" />
            <span className="font-semibold text-sm text-[#141413]">
              Add Birthday or Anniversary
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Target year for age calculation"
              value={targetYear}
              onChange={(e) => setTargetYear(Number(e.target.value))}
              className="rounded-lg border border-[#DFD9CE] bg-[#FAF8F4] px-2.5 py-1.5 font-mono text-xs"
            >
              {[2026, 2027, 2028, 2029].map((y) => (
                <option key={y} value={y}>
                  Ages in {y}
                </option>
              ))}
            </select>
            <a
              href="/studio?template=perpetual-birthday-keepsake"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#141413] text-xs font-semibold text-[#141413] hover:bg-[#141413] hover:text-[#FAF8F4]"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Photo Birthday Studio</span>
            </a>
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#141413] hover:bg-[#2B2926] text-[#FAF8F4] text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{exporting ? 'Building PDF...' : 'Download PDF'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#C83E2B] hover:bg-[#A62F1F] text-[#FAF8F4] text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="sm:col-span-2 rounded-xl border border-[#DFD9CE] bg-[#FAF8F4] px-2.5 py-2 text-xs"
          >
            {MONTH_NAMES.en.map((m, i) => (
              <option key={m} value={i + 1}>
                {m}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={1}
            max={31}
            value={day}
            onChange={(e) => setDay(Number(e.target.value))}
            aria-label="Day"
            className="sm:col-span-1 rounded-xl border border-[#DFD9CE] bg-[#FAF8F4] px-2.5 py-2 font-mono text-xs"
          />
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name (e.g., Sarah Miller)"
            className="sm:col-span-4 rounded-xl border border-[#DFD9CE] bg-[#FAF8F4] px-3 py-2 text-xs"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as 'Birthday' | 'Anniversary')}
            className="sm:col-span-2 rounded-xl border border-[#DFD9CE] bg-[#FAF8F4] px-2.5 py-2 text-xs"
          >
            <option value="Birthday">Birthday</option>
            <option value="Anniversary">Anniversary</option>
          </select>
          <input
            type="number"
            min={1900}
            max={2100}
            value={birthYear}
            onChange={(e) => setBirthYear(e.target.value)}
            placeholder="Year (opt.)"
            className="sm:col-span-1 rounded-xl border border-[#DFD9CE] bg-[#FAF8F4] px-2 py-2 font-mono text-xs"
          />
          <button
            type="submit"
            className="sm:col-span-2 rounded-xl bg-[#C83E2B] hover:bg-[#A62F1F] text-[#FAF8F4] text-xs font-semibold inline-flex items-center justify-center gap-1 py-2 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Date</span>
          </button>
        </form>
      </div>

      {/* Printable 12-Month Perpetual Birthday Sheet */}
      <div className="print-full paper-grain bg-white rounded-2xl border border-[#DED8CE] paper-sheet-shadow p-6 sm:p-9">
        <div className="flex items-baseline justify-between pb-4 mb-6 border-b-2 border-[#141413]">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C83E2B]">
              Perpetual Keepsake Sheet · Auto-Saved Locally
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#141413] mt-0.5">
              Birthdays &amp; Anniversaries
            </h2>
          </div>
          <span className="font-mono text-xs text-[#78716C] tabular-nums">
            {entries.length} Saved Dates
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {MONTH_NAMES.en.map((mName, idx) => {
            const list = entries
              .filter((e) => e.month === idx + 1)
              .sort((a, b) => a.day - b.day);
            return (
              <div
                key={mName}
                className="rounded-xl border border-[#E4DFD5] bg-[#FAF8F4]/55 p-4 min-h-[145px] flex flex-col"
              >
                <div className="flex items-baseline justify-between border-b border-[#C83E2B] pb-1.5 mb-2.5">
                  <h3 className="font-serif text-xl text-[#141413]">{mName}</h3>
                  <span className="font-mono text-[10px] text-[#8C867C]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                </div>

                {list.length === 0 ? (
                  <p className="text-xs text-[#A6A095] italic mt-1">Space for handwritten dates</p>
                ) : (
                  <ul className="space-y-1.5 text-xs">
                    {list.map((item) => {
                      const turns =
                        item.birthYear && targetYear >= item.birthYear
                          ? targetYear - item.birthYear
                          : null;
                      return (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-2 py-0.5 border-b border-[#EFECE4]"
                        >
                          <div className="min-w-0 flex items-center gap-2">
                            <span className="font-mono font-semibold text-[#C83E2B] tabular-nums w-5">
                              {String(item.day).padStart(2, '0')}
                            </span>
                            <span className="font-medium text-[#141413] truncate">{item.name}</span>
                            {turns !== null && (
                              <span className="font-mono text-[10px] text-[#78716C]">
                                ({item.category === 'Anniversary' ? `${turns}y` : `turns ${turns}`})
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => persist(entries.filter((x) => x.id !== item.id))}
                            aria-label={`Remove ${item.name}`}
                            className="no-print text-[#9A948A] hover:text-[#C83E2B] cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
