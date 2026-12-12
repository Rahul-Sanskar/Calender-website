import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Printer,
  RotateCcw,
} from 'lucide-react';
import { CalendarPaperPreview } from '../calendar/CalendarPaperPreview';
import {
  CALENDAR_LOCALES,
  getMonthName,
  getMonthNames,
  isValidLocale,
} from '../../lib/calendar/dateEngine';
import { COUNTRY_OPTIONS } from '../../lib/calendar/holidays';
import {
  ACCENT_PALETTES,
  PAPER_LIST,
  PAPER_SPECS,
} from '../../lib/calendar/paperSpecs';
import { PRINTABLE_TEMPLATES } from '../../lib/calendar/templates';
import { bytesToBlob, triggerFileDownload } from '../../lib/export/icsExporter';
import type {
  AccentPaletteId,
  CalendarConfig,
  CalendarLayoutId,
  CountryCode,
  GridColor,
  LocaleCode,
  Orientation,
  PaperSizeId,
} from '../../lib/calendar/types';

const DEFAULT_CONFIG: CalendarConfig = {
  year: 2026,
  startMonth: 1,
  layout: 'monthly',
  paperSize: 'letter',
  orientation: 'landscape',
  daySize: 'small',
  includeNotes: false,
  shadeWeekends: true,
  showGridLines: true,
  gridColor: 'gray',
  weekStartsOn: 'sunday',
  showWeekNumbers: false,
  accent: 'vermilion',
  holidayCountry: 'US',
  locale: 'en',
};

const LAYOUT_OPTIONS: Array<{ id: CalendarLayoutId; label: string; pages: number }> = [
  { id: 'monthly', label: 'Monthly (1 / page)', pages: 12 },
  { id: 'yearly', label: 'Yearly (12-on-1)', pages: 1 },
  { id: 'two-month', label: 'Two-Month Spread', pages: 6 },
  { id: 'four-month-overview', label: '4-Month Overview', pages: 12 },
  { id: 'four-months-per-page', label: '4 Months / Page', pages: 3 },
  { id: 'six-months-per-page', label: '6 Months / Page', pages: 2 },
  { id: 'next-six-months', label: 'Next 6 Months (1 pg)', pages: 1 },
];

interface CustomCalendarBuilderProps {
  initialOverrides?: Partial<CalendarConfig>;
}

