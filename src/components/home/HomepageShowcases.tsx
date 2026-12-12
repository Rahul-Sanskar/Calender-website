import React, { useCallback, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Camera,
  Check,
  ChevronDown,
  Download,
  FileSpreadsheet,
  Globe,
  Printer,
  ShieldCheck,
  Sliders,
  Users,
} from 'lucide-react';
import { CalendarPaperPreview } from '../calendar/CalendarPaperPreview';
import { CALENDAR_LOCALES } from '../../lib/calendar/dateEngine';
import {
  ACCENT_PALETTES,
  PAPER_LIST,
  getOrientedDimensionsPt,
} from '../../lib/calendar/paperSpecs';
import {
  CURATED_ARTWORKS,
  PHOTO_THEMES,
  PRINTABLE_TEMPLATES,
  renderArtworkToDataUrl,
} from '../../lib/calendar/templates';
import { bytesToBlob, triggerFileDownload } from '../../lib/export/icsExporter';
import type {
  AccentPaletteId,
  CalendarConfig,
  LocaleCode,
  Orientation,
  PhotoThemeId,
} from '../../lib/calendar/types';

/* -------------------------------------------------------------------------- */
/*  Reusable Cursor-Reactive 3D Tilt + Archival Specular Sheen Wrapper        */
/* -------------------------------------------------------------------------- */

