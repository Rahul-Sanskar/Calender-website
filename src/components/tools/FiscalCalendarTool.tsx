import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import {
  buildMonthMatrix,
  getDaysInMonth,
  getMonthName,
  getMonthSequence,
} from '../../lib/calendar/dateEngine';
import { bytesToBlob, triggerFileDownload } from '../../lib/export/icsExporter';
import type { PaperSizeId } from '../../lib/calendar/types';

interface FiscalPreset {
  id: string;
  label: string;
  region: string;
  startMonth: number;
  paper: PaperSizeId;
  note: string;
}

const FISCAL_PRESETS: FiscalPreset[] = [
  {
    id: 'us-federal',
    label: 'US Federal (Oct – Sep)',
    region: 'United States',
    startMonth: 10,
    paper: 'letter',
    note: 'Used by the US Federal Government and many US state agencies.',
  },
  {
    id: 'uk-in-ca',
    label: 'UK / India / Canada (Apr – Mar)',
    region: 'UK · India · Canada · Japan',
    startMonth: 4,
    paper: 'a4',
    note: 'Standard financial year for India, Canada federal, Japan, and UK corporate accounting.',
  },
  {
    id: 'au-nz',
    label: 'Australia / NZ (Jul – Jun)',
    region: 'Australia · New Zealand',
    startMonth: 7,
    paper: 'a4',
    note: 'Official Australian and New Zealand financial year running July 1 through June 30.',
  },
  {
    id: 'retail-feb',
    label: 'Retail Year (Feb – Jan)',
    region: 'Global Retail',
    startMonth: 2,
    paper: 'letter',
    note: 'Common retail accounting cycle capturing post-holiday returns inside Q4.',
  },
  {
    id: 'calendar-jan',
    label: 'Standard Corporate (Jan – Dec)',
    region: 'Global',
    startMonth: 1,
    paper: 'letter',
    note: 'Standard calendar-aligned fiscal year used across US and European corporations.',
  },
];

