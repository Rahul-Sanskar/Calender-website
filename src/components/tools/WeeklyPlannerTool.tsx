import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Printer, Sliders, Trash2 } from 'lucide-react';
import { buildWeekSlice, CALENDAR_LOCALES, isRtlLocale } from '../../lib/calendar/dateEngine';
import { COUNTRY_OPTIONS, getHolidayMapForYear } from '../../lib/calendar/holidays';
import { bytesToBlob, triggerFileDownload } from '../../lib/export/icsExporter';
import type { CountryCode, LocaleCode, WeekStart } from '../../lib/calendar/types';

const STORAGE_KEY = 'daypress_weekly_planner_v1';

interface WeeklyData {
  dayNotes: Record<string, string>;
  weeklyGoals: string;
}

export const WeeklyPlannerTool: React.FC = () => {
  const [anchorDate, setAnchorDate] = useState<string>('2026-12-14');
  const [weekStartsOn, setWeekStartsOn] = useState<WeekStart>('monday');
  const [holidayCountry, setHolidayCountry] = useState<CountryCode>('US');
  const [locale, setLocale] = useState<LocaleCode>('en');
  const [data, setData] = useState<WeeklyData>({ dayNotes: {}, weeklyGoals: '' });
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setData(JSON.parse(raw));
    } catch {
      // ignore
    }
  }, []);

  const persist = (next: WeeklyData) => {
    setData(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const [ay, am, ad] = anchorDate.split('-').map(Number);
  const week = useMemo(
    () => buildWeekSlice(ay || 2026, am || 12, ad || 14, weekStartsOn, locale),
    [ay, am, ad, weekStartsOn, locale]
  );

  const holidays = useMemo(
    () => ({
      ...getHolidayMapForYear(week.days[0].year, holidayCountry),
      ...getHolidayMapForYear(week.days[6].year, holidayCountry),
    }),
    [week.days, holidayCountry]
  );

  const stepWeek = (deltaDays: number) => {
    const dt = new Date(Date.UTC(ay, am - 1, ad + deltaDays));
    const y = dt.getUTCFullYear();
    const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const d = String(dt.getUTCDate()).padStart(2, '0');
    setAnchorDate(`${y}-${m}-${d}`);
  };

  const handleExportPdf = async () => {
    setExporting(true);
    try {
      const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
      const pdf = await PDFDocument.create();
      const page = pdf.addPage([792, 612]); // US Letter Landscape
      const serif = await pdf.embedFont(StandardFonts.TimesRomanBold);
      const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
      const reg = await pdf.embedFont(StandardFonts.Helvetica);

      const m = 34;
      const w = 792 - m * 2;
      const ink = rgb(0.08, 0.08, 0.08);
      const vermilion = rgb(0.78, 0.24, 0.17);
      const gray = rgb(0.8, 0.78, 0.74);

      const safeWinAnsi = (str: string, fallback = '') => {
        const clean = str
          .replace(/[\u2013\u2014]/g, '-')
          .replace(/[^\x20-\xFF]/g, '')
          .trim();
        return clean || fallback;
      };

      const enWeekFallback = buildWeekSlice(ay || 2026, am || 12, ad || 14, weekStartsOn, 'en');

      page.drawText(safeWinAnsi(`Weekly Planner: ${week.rangeLabel}`, `Weekly Planner: ${enWeekFallback.rangeLabel}`), {
        x: m,
        y: 612 - m - 22,
        size: 22,
        font: serif,
        color: ink,
      });
      page.drawText(`ISO WEEK ${week.isoWeek}`, {
        x: 792 - m - 75,
        y: 612 - m - 18,
        size: 10,
        font: bold,
        color: vermilion,
      });
      page.drawLine({
        start: { x: m, y: 612 - m - 32 },
        end: { x: 792 - m, y: 612 - m - 32 },
        thickness: 1.5,
        color: vermilion,
      });

      const colW = w / 7;
      const topY = 612 - m - 46;
      const bottomY = m + 88;
      const colH = topY - bottomY;

      week.days.forEach((cell, idx) => {
        const cx = m + idx * colW;
        if (cell.isWeekend) {
          page.drawRectangle({ x: cx, y: bottomY, width: colW, height: colH, color: rgb(0.97, 0.96, 0.94) });
        }
        page.drawRectangle({ x: cx, y: bottomY, width: colW, height: colH, borderColor: gray, borderWidth: 0.7 });
        page.drawText(
          safeWinAnsi(
            week.weekdayLabels[idx].slice(0, 3).toUpperCase(),
            enWeekFallback.weekdayLabels[idx].slice(0, 3).toUpperCase()
          ),
          {
            x: cx + 7,
            y: topY - 16,
            size: 8.5,
            font: bold,
            color: rgb(0.45, 0.43, 0.4),
          }
        );
        page.drawText(String(cell.day), {
          x: cx + 7,
          y: topY - 36,
          size: 18,
          font: serif,
          color: holidays[cell.dateKey]?.length ? vermilion : ink,
        });

        // Lined slots + user notes
        let ly = topY - 56;
        const hol = holidays[cell.dateKey]?.[0];
        if (hol) {
          page.drawText(hol.name.slice(0, 16), { x: cx + 7, y: ly, size: 7.5, font: bold, color: vermilion });
          ly -= 14;
        }
        const lines = (data.dayNotes[cell.dateKey] ?? '').split('\n').filter(Boolean);
        lines.slice(0, 12).forEach((ln) => {
          if (ly > bottomY + 12) {
            page.drawText(ln.replace(/[^\x20-\xFF]/g, '').slice(0, 18), { x: cx + 7, y: ly, size: 8, font: reg, color: ink });
            ly -= 16;
          }
        });
        for (let ruleY = topY - 64; ruleY > bottomY + 10; ruleY -= 22) {
          page.drawLine({
            start: { x: cx + 6, y: ruleY },
            end: { x: cx + colW - 6, y: ruleY },
            thickness: 0.4,
            color: gray,
          });
        }
      });

      // Weekly Priorities box at bottom
      page.drawRectangle({
        x: m,
        y: m + 12,
        width: w,
        height: 64,
        color: rgb(0.98, 0.97, 0.95),
        borderColor: gray,
        borderWidth: 0.8,
      });
      page.drawText('TOP WEEKLY PRIORITIES & NOTES', {
        x: m + 10,
        y: m + 60,
        size: 8.5,
        font: bold,
        color: vermilion,
      });
      const goalLines = (data.weeklyGoals || '').split('\n').slice(0, 3);
      goalLines.forEach((g, i) => {
        page.drawText(g.replace(/[^\x20-\xFF]/g, '').slice(0, 110), {
          x: m + 10,
          y: m + 44 - i * 13,
          size: 8.5,
          font: reg,
          color: ink,
        });
      });

      const bytes = await pdf.save();
      triggerFileDownload(bytesToBlob(bytes, 'application/pdf'), `daypress-weekly-planner-w${week.isoWeek}.pdf`);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="no-print bg-white rounded-2xl border border-[#E4DFD5] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-full border border-[#DFD9CE] bg-[#FAF8F4] p-0.5">
            <button
              type="button"
              onClick={() => stepWeek(-7)}
              aria-label="Previous week"
              className="w-8 h-8 rounded-full hover:bg-white flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="date"
              aria-label="Choose week date"
              value={anchorDate}
              onChange={(e) => e.target.value && setAnchorDate(e.target.value)}
              className="bg-transparent px-2 py-1 font-mono text-xs text-[#141413] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => stepWeek(7)}
              aria-label="Next week"
              className="w-8 h-8 rounded-full hover:bg-white flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="inline-flex rounded-full bg-[#F4F0E8] p-0.5 text-xs">
            {(['monday', 'sunday'] as const).map((ws) => (
              <button
                key={ws}
                type="button"
                onClick={() => setWeekStartsOn(ws)}
                className={`px-3 py-1 rounded-full capitalize cursor-pointer ${
                  weekStartsOn === ws ? 'bg-[#141413] text-[#FAF8F4]' : 'text-[#57534E]'
                }`}
              >
                {ws}
              </button>
            ))}
          </div>

          <select
            aria-label="Calendar language"
            value={locale}
            onChange={(e) => setLocale(e.target.value as LocaleCode)}
            className="rounded-lg border border-[#DFD9CE] bg-[#FAF8F4] px-2.5 py-1.5 text-xs"
          >
            {CALENDAR_LOCALES.map((loc) => (
              <option key={loc.code} value={loc.code}>
                {loc.nativeName === loc.name ? loc.name : `${loc.nativeName} (${loc.name})`}
              </option>
            ))}
          </select>

          <select
            aria-label="Holidays country"
            value={holidayCountry}
            onChange={(e) => setHolidayCountry(e.target.value as CountryCode)}
            className="rounded-lg border border-[#DFD9CE] bg-[#FAF8F4] px-2.5 py-1.5 text-xs"
          >
            {COUNTRY_OPTIONS.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => persist({ dayNotes: {}, weeklyGoals: '' })}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-full border border-[#DFD9CE] text-xs text-[#57534E] hover:text-[#C83E2B] cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
          <a
            href="/studio?template=executive-weekly-sprint"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#141413] text-xs font-semibold text-[#141413] hover:bg-[#141413] hover:text-[#FAF8F4]"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Customize in Studio</span>
          </a>
          <button
            type="button"
            onClick={handleExportPdf}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#141413] hover:bg-[#2B2926] text-[#FAF8F4] text-xs font-semibold cursor-pointer disabled:opacity-50"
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

      {/* Printable 7-Day Planner Sheet */}
      <div
        dir={isRtlLocale(locale) ? 'rtl' : 'ltr'}
        className="print-full paper-grain bg-white rounded-2xl border border-[#DED8CE] paper-sheet-shadow p-5 sm:p-8 space-y-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b-2 border-[#141413]">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C83E2B]">
              Printable Weekly Planner · ISO Week {week.isoWeek}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#141413] mt-0.5">
              {week.rangeLabel}
            </h2>
          </div>
          <span className="font-mono text-[11px] text-[#78716C]">
            Click any column to type daily tasks
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 border-t border-l border-[#D8D2C7]">
          {week.days.map((cell, idx) => {
            const hol = holidays[cell.dateKey]?.[0];
            return (
              <div
                key={cell.dateKey}
                className={`min-h-[240px] lg:min-h-[340px] p-3 border-r border-b border-[#D8D2C7] flex flex-col ${
                  cell.isWeekend ? 'bg-[#FAF8F4]' : 'bg-white'
                }`}
              >
                <div className="flex items-baseline justify-between pb-2 mb-2 border-b border-[#EFECE4]">
                  <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#78716C]">
                    {week.weekdayLabels[idx].slice(0, 3)}
                  </span>
                  <span
                    className={`font-serif text-2xl leading-none tabular-nums ${
                      hol || cell.isToday ? 'text-[#C83E2B]' : 'text-[#141413]'
                    }`}
                  >
                    {cell.day}
                  </span>
                </div>
                {hol && (
                  <div className="text-[10.5px] font-semibold text-[#C83E2B] mb-1.5">
                    {hol.name}
                  </div>
                )}
                <textarea
                  value={data.dayNotes[cell.dateKey] ?? ''}
                  onChange={(e) =>
                    persist({
                      ...data,
                      dayNotes: { ...data.dayNotes, [cell.dateKey]: e.target.value },
                    })
                  }
                  placeholder="• Priority..."
                  className="w-full flex-1 bg-transparent text-xs leading-6 text-[#141413] resize-none focus:outline-none placeholder:text-[#C4BEB3]"
                />
              </div>
            );
          })}
        </div>

        {/* Bottom Priorities Band */}
        <div className="rounded-xl bg-[#FAF8F4] border border-[#E4DFD5] p-4">
          <label className="block font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#C83E2B] mb-1.5">
            Top Weekly Priorities & Reflection
          </label>
          <textarea
            rows={2}
            value={data.weeklyGoals}
            onChange={(e) => persist({ ...data, weeklyGoals: e.target.value })}
            placeholder="Write your 3 main outcomes for this week..."
            className="w-full bg-transparent text-sm text-[#141413] resize-none focus:outline-none placeholder:text-[#A6A095]"
          />
        </div>
      </div>
    </div>
  );
};
