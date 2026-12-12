import React, { useEffect, useMemo, useState } from 'react';
import { Check, Download, Plus, Printer, RotateCcw, Trash2 } from 'lucide-react';
import { getDaysInMonth, getMonthName, MONTH_NAMES } from '../../lib/calendar/dateEngine';
import { bytesToBlob, triggerFileDownload } from '../../lib/export/icsExporter';

const STORAGE_KEY = 'daypress_habit_tracker_v1';

interface HabitRow {
  id: string;
  name: string;
  checkedDays: number[];
}

const DEFAULT_HABITS: HabitRow[] = [
  { id: 'hb-1', name: 'Morning Walk (30 min)', checkedDays: [1, 2, 3, 5, 6, 8, 9] },
  { id: 'hb-2', name: 'Read 20 Pages', checkedDays: [1, 2, 4, 5, 7, 8, 10] },
  { id: 'hb-3', name: 'Drink 2L Water', checkedDays: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
  { id: 'hb-4', name: 'Deep Work (2 Hours)', checkedDays: [2, 3, 4, 6, 9, 10] },
  { id: 'hb-5', name: 'Screen-Free Before Bed', checkedDays: [1, 3, 5, 8] },
];

export const HabitTrackerTool: React.FC = () => {
  const [year, setYear] = useState(2027);
  const [month, setMonth] = useState(1);
  const [habits, setHabits] = useState<HabitRow[]>(DEFAULT_HABITS);
  const [newHabit, setNewHabit] = useState('');
  const [blankForPrint, setBlankForPrint] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) setHabits(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  const persist = (next: HabitRow[]) => {
    setHabits(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const daysInMonth = useMemo(() => getDaysInMonth(year, month), [year, month]);
  const dayNumbers = useMemo(
    () => Array.from({ length: daysInMonth }, (_, i) => i + 1),
    [daysInMonth]
  );

  const dayLetters = useMemo(
    () =>
      dayNumbers.map((d) => {
        const dow = new Date(Date.UTC(year, month - 1, d)).getUTCDay();
        return ['S', 'M', 'T', 'W', 'T', 'F', 'S'][dow];
      }),
    [year, month, dayNumbers]
  );

  const toggleDay = (habitId: string, day: number) => {
    persist(
      habits.map((h) => {
        if (h.id !== habitId) return h;
        const exists = h.checkedDays.includes(day);
        return {
          ...h,
          checkedDays: exists
            ? h.checkedDays.filter((x) => x !== day)
            : [...h.checkedDays, day].sort((a, b) => a - b),
        };
      })
    );
  };

  const handleAddHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHabit.trim()) return;
    persist([...habits, { id: `hb-${Date.now()}`, name: newHabit.trim(), checkedDays: [] }]);
    setNewHabit('');
  };

  const handleExportPdf = async () => {
    setExporting(true);
    try {
      const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
      const pdf = await PDFDocument.create();
      const page = pdf.addPage([792, 612]); // Landscape US Letter
      const serif = await pdf.embedFont(StandardFonts.TimesRomanBold);
      const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
      const reg = await pdf.embedFont(StandardFonts.Helvetica);

      const m = 34;
      const totalW = 792 - m * 2;
      const ink = rgb(0.08, 0.08, 0.08);
      const forest = rgb(0.18, 0.32, 0.25);
      const gray = rgb(0.8, 0.78, 0.74);

      page.drawText(`${getMonthName(month, 'en')} ${year} Habit Tracker`, {
        x: m,
        y: 612 - m - 24,
        size: 24,
        font: serif,
        color: ink,
      });
      page.drawLine({
        start: { x: m, y: 612 - m - 34 },
        end: { x: 792 - m, y: 612 - m - 34 },
        thickness: 1.5,
        color: forest,
      });

      const labelW = 165;
      const cellW = (totalW - labelW) / daysInMonth;
      const headerY = 612 - m - 56;
      const rowH = Math.min(34, Math.max(20, (headerY - m - 26) / Math.max(8, habits.length)));

      // Day headers
      dayNumbers.forEach((d, i) => {
        const cx = m + labelW + i * cellW;
        page.drawText(dayLetters[i], {
          x: cx + cellW * 0.28,
          y: headerY + 11,
          size: 6.5,
          font: bold,
          color: rgb(0.5, 0.48, 0.45),
        });
        page.drawText(String(d), {
          x: cx + (d > 9 ? 2.5 : 4.5),
          y: headerY,
          size: 7.5,
          font: bold,
          color: ink,
        });
      });

      // Rows (pad up to at least 10 rows for clean pen-and-paper space)
      const totalRows = Math.max(10, habits.length);
      for (let r = 0; r < totalRows; r++) {
        const rowY = headerY - 8 - (r + 1) * rowH;
        const h = habits[r];
        page.drawRectangle({ x: m, y: rowY, width: labelW, height: rowH, borderColor: gray, borderWidth: 0.6 });
        if (h) {
          page.drawText(h.name.replace(/[^\x20-\xFF]/g, '').slice(0, 26), {
            x: m + 7,
            y: rowY + rowH * 0.36,
            size: 9,
            font: reg,
            color: ink,
          });
        }
        dayNumbers.forEach((d, i) => {
          const cx = m + labelW + i * cellW;
          const isChecked = !blankForPrint && h?.checkedDays.includes(d);
          if (isChecked) {
            page.drawRectangle({ x: cx + 2, y: rowY + 2, width: cellW - 4, height: rowH - 4, color: forest });
          }
          page.drawRectangle({ x: cx, y: rowY, width: cellW, height: rowH, borderColor: gray, borderWidth: 0.5 });
        });
      }

      const bytes = await pdf.save();
      triggerFileDownload(
        bytesToBlob(bytes, 'application/pdf'),
        `daypress-habit-tracker-${getMonthName(month, 'en').toLowerCase()}-${year}.pdf`
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="no-print bg-white rounded-2xl border border-[#E4DFD5] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Select month"
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="rounded-xl border border-[#DFD9CE] bg-[#FAF8F4] px-3 py-1.5 text-xs font-medium"
          >
            {MONTH_NAMES.en.map((m, i) => (
              <option key={m} value={i + 1}>
                {m}
              </option>
            ))}
          </select>
          <select
            aria-label="Select year"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="rounded-xl border border-[#DFD9CE] bg-[#FAF8F4] px-3 py-1.5 font-mono text-xs"
          >
            {[2025, 2026, 2027, 2028].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <label className="inline-flex items-center gap-2 text-xs text-[#57534E] cursor-pointer ml-1">
            <input
              type="checkbox"
              checked={blankForPrint}
              onChange={(e) => setBlankForPrint(e.target.checked)}
              className="accent-[#2F5241]"
            />
            <span>Export blank checkboxes for pen &amp; paper</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => persist(DEFAULT_HABITS)}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-full border border-[#DFD9CE] text-xs text-[#57534E] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#2F5241] hover:bg-[#234032] text-[#FAF8F4] text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{exporting ? 'Building PDF...' : 'Download Vector PDF'}</span>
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

      {/* Printable Habit Grid */}
      <div className="print-full paper-grain bg-white rounded-2xl border border-[#DED8CE] paper-sheet-shadow p-5 sm:p-7 overflow-x-auto">
        <div className="flex items-baseline justify-between pb-3 mb-4 border-b-2 border-[#141413]">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#2F5241]">
              Monthly Consistency Sheet · {daysInMonth} Days
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#141413] mt-0.5">
              {getMonthName(month, 'en')} {year} Habit Tracker
            </h2>
          </div>
          <span className="font-mono text-[11px] text-[#78716C]">DAYPRESS.APP</span>
        </div>

        <table className="w-full border-collapse min-w-[820px] text-xs">
          <thead>
            <tr>
              <th className="text-left pb-2 pr-3 font-mono text-[10px] uppercase tracking-wider text-[#78716C] w-52">
                Daily Habit
              </th>
              {dayNumbers.map((d, i) => (
                <th key={d} className="pb-2 text-center font-mono text-[9.5px] text-[#57534E]">
                  <div className="text-[8px] text-[#9A948A]">{dayLetters[i]}</div>
                  <div>{d}</div>
                </th>
              ))}
              <th className="no-print pb-2 pl-2 text-right font-mono text-[10px] text-[#78716C] w-16">
                Rate
              </th>
              <th className="no-print w-8" />
            </tr>
          </thead>
          <tbody>
            {habits.map((h) => {
              const completed = h.checkedDays.filter((d) => d <= daysInMonth).length;
              const pct = Math.round((completed / daysInMonth) * 100);
              return (
                <tr key={h.id} className="border-t border-[#E6E0D6]">
                  <td className="py-2 pr-3 font-medium text-[#141413]">{h.name}</td>
                  {dayNumbers.map((d) => {
                    const checked = !blankForPrint && h.checkedDays.includes(d);
                    return (
                      <td key={d} className="p-0.5 text-center">
                        <button
                          type="button"
                          onClick={() => toggleDay(h.id, d)}
                          aria-label={`${h.name} day ${d}`}
                          className={`w-6 h-6 rounded border inline-flex items-center justify-center transition-colors cursor-pointer ${
                            checked
                              ? 'bg-[#2F5241] border-[#2F5241] text-white'
                              : 'bg-[#FAF8F4] border-[#DFD9CE] hover:border-[#2F5241]'
                          }`}
                        >
                          {checked && <Check className="w-3.5 h-3.5" />}
                        </button>
                      </td>
                    );
                  })}
                  <td className="no-print pl-2 text-right font-mono text-[11px] font-semibold text-[#2F5241] tabular-nums">
                    {pct}%
                  </td>
                  <td className="no-print text-center">
                    <button
                      type="button"
                      onClick={() => persist(habits.filter((x) => x.id !== h.id))}
                      aria-label={`Remove ${h.name}`}
                      className="text-[#9A948A] hover:text-[#C83E2B] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add Habit Form */}
      <form
        onSubmit={handleAddHabit}
        className="no-print bg-white rounded-2xl border border-[#E4DFD5] p-4 flex flex-wrap items-center gap-3"
      >
        <input
          type="text"
          value={newHabit}
          onChange={(e) => setNewHabit(e.target.value)}
          placeholder="Add a new daily habit (e.g., Meditate 10 min, Guitar practice)..."
          className="w-full sm:flex-1 sm:min-w-[220px] rounded-xl border border-[#DFD9CE] bg-[#FAF8F4] px-3.5 py-2 text-xs text-[#141413]"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#141413] hover:bg-[#2F5241] text-[#FAF8F4] text-xs font-semibold transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Habit Row</span>
        </button>
      </form>
    </div>
  );
};
