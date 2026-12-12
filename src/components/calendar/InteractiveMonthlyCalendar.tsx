import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Printer,
  Share2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  addMonths,
  buildMonthMatrix,
  CALENDAR_LOCALES,
  getMonthNames,
  isRtlLocale,
  isValidLocale,
} from '../../lib/calendar/dateEngine';
import {
  COUNTRY_OPTIONS,
  getHolidayMapForYear,
  getHolidaysForYear,
} from '../../lib/calendar/holidays';
import {
  decodeNotesFromHash,
  encodeNotesToHash,
  loadDayNotes,
  loadUserPrefs,
  saveDayNotes,
  saveUserPrefs,
  type NotesMap,
} from '../../lib/storage/calendarStorage';
import { buildIcsContent, bytesToBlob, triggerFileDownload } from '../../lib/export/icsExporter';
import type {
  CountryCode,
  LocaleCode,
  WeekStart,
} from '../../lib/calendar/types';

interface InteractiveMonthlyCalendarProps {
  initialYear: number;
  initialMonth: number;
  locale?: LocaleCode;
  initialWeekStart?: WeekStart;
  initialHolidayCountry?: CountryCode;
}

export const InteractiveMonthlyCalendar: React.FC<InteractiveMonthlyCalendarProps> = ({
  initialYear,
  initialMonth,
  locale = 'en',
  initialWeekStart = 'sunday',
  initialHolidayCountry,
}) => {
  const [year, setYear] = useState(initialYear);
  const [month, setMonth] = useState(initialMonth);
  const [calendarLocale, setCalendarLocale] = useState<LocaleCode>(locale);
  const [weekStartsOn, setWeekStartsOn] = useState<WeekStart>(initialWeekStart);
  const [holidayCountry, setHolidayCountry] = useState<CountryCode>(
    initialHolidayCountry ?? (locale === 'es' ? 'ES' : 'US')
  );
  const [showWeekNumbers, setShowWeekNumbers] = useState(false);
  const [shadeWeekends, setShadeWeekends] = useState(true);
  const [notes, setNotes] = useState<NotesMap>({});
  const [editingDate, setEditingDate] = useState<string | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const isEs = calendarLocale === 'es';

  useEffect(() => {
    const saved = loadDayNotes();
    const prefs = loadUserPrefs<{
      weekStartsOn: WeekStart;
      holidayCountry: CountryCode;
      showWeekNumbers: boolean;
      locale?: LocaleCode;
    }>({
      weekStartsOn: initialWeekStart,
      holidayCountry: initialHolidayCountry ?? (locale === 'es' ? 'ES' : 'US'),
      showWeekNumbers: false,
      locale,
    });
    setWeekStartsOn(initialWeekStart || prefs.weekStartsOn);
    setHolidayCountry(initialHolidayCountry ?? prefs.holidayCountry);
    setShowWeekNumbers(prefs.showWeekNumbers);

    // Honor URL ?lang=<code> if provided, else route locale (if non-English), else saved preference
    const params = new URLSearchParams(window.location.search);
    const langParam = params.get('lang');
    if (isValidLocale(langParam)) {
      setCalendarLocale(langParam);
    } else if (locale !== 'en') {
      setCalendarLocale(locale);
    } else if (isValidLocale(prefs.locale)) {
      setCalendarLocale(prefs.locale);
    }

    // Check if URL has shared compressed calendar notes
    const shared = params.get('shared');
    if (shared) {
      const decoded = decodeNotesFromHash(shared);
      if (decoded) {
        setYear(decoded.year);
        setMonth(decoded.month);
        const merged = { ...saved, ...decoded.notes };
        setNotes(merged);
        saveDayNotes(merged);
        setToast(isEs ? 'Notas compartidas cargadas' : 'Loaded shared calendar notes');
        return;
      }
    }
    setNotes(saved);
  }, [initialWeekStart, initialHolidayCountry, locale, isEs]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const updatePref = <K extends 'weekStartsOn' | 'holidayCountry' | 'showWeekNumbers' | 'locale'>(
    key: K,
    val: K extends 'weekStartsOn'
      ? WeekStart
      : K extends 'holidayCountry'
        ? CountryCode
        : K extends 'locale'
          ? LocaleCode
          : boolean
  ) => {
    if (key === 'weekStartsOn') setWeekStartsOn(val as WeekStart);
    if (key === 'holidayCountry') setHolidayCountry(val as CountryCode);
    if (key === 'showWeekNumbers') setShowWeekNumbers(val as boolean);
    if (key === 'locale') setCalendarLocale(val as LocaleCode);
    saveUserPrefs({
      weekStartsOn: key === 'weekStartsOn' ? val : weekStartsOn,
      holidayCountry: key === 'holidayCountry' ? val : holidayCountry,
      showWeekNumbers: key === 'showWeekNumbers' ? val : showWeekNumbers,
      locale: key === 'locale' ? val : calendarLocale,
    });
  };

  const matrix = useMemo(
    () => buildMonthMatrix(year, month, weekStartsOn, calendarLocale),
    [year, month, weekStartsOn, calendarLocale]
  );

  const holidayMap = useMemo(
    () => getHolidayMapForYear(year, holidayCountry),
    [year, holidayCountry]
  );

  const monthHolidays = useMemo(
    () => getHolidaysForYear(year, holidayCountry).filter((h) => h.month === month),
    [year, month, holidayCountry]
  );

  const handleStep = (delta: number) => {
    const next = addMonths(year, month, delta);
    setYear(next.year);
    setMonth(next.month);
    setEditingDate(null);
  };

  const handleNoteChange = (dateKey: string, value: string) => {
    const next = { ...notes, [dateKey]: value };
    setNotes(next);
    saveDayNotes(next);
  };

  const handleAddHolidaysToNotes = () => {
    if (monthHolidays.length === 0) {
      setToast(
        isEs
          ? 'No hay festivos para este mes en el país seleccionado'
          : 'No listed holidays for this month in selected country'
      );
      return;
    }
    const next = { ...notes };
    let added = 0;
    for (const h of monthHolidays) {
      const existing = next[h.date] ?? '';
      if (!existing.includes(h.name)) {
        next[h.date] = existing ? `${h.name}\n${existing}` : h.name;
        added++;
      }
    }
    setNotes(next);
    saveDayNotes(next);
    setToast(
      added > 0
        ? isEs
          ? `${added} festivo(s) añadido(s) al calendario`
          : `Added ${added} holiday note${added > 1 ? 's' : ''} to ${matrix.monthName}`
        : isEs
          ? 'Los festivos ya están en tus notas'
          : 'Holidays are already on this calendar'
    );
  };

  const handleClearMonthNotes = () => {
    const prefix = `${year}-${month < 10 ? `0${month}` : month}-`;
    const next: NotesMap = {};
    for (const [k, v] of Object.entries(notes)) {
      if (!k.startsWith(prefix)) next[k] = v;
    }
    setNotes(next);
    saveDayNotes(next);
    setToast(isEs ? 'Notas del mes borradas' : `Cleared notes for ${matrix.monthName} ${year}`);
  };

  const handleShareLink = async () => {
    const encoded = encodeNotesToHash(notes, year, month);
    const url = `${window.location.origin}${window.location.pathname}?shared=${encoded}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedShare(true);
      setToast(isEs ? 'Enlace copiado al portapapeles' : 'Shareable link copied to clipboard');
      setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      window.prompt('Copy share link:', url);
    }
  };

  const handleDownloadPdf = async () => {
    setExportingPdf(true);
    try {
      const { generatePrintableCalendarPdf } = await import('../../lib/export/pdfEngine');
      const bytes = await generatePrintableCalendarPdf(
        {
          year,
          startMonth: month,
          layout: 'monthly',
          paperSize: 'letter',
          orientation: 'landscape',
          daySize: 'small',
          includeNotes: false,
          shadeWeekends,
          showGridLines: true,
          gridColor: 'gray',
          weekStartsOn,
          showWeekNumbers,
          accent: 'vermilion',
          holidayCountry,
          locale: calendarLocale,
        },
        notes,
        { year, month }
      );
      triggerFileDownload(
        bytesToBlob(bytes, 'application/pdf'),
        `daypress-${matrix.monthName.toLowerCase()}-${year}.pdf`
      );
    } finally {
      setExportingPdf(false);
    }
  };

  const handleExportIcs = () => {
    const prefix = `${year}-${month < 10 ? `0${month}` : month}-`;
    const monthNotes: NotesMap = {};
    for (const [k, v] of Object.entries(notes)) {
      if (k.startsWith(prefix) && v.trim()) monthNotes[k] = v;
    }
    const content = buildIcsContent(
      `${matrix.monthName} ${year} — Daypress`,
      monthNotes,
      monthHolidays
    );
    triggerFileDownload(
      new Blob([content], { type: 'text/calendar;charset=utf-8' }),
      `daypress-${matrix.monthName.toLowerCase()}-${year}.ics`
    );
    setToast(isEs ? 'Archivo .ics descargado' : 'Exported .ics calendar file');
  };

  const yearsRange = Array.from({ length: 15 }, (_, i) => 2020 + i);

  return (
    <div className="space-y-5">
      {/* Control Toolbar */}
      <div className="no-print bg-white rounded-2xl border border-[#E4DFD5] p-4 sm:p-5 flex flex-col gap-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Month / Year Stepper */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-full border border-[#DDD7CC] bg-[#FAF8F4] p-0.5">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                aria-label={isEs ? 'Mes anterior' : 'Previous month'}
                className="w-8 h-8 rounded-full hover:bg-white flex items-center justify-center text-[#141413] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <select
                aria-label={isEs ? 'Seleccionar mes' : 'Select month'}
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className="bg-transparent font-serif text-xl sm:text-2xl text-[#141413] px-2 py-0.5 focus:outline-none cursor-pointer"
              >
                {getMonthNames(calendarLocale).map((name, i) => (
                  <option key={`${calendarLocale}-${i}`} value={i + 1}>
                    {name}
                  </option>
                ))}
              </select>
              <select
                aria-label={isEs ? 'Seleccionar año' : 'Select year'}
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="bg-transparent font-mono text-sm text-[#C83E2B] font-semibold pr-2 py-0.5 focus:outline-none cursor-pointer tabular-nums"
              >
                {yearsRange.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => handleStep(1)}
                aria-label={isEs ? 'Mes siguiente' : 'Next month'}
                className="w-8 h-8 rounded-full hover:bg-white flex items-center justify-center text-[#141413] transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                const now = new Date();
                setYear(now.getFullYear());
                setMonth(now.getMonth() + 1);
              }}
              className="px-3 py-1.5 rounded-full border border-[#DFD9CE] hover:border-[#141413] text-xs font-medium text-[#57534E] hover:text-[#141413] transition-colors cursor-pointer"
            >
              {isEs ? 'Hoy' : 'Today'}
            </button>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleShareLink}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#DFD9CE] hover:border-[#141413] bg-white text-xs font-medium text-[#141413] transition-colors cursor-pointer"
            >
              {copiedShare ? <Check className="w-3.5 h-3.5 text-[#2F5241]" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{copiedShare ? (isEs ? 'Copiado' : 'Copied') : isEs ? 'Compartir' : 'Share'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportIcs}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#DFD9CE] hover:border-[#141413] bg-white text-xs font-medium text-[#141413] transition-colors cursor-pointer"
            >
              <CalendarIcon className="w-3.5 h-3.5" />
              <span>.ICS</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={exportingPdf}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#141413] hover:bg-[#2B2926] text-[#FAF8F4] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                {exportingPdf
                  ? isEs
                    ? 'Generando...'
                    : 'Generating...'
                  : isEs
                    ? 'Descargar PDF'
                    : 'Download PDF'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#C83E2B] hover:bg-[#A62F1F] text-[#FAF8F4] text-xs font-semibold transition-colors cursor-pointer shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{isEs ? 'Imprimir' : 'Print'}</span>
            </button>
          </div>
        </div>

        {/* Secondary Quick-Customization Bar */}
        <div className="pt-3 border-t border-[#EFECE4] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex items-center gap-1.5 text-[#57534E]">
              <span className="font-mono text-[10px] uppercase tracking-wider">
                {isEs ? 'Idioma:' : 'Language:'}
              </span>
              <select
                aria-label="Calendar language"
                value={calendarLocale}
                onChange={(e) => updatePref('locale', e.target.value as LocaleCode)}
                className="rounded-lg border border-[#DFD9CE] bg-[#FAF8F4] px-2.5 py-1 text-xs text-[#141413] focus:outline-none"
              >
                {CALENDAR_LOCALES.map((loc) => (
                  <option key={loc.code} value={loc.code}>
                    {loc.nativeName === loc.name ? loc.name : `${loc.nativeName} (${loc.name})`}
                  </option>
                ))}
              </select>
            </label>

            <label className="inline-flex items-center gap-1.5 text-[#57534E]">
              <span className="font-mono text-[10px] uppercase tracking-wider">
                {isEs ? 'Festivos:' : 'Holidays:'}
              </span>
              <select
                value={holidayCountry}
                onChange={(e) => updatePref('holidayCountry', e.target.value as CountryCode)}
                className="rounded-lg border border-[#DFD9CE] bg-[#FAF8F4] px-2.5 py-1 text-xs text-[#141413] focus:outline-none"
              >
                {COUNTRY_OPTIONS.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={handleAddHolidaysToNotes}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FBF1EE] text-[#C83E2B] hover:bg-[#F7E2DC] font-medium transition-colors cursor-pointer"
            >
              <Sparkles className="w-3 h-3" />
              <span>{isEs ? 'Añadir festivos' : 'Add Holidays to Grid'}</span>
            </button>

            <div className="inline-flex rounded-full bg-[#F3EFE7] p-0.5">
              {(['sunday', 'monday'] as const).map((ws) => (
                <button
                  key={ws}
                  type="button"
                  onClick={() => updatePref('weekStartsOn', ws)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                    weekStartsOn === ws
                      ? 'bg-[#141413] text-[#FAF8F4]'
                      : 'text-[#57534E] hover:text-[#141413]'
                  }`}
                >
                  {ws === 'sunday' ? (isEs ? 'Dom' : 'Sun') : isEs ? 'Lun' : 'Mon'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => updatePref('showWeekNumbers', !showWeekNumbers)}
              className={`px-2.5 py-1 rounded-full border text-[11px] font-medium transition-colors cursor-pointer ${
                showWeekNumbers
                  ? 'border-[#141413] bg-[#FAF8F4] text-[#141413]'
                  : 'border-[#E4DFD5] text-[#78716C]'
              }`}
            >
              {isEs ? 'N.º Semana' : 'ISO Weeks'}
            </button>

            <button
              type="button"
              onClick={() => setShadeWeekends((v) => !v)}
              className={`px-2.5 py-1 rounded-full border text-[11px] font-medium transition-colors cursor-pointer ${
                shadeWeekends
                  ? 'border-[#141413] bg-[#FAF8F4] text-[#141413]'
                  : 'border-[#E4DFD5] text-[#78716C]'
              }`}
            >
              {isEs ? 'Sombreado Fin de Semana' : 'Shade Weekends'}
            </button>
          </div>

          <button
            type="button"
            onClick={handleClearMonthNotes}
            className="inline-flex items-center gap-1 text-[#78716C] hover:text-[#C83E2B] transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{isEs ? 'Limpiar mes' : 'Clear Month'}</span>
          </button>
        </div>
      </div>

      {/* Status Toast */}
      {toast && (
        <div className="no-print px-4 py-2.5 rounded-xl bg-[#141413] text-[#FAF8F4] text-xs font-medium inline-flex items-center gap-2 shadow-md">
          <span className="w-2 h-2 rounded-full bg-[#C83E2B]" />
          <span>{toast}</span>
        </div>
      )}

      {/* Printable Archival Calendar Sheet */}
      <div
        dir={isRtlLocale(calendarLocale) ? 'rtl' : 'ltr'}
        className="print-full paper-grain bg-white rounded-2xl border border-[#DED8CE] paper-sheet-shadow p-3.5 sm:p-8"
      >
        {/* Sheet Header */}
        <div className="flex flex-wrap items-end justify-between gap-2 pb-4 mb-3 sm:mb-4 border-b-2 border-[#141413]">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C83E2B] mb-1">
              {isEs ? 'Planificador Mensual Imprimible' : 'Printable Monthly Planner'}
            </p>
            <h1 className="font-serif text-[32px] sm:text-[48px] leading-none tracking-[-0.02em] text-[#141413]">
              {matrix.monthName}{' '}
              <span className="text-[#78716C] tabular-nums">{matrix.year}</span>
            </h1>
          </div>
          <div className="hidden sm:block text-right font-mono text-[11px] text-[#78716C]">
            <div>{isEs ? 'Haz clic en cualquier día para escribir' : 'Click any day to type notes'}</div>
            <div className="text-[10px] text-[#9E988D]">
              {isEs ? 'Guardado automático en tu navegador' : 'Auto-saved privately in browser'}
            </div>
          </div>
        </div>

        <p className="no-print sm:hidden font-mono text-[10px] uppercase tracking-wider text-[#8C867C] mb-2">
          Swipe horizontally &amp; tap any day to type notes ↔
        </p>

        {/* Responsive Scroll Container on Small Phones (full-width on tablet/desktop & print) */}
        <div className="overflow-x-auto -mx-1 px-1 sm:mx-0 sm:px-0">
          <div className="min-w-[560px] sm:min-w-0">
        {/* Weekday Headers */}
        <div
          className={`grid mb-1.5 ${
            showWeekNumbers ? 'grid-cols-[34px_repeat(7,minmax(0,1fr))]' : 'grid-cols-7'
          }`}
        >
          {showWeekNumbers && (
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#9A948A] text-center py-1">
              WK
            </div>
          )}
          {matrix.weekdayLabels.map((lbl, idx) => (
            <div
              key={idx}
              className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-[#57534E] px-2 py-1"
            >
              <span className="hidden sm:inline">{lbl}</span>
              <span className="sm:hidden">{matrix.shortWeekdayLabels[idx]}</span>
            </div>
          ))}
        </div>

        {/* Interactive Calendar Grid */}
        <div
          className={`grid border-t border-l border-[#D8D2C7] ${
            showWeekNumbers ? 'grid-cols-[34px_repeat(7,minmax(0,1fr))]' : 'grid-cols-7'
          }`}
        >
          {matrix.weeks.map((wk) => (
            <React.Fragment key={wk.isoWeek}>
              {showWeekNumbers && (
                <div className="border-r border-b border-[#D8D2C7] bg-[#FAF8F4] font-mono text-[10px] text-[#8C867C] flex items-start justify-center pt-2 tabular-nums">
                  {wk.isoWeek}
                </div>
              )}
              {wk.days.map((cell) => {
                const cellHolidays = holidayMap[cell.dateKey] ?? [];
                const noteVal = notes[cell.dateKey] ?? '';
                const isEditing = editingDate === cell.dateKey;

                return (
                  <div
                    key={cell.dateKey}
                    onClick={() => {
                      if (cell.inCurrentMonth) setEditingDate(cell.dateKey);
                    }}
                    className={`min-h-[86px] sm:min-h-[118px] p-1.5 sm:p-2.5 border-r border-b border-[#D8D2C7] flex flex-col transition-colors ${
                      cell.inCurrentMonth ? 'cursor-text hover:bg-[#FAF8F4]/70' : 'bg-[#FAF8F4]/40'
                    } ${shadeWeekends && cell.isWeekend && cell.inCurrentMonth ? 'bg-[#F6F2EA]/75' : ''} ${
                      cell.isToday && cell.inCurrentMonth
                        ? 'ring-2 ring-inset ring-[#C83E2B] bg-[#FBF2EF]/50'
                        : ''
                    }`}
                  >
                    {cell.inCurrentMonth && (
                      <>
                        <div className="flex items-start justify-between gap-1 mb-1">
                          <span
                            className={`tabular-nums text-xs sm:text-sm font-semibold leading-none ${
                              cell.isToday || cellHolidays.length > 0
                                ? 'text-[#C83E2B]'
                                : 'text-[#141413]'
                            }`}
                          >
                            {cell.day}
                          </span>
                          {cell.isToday && (
                            <span className="no-print font-mono text-[8.5px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#C83E2B] text-white leading-none">
                              {isEs ? 'Hoy' : 'Today'}
                            </span>
                          )}
                        </div>

                        {cellHolidays.length > 0 && !noteVal.includes(cellHolidays[0].name) && (
                          <div className="text-[9.5px] sm:text-[10.5px] font-medium text-[#C83E2B] leading-tight mb-1 truncate">
                            {cellHolidays[0].name}
                          </div>
                        )}

                        {isEditing ? (
                          <textarea
                            autoFocus
                            value={noteVal}
                            onChange={(e) => handleNoteChange(cell.dateKey, e.target.value)}
                            onBlur={() => setEditingDate(null)}
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') setEditingDate(null);
                            }}
                            placeholder={isEs ? 'Escribe una nota...' : 'Add note...'}
                            className="w-full flex-1 bg-white/90 text-[11px] sm:text-xs text-[#141413] leading-snug resize-none focus:outline-none p-1 rounded border border-[#C83E2B]/40"
                          />
                        ) : (
                          <div className="flex-1 text-[11px] sm:text-xs text-[#292524] leading-snug whitespace-pre-wrap break-words">
                            {noteVal}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </React.Fragment>
          ))}
        </div>
          </div>
        </div>

        {/* Subtle Sheet Footer */}
        <div className="mt-4 pt-2.5 border-t border-[#EFECE4] flex items-center justify-between font-mono text-[10px] text-[#8C867C]">
          <span>
            {matrix.monthName} {matrix.year} ·{' '}
            {weekStartsOn === 'monday'
              ? isEs
                ? 'Inicio Lunes'
                : 'Monday Start'
              : isEs
                ? 'Inicio Domingo'
                : 'Sunday Start'}
          </span>
          <span>DAYPRESS.APP</span>
        </div>
      </div>
    </div>
  );
};