export const FiscalCalendarTool: React.FC = () => {
  const [presetId, setPresetId] = useState<string>('uk-in-ca');
  const [startYear, setStartYear] = useState<number>(2026);
  const [exporting, setExporting] = useState(false);

  const preset = FISCAL_PRESETS.find((p) => p.id === presetId) ?? FISCAL_PRESETS[0];

  const months = useMemo(
    () => getMonthSequence(startYear, preset.startMonth, 12),
    [startYear, preset.startMonth]
  );

  const quarters = useMemo(() => {
    return [0, 1, 2, 3].map((qIdx) => {
      const slice = months.slice(qIdx * 3, qIdx * 3 + 3);
      let totalDays = 0;
      let weekdays = 0;
      for (const m of slice) {
        const dCount = getDaysInMonth(m.year, m.month);
        totalDays += dCount;
        const mat = buildMonthMatrix(m.year, m.month, 'monday', 'en');
        weekdays += mat.weeks
          .flatMap((w) => w.days)
          .filter((d) => d.inCurrentMonth && !d.isWeekend).length;
      }
      return {
        label: `Q${qIdx + 1}`,
        range: `${getMonthName(slice[0].month, 'en').slice(0, 3)} ${slice[0].year} – ${getMonthName(
          slice[2].month,
          'en'
        ).slice(0, 3)} ${slice[2].year}`,
        totalDays,
        weekdays,
        months: slice,
      };
    });
  }, [months]);

  const fiscalTitle =
    preset.startMonth === 1
      ? `FY ${startYear}`
      : `FY ${startYear}–${String(startYear + 1).slice(-2)}`;

  const handleDownloadPdf = async () => {
    setExporting(true);
    try {
      const { generatePrintableCalendarPdf } = await import('../../lib/export/pdfEngine');
      const bytes = await generatePrintableCalendarPdf({
        year: startYear,
        startMonth: preset.startMonth,
        layout: 'yearly',
        paperSize: preset.paper,
        orientation: 'landscape',
        daySize: 'big',
        includeNotes: false,
        shadeWeekends: true,
        showGridLines: true,
        gridColor: 'gray',
        weekStartsOn: preset.paper === 'a4' ? 'monday' : 'sunday',
        showWeekNumbers: false,
        accent: 'cobalt',
        holidayCountry: 'NONE',
        locale: 'en',
        title: `${fiscalTitle} Fiscal Calendar (${preset.label})`,
      });
      triggerFileDownload(
        bytesToBlob(bytes, 'application/pdf'),
        `daypress-fiscal-calendar-${preset.id}-${startYear}.pdf`
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="no-print bg-white rounded-2xl border border-[#E4DFD5] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {FISCAL_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPresetId(p.id)}
                className={`px-3.5 py-2 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  p.id === presetId
                    ? 'bg-[#141413] text-[#FAF8F4]'
                    : 'bg-[#FAF8F4] border border-[#E4DFD5] text-[#57534E] hover:border-[#141413]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Fiscal start year"
              value={startYear}
              onChange={(e) => setStartYear(Number(e.target.value))}
              className="rounded-lg border border-[#DFD9CE] bg-[#FAF8F4] px-3 py-1.5 font-mono text-xs"
            >
              {[2025, 2026, 2027, 2028].map((y) => (
                <option key={y} value={y}>
                  Starts {y}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1E466E] hover:bg-[#163554] text-[#FAF8F4] text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{exporting ? 'Building PDF...' : `Download ${fiscalTitle} PDF`}</span>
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
        <p className="text-xs text-[#57534E]">
          <strong>{preset.region}:</strong> {preset.note}
        </p>
      </div>

      {/* Printable Quarterly Fiscal Breakdown */}
      <div className="print-full paper-grain bg-white rounded-2xl border border-[#DED8CE] paper-sheet-shadow p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b-2 border-[#141413]">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#1E466E]">
              {preset.label} · {preset.paper.toUpperCase()} Format
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#141413] mt-0.5">
              {fiscalTitle} Quarterly Fiscal Calendar
            </h2>
          </div>
          <span className="font-mono text-xs text-[#78716C] tabular-nums">
            {quarters.reduce((s, q) => s + q.totalDays, 0)} Days ·{' '}
            {quarters.reduce((s, q) => s + q.weekdays, 0)} Business Weekdays
          </span>
        </div>

        {/* 4 Quarter Cards with Mini Month Grids */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {quarters.map((q) => (
            <div key={q.label} className="rounded-xl border border-[#E4DFD5] bg-[#FAF8F4]/55 p-4 space-y-3">
              <div className="flex items-baseline justify-between border-b border-[#1E466E] pb-1.5">
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-xs font-bold text-[#1E466E]">{q.label}</span>
                  <span className="font-serif text-xl text-[#141413]">{q.range}</span>
                </div>
                <span className="font-mono text-[10px] text-[#78716C] tabular-nums">
                  {q.weekdays} wkdays · {q.totalDays}d
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {q.months.map((m) => {
                  const mat = buildMonthMatrix(
                    m.year,
                    m.month,
                    preset.paper === 'a4' ? 'monday' : 'sunday',
                    'en'
                  );
                  return (
                    <div key={`${m.year}-${m.month}`} className="bg-white rounded-lg border border-[#ECE7DF] p-2">
                      <div className="font-serif text-sm text-[#141413] mb-1">
                        {mat.shortMonthName} {m.year}
                      </div>
                      <div className="grid grid-cols-7 text-center font-mono text-[7.5px] text-[#8C867C] mb-0.5">
                        {mat.shortWeekdayLabels.map((l, i) => (
                          <span key={i}>{l[0]}</span>
                        ))}
                      </div>
                      <div className="grid grid-cols-7 text-center text-[9px] tabular-nums gap-y-0.5">
                        {mat.weeks.flatMap((wk) =>
                          wk.days.map((c) => (
                            <span
                              key={c.dateKey}
                              className={
                                !c.inCurrentMonth
                                  ? 'opacity-0'
                                  : c.isWeekend
                                    ? 'text-[#8C867C]'
                                    : 'text-[#141413] font-medium'
                              }
                            >
                              {c.day}
                            </span>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
