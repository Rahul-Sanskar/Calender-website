import React, { useState } from 'react';
import { Check, Download, FileSpreadsheet } from 'lucide-react';
import { CalendarPaperPreview } from '../calendar/CalendarPaperPreview';
import { CALENDAR_LOCALES } from '../../lib/calendar/dateEngine';
import { COUNTRY_OPTIONS } from '../../lib/calendar/holidays';
import { bytesToBlob, triggerFileDownload } from '../../lib/export/icsExporter';
import type {
  CountryCode,
  LocaleCode,
  Orientation,
  PaperSizeId,
  WeekStart,
} from '../../lib/calendar/types';

export const ExcelCalendarTool: React.FC = () => {
  const [year, setYear] = useState(2026);
  const [paperSize, setPaperSize] = useState<PaperSizeId>('letter');
  const [orientation, setOrientation] = useState<Orientation>('landscape');
  const [weekStartsOn, setWeekStartsOn] = useState<WeekStart>('sunday');
  const [holidayCountry, setHolidayCountry] = useState<CountryCode>('US');
  const [locale, setLocale] = useState<LocaleCode>('en');
  const [shadeWeekends, setShadeWeekends] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);

  const excelPapers: Array<{ id: PaperSizeId; label: string; sub: string }> = [
    { id: 'letter', label: 'US Letter', sub: '8.5 × 11 in' },
    { id: 'a4', label: 'ISO A4', sub: '210 × 297 mm' },
    { id: 'legal', label: 'US Legal', sub: '8.5 × 14 in' },
    { id: '11x17', label: 'Ledger / Tabloid', sub: '11 × 17 in' },
  ];

  const handleDownload = async () => {
    setIsGenerating(true);
    try {
      const { generateExcelCalendarWorkbook } = await import('../../lib/export/excelExporter');
      const bytes = await generateExcelCalendarWorkbook({
        year,
        paperSize,
        orientation,
        weekStartsOn,
        holidayCountry,
        shadeWeekends,
        locale,
      });
      triggerFileDownload(
        bytesToBlob(
          bytes,
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        ),
        `daypress-excel-calendar-${year}-${paperSize}-${orientation}.xlsx`
      );
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Live Preview */}
      <div className="lg:col-span-7 drafting-surface rounded-2xl border border-[#E4DFD5] p-6 sm:p-9 space-y-4">
        <div className="flex items-center justify-between font-mono text-[11px] text-[#57534E]">
          <span>12 WORKSHEETS (JAN – DEC) · PRINT FIT-TO-PAGE</span>
          <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#DFD9CE] text-[#2F5241] font-semibold">
            .XLSX FORMAT
          </span>
        </div>
        <div className={orientation === 'portrait' ? 'max-w-[380px] mx-auto' : 'max-w-[580px] mx-auto'}>
          <CalendarPaperPreview
            config={{
              year,
              startMonth: 1,
              layout: 'monthly',
              paperSize,
              orientation,
              daySize: 'small',
              includeNotes: false,
              shadeWeekends,
              showGridLines: true,
              gridColor: 'gray',
              weekStartsOn,
              showWeekNumbers: false,
              accent: 'vermilion',
              holidayCountry,
              locale,
            }}
            previewMonth={1}
            className="rounded-sm"
          />
        </div>
      </div>

      {/* Controls */}
      <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E4DFD5] p-6 space-y-5">
        <div>
          <h2 className="font-serif text-2xl text-[#141413]">Workbook Settings</h2>
          <p className="text-xs text-[#78716C] mt-0.5">
            Compatible with Microsoft Excel, Google Sheets, and LibreOffice Calc
          </p>
        </div>

        {/* Year */}
        <div className="space-y-1.5">
          <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#57534E]">Year</span>
          <div className="flex flex-wrap gap-1.5">
            {[2025, 2026, 2027, 2028, 2029].map((y) => (
              <button
                key={y}
                type="button"
                onClick={() => setYear(y)}
                className={`px-3.5 py-1.5 rounded-lg font-mono text-xs cursor-pointer ${
                  year === y ? 'bg-[#141413] text-[#FAF8F4]' : 'bg-[#F4F0E8] text-[#57534E]'
                }`}
              >
                {y}
              </button>
            ))}
          </div>
        </div>

        {/* Orientation */}
        <div className="space-y-1.5">
          <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#57534E]">
            Page Orientation
          </span>
          <div className="grid grid-cols-2 gap-2">
            {(['landscape', 'portrait'] as const).map((o) => (
              <button
                key={o}
                type="button"
                onClick={() => setOrientation(o)}
                className={`py-2 rounded-xl border text-xs font-semibold capitalize cursor-pointer ${
                  orientation === o
                    ? 'bg-[#141413] text-[#FAF8F4] border-[#141413]'
                    : 'bg-[#FAF8F4] text-[#141413] border-[#E4DFD5]'
                }`}
              >
                {o}
              </button>
            ))}
          </div>
        </div>

        {/* Paper Size */}
        <div className="space-y-1.5">
          <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#57534E]">
            Print Page Setup
          </span>
          <div className="grid grid-cols-2 gap-2">
            {excelPapers.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPaperSize(p.id)}
                className={`p-2.5 rounded-xl border text-left cursor-pointer ${
                  paperSize === p.id
                    ? 'bg-[#C83E2B] text-[#FAF8F4] border-[#C83E2B]'
                    : 'bg-[#FAF8F4] text-[#141413] border-[#E4DFD5]'
                }`}
              >
                <div className="text-xs font-semibold">{p.label}</div>
                <div
                  className={`font-mono text-[10px] ${
                    paperSize === p.id ? 'text-[#FAF8F4]/80' : 'text-[#78716C]'
                  }`}
                >
                  {p.sub}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Language Selector */}
        <label className="block space-y-1 text-xs pt-2 border-t border-[#EFECE4]">
          <span className="font-mono text-[10px] uppercase text-[#57534E]">Calendar Language</span>
          <select
            aria-label="Calendar language"
            value={locale}
            onChange={(e) => setLocale(e.target.value as LocaleCode)}
            className="w-full rounded-lg border border-[#DFD9CE] bg-[#FAF8F4] px-2.5 py-2 text-xs text-[#141413]"
          >
            {CALENDAR_LOCALES.map((loc) => (
              <option key={loc.code} value={loc.code}>
                {loc.nativeName === loc.name ? loc.name : `${loc.nativeName} (${loc.name})`}
              </option>
            ))}
          </select>
        </label>

        {/* Week start & Holidays */}
        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#EFECE4]">
          <label className="space-y-1 text-xs">
            <span className="font-mono text-[10px] uppercase text-[#57534E]">Week Starts</span>
            <select
              value={weekStartsOn}
              onChange={(e) => setWeekStartsOn(e.target.value as WeekStart)}
              className="w-full rounded-lg border border-[#DFD9CE] bg-[#FAF8F4] px-2.5 py-2 text-xs"
            >
              <option value="sunday">Sunday</option>
              <option value="monday">Monday</option>
            </select>
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-mono text-[10px] uppercase text-[#57534E]">Holidays</span>
            <select
              value={holidayCountry}
              onChange={(e) => setHolidayCountry(e.target.value as CountryCode)}
              className="w-full rounded-lg border border-[#DFD9CE] bg-[#FAF8F4] px-2.5 py-2 text-xs"
            >
              {COUNTRY_OPTIONS.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <button
          type="button"
          onClick={() => setShadeWeekends((v) => !v)}
          className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-[#E4DFD5] bg-[#FAF8F4] text-xs font-medium cursor-pointer"
        >
          <span>Soft Weekend Column Shading</span>
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              shadeWeekends ? 'bg-[#2F5241]' : 'bg-[#D8D2C7]'
            }`}
          />
        </button>

        <button
          type="button"
          onClick={handleDownload}
          disabled={isGenerating}
          className="w-full py-3.5 px-6 rounded-full bg-[#2F5241] hover:bg-[#234032] text-[#FAF8F4] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm disabled:opacity-60"
        >
          <FileSpreadsheet className="w-4 h-4" />
          <Download className="w-4 h-4" />
          <span>{isGenerating ? 'Building Workbook...' : `Download ${year} Excel (.xlsx)`}</span>
        </button>

        <ul className="space-y-1.5 text-xs text-[#57534E] pt-1">
          <li className="flex items-center gap-2">
            <Check className="w-3.5 h-3.5 text-[#2F5241]" />
            <span>Separate formatted worksheet tab for each month (Jan–Dec)</span>
          </li>
          <li className="flex items-center gap-2">
            <Check className="w-3.5 h-3.5 text-[#2F5241]" />
            <span>Pre-configured print margins and Fit-to-1-Page setup</span>
          </li>
        </ul>
      </div>
    </div>
  );
};