const TiltFrame: React.FC<{
  children: React.ReactNode;
  maxTilt?: number;
  className?: string;
}> = ({ children, maxTilt = 7, className = '' }) => {
  const [style, setStyle] = useState<{
    rx: number;
    ry: number;
    gx: number;
    gy: number;
    active: boolean;
  }>({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const onMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        return;
      }
      const rect = e.currentTarget.getBoundingClientRect();
      const px = (e.clientX - rect.left) / Math.max(1, rect.width);
      const py = (e.clientY - rect.top) / Math.max(1, rect.height);
      setStyle({
        rx: (0.5 - py) * maxTilt * 2,
        ry: (px - 0.5) * maxTilt * 2,
        gx: Math.round(px * 100),
        gy: Math.round(py * 100),
        active: true,
      });
    },
    [maxTilt]
  );

  const onLeave = useCallback(() => {
    setStyle((prev) => ({ ...prev, rx: 0, ry: 0, active: false }));
  }, []);

  return (
    <div
      className={`perspective-1800 ${className}`}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
    >
      <div
        className="relative preserve-3d transition-transform duration-300 ease-out will-change-transform"
        style={{
          transform: style.active
            ? `rotateX(${style.rx.toFixed(2)}deg) rotateY(${style.ry.toFixed(2)}deg) translateZ(6px)`
            : 'rotateX(0deg) rotateY(0deg) translateZ(0px)',
        }}
      >
        {children}
        {/* Subtle studio light sheen following pointer */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-md transition-opacity duration-300"
          style={{
            opacity: style.active ? 1 : 0,
            background: `radial-gradient(circle at ${style.gx}% ${style.gy}%, rgba(255,253,248,0.22), transparent 58%)`,
          }}
        />
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  Scroll-Driven Editorial Archival Spec Ribbon                              */
/* -------------------------------------------------------------------------- */

export const ScrollSpecRibbon: React.FC = () => {
  const items = [
    'US LETTER 8.5 × 11 IN',
    'ISO A4 210 × 297 MM',
    '300-DPI VECTOR PDF',
    'ZERO SERVER UPLOADS',
    '22 EDITABLE TEMPLATES',
    '8 GLOBAL HOLIDAY MARKETS',
    'ISO A3 & 27 × 40 POSTERS',
    '100% FREE PRINT STUDIO',
  ];

  return (
    <div
      aria-hidden="true"
      className="no-print overflow-hidden bg-[#141413] text-[#FAF8F4] border-y border-[#262420] py-3.5 select-none"
    >
      <div
        data-scroll-marquee="forward"
        className="flex items-center gap-8 whitespace-nowrap w-max font-mono text-[10.5px] uppercase tracking-[0.22em] text-[#C8C2B8]"
      >
        {[...items, ...items].map((label, i) => (
          <span key={i} className="inline-flex items-center gap-8">
            <span>{label}</span>
            <span className="w-1.5 h-1.5 rounded-full bg-[#C83E2B]" />
          </span>
        ))}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  SECTION 5: Photo-Calendar Creation Showcase                               */
/* -------------------------------------------------------------------------- */

export const PhotoStudioShowcase: React.FC = () => {
  const [selectedTheme, setSelectedTheme] = useState<PhotoThemeId>('gallery-minimal');
  const [artIdx, setArtIdx] = useState(0);

  const artwork = CURATED_ARTWORKS[artIdx];
  const imgUrl = renderArtworkToDataUrl(artwork.id, 1200, 820);
  const themeSpec = PHOTO_THEMES.find((t) => t.id === selectedTheme) ?? PHOTO_THEMES[0];

  return (
    <section className="bg-[#FAF8F4] py-14 sm:py-20 lg:py-28 border-t border-[#E4DFD5] overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Darkroom Preview Stage with Scrubbed Lift & Inner Photo Parallax */}
          <div className="lg:col-span-7">
            <div
              data-darkroom-stage
              className="darkroom-surface rounded-2xl p-6 sm:p-10 border border-[#262420] shadow-2xl will-change-transform"
            >
              <div className="flex items-center justify-between mb-6 text-xs font-mono text-[#9E988D]">
                <span className="inline-flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#C83E2B]" />
                  DAYPRESS PHOTO STUDIO · 300 DPI
                </span>
                <span>{themeSpec.name.toUpperCase()}</span>
              </div>

              {/* Illuminated Physical Photo-Calendar Sheet with 3D Tilt & Theme Morph */}
              <div className="mx-auto max-w-[400px]">
                <TiltFrame maxTilt={6}>
                  <div key={`${selectedTheme}-${artIdx}`} className="sheet-swap-enter">
                    {selectedTheme === 'kinfolk-split' ? (
                      <div className="paper-grain bg-[#FAF8F4] rounded-md studio-sheet-shadow p-4 aspect-[11/8.5] grid grid-cols-12 gap-3.5 text-[#141413]">
                        <div className="col-span-5 flex flex-col overflow-hidden">
                          <div className="w-full flex-1 overflow-hidden rounded-[2px]">
                            <img
                              data-photo-parallax
                              src={imgUrl}
                              alt={artwork.name}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-cover will-change-transform"
                            />
                          </div>
                          <p className="mt-1.5 font-serif italic text-[9px] text-[#6E675F] truncate">
                            {artwork.caption}
                          </p>
                        </div>
                        <div className="col-span-7 flex flex-col">
                          <div className="flex items-baseline justify-between border-b border-[#C83E2B] pb-1 mb-1.5">
                            <span className="font-serif text-lg">{artwork.season}</span>
                            <span className="font-mono text-[9px] text-[#C83E2B]">2027</span>
                          </div>
                          <MiniPhotoDatesGrid accent="#C83E2B" compact />
                        </div>
                      </div>
                    ) : selectedTheme === 'full-bleed' ? (
                      <div className="bg-[#141413] rounded-md studio-sheet-shadow overflow-hidden aspect-[8.5/11] flex flex-col">
                        <div className="h-[56%] relative overflow-hidden">
                          <img
                            data-photo-parallax
                            src={imgUrl}
                            alt={artwork.name}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover will-change-transform"
                          />
                          <div className="absolute bottom-2.5 left-4 right-4 flex items-end justify-between text-[#FAF8F4]">
                            <span className="font-serif text-xl drop-shadow">{artwork.season}</span>
                            <span className="font-mono text-[9px] uppercase tracking-widest opacity-85">
                              2027
                            </span>
                          </div>
                        </div>
                        <div className="flex-1 bg-white m-3 rounded-[2px] p-3 flex flex-col text-[#141413]">
                          <MiniPhotoDatesGrid accent="#C83E2B" />
                        </div>
                      </div>
                    ) : (
                      <div
                        className={`paper-grain rounded-md studio-sheet-shadow p-5 aspect-[8.5/11] flex flex-col text-[#141413] ${
                          selectedTheme === 'analog-film' ? 'bg-[#F8F4EC]' : 'bg-white'
                        }`}
                      >
                        <div
                          className={`h-[52%] overflow-hidden ${
                            selectedTheme === 'analog-film'
                              ? 'p-2 bg-[#141413]'
                              : selectedTheme === 'botanical-type'
                                ? 'rounded-t-[140px] border border-[#E2DCD1]'
                                : 'border border-[#EBE6DD]'
                          }`}
                        >
                          <img
                            data-photo-parallax
                            src={imgUrl}
                            alt={artwork.name}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover will-change-transform"
                          />
                        </div>
                        <div className="flex items-center justify-between mt-2.5 mb-2">
                          <p className="font-serif italic text-[10.5px] text-[#6E675F] truncate">
                            {artwork.caption}
                          </p>
                          {selectedTheme === 'analog-film' && (
                            <span className="font-mono text-[8px] text-[#9E6B2B]">
                              FRAME 0{artIdx + 1}A
                            </span>
                          )}
                        </div>
                        <div className="flex items-baseline justify-between border-b border-[#141413] pb-1 mb-1.5">
                          <span className="font-serif text-xl">{artwork.season}</span>
                          <span className="font-mono text-[9px] text-[#78716C]">2027</span>
                        </div>
                        <MiniPhotoDatesGrid
                          accent={selectedTheme === 'botanical-type' ? '#2F5241' : '#141413'}
                        />
                      </div>
                    )}
                  </div>
                </TiltFrame>
              </div>

              {/* Artwork Quick Switcher */}
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                {CURATED_ARTWORKS.slice(0, 5).map((art, i) => (
                  <button
                    key={art.id}
                    type="button"
                    onClick={() => setArtIdx(i)}
                    className={`px-3 py-1 rounded-full font-mono text-[10px] uppercase tracking-wider border transition-all duration-200 cursor-pointer ${
                      i === artIdx
                        ? 'bg-[#FAF8F4] text-[#141413] border-[#FAF8F4] scale-[1.03]'
                        : 'border-[#33302B] text-[#A6A095] hover:text-[#FAF8F4] hover:border-[#6E685E]'
                    }`}
                  >
                    {art.season.slice(0, 3)} · {art.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Narrative & Theme Selector */}
          <div data-reveal-group className="lg:col-span-5 space-y-6">
            <div className="space-y-3">
              <p
                data-reveal-item
                className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#C83E2B]"
              >
                Signature Photo-Calendar Studio
              </p>
              <div data-rule-draw className="h-[1.5px] w-14 bg-[#C83E2B]" />
              <h2
                data-reveal-item
                className="font-serif text-[38px] sm:text-[46px] leading-[1.05] tracking-[-0.02em] text-[#141413]"
              >
                Your photographs. <span className="italic">Gallery</span> typography.
              </h2>
              <p
                data-reveal-item
                className="text-[15.5px] leading-relaxed text-[#57534E]"
              >
                Upload twelve photos at once or curate month by month. Adjust focal framing, apply
                subtle film color grades, mark family birthdays, and export a print-ready 300-DPI
                PDF — without a single image ever leaving your device.
              </p>
            </div>

            {/* Theme Pills */}
            <div data-reveal-item className="space-y-2.5">
              <div className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#78716C]">
                Preview Editorial Theme
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {PHOTO_THEMES.slice(0, 4).map((theme) => (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setSelectedTheme(theme.id)}
                    className={`text-left p-3 rounded-xl border transition-all duration-200 cursor-pointer ${
                      selectedTheme === theme.id
                        ? 'bg-white border-[#141413] shadow-sm -translate-y-0.5'
                        : 'bg-[#F4F0E8]/70 border-[#E4DFD5] hover:border-[#BEB7AA] hover:-translate-y-0.5'
                    }`}
                  >
                    <div className="text-xs font-semibold text-[#141413]">{theme.name}</div>
                    <div className="text-[11px] text-[#78716C] mt-0.5 line-clamp-1">
                      {theme.tagline}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Trust bullets */}
            <ul data-reveal-item className="space-y-2 text-sm text-[#44403C]">
              <li className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#2F5241] shrink-0" />
                <span>100% browser-local processing — photos are never uploaded to servers</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-[#2F5241] shrink-0" />
                <span>Live DPI resolution checker & optional print-shop trim marks</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-[#2F5241] shrink-0" />
                <span>Autosaved locally in IndexedDB so you can finish across sessions</span>
              </li>
            </ul>

            <div data-reveal-item className="pt-2 flex flex-wrap items-center gap-3">
              <a
                href="/studio"
                className="group inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full bg-[#C83E2B] hover:bg-[#A62F1F] text-[#FAF8F4] text-sm font-semibold transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[#C83E2B]/20"
              >
                <Sliders className="w-4 h-4" />
                <span>Open Full Design Studio</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </a>
              <a
                href={`/photo-calendar?theme=${selectedTheme}`}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full border border-[#141413] text-[#141413] hover:bg-[#141413] hover:text-[#FAF8F4] text-sm font-semibold transition-all hover:-translate-y-0.5"
              >
                <Camera className="w-4 h-4" />
                <span>12-Month Photo Book</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

const MiniPhotoDatesGrid: React.FC<{ accent: string; compact?: boolean }> = ({
  accent,
  compact = false,
}) => (
  <div className="flex-1 flex flex-col min-h-0">
    <div className="grid grid-cols-7 text-center font-mono text-[6.5px] uppercase text-[#8C867C] mb-1">
      {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
        <span key={i}>{d}</span>
      ))}
    </div>
    <div className="grid grid-cols-7 flex-1 gap-y-0.5 text-center items-center tabular-nums">
      {Array.from({ length: 35 }).map((_, i) => {
        const day = i - 1;
        const valid = day >= 1 && day <= 31;
        return (
          <span
            key={i}
            className={`${compact ? 'text-[8px]' : 'text-[9.5px]'} leading-none`}
            style={{
              color: !valid ? 'transparent' : day === 14 || day === 25 ? accent : '#141413',
              fontWeight: day === 14 || day === 25 ? 700 : 500,
            }}
          >
            {valid ? day : '.'}
          </span>
        );
      })}
    </div>
  </div>
);

/* -------------------------------------------------------------------------- */
/*  SECTION 6: Calendar Template Gallery with Interactive Cards               */
/* -------------------------------------------------------------------------- */

export const TemplateGallerySection: React.FC = () => {
  const [category, setCategory] = useState<'All' | 'Monthly' | 'Yearly' | 'Multi-Month' | 'Academic'>('All');
  const [hasFiltered, setHasFiltered] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const categories = ['All', 'Monthly', 'Yearly', 'Multi-Month', 'Academic'] as const;
  const filtered =
    category === 'All'
      ? PRINTABLE_TEMPLATES.slice(0, 6)
      : PRINTABLE_TEMPLATES.filter((t) => t.category === category);

  const handleQuickDownload = async (preset: (typeof PRINTABLE_TEMPLATES)[number]) => {
    setDownloadingId(preset.id);
    try {
      const fullConfig: CalendarConfig = {
        year: 2026,
        startMonth: 1,
        layout: 'monthly',
        paperSize: 'letter',
        orientation: 'landscape',
        daySize: 'small',
        includeNotes: false,
        shadeWeekends: false,
        showGridLines: true,
        gridColor: 'gray',
        weekStartsOn: 'sunday',
        showWeekNumbers: false,
        accent: 'ink',
        holidayCountry: 'US',
        locale: 'en',
        ...preset.config,
      };
      const { generatePrintableCalendarPdf } = await import('../../lib/export/pdfEngine');
      const bytes = await generatePrintableCalendarPdf(fullConfig);
      triggerFileDownload(
        bytesToBlob(bytes, 'application/pdf'),
        `daypress-${preset.id}-${fullConfig.year}.pdf`
      );
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <section id="templates" className="bg-[#F4F0E8] py-14 sm:py-20 lg:py-28 border-t border-[#E4DFD5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          data-reveal-group
          className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12"
        >
          <div className="space-y-3 max-w-2xl">
            <p
              data-reveal-item
              className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#C83E2B]"
            >
              Printable Template Archive
            </p>
            <div data-rule-draw className="h-[1.5px] w-14 bg-[#C83E2B]" />
            <h2
              data-reveal-item
              className="font-serif text-[38px] sm:text-[48px] leading-[1.04] tracking-[-0.02em] text-[#141413]"
            >
              Ready-to-print editions, rendered in real vectors.
            </h2>
          </div>

          {/* Filter Pills */}
          <div data-reveal-item className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  setHasFiltered(true);
                }}
                className={`px-4 py-2 rounded-full text-xs font-medium transition-all duration-200 cursor-pointer ${
                  category === cat
                    ? 'bg-[#141413] text-[#FAF8F4] shadow-sm scale-[1.03]'
                    : 'bg-white border border-[#DFD9CE] text-[#57534E] hover:border-[#141413] hover:text-[#141413]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div
          key={category}
          data-stagger-grid
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7"
        >
          {filtered.map((preset, idx) => {
            const fullConfig: CalendarConfig = {
              year: 2026,
              startMonth: 1,
              layout: 'monthly',
              paperSize: 'letter',
              orientation: 'landscape',
              daySize: 'small',
              includeNotes: false,
              shadeWeekends: false,
              showGridLines: true,
              gridColor: 'gray',
              weekStartsOn: 'sunday',
              showWeekNumbers: false,
              accent: 'ink',
              holidayCountry: 'US',
              locale: 'en',
              ...preset.config,
            };

            return (
              <article
                key={preset.id}
                data-stagger-card
                style={hasFiltered ? { animationDelay: `${idx * 45}ms` } : undefined}
                className={`${hasFiltered ? 'sheet-swap-enter ' : ''}group bg-white rounded-2xl border border-[#E4DFD5] overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1.5 hover:border-[#BEB7AA] hover:shadow-2xl hover:shadow-black/[0.07]`}
              >
                <div className="drafting-surface p-6 sm:p-7 flex items-center justify-center min-h-[250px] relative">
                  {preset.badge && (
                    <span className="absolute top-3.5 left-3.5 px-2.5 py-1 rounded-full bg-[#141413] text-[#FAF8F4] font-mono text-[9.5px] uppercase tracking-wider z-10">
                      {preset.badge}
                    </span>
                  )}
                  <TiltFrame
                    maxTilt={7}
                    className={`w-full ${
                      fullConfig.orientation === 'portrait' ? 'max-w-[165px]' : 'max-w-[260px]'
                    }`}
                  >
                    <div className="transition-transform duration-300 group-hover:scale-[1.03]">
                      <CalendarPaperPreview config={fullConfig} previewMonth={12} compactCard />
                    </div>
                  </TiltFrame>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#78716C]">
                        {preset.category} · {fullConfig.paperSize.toUpperCase()}
                      </span>
                    </div>
                    <h3 className="font-serif text-[23px] leading-tight text-[#141413] group-hover:text-[#C83E2B] transition-colors">
                      {preset.name}
                    </h3>
                    <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#57534E]">
                      {preset.tagline}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#EFECE4] flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleQuickDownload(preset)}
                      disabled={downloadingId === preset.id}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full bg-[#141413] hover:bg-[#C83E2B] text-[#FAF8F4] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>
                        {downloadingId === preset.id ? 'Generating...' : 'Download PDF'}
                      </span>
                    </button>
                    <a
                      href={`/builder?preset=${preset.id}`}
                      className="inline-flex items-center justify-center px-3.5 py-2 rounded-full border border-[#DFD9CE] hover:border-[#141413] text-[#141413] text-xs font-medium transition-colors"
                    >
                      Customize
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-12 text-center">
          <a
            href="/templates"
            className="group inline-flex items-center gap-2 px-6 py-3 rounded-full border border-[#141413] text-[#141413] hover:bg-[#141413] hover:text-[#FAF8F4] text-sm font-semibold transition-all hover:-translate-y-0.5"
          >
            <span>Browse All 22 Editable Templates Across 14 Categories</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </a>
        </div>
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/*  SECTION 7: Features & Interactive Customization Showcase                  */
/* -------------------------------------------------------------------------- */

export const LiveFeatureShowcase: React.FC = () => {
  const [config, setConfig] = useState<CalendarConfig>({
    year: 2027,
    startMonth: 1,
    layout: 'monthly',
    paperSize: 'letter',
    orientation: 'landscape',
    daySize: 'small',
    includeNotes: true,
    shadeWeekends: true,
    showGridLines: true,
    gridColor: 'gray',
    weekStartsOn: 'sunday',
    showWeekNumbers: true,
    accent: 'vermilion',
    holidayCountry: 'US',
    locale: 'en',
  });

  const accents: AccentPaletteId[] = ['vermilion', 'ink', 'forest', 'cobalt', 'ochre'];
  const sheetTransitionKey = `${config.weekStartsOn}-${config.includeNotes}-${config.shadeWeekends}-${config.showGridLines}-${config.showWeekNumbers}-${config.accent}-${config.locale}`;

  return (
    <section className="bg-[#FAF8F4] py-14 sm:py-20 lg:py-28 border-t border-[#E4DFD5] overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Interactive Controls Column */}
          <div data-reveal-group className="lg:col-span-5 space-y-6">
            <div className="space-y-3">
              <p
                data-reveal-item
                className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#C83E2B]"
              >
                Live Precision Customization
              </p>
              <div data-rule-draw className="h-[1.5px] w-14 bg-[#C83E2B]" />
              <h2
                data-reveal-item
                className="font-serif text-[38px] sm:text-[46px] leading-[1.05] tracking-[-0.02em] text-[#141413]"
              >
                Every rule, margin, and week start — <span className="italic">yours</span>.
              </h2>
              <p
                data-reveal-item
                className="text-[15.5px] leading-relaxed text-[#57534E]"
              >
                Try the controls below. Unlike static template sites that force rigid PDFs,
                Daypress recalculates typography, weekend tinting, ISO week columns, and country
                holidays instantaneously.
              </p>
            </div>

            <div
              data-reveal-item
              className="bg-white rounded-2xl border border-[#E4DFD5] p-5 space-y-4 shadow-sm"
            >
              {/* Week Start */}
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#57534E]">
                  Week Starts
                </span>
                <div className="inline-flex rounded-full bg-[#F3EFE7] p-1">
                  {(['sunday', 'monday'] as const).map((ws) => (
                    <button
                      key={ws}
                      type="button"
                      onClick={() => setConfig((c) => ({ ...c, weekStartsOn: ws }))}
                      className={`px-3.5 py-1 rounded-full text-xs font-medium capitalize transition-all duration-200 cursor-pointer ${
                        config.weekStartsOn === ws
                          ? 'bg-[#141413] text-[#FAF8F4] shadow-sm'
                          : 'text-[#57534E] hover:text-[#141413]'
                      }`}
                    >
                      {ws}
                    </button>
                  ))}
                </div>
              </div>

              {/* Toggles */}
              <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[#F1EDE5]">
                {[
                  { key: 'includeNotes', label: 'Notes Margin' },
                  { key: 'shadeWeekends', label: 'Shade Weekends' },
                  { key: 'showGridLines', label: 'Grid Hairlines' },
                  { key: 'showWeekNumbers', label: 'ISO Week #' },
                ].map((item) => {
                  const checked = Boolean(config[item.key as keyof CalendarConfig]);
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() =>
                        setConfig((c) => ({
                          ...c,
                          [item.key]: !c[item.key as keyof CalendarConfig],
                        }))
                      }
                      className={`flex items-center justify-between px-3 py-2.5 rounded-xl border text-xs font-medium transition-all duration-200 cursor-pointer ${
                        checked
                          ? 'border-[#141413] bg-[#FAF8F4] text-[#141413] shadow-xs'
                          : 'border-[#E4DFD5] bg-white text-[#78716C] hover:border-[#BEB7AA]'
                      }`}
                    >
                      <span>{item.label}</span>
                      <span
                        className={`w-2 h-2 rounded-full transition-transform duration-200 ${
                          checked ? 'bg-[#C83E2B] scale-110' : 'bg-[#D8D2C7] scale-90'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              {/* Calendar Language */}
              <div className="flex items-center justify-between gap-4 pt-2 border-t border-[#F1EDE5]">
                <label
                  htmlFor="home-live-locale"
                  className="text-xs font-semibold uppercase tracking-wider text-[#57534E]"
                >
                  Language
                </label>
                <select
                  id="home-live-locale"
                  value={config.locale}
                  onChange={(e) =>
                    setConfig((c) => ({ ...c, locale: e.target.value as LocaleCode }))
                  }
                  className="rounded-lg border border-[#DFD9CE] bg-[#FAF8F4] px-2.5 py-1.5 text-xs font-medium text-[#141413]"
                >
                  {CALENDAR_LOCALES.map((loc) => (
                    <option key={loc.code} value={loc.code}>
                      {loc.nativeName === loc.name ? loc.name : `${loc.nativeName} (${loc.name})`}
                    </option>
                  ))}
                </select>
              </div>

              {/* Accent Swatches */}
              <div className="flex items-center justify-between pt-2 border-t border-[#F1EDE5]">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#57534E]">
                  Print Ink
                </span>
                <div className="flex items-center gap-2">
                  {accents.map((acc) => (
                    <button
                      key={acc}
                      type="button"
                      onClick={() => setConfig((c) => ({ ...c, accent: acc }))}
                      aria-label={ACCENT_PALETTES[acc].name}
                      className={`w-6 h-6 rounded-full transition-transform duration-200 cursor-pointer hover:scale-110 ${
                        config.accent === acc ? 'ring-2 ring-offset-2 ring-[#141413] scale-110' : ''
                      }`}
                      style={{ backgroundColor: ACCENT_PALETTES[acc].hex }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <a
              data-reveal-item
              href="/builder"
              className="group inline-flex items-center gap-2 text-sm font-semibold text-[#C83E2B] hover:underline"
            >
              <Sliders className="w-4 h-4" />
              <span>Open Full 12-Option Custom Builder</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </a>
          </div>

          {/* Live Paper Preview with Scrubbed 3D Sheet Unfolding + Pointer Tilt */}
          <div className="lg:col-span-7">
            <div
              data-parallax-sheet
              className="drafting-surface rounded-2xl p-6 sm:p-10 border border-[#E4DFD5] will-change-transform"
            >
              <TiltFrame maxTilt={5}>
                <div key={sheetTransitionKey} className="sheet-swap-enter">
                  <CalendarPaperPreview config={config} previewMonth={1} className="rounded-md" />
                </div>
              </TiltFrame>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/*  SECTION 8: Printable Calendar Formats & Paper-Size Showcase               */
/* -------------------------------------------------------------------------- */

export const PaperSizesShowcase: React.FC = () => {
  const [orientation, setOrientation] = useState<Orientation>('portrait');

  const handleCardSpot = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--spot-x', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--spot-y', `${e.clientY - rect.top}px`);
  };

  return (
    <div className="bg-[#F4F0E8] py-4 sm:py-6">
      <section
        data-dark-band
        className="bg-[#141413] text-[#FAF8F4] py-14 sm:py-20 lg:py-28 border-y border-[#252320] overflow-hidden will-change-transform"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div
            data-reveal-group
            className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14"
          >
            <div className="space-y-3 max-w-2xl">
              <p
                data-reveal-item
                className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#D9775F]"
              >
                Print-Shop Precision Formats
              </p>
              <div data-rule-draw className="h-[1.5px] w-14 bg-[#D9775F]" />
              <h2
                data-reveal-item
                className="font-serif text-[38px] sm:text-[48px] leading-[1.04] tracking-[-0.02em]"
              >
                Engineered for every sheet from <span className="italic">Letter</span> to{' '}
                <span className="italic">27 × 40</span> poster.
              </h2>
            </div>

            <div
              data-reveal-item
              className="inline-flex rounded-full bg-[#1E1D1B] border border-[#2F2D29] p-1 self-start"
            >
              {(['portrait', 'landscape'] as const).map((o) => (
                <button
                  key={o}
                  type="button"
                  onClick={() => setOrientation(o)}
                  className={`px-4 py-1.5 rounded-full text-xs font-medium capitalize transition-all duration-200 cursor-pointer ${
                    orientation === o
                      ? 'bg-[#FAF8F4] text-[#141413] shadow-sm'
                      : 'text-[#A6A095] hover:text-[#FAF8F4]'
                  }`}
                >
                  {o}
                </button>
              ))}
            </div>
          </div>

          <div
            data-stagger-grid
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {PAPER_LIST.map((spec) => {
              const dims = getOrientedDimensionsPt(spec.id, orientation);
              const maxBox = 104;
              const scaledW = Math.max(
                38,
                Math.min(maxBox, dims.widthIn * (spec.category === 'Poster' ? 2.5 : 5.4))
              );
              const scaledH = Math.max(
                38,
                Math.min(maxBox, scaledW * (dims.heightIn / dims.widthIn))
              );

              return (
                <a
                  key={spec.id}
                  data-stagger-card
                  onMouseMove={handleCardSpot}
                  href={`/builder?paper=${spec.id}&orientation=${orientation}`}
                  className="format-spotlight group rounded-2xl bg-[#1A1917] border border-[#2A2825] hover:border-[#C83E2B]/70 p-6 flex flex-col justify-between gap-5 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-black/50"
                >
                  <div className="relative z-10 flex items-center justify-between gap-4">
                    <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#9E988D]">
                      {spec.category}
                    </span>
                    <span className="font-mono text-[11px] text-[#C83E2B] tabular-nums">
                      {orientation === 'landscape'
                        ? `${spec.heightIn} × ${spec.widthIn} in`
                        : `${spec.widthIn} × ${spec.heightIn} in`}
                    </span>
                  </div>

                  {/* Proportional Paper Sheet Diagram with Smooth Orientation Morph */}
                  <div className="relative z-10 h-32 flex items-center justify-center bg-[#131211] rounded-xl border border-[#24221F] perspective-1800">
                    <div
                      className="bg-[#FAF8F4] rounded-[2px] border border-[#D4CEC2] shadow-lg transition-all duration-500 ease-out group-hover:scale-110 group-hover:-rotate-2 flex flex-col justify-between p-1.5"
                      style={{ width: `${scaledW}px`, height: `${scaledH}px` }}
                    >
                      <div className="h-1 w-2/3 bg-[#C83E2B] rounded-full" />
                      <div className="grid grid-cols-4 gap-0.5 flex-1 my-1">
                        {Array.from({ length: 12 }).map((_, i) => (
                          <div key={i} className="bg-[#141413]/12 rounded-[1px]" />
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="relative z-10">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-serif text-2xl text-[#FAF8F4] group-hover:text-white transition-colors">
                        {spec.name}
                      </h3>
                      <span className="font-mono text-[10px] text-[#8C867C]">
                        {orientation === 'landscape'
                          ? `${Math.round(spec.heightMm)}×${Math.round(spec.widthMm)}mm`
                          : `${Math.round(spec.widthMm)}×${Math.round(spec.heightMm)}mm`}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[#A6A095]">
                      {spec.description}
                    </p>
                  </div>
                </a>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  SECTION 9: Additional Free Planning Tools                                 */
/* -------------------------------------------------------------------------- */

export const AdditionalToolsSection: React.FC = () => {
  const tools = [
    {
      href: '/calendar',
      icon: <Printer className="w-5 h-5" />,
      eyebrow: 'Instant Note Planner',
      title: 'Interactive Monthly Calendar',
      desc: 'Click any date to type reminders, toggle national holidays, share via compressed link, and print directly.',
    },
    {
      href: '/excel-calendar',
      icon: <FileSpreadsheet className="w-5 h-5" />,
      eyebrow: 'Spreadsheet Ready',
      title: 'Excel (.xlsx) Calendar Generator',
      desc: 'Generate clean 12-sheet Excel workbooks formatted for Letter, A4, Legal, or Ledger printing in one click.',
    },
    {
      href: '/holidays',
      icon: <Globe className="w-5 h-5" />,
      eyebrow: '8+ Countries',
      title: 'Global Holidays & Countdowns',
      desc: 'Look up public holidays across US, UK, Canada, Australia, India, Spain, Germany, and France with 10-year date tables.',
    },
    {
      href: '/staff-schedule',
      icon: <Users className="w-5 h-5" />,
      eyebrow: 'Team Operations',
      title: 'Staff Shift Schedule Maker',
      desc: 'Build weekly employee rosters with automatic daily & weekly hour calculations, conflict flags, and clean printouts.',
    },
    {
      href: '/calendar/2026',
      icon: <Calendar className="w-5 h-5" />,
      eyebrow: 'Full-Year Reference',
      title: '2026 & 2027 Annual Calendars',
      desc: 'Fast, scannable twelve-month reference views with highlighted holidays and direct links to every month.',
    },
  ];

  return (
    <section className="bg-[#FAF8F4] py-14 sm:py-20 lg:py-28 border-t border-[#E4DFD5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div data-reveal-group className="max-w-2xl space-y-3 mb-12">
          <p
            data-reveal-item
            className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#C83E2B]"
          >
            Complete Free Utility Suite
          </p>
          <div data-rule-draw className="h-[1.5px] w-14 bg-[#C83E2B]" />
          <h2
            data-reveal-item
            className="font-serif text-[38px] sm:text-[46px] leading-[1.05] tracking-[-0.02em] text-[#141413]"
          >
            More than a single calendar — a full planning desk.
          </h2>
        </div>

        <div data-stagger-grid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tools.map((tool) => (
            <a
              key={tool.href}
              data-stagger-card
              href={tool.href}
              className="group bg-white rounded-2xl border border-[#E4DFD5] hover:border-[#141413] p-6 flex flex-col justify-between gap-6 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-black/[0.05]"
            >
              <div className="space-y-4">
                <div className="w-11 h-11 rounded-xl bg-[#F4F0E8] group-hover:bg-[#C83E2B] text-[#141413] group-hover:text-[#FAF8F4] flex items-center justify-center transition-all duration-300 group-hover:scale-105 group-hover:-rotate-3">
                  {tool.icon}
                </div>
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#78716C]">
                    {tool.eyebrow}
                  </div>
                  <h3 className="font-serif text-[25px] leading-tight text-[#141413] group-hover:text-[#C83E2B] transition-colors mt-1">
                    {tool.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#57534E]">{tool.desc}</p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141413] group-hover:text-[#C83E2B] transition-colors">
                <span>Open Tool</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/*  SECTION 10: FAQ Accordion (Smooth Grid-Row Height Transition)             */
/* -------------------------------------------------------------------------- */

export const HOMEPAGE_FAQS = [
  {
    q: 'Are all printable calendars and PDF downloads completely free?',
    a: 'Yes. Every monthly planner, custom vector PDF, Excel (.xlsx) workbook, and 12-month photo calendar is free to design, print, and download without watermarks or accounts.',
  },
  {
    q: 'Are my personal photos uploaded to a server in the Photo-Calendar Studio?',
    a: 'Never. Daypress processes, crops, grades, and embeds your photos into 300-DPI PDFs strictly inside your browser using local HTML5 Canvas and Web APIs. Your images stay private on your device.',
  },
  {
    q: 'What paper sizes and orientations are supported?',
    a: 'You can export exact vector PDFs in US Letter (8.5×11 in), ISO A4 (210×297 mm), US Legal (8.5×14 in), Tabloid/Ledger (11×17 in), Wall Poster (18×24 in), and Large Movie Poster (27×40 in) in both Portrait and Landscape.',
  },
  {
    q: 'Can I start my calendar on Monday or begin in August for an academic year?',
    a: 'Yes. Both the Instant Monthly Calendar and Custom PDF Builder support Sunday or Monday week starts, ISO week numbers, and any starting month from January through December.',
  },
  {
    q: 'How are my calendar notes and photo calendar drafts saved?',
    a: 'Day notes are stored locally in your browser via localStorage (and can be shared via a compressed link), while multi-month Photo-Calendar Studio projects are automatically saved in your browser’s IndexedDB so you can pick up where you left off.',
  },
];

export const FaqSection: React.FC = () => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section id="faq" className="bg-[#F4F0E8] py-14 sm:py-20 lg:py-24 border-t border-[#E4DFD5]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div data-reveal-group className="text-center space-y-3 mb-12">
          <p
            data-reveal-item
            className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#C83E2B]"
          >
            Questions & Printing Guidance
          </p>
          <h2
            data-reveal-item
            className="font-serif text-[36px] sm:text-[46px] leading-[1.06] tracking-[-0.02em] text-[#141413]"
          >
            Frequently asked questions
          </h2>
        </div>

        <div data-faq-list className="divide-y divide-[#DFD9CE] border-y border-[#DFD9CE]">
          {HOMEPAGE_FAQS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={idx} data-faq-row className="py-5">
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="group w-full flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <span className="font-serif text-[22px] sm:text-[24px] text-[#141413] group-hover:text-[#C83E2B] transition-colors leading-snug">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-[#57534E] shrink-0 transition-transform duration-300 ease-out ${
                      isOpen ? 'rotate-180 text-[#C83E2B]' : ''
                    }`}
                  />
                </button>
                <div
                  className={`grid transition-all duration-300 ease-out ${
                    isOpen ? 'grid-rows-[1fr] opacity-100 mt-3' : 'grid-rows-[0fr] opacity-0 mt-0'
                  }`}
                >
                  <div className="overflow-hidden">
                    <p className="pr-8 text-[15px] leading-relaxed text-[#57534E]">{item.a}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
