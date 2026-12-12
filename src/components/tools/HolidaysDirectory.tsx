import React, { useMemo, useState } from 'react';
import { Calendar, ChevronDown, Printer } from 'lucide-react';
import {
  COUNTRY_OPTIONS,
  getHolidaysForYear,
  getMultiYearHolidayDates,
} from '../../lib/calendar/holidays';
import type { CountryCode } from '../../lib/calendar/types';

function formatReadableDate(dateStr: string): { weekday: string; formatted: string; diffDays: number } {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((dt.getTime() - todayUtc) / 86400000);

  const weekday = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    timeZone: 'UTC',
  }).format(dt);
  const formatted = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);

  return { weekday, formatted, diffDays };
}

interface HolidaysDirectoryProps {
  initialCountry?: CountryCode;
  initialYear?: number;
}

export const HolidaysDirectory: React.FC<HolidaysDirectoryProps> = ({
  initialCountry = 'US',
  initialYear = 2026,
}) => {
  const [country, setCountry] = useState<CountryCode>(initialCountry);
  const [year, setYear] = useState<number>(initialYear);
  const [expandedSlug, setExpandedSlug] = useState<string | null>(null);

  const countries = COUNTRY_OPTIONS.filter((c) => c.code !== 'NONE');
  const holidays = useMemo(() => getHolidaysForYear(year, country), [year, country]);

  return (
    <div className="space-y-6">
      {/* Selector Bar */}
      <div className="no-print bg-white rounded-2xl border border-[#E4DFD5] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {countries.map((c) => (
            <button
              key={c.code}
              type="button"
              onClick={() => {
                setCountry(c.code);
                setExpandedSlug(null);
              }}
              className={`px-3.5 py-2 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                country === c.code
                  ? 'bg-[#141413] text-[#FAF8F4]'
                  : 'bg-[#FAF8F4] border border-[#E4DFD5] text-[#57534E] hover:border-[#141413]'
              }`}
            >
              <span className="font-mono text-[10px] mr-1.5 opacity-70">{c.flagLabel}</span>
              {c.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {[2025, 2026, 2027, 2028].map((y) => (
            <button
              key={y}
              type="button"
              onClick={() => setYear(y)}
              className={`px-3 py-1.5 rounded-lg font-mono text-xs cursor-pointer ${
                year === y
                  ? 'bg-[#C83E2B] text-[#FAF8F4]'
                  : 'bg-[#F4F0E8] text-[#57534E] hover:text-[#141413]'
              }`}
            >
              {y}
            </button>
          ))}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-[#141413] text-xs font-semibold text-[#141413] hover:bg-[#141413] hover:text-[#FAF8F4] transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print List</span>
          </button>
        </div>
      </div>

      {/* Holidays Table */}
      <div className="print-full bg-white rounded-2xl border border-[#DED8CE] paper-sheet-shadow overflow-hidden">
        <div className="px-6 py-5 border-b border-[#E4DFD5] flex flex-wrap items-baseline justify-between gap-2 bg-[#FAF8F4]">
          <div>
            <h2 className="font-serif text-3xl text-[#141413]">
              {countries.find((c) => c.code === country)?.name} Holidays · {year}
            </h2>
            <p className="text-xs text-[#78716C] mt-1">
              Click any holiday to inspect its exact dates over the next 10 years.
            </p>
          </div>
          <a
            href={`/builder?year=${year}`}
            className="no-print inline-flex items-center gap-1.5 text-xs font-semibold text-[#C83E2B] hover:underline"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Print {year} Calendar with Holidays →</span>
          </a>
        </div>

        <div className="divide-y divide-[#EFECE4]">
          {holidays.map((h) => {
            const info = formatReadableDate(h.date);
            const isExpanded = expandedSlug === h.slug;
            const tenYearDates = isExpanded
              ? getMultiYearHolidayDates(h.slug, country, year, 10)
              : [];

            return (
              <div key={h.id} className="transition-colors hover:bg-[#FAF8F4]/60">
                <button
                  type="button"
                  onClick={() => setExpandedSlug(isExpanded ? null : h.slug)}
                  className="w-full px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <div className="min-w-[200px]">
                    <div className="flex items-center gap-2">
                      <span className="font-serif text-[22px] text-[#141413] leading-tight">
                        {h.name}
                      </span>
                      <span
                        className={`font-mono text-[9.5px] uppercase tracking-wider px-2 py-0.5 rounded-full ${
                          h.type === 'public'
                            ? 'bg-[#FBF1EE] text-[#C83E2B]'
                            : 'bg-[#F3EFE7] text-[#78716C]'
                        }`}
                      >
                        {h.type}
                      </span>
                    </div>
                    <p className="text-xs text-[#78716C] mt-0.5">{h.description}</p>
                  </div>

                  <div className="flex items-center gap-5 sm:gap-8 ml-auto">
                    <div className="text-right">
                      <div className="font-mono text-xs font-semibold text-[#141413] tabular-nums">
                        {info.formatted}
                      </div>
                      <div className="text-[11px] text-[#78716C]">{info.weekday}</div>
                    </div>

                    <div className="w-24 text-right font-mono text-[11px] tabular-nums">
                      {info.diffDays === 0 ? (
                        <span className="px-2 py-0.5 rounded-full bg-[#C83E2B] text-white font-semibold">
                          Today
                        </span>
                      ) : info.diffDays > 0 ? (
                        <span className="text-[#2F5241] font-semibold">
                          in {info.diffDays}d
                        </span>
                      ) : (
                        <span className="text-[#8C867C]">
                          {Math.abs(info.diffDays)}d ago
                        </span>
                      )}
                    </div>

                    <ChevronDown
                      className={`no-print w-4 h-4 text-[#8C867C] transition-transform ${
                        isExpanded ? 'rotate-180 text-[#C83E2B]' : ''
                      }`}
                    />
                  </div>
                </button>

                {isExpanded && (
                  <div className="px-6 pb-5 pt-2 bg-[#FAF8F4] border-t border-[#EFECE4]">
                    <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#78716C] mb-3">
                      10-Year Date Schedule ({year} – {year + 9})
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {tenYearDates.map((item) => {
                        const meta = formatReadableDate(item.date);
                        return (
                          <a
                            key={item.id}
                            href={`/calendar/${item.year}/${item.month}`}
                            className="p-2.5 rounded-xl bg-white border border-[#E4DFD5] hover:border-[#C83E2B] transition-colors"
                          >
                            <div className="font-mono text-xs font-semibold text-[#C83E2B] tabular-nums">
                              {item.year}
                            </div>
                            <div className="text-xs font-medium text-[#141413] mt-0.5">
                              {meta.formatted.replace(`, ${item.year}`, '')}
                            </div>
                            <div className="text-[10.5px] text-[#78716C]">{meta.weekday}</div>
                          </a>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
