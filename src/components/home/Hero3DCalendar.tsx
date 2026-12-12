import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Camera, ChevronLeft, ChevronRight, Printer, Sparkles } from 'lucide-react';
import { buildMonthMatrix, getMonthSlug } from '../../lib/calendar/dateEngine';
import { getHolidayMapForYear } from '../../lib/calendar/holidays';

export const Hero3DCalendar: React.FC = () => {
  const [year, setYear] = useState(2026);
  const [month, setMonth] = useState(12);
  const [tilt, setTilt] = useState({ rx: 6, ry: -11 });
  const [isFlipping, setIsFlipping] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => {
      setReducedMotion(e.matches);
      if (e.matches) setTilt({ rx: 0, ry: 0 });
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const matrix = useMemo(
    () => buildMonthMatrix(year, month, 'sunday', 'en'),
    [year, month]
  );

  const holidays = useMemo(() => getHolidayMapForYear(year, 'US'), [year]);

  const handleStepMonth = (delta: number) => {
    const applyStep = () => {
      const next = month + delta;
      if (next < 1) {
        setYear((y) => y - 1);
        setMonth(12);
      } else if (next > 12) {
        setYear((y) => y + 1);
        setMonth(1);
      } else {
        setMonth(next);
      }
    };
    if (reducedMotion) {
      applyStep();
      return;
    }
    setIsFlipping(true);
    setTimeout(() => {
      applyStep();
      setIsFlipping(false);
    }, 170);
  };

  const handlePointerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: 6 - y * 12,
      ry: -10 + x * 16,
    });
  };

  const handlePointerLeave = () => {
    if (reducedMotion) return;
    setTilt({ rx: 6, ry: -11 });
  };

  const sampleNotes: Record<string, string> = {
    '2026-12-14': 'Print Studio Launch',
    '2026-12-18': 'Family Photo Order',
    '2026-12-25': 'Christmas Day',
    '2027-01-01': "New Year's Day",
    '2027-01-12': 'Q1 Planning Review',
  };

  return (
    <section className="relative bg-[#111110] text-[#FAF8F4] overflow-hidden border-b border-[#252320]">
      {/* Subtle architectural directional studio lighting (no garish neon gradients) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 58% at 72% 46%, rgba(250, 244, 232, 0.085), transparent 68%), radial-gradient(ellipse 50% 45% at 15% 18%, rgba(200, 62, 43, 0.07), transparent 65%)',
        }}
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 sm:pt-14 sm:pb-20 lg:pt-20 lg:pb-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-center">
          {/* Left Editorial Column */}
          <div className="lg:col-span-6 space-y-6 sm:space-y-7">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#2C2A26] bg-[#191817] text-xs text-[#C7C1B6] max-w-full">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C83E2B] shrink-0" />
              <span className="font-mono uppercase tracking-[0.12em] sm:tracking-[0.16em] text-[9.5px] sm:text-[10.5px] truncate">
                Free Vector PDF · 300-DPI Photo Studio · Zero Sign-Up
              </span>
            </div>

            <h1 className="font-serif text-[38px] sm:text-[58px] lg:text-[68px] leading-[1.02] tracking-[-0.025em] text-[#FAF8F4]">
              Printable calendars,{' '}
              <span className="italic text-[#E8DFD1]">elevated</span> to archival print.
            </h1>

            <p className="text-[15px] sm:text-[18px] leading-[1.65] text-[#B8B2A7] max-w-xl font-normal">
              Design precision-grid monthly, annual, and custom photo calendars directly in your
              browser. Print cleanly on any paper size from Letter and A4 to studio wall posters —
              completely free, private, and instant.
            </p>

            {/* Primary CTAs */}
            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <a
                href="/builder"
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full bg-[#C83E2B] hover:bg-[#A62F1F] text-[#FAF8F4] text-[14.5px] font-semibold transition-all shadow-lg shadow-black/30"
              >
                <span>Create a Calendar</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href="/templates"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-[#35322D] hover:border-[#625D55] bg-[#181715] hover:bg-[#22201D] text-[#FAF8F4] text-[14.5px] font-medium transition-colors"
              >
                <span>Explore Templates</span>
              </a>
            </div>

            {/* Quick Studio Shortcuts */}
            <div className="pt-5 border-t border-[#252320] grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4 max-w-lg">
              <a href="/photo-calendar" className="group space-y-1">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#A6A095] group-hover:text-[#FAF8F4] transition-colors">
                  <Camera className="w-3.5 h-3.5 text-[#C83E2B]" />
                  Photo Studio
                </span>
                <p className="text-xs text-[#787268] group-hover:text-[#A6A095] transition-colors">
                  12-month photo books
                </p>
              </a>
              <a href="/calendar" className="group space-y-1">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#A6A095] group-hover:text-[#FAF8F4] transition-colors">
                  <Printer className="w-3.5 h-3.5 text-[#C83E2B]" />
                  Quick Print
                </span>
                <p className="text-xs text-[#787268] group-hover:text-[#A6A095] transition-colors">
                  Type notes & print now
                </p>
              </a>
              <a href="/excel-calendar" className="group space-y-1">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#A6A095] group-hover:text-[#FAF8F4] transition-colors">
                  <Sparkles className="w-3.5 h-3.5 text-[#B07D3B]" />
                  Excel & ICS
                </span>
                <p className="text-xs text-[#787268] group-hover:text-[#A6A095] transition-colors">
                  Instant .xlsx & .ics
                </p>
              </a>
            </div>
          </div>

          {/* Right Column: Large Floating 3D Physical Spiral-Bound Calendar */}
          <div
            className="lg:col-span-6 perspective-1800 py-4"
            onMouseMove={handlePointerMove}
            onMouseLeave={handlePointerLeave}
          >
            <div className="relative mx-auto max-w-[520px]">
              {/* Soft grounded studio floor shadow */}
              <div
                aria-hidden="true"
                className="absolute -bottom-8 left-10 right-10 h-14 rounded-full bg-black/70 blur-2xl"
              />

              {/* 3D Floating Calendar Assembly */}
              <div
                className="preserve-3d relative transition-transform duration-300 ease-out"
                style={{
                  transform: reducedMotion
                    ? 'none'
                    : `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                }}
              >
                {/* Stacked backing sheets for physical thickness */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 rounded-[14px] bg-[#D9D2C5] border border-[#BEB6A7]"
                  style={{ transform: 'translate3d(12px, 14px, -22px)' }}
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 rounded-[14px] bg-[#E7E1D6] border border-[#CFC8BA]"
                  style={{ transform: 'translate3d(6px, 7px, -11px)' }}
                />

                {/* Brass / Matte Wire Twin-Loop Spiral Binding */}
                <div
                  aria-hidden="true"
                  className="absolute -top-3.5 left-8 right-8 z-30 flex items-center justify-between pointer-events-none"
                >
                  {Array.from({ length: 11 }).map((_, idx) => (
                    <div key={idx} className="flex flex-col items-center">
                      <div className="w-2.5 h-7 rounded-full border-[2.5px] border-[#C9A875] bg-gradient-to-b from-[#E5C99A] via-[#9D7946] to-[#574122] shadow-md" />
                      <div className="w-2.5 h-2.5 -mt-1.5 rounded-full bg-[#191817] ring-1 ring-black/20" />
                    </div>
                  ))}
                </div>

                {/* Front Archival Cotton Calendar Sheet */}
                <div
                  className={`paper-grain relative rounded-[14px] bg-[#FAF8F4] text-[#141413] border border-[#E2DCD1] studio-sheet-shadow overflow-hidden transition-all duration-200 ${
                    isFlipping ? 'opacity-80 scale-[0.985]' : 'opacity-100 scale-100'
                  }`}
                >
                  {/* Subtle studio top-left specular sheen */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-10"
                    style={{
                      background:
                        'linear-gradient(128deg, rgba(255,255,255,0.52) 0%, rgba(255,255,255,0) 42%, rgba(20,20,19,0.03) 100%)',
                    }}
                  />

                  <div className="relative z-20 p-3.5 sm:p-7 pt-7 sm:pt-8">
                    {/* Sheet Header */}
                    <div className="flex items-end justify-between pb-3.5 mb-3.5 border-b-[1.5px] border-[#141413]">
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C83E2B] mb-1">
                          Edition No. {String(month).padStart(2, '0')} · {year}
                        </p>
                        <h2 className="font-serif text-[34px] sm:text-[40px] leading-none tracking-[-0.02em] text-[#141413]">
                          {matrix.monthName}
                        </h2>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleStepMonth(-1)}
                          aria-label="Previous month"
                          className="w-8 h-8 rounded-full border border-[#DDD7CC] hover:border-[#141413] flex items-center justify-center text-[#57534E] hover:text-[#141413] transition-colors cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStepMonth(1)}
                          aria-label="Next month"
                          className="w-8 h-8 rounded-full border border-[#DDD7CC] hover:border-[#141413] flex items-center justify-center text-[#57534E] hover:text-[#141413] transition-colors cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Weekday labels */}
                    <div className="grid grid-cols-7 mb-1.5">
                      {matrix.shortWeekdayLabels.map((lbl, idx) => (
                        <div
                          key={idx}
                          className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#78716C] px-1"
                        >
                          {lbl}
                        </div>
                      ))}
                    </div>

                    {/* Calendar Grid */}
                    <div className="grid grid-cols-7 border-t border-l border-[#DFD9CE]">
                      {matrix.weeks.flatMap((wk) =>
                        wk.days.map((cell) => {
                          const hol = holidays[cell.dateKey]?.[0];
                          const note = sampleNotes[cell.dateKey];
                          const isHighlighted = cell.isToday;
                          return (
                            <div
                              key={cell.dateKey}
                              className={`min-h-[42px] sm:min-h-[58px] p-1 sm:p-1.5 border-r border-b border-[#DFD9CE] flex flex-col justify-between ${
                                cell.isWeekend ? 'bg-[#F3EFE7]' : 'bg-white/80'
                              } ${isHighlighted ? 'ring-1 ring-inset ring-[#C83E2B] bg-[#FBF2EF]' : ''}`}
                            >
                              {cell.inCurrentMonth && (
                                <>
                                  <div className="flex items-center justify-between">
                                    <span
                                      className={`tabular-nums text-[11px] sm:text-xs font-semibold leading-none ${
                                        hol || isHighlighted
                                          ? 'text-[#C83E2B]'
                                          : 'text-[#141413]'
                                      }`}
                                    >
                                      {cell.day}
                                    </span>
                                    {isHighlighted && (
                                      <span className="w-1.5 h-1.5 rounded-full bg-[#C83E2B]" />
                                    )}
                                  </div>
                                  {(note || hol) && (
                                    <span className="text-[8px] sm:text-[8.5px] leading-tight text-[#57534E] line-clamp-2 font-medium">
                                      {note ?? hol?.name}
                                    </span>
                                  )}
                                </>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Sheet Footer Spec Bar */}
                    <div className="mt-3.5 pt-2.5 border-t border-[#E6E0D6] flex items-center justify-between font-mono text-[9.5px] text-[#78716C]">
                      <span>US LETTER · 8.5 × 11 IN</span>
                      <a
                        href={`/calendar/${year}/${getMonthSlug(month)}/`}
                        className="text-[#C83E2B] hover:underline font-medium"
                      >
                        Open & Print →
                      </a>
                    </div>
                  </div>
                </div>

                {/* Floating Print Spec Callout Chip (subtle physical depth) */}
                <div
                  className="hidden sm:flex items-center gap-2.5 absolute -bottom-5 -left-6 z-30 px-3.5 py-2 rounded-xl bg-[#1A1917] border border-[#2E2C28] text-[#FAF8F4] shadow-xl"
                  style={{ transform: 'translateZ(30px)' }}
                >
                  <span className="w-2 h-2 rounded-full bg-[#2F5241]" />
                  <div className="leading-tight">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[#FAF8F4]">
                      Vector PDF Ready
                    </div>
                    <div className="text-[11px] text-[#9E988D]">
                      Crisp at any scale · 300 DPI
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