export const CustomCalendarBuilder: React.FC<CustomCalendarBuilderProps> = ({
  initialOverrides,
}) => {
  const [config, setConfig] = useState<CalendarConfig>(() => ({
    ...DEFAULT_CONFIG,
    ...initialOverrides,
  }));
  const [previewMonth, setPreviewMonth] = useState<number>(
    initialOverrides?.startMonth ?? 1
  );
  const [isExporting, setIsExporting] = useState(false);

  // Hydrate initial config from URL query parameters (?preset=...&layout=...&paper=...)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    let next: CalendarConfig = { ...DEFAULT_CONFIG, ...initialOverrides };

    const presetId = params.get('preset');
    if (presetId) {
      const match = PRINTABLE_TEMPLATES.find((t) => t.id === presetId);
      if (match) next = { ...next, ...match.config };
    }

    const layoutParam = params.get('layout') as CalendarLayoutId | null;
    if (layoutParam && LAYOUT_OPTIONS.some((l) => l.id === layoutParam)) {
      next.layout = layoutParam;
      if (layoutParam === 'yearly') next.daySize = 'big';
    }

    const paperParam = params.get('paper') as PaperSizeId | null;
    if (paperParam && PAPER_SPECS[paperParam]) next.paperSize = paperParam;

    const orientParam = params.get('orientation') as Orientation | null;
    if (orientParam === 'portrait' || orientParam === 'landscape') {
      next.orientation = orientParam;
    }

    const yearParam = Number(params.get('year'));
    if (Number.isInteger(yearParam) && yearParam >= 1900 && yearParam <= 2100) {
      next.year = yearParam;
    }

    const startMonthParam = Number(params.get('startMonth'));
    if (Number.isInteger(startMonthParam) && startMonthParam >= 1 && startMonthParam <= 12) {
      next.startMonth = startMonthParam;
    }

    const weekParam = params.get('week');
    if (weekParam === 'monday' || weekParam === 'sunday' || weekParam === 'saturday') {
      next.weekStartsOn = weekParam;
    }

    const langParam = params.get('lang');
    if (isValidLocale(langParam)) {
      next.locale = langParam;
    }

    setConfig(next);
    setPreviewMonth(next.startMonth);
  }, []);

  const paperSpec = PAPER_SPECS[config.paperSize];
  const layoutMeta = useMemo(
    () => LAYOUT_OPTIONS.find((l) => l.id === config.layout) ?? LAYOUT_OPTIONS[0],
    [config.layout]
  );

  const canShowNotes = config.layout === 'monthly';

  const handleDownloadPdf = async (openInNewTab = false) => {
    setIsExporting(true);
    try {
      const { generatePrintableCalendarPdf } = await import('../../lib/export/pdfEngine');
      const bytes = await generatePrintableCalendarPdf(config);
      const blob = bytesToBlob(bytes, 'application/pdf');
      if (openInNewTab) {
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank', 'noopener');
      } else {
        triggerFileDownload(
          blob,
          `daypress-${config.layout}-${config.year}-${config.paperSize}-${config.orientation}.pdf`
        );
      }
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left Sticky Live Paper Preview Stage */}
      <div className="lg:col-span-7 lg:sticky lg:top-20 space-y-4">
        <div className="drafting-surface rounded-2xl border border-[#E4DFD5] p-5 sm:p-9">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5 font-mono text-[11px] text-[#57534E]">
            <span>
              {paperSpec.name} ·{' '}
              {config.orientation === 'landscape'
                ? `${paperSpec.heightIn} × ${paperSpec.widthIn} in`
                : `${paperSpec.widthIn} × ${paperSpec.heightIn} in`}{' '}
              ({config.orientation})
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#DFD9CE] text-[#141413]">
              {layoutMeta.pages} PDF {layoutMeta.pages === 1 ? 'Page' : 'Pages'} Included
            </span>
          </div>

          <div
            className={`mx-auto transition-all duration-300 ${
              config.orientation === 'portrait' ? 'max-w-[400px]' : 'max-w-[600px]'
            }`}
          >
            <CalendarPaperPreview
              config={config}
              previewMonth={previewMonth}
              className="rounded-sm"
            />
          </div>

          {/* Preview Month Stepper for Monthly / 4-Month */}
          {(config.layout === 'monthly' || config.layout === 'four-month-overview') && (
            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setPreviewMonth((m) => (m === 1 ? 12 : m - 1))}
                className="w-8 h-8 rounded-full bg-white border border-[#DFD9CE] hover:border-[#141413] flex items-center justify-center cursor-pointer"
                aria-label="Preview previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-mono text-xs text-[#141413] min-w-[130px] text-center">
                Preview: {getMonthName(previewMonth, config.locale)}
              </span>
              <button
                type="button"
                onClick={() => setPreviewMonth((m) => (m === 12 ? 1 : m + 1))}
                className="w-8 h-8 rounded-full bg-white border border-[#DFD9CE] hover:border-[#141413] flex items-center justify-center cursor-pointer"
                aria-label="Preview next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Primary Export Actions */}
        <div className="bg-white rounded-2xl border border-[#E4DFD5] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[#57534E]">
            <div className="font-semibold text-[#141413]">Vector PDF Engine Ready</div>
            <div>Generated locally in your browser · Crisp print-shop output</div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleDownloadPdf(true)}
              disabled={isExporting}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-[#141413] text-[#141413] hover:bg-[#141413] hover:text-[#FAF8F4] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              <Printer className="w-4 h-4" />
              <span>Open & Print PDF</span>
            </button>
            <button
              type="button"
              onClick={() => handleDownloadPdf(false)}
              disabled={isExporting}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#C83E2B] hover:bg-[#A62F1F] text-[#FAF8F4] text-xs font-semibold transition-colors cursor-pointer shadow-sm disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              <span>{isExporting ? 'Rendering PDF...' : 'Download Vector PDF'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Right Configuration Inspector Panel */}
      <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E4DFD5] p-5 sm:p-6 space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-[#EFECE4]">
          <div>
            <h2 className="font-serif text-2xl text-[#141413]">Print Specifications</h2>
            <p className="text-xs text-[#78716C]">All changes preview live</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfig(DEFAULT_CONFIG);
              setPreviewMonth(1);
            }}
            className="inline-flex items-center gap-1.5 text-xs text-[#78716C] hover:text-[#141413] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>

        {/* Year & Starting Month */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#57534E]">
              Year
            </label>
            <div className="flex flex-wrap gap-1.5">
              {[2025, 2026, 2027, 2028].map((y) => (
                <button
                  key={y}
                  type="button"
                  onClick={() => setConfig((c) => ({ ...c, year: y }))}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-colors cursor-pointer ${
                    config.year === y
                      ? 'bg-[#141413] text-[#FAF8F4]'
                      : 'bg-[#F5F2EB] text-[#57534E] hover:text-[#141413]'
                  }`}
                >
                  {y}
                </button>
              ))}
              <input
                type="number"
                min={1900}
                max={2100}
                aria-label="Custom year"
                value={config.year}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (val >= 1900 && val <= 2100) setConfig((c) => ({ ...c, year: val }));
                }}
                className="w-20 px-2.5 py-1.5 rounded-lg border border-[#DFD9CE] font-mono text-xs text-[#141413]"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="start-month-select"
              className="block font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#57534E]"
            >
              Starting Month
            </label>
            <select
              id="start-month-select"
              value={config.startMonth}
              onChange={(e) => {
                const m = Number(e.target.value);
                setConfig((c) => ({ ...c, startMonth: m }));
                setPreviewMonth(m);
              }}
              className="w-full rounded-xl border border-[#DFD9CE] bg-[#FAF8F4] px-3 py-2 text-xs font-medium text-[#141413]"
            >
              {getMonthNames(config.locale).map((name, idx) => (
                <option key={`${config.locale}-${idx}`} value={idx + 1}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Calendar Layout Type */}
        <div className="space-y-2">
          <span className="block font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#57534E]">
            Calendar Layout
          </span>
          <div className="grid grid-cols-2 gap-2">
            {LAYOUT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  setConfig((c) => ({
                    ...c,
                    layout: opt.id,
                    daySize: opt.id === 'yearly' ? 'big' : c.daySize,
                  }))
                }
                className={`text-left px-3 py-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                  config.layout === opt.id
                    ? 'bg-[#141413] text-[#FAF8F4] border-[#141413]'
                    : 'bg-[#FAF8F4] text-[#141413] border-[#E4DFD5] hover:border-[#BEB7AA]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Paper Size & Orientation */}
        <div className="space-y-3 pt-2 border-t border-[#EFECE4]">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#57534E]">
              Paper Size
            </span>
            <div className="inline-flex rounded-full bg-[#F3EFE7] p-0.5">
              {(['landscape', 'portrait'] as const).map((o) => (
                <button
                  key={o}
                  type="button"
                  onClick={() => setConfig((c) => ({ ...c, orientation: o }))}
                  className={`px-3 py-1 rounded-full text-[11px] font-medium capitalize transition-colors cursor-pointer ${
                    config.orientation === o
                      ? 'bg-[#141413] text-[#FAF8F4]'
                      : 'text-[#57534E]'
                  }`}
                >
                  {o}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {PAPER_LIST.map((paper) => (
              <button
                key={paper.id}
                type="button"
                onClick={() => setConfig((c) => ({ ...c, paperSize: paper.id }))}
                className={`px-2.5 py-2 rounded-xl border text-center transition-colors cursor-pointer ${
                  config.paperSize === paper.id
                    ? 'bg-[#C83E2B] text-[#FAF8F4] border-[#C83E2B]'
                    : 'bg-[#FAF8F4] text-[#141413] border-[#E4DFD5] hover:border-[#141413]'
                }`}
              >
                <div className="text-xs font-semibold">{paper.shortName}</div>
                <div
                  className={`font-mono text-[9.5px] ${
                    config.paperSize === paper.id ? 'text-[#FAF8F4]/80' : 'text-[#78716C]'
                  }`}
                >
                  {paper.widthIn}×{paper.heightIn}"
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Typography & Grid Styling */}
        <div className="space-y-3.5 pt-2 border-t border-[#EFECE4]">
          <span className="block font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#57534E]">
            Grid & Typography
          </span>

          <div className="grid grid-cols-2 gap-2.5">
            {/* Week Start */}
            <div className="p-3 rounded-xl bg-[#FAF8F4] border border-[#E4DFD5] space-y-1.5">
              <span className="text-[11px] font-medium text-[#57534E]">Week Starts</span>
              <div className="flex gap-1">
                {(['sunday', 'monday'] as const).map((ws) => (
                  <button
                    key={ws}
                    type="button"
                    onClick={() => setConfig((c) => ({ ...c, weekStartsOn: ws }))}
                    className={`flex-1 py-1 rounded-md text-[11px] font-semibold capitalize cursor-pointer ${
                      config.weekStartsOn === ws
                        ? 'bg-[#141413] text-[#FAF8F4]'
                        : 'bg-white text-[#57534E]'
                    }`}
                  >
                    {ws.slice(0, 3)}
                  </button>
                ))}
              </div>
            </div>

            {/* Day Size */}
            <div className="p-3 rounded-xl bg-[#FAF8F4] border border-[#E4DFD5] space-y-1.5">
              <span className="text-[11px] font-medium text-[#57534E]">Day Numerals</span>
              <div className="flex gap-1">
                {(['small', 'big'] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setConfig((c) => ({ ...c, daySize: sz }))}
                    className={`flex-1 py-1 rounded-md text-[11px] font-semibold capitalize cursor-pointer ${
                      config.daySize === sz
                        ? 'bg-[#141413] text-[#FAF8F4]'
                        : 'bg-white text-[#57534E]'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Toggle Pills */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setConfig((c) => ({ ...c, shadeWeekends: !c.shadeWeekends }))}
              className={`px-3 py-2 rounded-xl border text-xs font-medium flex items-center justify-between cursor-pointer ${
                config.shadeWeekends
                  ? 'border-[#141413] bg-[#FAF8F4] text-[#141413]'
                  : 'border-[#E4DFD5] text-[#78716C]'
              }`}
            >
              <span>Shade Weekends</span>
              <span
                className={`w-2 h-2 rounded-full ${
                  config.shadeWeekends ? 'bg-[#C83E2B]' : 'bg-[#D8D2C7]'
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() => setConfig((c) => ({ ...c, showGridLines: !c.showGridLines }))}
              className={`px-3 py-2 rounded-xl border text-xs font-medium flex items-center justify-between cursor-pointer ${
                config.showGridLines
                  ? 'border-[#141413] bg-[#FAF8F4] text-[#141413]'
                  : 'border-[#E4DFD5] text-[#78716C]'
              }`}
            >
              <span>Grid Lines</span>
              <span
                className={`w-2 h-2 rounded-full ${
                  config.showGridLines ? 'bg-[#C83E2B]' : 'bg-[#D8D2C7]'
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() => setConfig((c) => ({ ...c, showWeekNumbers: !c.showWeekNumbers }))}
              className={`px-3 py-2 rounded-xl border text-xs font-medium flex items-center justify-between cursor-pointer ${
                config.showWeekNumbers
                  ? 'border-[#141413] bg-[#FAF8F4] text-[#141413]'
                  : 'border-[#E4DFD5] text-[#78716C]'
              }`}
            >
              <span>ISO Week Numbers</span>
              <span
                className={`w-2 h-2 rounded-full ${
                  config.showWeekNumbers ? 'bg-[#C83E2B]' : 'bg-[#D8D2C7]'
                }`}
              />
            </button>

            <button
              type="button"
              disabled={!canShowNotes}
              onClick={() => setConfig((c) => ({ ...c, includeNotes: !c.includeNotes }))}
              className={`px-3 py-2 rounded-xl border text-xs font-medium flex items-center justify-between cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                config.includeNotes && canShowNotes
                  ? 'border-[#141413] bg-[#FAF8F4] text-[#141413]'
                  : 'border-[#E4DFD5] text-[#78716C]'
              }`}
            >
              <span>Notes Sidebar</span>
              <span
                className={`w-2 h-2 rounded-full ${
                  config.includeNotes && canShowNotes ? 'bg-[#C83E2B]' : 'bg-[#D8D2C7]'
                }`}
              />
            </button>
          </div>

          {config.showGridLines && (
            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-[#57534E]">Grid Rule Weight</span>
              <div className="inline-flex gap-1">
                {(['subtle', 'gray', 'black'] as GridColor[]).map((gc) => (
                  <button
                    key={gc}
                    type="button"
                    onClick={() => setConfig((c) => ({ ...c, gridColor: gc }))}
                    className={`px-2.5 py-1 rounded-md text-[11px] capitalize cursor-pointer border ${
                      config.gridColor === gc
                        ? 'bg-[#141413] text-[#FAF8F4] border-[#141413]'
                        : 'bg-[#FAF8F4] text-[#57534E] border-[#E4DFD5]'
                    }`}
                  >
                    {gc}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Accent Ink & Holidays */}
          <div className="flex items-center justify-between pt-2 border-t border-[#EFECE4]">
            <span className="text-xs text-[#57534E]">Accent Ink</span>
            <div className="flex items-center gap-2">
              {(Object.keys(ACCENT_PALETTES) as AccentPaletteId[]).map((acc) => (
                <button
                  key={acc}
                  type="button"
                  onClick={() => setConfig((c) => ({ ...c, accent: acc }))}
                  title={ACCENT_PALETTES[acc].name}
                  className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                    config.accent === acc ? 'ring-2 ring-offset-2 ring-[#141413] scale-110' : ''
                  }`}
                  style={{ backgroundColor: ACCENT_PALETTES[acc].hex }}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[#EFECE4]">
            <label htmlFor="builder-language" className="text-xs text-[#57534E]">
              Calendar Language
            </label>
            <select
              id="builder-language"
              value={config.locale}
              onChange={(e) =>
                setConfig((c) => ({ ...c, locale: e.target.value as LocaleCode }))
              }
              className="rounded-lg border border-[#DFD9CE] bg-[#FAF8F4] px-2.5 py-1.5 text-xs text-[#141413]"
            >
              {CALENDAR_LOCALES.map((loc) => (
                <option key={loc.code} value={loc.code}>
                  {loc.nativeName === loc.name ? loc.name : `${loc.nativeName} (${loc.name})`}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[#EFECE4]">
            <label htmlFor="builder-holidays" className="text-xs text-[#57534E]">
              Include Holidays
            </label>
            <select
              id="builder-holidays"
              value={config.holidayCountry}
              onChange={(e) =>
                setConfig((c) => ({ ...c, holidayCountry: e.target.value as CountryCode }))
              }
              className="rounded-lg border border-[#DFD9CE] bg-[#FAF8F4] px-2.5 py-1.5 text-xs text-[#141413]"
            >
              {COUNTRY_OPTIONS.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </div>
  );
};
