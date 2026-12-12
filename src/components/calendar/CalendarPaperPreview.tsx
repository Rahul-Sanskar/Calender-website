import React, { useMemo } from 'react';
import {
  addMonths,
  buildMonthMatrix,
  getLocaleMeta,
  getMonthSequence,
  isRtlLocale,
} from '../../lib/calendar/dateEngine';
import { getHolidayMapForYear } from '../../lib/calendar/holidays';
import { ACCENT_PALETTES, getOrientedDimensionsPt } from '../../lib/calendar/paperSpecs';
import type { CalendarConfig, HolidayItem } from '../../lib/calendar/types';

interface CalendarPaperPreviewProps {
  config: CalendarConfig;
  previewMonth?: number;
  compactCard?: boolean;
  className?: string;
}

const MiniMonthGrid: React.FC<{
  year: number;
  month: number;
  config: CalendarConfig;
  holidays: Record<string, HolidayItem[]>;
  ultraCompact?: boolean;
}> = ({ year, month, config, holidays, ultraCompact = false }) => {
  const matrix = useMemo(
    () => buildMonthMatrix(year, month, config.weekStartsOn, config.locale),
    [year, month, config.weekStartsOn, config.locale]
  );
  const accent = ACCENT_PALETTES[config.accent];

  const borderColor =
    config.gridColor === 'black'
      ? 'border-[#1F1F1D]'
      : config.gridColor === 'subtle'
        ? 'border-[#EBE6DD]'
        : 'border-[#D8D2C7]';

  return (
    <div className="flex flex-col h-full min-h-0">
      <div
        className="flex items-baseline justify-between pb-0.5 mb-1 border-b"
        style={{ borderColor: accent.hex }}
      >
        <span
          className={`font-serif text-[#141413] leading-none truncate ${
            ultraCompact ? 'text-[9px] sm:text-[10px]' : 'text-[12px] sm:text-[14px]'
          }`}
        >
          {matrix.monthName}
        </span>
        {!ultraCompact && (
          <span className="font-mono text-[8px] text-[#78716C] tabular-nums">{year}</span>
        )}
      </div>

      <div className="grid grid-cols-7 text-center mb-0.5">
        {matrix.shortWeekdayLabels.map((lbl, idx) => (
          <div
            key={idx}
            className={`font-mono uppercase text-[#78716C] ${
              ultraCompact ? 'text-[5.5px]' : 'text-[7px]'
            }`}
          >
            {ultraCompact ? lbl.slice(0, 1) : lbl.slice(0, 2)}
          </div>
        ))}
      </div>

      <div
        className={`grid grid-cols-7 flex-1 min-h-0 ${
          config.showGridLines ? `border-t border-l ${borderColor}` : ''
        }`}
      >
        {matrix.weeks.flatMap((wk) =>
          wk.days.map((cell) => {
            const isHol = (holidays[cell.dateKey]?.length ?? 0) > 0;
            return (
              <div
                key={cell.dateKey}
                className={`flex items-center justify-center tabular-nums leading-none ${
                  config.showGridLines ? `border-r border-b ${borderColor}` : ''
                } ${config.shadeWeekends && cell.isWeekend ? 'bg-[#F5F1E9]' : ''} ${
                  ultraCompact ? 'text-[6px] py-[1px]' : 'text-[8px] py-[2px]'
                }`}
                style={{
                  color: !cell.inCurrentMonth
                    ? 'transparent'
                    : isHol
                      ? accent.hex
                      : '#141413',
                  fontWeight: isHol || config.daySize === 'big' ? 600 : 400,
                }}
              >
                {cell.inCurrentMonth ? cell.day : ''}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export const CalendarPaperPreview: React.FC<CalendarPaperPreviewProps> = ({
  config,
  previewMonth,
  compactCard = false,
  className = '',
}) => {
  const dims = getOrientedDimensionsPt(config.paperSize, config.orientation);
  const aspectRatio = `${dims.width} / ${dims.height}`;
  const accent = ACCENT_PALETTES[config.accent];
  const localeMeta = getLocaleMeta(config.locale);
  const isRtl = isRtlLocale(config.locale);
  const activeMonth = previewMonth ?? config.startMonth;

  const holidays = useMemo(
    () => ({
      ...getHolidayMapForYear(config.year, config.holidayCountry),
      ...getHolidayMapForYear(config.year + 1, config.holidayCountry),
      ...getHolidayMapForYear(config.year - 1, config.holidayCountry),
    }),
    [config.year, config.holidayCountry]
  );

  const monthMatrix = useMemo(
    () => buildMonthMatrix(config.year, activeMonth, config.weekStartsOn, config.locale),
    [config.year, activeMonth, config.weekStartsOn, config.locale]
  );

  const sequence12 = useMemo(
    () => getMonthSequence(config.year, config.startMonth, 12),
    [config.year, config.startMonth]
  );

  const borderColor =
    config.gridColor === 'black'
      ? 'border-[#1F1F1D]'
      : config.gridColor === 'subtle'
        ? 'border-[#ECE7DF]'
        : 'border-[#D8D2C7]';

  const padClass = compactCard ? 'p-3' : 'p-4 sm:p-6';

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      style={{ aspectRatio }}
      className={`paper-grain bg-white text-[#141413] border border-[#DED8CE] paper-sheet-shadow relative overflow-hidden flex flex-col select-none ${padClass} ${className}`}
    >
      {/* MONTHLY */}
      {config.layout === 'monthly' && (
        <div className="flex flex-col h-full min-h-0">
          <div
            className="flex items-baseline justify-between pb-1.5 mb-2 border-b-[1.5px]"
            style={{ borderColor: accent.hex }}
          >
            <span
              className={`font-serif tracking-[-0.02em] leading-none ${
                compactCard ? 'text-sm' : 'text-xl sm:text-2xl'
              }`}
            >
              {monthMatrix.monthName}
            </span>
            <span
              className={`font-mono tabular-nums ${
                compactCard ? 'text-[9px]' : 'text-xs'
              }`}
              style={{ color: accent.hex }}
            >
              {config.year}
            </span>
          </div>

          <div className="flex-1 min-h-0 flex gap-2.5">
            <div className="flex-1 flex flex-col min-h-0">
              <div
                className={`grid mb-1 ${
                  config.showWeekNumbers ? 'grid-cols-[18px_repeat(7,1fr)]' : 'grid-cols-7'
                }`}
              >
                {config.showWeekNumbers && (
                  <div className="font-mono text-[7px] uppercase text-[#9A948A]">
                    {localeMeta.wkShort}
                  </div>
                )}
                {monthMatrix.shortWeekdayLabels.map((lbl, i) => (
                  <div
                    key={i}
                    className={`font-mono uppercase text-[#78716C] ${
                      compactCard ? 'text-[6.5px]' : 'text-[8.5px] sm:text-[9.5px]'
                    }`}
                  >
                    {lbl}
                  </div>
                ))}
              </div>

              <div
                className={`flex-1 min-h-0 grid ${
                  config.showWeekNumbers ? 'grid-cols-[18px_repeat(7,1fr)]' : 'grid-cols-7'
                } ${config.showGridLines ? `border-t border-l ${borderColor}` : ''}`}
                style={{ gridTemplateRows: `repeat(${monthMatrix.weeks.length}, minmax(0, 1fr))` }}
              >
                {monthMatrix.weeks.map((wk) => (
                  <React.Fragment key={wk.isoWeek}>
                    {config.showWeekNumbers && (
                      <div
                        className={`font-mono text-[7px] text-[#9A948A] pt-1 pl-0.5 tabular-nums ${
                          config.showGridLines ? `border-r border-b ${borderColor}` : ''
                        }`}
                      >
                        {wk.isoWeek}
                      </div>
                    )}
                    {wk.days.map((cell) => {
                      const dayHols = holidays[cell.dateKey] ?? [];
                      return (
                        <div
                          key={cell.dateKey}
                          className={`p-1 flex flex-col justify-between overflow-hidden ${
                            config.showGridLines ? `border-r border-b ${borderColor}` : ''
                          } ${config.shadeWeekends && cell.isWeekend ? 'bg-[#F6F3EC]' : ''}`}
                        >
                          {cell.inCurrentMonth && (
                            <>
                              <span
                                className={`tabular-nums leading-none ${
                                  config.daySize === 'big'
                                    ? compactCard
                                      ? 'text-[10px] font-semibold'
                                      : 'text-sm sm:text-base font-semibold'
                                    : compactCard
                                      ? 'text-[7.5px] font-semibold'
                                      : 'text-[10px] sm:text-[11px] font-semibold'
                                }`}
                                style={{
                                  color: dayHols.length > 0 ? accent.hex : '#141413',
                                }}
                              >
                                {cell.day}
                              </span>
                              {!compactCard && dayHols.length > 0 && (
                                <span
                                  className="text-[7px] leading-tight truncate font-medium"
                                  style={{ color: accent.hex }}
                                >
                                  {dayHols[0].name}
                                </span>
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

            {config.includeNotes && config.orientation === 'landscape' && (
              <div className="w-[23%] border border-[#E4DFD5] bg-[#FAF8F4] p-2 flex flex-col">
                <div
                  className="font-mono uppercase tracking-wider mb-1.5"
                  style={{
                    fontSize: compactCard ? '5.5px' : '7.5px',
                    color: accent.hex,
                  }}
                >
                  Notes
                </div>
                <div className="flex-1 flex flex-col justify-between py-0.5">
                  {Array.from({ length: compactCard ? 7 : 10 }).map((_, idx) => (
                    <div key={idx} className="border-b border-[#E3DDD2] h-1" />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* YEARLY 12-ON-1 */}
      {config.layout === 'yearly' && (
        <div className="flex flex-col h-full min-h-0">
          <div className="flex items-baseline justify-between mb-2">
            <span
              className={`font-serif tracking-[-0.02em] leading-none ${
                compactCard ? 'text-xs' : 'text-lg sm:text-2xl'
              }`}
            >
              {config.startMonth === 1
                ? `${config.year} Calendar`
                : `${config.year}–${config.year + 1}`}
            </span>
            <span
              className="font-mono text-[7px] uppercase tracking-widest"
              style={{ color: accent.hex }}
            >
              Annual
            </span>
          </div>
          <div
            className={`flex-1 min-h-0 grid gap-2 ${
              config.orientation === 'landscape'
                ? 'grid-cols-4 grid-rows-3'
                : 'grid-cols-3 grid-rows-4'
            }`}
          >
            {sequence12.map((m) => (
              <MiniMonthGrid
                key={`${m.year}-${m.month}`}
                year={m.year}
                month={m.month}
                config={config}
                holidays={holidays}
                ultraCompact
              />
            ))}
          </div>
        </div>
      )}

      {/* TWO MONTH */}
      {config.layout === 'two-month' && (
        <div
          className={`flex-1 min-h-0 grid gap-3 ${
            config.orientation === 'landscape' ? 'grid-cols-2' : 'grid-rows-2'
          }`}
        >
          {sequence12.slice(0, 2).map((m) => (
            <MiniMonthGrid
              key={`${m.year}-${m.month}`}
              year={m.year}
              month={m.month}
              config={config}
              holidays={holidays}
              ultraCompact={compactCard}
            />
          ))}
        </div>
      )}

      {/* FOUR-MONTH OVERVIEW */}
      {config.layout === 'four-month-overview' && (
        <div className="flex flex-col h-full min-h-0 gap-2">
          <div className="grid grid-cols-3 gap-2 h-[28%] min-h-0">
            {[
              addMonths(config.year, activeMonth, -1),
              addMonths(config.year, activeMonth, 1),
              addMonths(config.year, activeMonth, 2),
            ].map((m) => (
              <MiniMonthGrid
                key={`${m.year}-${m.month}`}
                year={m.year}
                month={m.month}
                config={config}
                holidays={holidays}
                ultraCompact
              />
            ))}
          </div>
          <div className="flex-1 min-h-0">
            <MiniMonthGrid
              year={config.year}
              month={activeMonth}
              config={config}
              holidays={holidays}
              ultraCompact={compactCard}
            />
          </div>
        </div>
      )}

      {/* FOUR MONTHS PER PAGE */}
      {config.layout === 'four-months-per-page' && (
        <div className="flex-1 min-h-0 grid grid-cols-2 grid-rows-2 gap-3">
          {sequence12.slice(0, 4).map((m) => (
            <MiniMonthGrid
              key={`${m.year}-${m.month}`}
              year={m.year}
              month={m.month}
              config={config}
              holidays={holidays}
              ultraCompact={compactCard}
            />
          ))}
        </div>
      )}

      {/* SIX MONTHS PER PAGE / NEXT SIX MONTHS */}
      {(config.layout === 'six-months-per-page' ||
        config.layout === 'next-six-months') && (
        <div
          className={`flex-1 min-h-0 grid gap-2.5 ${
            config.orientation === 'landscape'
              ? 'grid-cols-3 grid-rows-2'
              : 'grid-cols-2 grid-rows-3'
          }`}
        >
          {sequence12.slice(0, 6).map((m) => (
            <MiniMonthGrid
              key={`${m.year}-${m.month}`}
              year={m.year}
              month={m.month}
              config={config}
              holidays={holidays}
              ultraCompact
            />
          ))}
        </div>
      )}
    </div>
  );
};
