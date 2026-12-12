import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CalendarHeart,
  Check,
  Download,
  ImagePlus,
  Layers,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  buildMonthMatrix,
  CALENDAR_LOCALES,
  getMonthName,
  getMonthNames,
  getShortMonthName,
  isRtlLocale,
} from '../../lib/calendar/dateEngine';
import { COUNTRY_OPTIONS, getHolidayMapForYear } from '../../lib/calendar/holidays';
import {
  ACCENT_PALETTES,
  PAPER_LIST,
  estimatePrintDpi,
  getOrientedDimensionsPt,
} from '../../lib/calendar/paperSpecs';
import {
  CURATED_ARTWORKS,
  PHOTO_FILTERS,
  PHOTO_THEMES,
  renderArtworkToDataUrl,
} from '../../lib/calendar/templates';
import {
  createDefaultPhotoProject,
  loadPhotoProject,
  savePhotoProject,
} from '../../lib/storage/calendarStorage';
import { bytesToBlob, triggerFileDownload } from '../../lib/export/icsExporter';
import type {
  AccentPaletteId,
  CountryCode,
  LocaleCode,
  PaperSizeId,
  PhotoCalendarProject,
  PhotoFilterId,
  PhotoThemeId,
} from '../../lib/calendar/types';

function readFileAsDataUrl(file: File): Promise<{ url: string; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result);
      const img = new Image();
      img.onload = () => resolve({ url, width: img.naturalWidth, height: img.naturalHeight });
      img.onerror = reject;
      img.src = url;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export const PhotoCalendarStudio: React.FC = () => {
  const [project, setProject] = useState<PhotoCalendarProject>(() =>
    createDefaultPhotoProject(2027)
  );
  const [activeMonth, setActiveMonth] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<'photo' | 'theme' | 'dates'>('photo');
  const [isExporting, setIsExporting] = useState<'single' | 'all' | null>(null);
  const [savedNotice, setSavedNotice] = useState<string>('Local Draft Ready');

  // New milestone form state
  const [msDay, setMsDay] = useState<number>(15);
  const [msLabel, setMsLabel] = useState<string>('');

  const singleInputRef = useRef<HTMLInputElement | null>(null);
  const bulkInputRef = useRef<HTMLInputElement | null>(null);

  // Load saved IndexedDB project & URL theme hint on mount
  useEffect(() => {
    let mounted = true;
    const params = new URLSearchParams(window.location.search);
    const themeParam = params.get('theme') as PhotoThemeId | null;

    loadPhotoProject().then((stored) => {
      if (!mounted) return;
      let resolved = stored ?? createDefaultPhotoProject(2027);
      if (themeParam && PHOTO_THEMES.some((t) => t.id === themeParam)) {
        const spec = PHOTO_THEMES.find((t) => t.id === themeParam)!;
        resolved = {
          ...resolved,
          theme: themeParam,
          orientation: spec.defaultOrientation,
          accent: spec.defaultAccent,
        };
      }
      setProject(resolved);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Debounced autosave to IndexedDB
  useEffect(() => {
    const t = setTimeout(() => {
      savePhotoProject(project).then(() => {
        setSavedNotice('Autosaved locally');
      });
    }, 450);
    return () => clearTimeout(t);
  }, [project]);

  const currentSlot = project.months[activeMonth];
  const resolvedPhotoSrc = useMemo(
    () =>
      currentSlot.imageDataUrl ||
      renderArtworkToDataUrl(currentSlot.presetArtworkId, 1400, 960),
    [currentSlot.imageDataUrl, currentSlot.presetArtworkId]
  );

  const dpiEstimate = useMemo(
    () =>
      estimatePrintDpi(
        currentSlot.naturalWidth,
        currentSlot.naturalHeight,
        project.paperSize,
        project.orientation
      ),
    [currentSlot.naturalWidth, currentSlot.naturalHeight, project.paperSize, project.orientation]
  );

  const activeLocale: LocaleCode = project.locale ?? 'en';

  const matrix = useMemo(
    () => buildMonthMatrix(project.year, activeMonth, project.weekStartsOn, activeLocale),
    [project.year, activeMonth, project.weekStartsOn, activeLocale]
  );

  const holidayMap = useMemo(
    () => getHolidayMapForYear(project.year, project.holidayCountry),
    [project.year, project.holidayCountry]
  );

  const monthMilestones = useMemo(
    () => project.milestones.filter((m) => m.month === activeMonth),
    [project.milestones, activeMonth]
  );

  const accent = ACCENT_PALETTES[project.accent];
  const dims = getOrientedDimensionsPt(project.paperSize, project.orientation);
  const sheetAspect = `${dims.width} / ${dims.height}`;

  const updateCurrentSlot = (patch: Partial<typeof currentSlot>) => {
    setProject((prev) => ({
      ...prev,
      months: {
        ...prev.months,
        [activeMonth]: { ...prev.months[activeMonth], ...patch },
      },
    }));
  };

  const handleSingleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setSavedNotice('Please select a valid PNG, JPEG, or WebP photo');
      return;
    }
    try {
      const { url, width, height } = await readFileAsDataUrl(file);
      updateCurrentSlot({
        imageDataUrl: url,
        naturalWidth: width,
        naturalHeight: height,
        focalX: 50,
        focalY: 50,
        zoom: 1,
      });
    } catch {
      setSavedNotice('Could not read photo file — please try another image');
    }
  };

  const handleBulkUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
      .filter((f) => f.type.startsWith('image/'))
      .slice(0, 12);
    e.target.value = '';
    if (files.length === 0) {
      setSavedNotice('Please select valid image files');
      return;
    }
    try {
      const loaded = await Promise.all(files.map(readFileAsDataUrl));
      setProject((prev) => {
        const nextMonths = { ...prev.months };
        loaded.forEach((item, idx) => {
          const mNum = ((activeMonth - 1 + idx) % 12) + 1;
          nextMonths[mNum] = {
            ...nextMonths[mNum],
            imageDataUrl: item.url,
            naturalWidth: item.width,
            naturalHeight: item.height,
            focalX: 50,
            focalY: 50,
            zoom: 1,
          };
        });
        return { ...prev, months: nextMonths };
      });
    } catch {
      setSavedNotice('One or more photos could not be decoded');
    }
  };

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!msLabel.trim()) return;
    setProject((prev) => ({
      ...prev,
      milestones: [
        ...prev.milestones,
        {
          id: `ms-${Date.now()}`,
          month: activeMonth,
          day: Math.min(31, Math.max(1, msDay)),
          label: msLabel.trim(),
          color: prev.accent,
        },
      ],
    }));
    setMsLabel('');
  };

  const handleExportPdf = async (mode: 'single' | 'all') => {
    setIsExporting(mode);
    try {
      const { generatePhotoCalendarPdf } = await import('../../lib/export/pdfEngine');
      const bytes = await generatePhotoCalendarPdf(
        project,
        mode === 'single' ? [activeMonth] : undefined
      );
      const slug =
        mode === 'single'
          ? `${getMonthName(activeMonth, 'en').toLowerCase()}-${project.year}`
          : `full-12-month-${project.year}`;
      triggerFileDownload(
        bytesToBlob(bytes, 'application/pdf'),
        `daypress-photo-calendar-${slug}.pdf`
      );
    } finally {
      setIsExporting(null);
    }
  };

  const filterCss = PHOTO_FILTERS[currentSlot.filter].cssFilter;

  const photoImgStyle: React.CSSProperties = {
    objectPosition: `${currentSlot.focalX}% ${currentSlot.focalY}%`,
    transform: `scale(${currentSlot.zoom})`,
    filter: filterCss,
  };

  return (
    <div className="space-y-6">
      {/* Studio Top Command Bar */}
      <div className="rounded-2xl bg-[#191817] border border-[#2A2825] p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            aria-label="Calendar project title"
            value={project.title}
            onChange={(e) => setProject((p) => ({ ...p, title: e.target.value }))}
            className="bg-[#111110] border border-[#2E2C28] focus:border-[#C83E2B] rounded-xl px-3.5 py-2 font-serif text-lg sm:text-xl text-[#FAF8F4] focus:outline-none w-full sm:w-72"
          />
          <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-[#9E988D]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#5D9A7C]" />
            <span>{savedNotice} · Zero Server Uploads</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => bulkInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#383530] hover:border-[#FAF8F4] bg-[#22201D] text-xs font-medium text-[#FAF8F4] transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[#C83E2B]" />
            <span>Bulk Upload (12 Photos)</span>
          </button>
          <input
            ref={bulkInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleBulkUpload}
            className="hidden"
          />

          {project.theme !== 'year-poster' && (
            <button
              type="button"
              onClick={() => handleExportPdf('single')}
              disabled={isExporting !== null}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#383530] hover:border-[#FAF8F4] text-xs font-medium text-[#FAF8F4] transition-colors cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                {isExporting === 'single'
                  ? 'Exporting...'
                  : `Export ${getMonthName(activeMonth, activeLocale)} PDF`}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => handleExportPdf('all')}
            disabled={isExporting !== null}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#C83E2B] hover:bg-[#A62F1F] text-[#FAF8F4] text-xs font-semibold transition-colors cursor-pointer shadow-lg shadow-black/30 disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>
              {isExporting === 'all'
                ? 'Rendering 300-DPI PDF...'
                : project.theme === 'year-poster'
                  ? 'Export Poster PDF'
                  : 'Export Full 12-Month PDF'}
            </span>
          </button>
        </div>
      </div>

      {/* Main Darkroom Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left/Center Illuminated Paper Stage */}
        <div className="lg:col-span-8 space-y-4">
          <div className="darkroom-surface rounded-2xl border border-[#2A2825] p-5 sm:p-10 relative">
            {/* Top Stage Readout */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6 font-mono text-[10.5px] text-[#A6A095]">
              <span>
                {getMonthName(activeMonth, activeLocale).toUpperCase()} {project.year} ·{' '}
                {project.paperSize.toUpperCase()} {project.orientation.toUpperCase()}
              </span>
              <div className="flex items-center gap-2.5">
                {dpiEstimate.status === 'low' ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#C83E2B]/20 text-[#F28C7D] border border-[#C83E2B]/40">
                    <AlertTriangle className="w-3 h-3" />
                    <span>~{dpiEstimate.dpi} DPI (Use larger photo for crisp print)</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#2F5241]/30 text-[#8EC9AA] border border-[#2F5241]">
                    <Check className="w-3 h-3" />
                    <span>
                      {currentSlot.imageDataUrl ? `~${dpiEstimate.dpi} DPI Print-Ready` : 'Vector Artwork · 300 DPI'}
                    </span>
                  </span>
                )}
              </div>
            </div>

            {/* Physical Sheet Preview */}
            <div
              className={`mx-auto transition-all duration-300 ${
                project.orientation === 'portrait' ? 'max-w-[430px]' : 'max-w-[610px]'
              }`}
            >
              <div
                dir={isRtlLocale(activeLocale) ? 'rtl' : 'ltr'}
                style={{ aspectRatio: sheetAspect }}
                className={`relative studio-sheet-shadow overflow-hidden transition-all ${
                  project.theme === 'full-bleed'
                    ? 'bg-[#141413] text-[#FAF8F4]'
                    : project.theme === 'kinfolk-split' || project.theme === 'analog-film'
                      ? 'paper-grain bg-[#FAF8F4] text-[#141413]'
                      : 'paper-grain bg-white text-[#141413]'
                }`}
              >
                {/* Optional Print Trim Guides */}
                {project.showBleedGuides && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-3 border border-dashed border-[#C83E2B]/55 z-30"
                  />
                )}

                {/* THEME: YEAR POSTER */}
                {project.theme === 'year-poster' ? (
                  <div className="h-full p-5 sm:p-6 flex flex-col gap-3">
                    <div className="h-[44%] overflow-hidden bg-[#ECE7DD]">
                      <img
                        src={resolvedPhotoSrc}
                        alt={project.title}
                        style={photoImgStyle}
                        className="w-full h-full object-cover transition-transform duration-150"
                      />
                    </div>
                    <div className="flex items-baseline justify-between border-b border-[#141413] pb-1">
                      <span className="font-serif text-xl sm:text-2xl truncate">{project.title}</span>
                      <span
                        className="font-mono text-sm font-semibold tabular-nums"
                        style={{ color: accent.hex }}
                      >
                        {project.year}
                      </span>
                    </div>
                    <div className="flex-1 grid grid-cols-4 grid-rows-3 gap-2 min-h-0">
                      {getMonthNames(activeLocale).map((mName, idx) => (
                        <div key={`${activeLocale}-${idx}`} className="text-[7px] leading-tight">
                          <div className="font-serif text-[9px] font-semibold border-b border-[#E4DFD5] mb-0.5">
                            {mName}
                          </div>
                          <div className="grid grid-cols-7 gap-y-[1px] text-center tabular-nums text-[5.5px] text-[#44403C]">
                            {Array.from({ length: 28 }).map((_, d) => (
                              <span key={d}>{d + 1}</span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : project.theme === 'kinfolk-split' ? (
                  /* THEME: KINFOLK EDITORIAL SPLIT */
                  <div className="h-full p-5 sm:p-6 grid grid-cols-12 gap-4">
                    <div className="col-span-5 flex flex-col min-h-0">
                      <div className="flex-1 overflow-hidden bg-[#EAE4D9]">
                        <img
                          src={resolvedPhotoSrc}
                          alt={currentSlot.caption || getMonthName(activeMonth, activeLocale)}
                          style={photoImgStyle}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      {currentSlot.caption && (
                        <p className="mt-2 font-serif italic text-[10px] text-[#6E675F] truncate">
                          {currentSlot.caption}
                        </p>
                      )}
                    </div>
                    <div className="col-span-7 flex flex-col min-h-0">
                      <StudioMonthGrid
                        matrix={matrix}
                        accentHex={accent.hex}
                        holidayMap={holidayMap}
                        milestones={monthMilestones}
                        showGridLines
                        shadeWeekends
                      />
                    </div>
                  </div>
                ) : project.theme === 'full-bleed' ? (
                  /* THEME: FULL-BLEED CINEMATIC */
                  <div className="h-full flex flex-col">
                    <div className="h-[56%] relative overflow-hidden">
                      <img
                        src={resolvedPhotoSrc}
                        alt={currentSlot.caption || getMonthName(activeMonth, activeLocale)}
                        style={photoImgStyle}
                        className="w-full h-full object-cover"
                      />
                      {currentSlot.caption && (
                        <div className="absolute bottom-2.5 left-4 right-4 text-[10px] font-serif italic text-[#FAF8F4] drop-shadow">
                          {currentSlot.caption}
                        </div>
                      )}
                    </div>
                    <div className="flex-1 bg-white text-[#141413] m-3.5 p-3.5 flex flex-col min-h-0">
                      <StudioMonthGrid
                        matrix={matrix}
                        accentHex={accent.hex}
                        holidayMap={holidayMap}
                        milestones={monthMilestones}
                        showGridLines
                        shadeWeekends={false}
                      />
                    </div>
                  </div>
                ) : (
                  /* THEMES: GALLERY MINIMAL / ANALOG FILM / BOTANICAL SERIF */
                  <div className="h-full p-5 sm:p-6 flex flex-col min-h-0">
                    <div
                      className={`h-[50%] overflow-hidden ${
                        project.theme === 'analog-film'
                          ? 'p-2 bg-[#141413]'
                          : project.theme === 'botanical-type'
                            ? 'rounded-t-[150px] border border-[#E4DFD5]'
                            : 'border border-[#ECE7DF]'
                      }`}
                    >
                      <div className="w-full h-full overflow-hidden">
                        <img
                          src={resolvedPhotoSrc}
                          alt={currentSlot.caption || getMonthName(activeMonth, activeLocale)}
                          style={photoImgStyle}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between mt-2 mb-2 min-h-[14px]">
                      <p className="font-serif italic text-[10.5px] text-[#6E675F] truncate">
                        {currentSlot.caption}
                      </p>
                      {project.theme === 'analog-film' && (
                        <span className="font-mono text-[8.5px] text-[#9E6B2B] shrink-0">
                          EXP {String(activeMonth).padStart(2, '0')}A
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-h-0 flex flex-col">
                      <StudioMonthGrid
                        matrix={matrix}
                        accentHex={accent.hex}
                        holidayMap={holidayMap}
                        milestones={monthMilestones}
                        showGridLines={project.theme !== 'botanical-type'}
                        shadeWeekends
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 12-Month Filmstrip Switcher */}
          {project.theme !== 'year-poster' && (
            <div className="rounded-2xl bg-[#191817] border border-[#2A2825] p-3">
              <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-2">
                {getMonthNames(activeLocale).map((mName, idx) => {
                  const mNum = idx + 1;
                  const slot = project.months[mNum];
                  const thumb =
                    slot.imageDataUrl || renderArtworkToDataUrl(slot.presetArtworkId, 240, 160);
                  const active = mNum === activeMonth;
                  return (
                    <button
                      key={`${activeLocale}-${mNum}`}
                      type="button"
                      onClick={() => setActiveMonth(mNum)}
                      className={`group rounded-lg overflow-hidden border transition-all text-left cursor-pointer ${
                        active
                          ? 'border-[#C83E2B] ring-1 ring-[#C83E2B]'
                          : 'border-[#2D2B27] hover:border-[#625D55]'
                      }`}
                    >
                      <div className="aspect-[4/3] bg-[#111110] overflow-hidden relative">
                        <img
                          src={thumb}
                          alt={mName}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover"
                        />
                        {slot.imageDataUrl && (
                          <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#5D9A7C] ring-1 ring-black" />
                        )}
                      </div>
                      <div
                        className={`px-1 py-1 text-center font-mono text-[9.5px] uppercase truncate ${
                          active ? 'bg-[#C83E2B] text-[#FAF8F4]' : 'bg-[#141413] text-[#A6A095]'
                        }`}
                      >
                        {getShortMonthName(mNum, activeLocale)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Studio Inspector Panel */}
        <div className="lg:col-span-4 rounded-2xl bg-[#191817] border border-[#2A2825] overflow-hidden">
          {/* Inspector Tabs */}
          <div className="grid grid-cols-3 border-b border-[#2A2825]">
            {[
              { id: 'photo', label: 'Photo', icon: <ImagePlus className="w-3.5 h-3.5" /> },
              { id: 'theme', label: 'Theme', icon: <Layers className="w-3.5 h-3.5" /> },
              { id: 'dates', label: 'Dates', icon: <CalendarHeart className="w-3.5 h-3.5" /> },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`py-3.5 flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#23211E] text-[#FAF8F4] border-b-2 border-[#C83E2B]'
                    : 'text-[#8C867C] hover:text-[#FAF8F4]'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          <div className="p-5 space-y-5">
            {/* TAB 1: PHOTO & FRAMING */}
            {activeTab === 'photo' && (
              <>
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#A6A095]">
                      {getMonthName(activeMonth, activeLocale)} Photograph
                    </span>
                    {currentSlot.imageDataUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          updateCurrentSlot({
                            imageDataUrl: null,
                            naturalWidth: 1600,
                            naturalHeight: 1100,
                          })
                        }
                        className="text-[11px] text-[#C83E2B] hover:underline cursor-pointer"
                      >
                        Reset to Artwork
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => singleInputRef.current?.click()}
                    className="w-full py-5 px-4 rounded-xl border border-dashed border-[#44403A] hover:border-[#C83E2B] bg-[#141413] flex flex-col items-center justify-center gap-2 text-center transition-colors cursor-pointer"
                  >
                    <ImagePlus className="w-5 h-5 text-[#C83E2B]" />
                    <span className="text-xs font-semibold text-[#FAF8F4]">
                      Upload Photo for {getMonthName(activeMonth, activeLocale)}
                    </span>
                    <span className="text-[11px] text-[#8C867C]">
                      JPG, PNG, or WebP · Stays 100% private in browser
                    </span>
                  </button>
                  <input
                    ref={singleInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleSingleUpload}
                    className="hidden"
                  />
                </div>

                {/* Curated Artwork Swatches */}
                <div className="space-y-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8C867C]">
                    Or Pick Included Editorial Print
                  </span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {CURATED_ARTWORKS.slice(0, 8).map((art) => (
                      <button
                        key={art.id}
                        type="button"
                        onClick={() =>
                          updateCurrentSlot({
                            imageDataUrl: null,
                            presetArtworkId: art.id,
                            caption: art.caption,
                            naturalWidth: 1600,
                            naturalHeight: 1100,
                          })
                        }
                        title={art.name}
                        className={`aspect-[4/3] rounded-md overflow-hidden border cursor-pointer ${
                          !currentSlot.imageDataUrl && currentSlot.presetArtworkId === art.id
                            ? 'border-[#C83E2B] ring-1 ring-[#C83E2B]'
                            : 'border-[#2E2C28]'
                        }`}
                      >
                        <img
                          src={renderArtworkToDataUrl(art.id, 220, 150)}
                          alt={art.name}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Focal Crop & Zoom Controls */}
                <div className="space-y-3 pt-3 border-t border-[#2A2825]">
                  <div className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#A6A095]">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-[#C83E2B]" />
                    <span>Framing & Color Grade</span>
                  </div>

                  <label className="block space-y-1">
                    <div className="flex justify-between text-[11px] text-[#A6A095]">
                      <span>Zoom</span>
                      <span className="font-mono">{Math.round(currentSlot.zoom * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={2.2}
                      step={0.05}
                      value={currentSlot.zoom}
                      onChange={(e) => updateCurrentSlot({ zoom: Number(e.target.value) })}
                      className="w-full accent-[#C83E2B]"
                    />
                  </label>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="block space-y-1">
                      <div className="flex justify-between text-[11px] text-[#A6A095]">
                        <span>Focus X</span>
                        <span className="font-mono">{currentSlot.focalX}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={currentSlot.focalX}
                        onChange={(e) => updateCurrentSlot({ focalX: Number(e.target.value) })}
                        className="w-full accent-[#C83E2B]"
                      />
                    </label>
                    <label className="block space-y-1">
                      <div className="flex justify-between text-[11px] text-[#A6A095]">
                        <span>Focus Y</span>
                        <span className="font-mono">{currentSlot.focalY}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={currentSlot.focalY}
                        onChange={(e) => updateCurrentSlot({ focalY: Number(e.target.value) })}
                        className="w-full accent-[#C83E2B]"
                      />
                    </label>
                  </div>

                  {/* Film Filters */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {(Object.keys(PHOTO_FILTERS) as PhotoFilterId[]).map((fid) => (
                      <button
                        key={fid}
                        type="button"
                        onClick={() => updateCurrentSlot({ filter: fid })}
                        className={`px-2.5 py-1 rounded-full text-[11px] border transition-colors cursor-pointer ${
                          currentSlot.filter === fid
                            ? 'bg-[#FAF8F4] text-[#141413] border-[#FAF8F4] font-semibold'
                            : 'border-[#33302B] text-[#A6A095] hover:text-[#FAF8F4]'
                        }`}
                      >
                        {PHOTO_FILTERS[fid].name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Caption */}
                <div className="space-y-1.5 pt-3 border-t border-[#2A2825]">
                  <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[#A6A095]">
                    Photo Caption
                  </label>
                  <input
                    type="text"
                    value={currentSlot.caption}
                    onChange={(e) => updateCurrentSlot({ caption: e.target.value })}
                    placeholder="Add a memory, location, or subtitle..."
                    className="w-full rounded-xl bg-[#111110] border border-[#2E2C28] focus:border-[#C83E2B] px-3 py-2 text-xs text-[#FAF8F4] focus:outline-none"
                  />
                </div>
              </>
            )}

            {/* TAB 2: EDITORIAL THEME & PAPER */}
            {activeTab === 'theme' && (
              <>
                <div className="space-y-2.5">
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#A6A095]">
                    Editorial Theme
                  </span>
                  <div className="space-y-2">
                    {PHOTO_THEMES.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() =>
                          setProject((p) => ({
                            ...p,
                            theme: t.id,
                            orientation: t.defaultOrientation,
                            accent: t.defaultAccent,
                          }))
                        }
                        className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                          project.theme === t.id
                            ? 'bg-[#252320] border-[#C83E2B]'
                            : 'bg-[#141413] border-[#2A2825] hover:border-[#49453E]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#FAF8F4]">{t.name}</span>
                          <span className="font-mono text-[9.5px] uppercase text-[#8C867C]">
                            {t.defaultOrientation}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#9E988D] mt-0.5">{t.tagline}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Paper & Orientation */}
                <div className="space-y-3 pt-3 border-t border-[#2A2825]">
                  <div className="grid grid-cols-2 gap-3">
                    <label className="space-y-1 text-xs">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#A6A095]">
                        Year
                      </span>
                      <select
                        value={project.year}
                        onChange={(e) => setProject((p) => ({ ...p, year: Number(e.target.value) }))}
                        className="w-full rounded-lg bg-[#111110] border border-[#2E2C28] px-2.5 py-2 text-xs text-[#FAF8F4]"
                      >
                        {[2025, 2026, 2027, 2028, 2029].map((y) => (
                          <option key={y} value={y}>
                            {y}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#A6A095]">
                        Paper Size
                      </span>
                      <select
                        value={project.paperSize}
                        onChange={(e) =>
                          setProject((p) => ({ ...p, paperSize: e.target.value as PaperSizeId }))
                        }
                        className="w-full rounded-lg bg-[#111110] border border-[#2E2C28] px-2.5 py-2 text-xs text-[#FAF8F4]"
                      >
                        {PAPER_LIST.map((paper) => (
                          <option key={paper.id} value={paper.id}>
                            {paper.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <label className="block space-y-1 text-xs">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#A6A095]">
                      Calendar Language
                    </span>
                    <select
                      aria-label="Calendar language"
                      value={activeLocale}
                      onChange={(e) =>
                        setProject((p) => ({ ...p, locale: e.target.value as LocaleCode }))
                      }
                      className="w-full rounded-lg bg-[#111110] border border-[#2E2C28] px-2.5 py-2 text-xs text-[#FAF8F4]"
                    >
                      {CALENDAR_LOCALES.map((loc) => (
                        <option key={loc.code} value={loc.code}>
                          {loc.nativeName === loc.name ? loc.name : `${loc.nativeName} (${loc.name})`}
                        </option>
                      ))}
                    </select>
                  </label>

                  {/* Accent Swatches */}
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-[#A6A095]">Accent Ink</span>
                    <div className="flex items-center gap-2">
                      {(Object.keys(ACCENT_PALETTES) as AccentPaletteId[]).map((acc) => (
                        <button
                          key={acc}
                          type="button"
                          onClick={() => setProject((p) => ({ ...p, accent: acc }))}
                          className={`w-6 h-6 rounded-full cursor-pointer ${
                            project.accent === acc ? 'ring-2 ring-offset-2 ring-offset-[#191817] ring-[#FAF8F4]' : ''
                          }`}
                          style={{ backgroundColor: ACCENT_PALETTES[acc].hex }}
                          title={ACCENT_PALETTES[acc].name}
                        />
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setProject((p) => ({ ...p, showBleedGuides: !p.showBleedGuides }))
                    }
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#141413] border border-[#2A2825] text-xs text-[#FAF8F4] cursor-pointer"
                  >
                    <span>Show Print-Shop Trim Guides</span>
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${
                        project.showBleedGuides ? 'bg-[#C83E2B]' : 'bg-[#3D3A35]'
                      }`}
                    />
                  </button>
                </div>
              </>
            )}

            {/* TAB 3: PERSONAL MILESTONES & HOLIDAYS */}
            {activeTab === 'dates' && (
              <>
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <label className="space-y-1 text-xs">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#A6A095]">
                        Holidays
                      </span>
                      <select
                        value={project.holidayCountry}
                        onChange={(e) =>
                          setProject((p) => ({
                            ...p,
                            holidayCountry: e.target.value as CountryCode,
                          }))
                        }
                        className="w-full rounded-lg bg-[#111110] border border-[#2E2C28] px-2.5 py-2 text-xs text-[#FAF8F4]"
                      >
                        {COUNTRY_OPTIONS.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <div className="space-y-1 text-xs">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#A6A095] block">
                        Week Start
                      </span>
                      <div className="grid grid-cols-2 gap-1 bg-[#111110] p-1 rounded-lg border border-[#2E2C28]">
                        {(['sunday', 'monday'] as const).map((ws) => (
                          <button
                            key={ws}
                            type="button"
                            onClick={() => setProject((p) => ({ ...p, weekStartsOn: ws }))}
                            className={`py-1 rounded text-[11px] capitalize cursor-pointer ${
                              project.weekStartsOn === ws
                                ? 'bg-[#FAF8F4] text-[#141413] font-semibold'
                                : 'text-[#A6A095]'
                            }`}
                          >
                            {ws.slice(0, 3)}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Add Birthday / Anniversary */}
                <form
                  onSubmit={handleAddMilestone}
                  className="space-y-2.5 pt-3 border-t border-[#2A2825]"
                >
                  <span className="block font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#A6A095]">
                    Add Personal Event ({getMonthName(activeMonth, activeLocale)})
                  </span>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={1}
                      max={31}
                      value={msDay}
                      onChange={(e) => setMsDay(Number(e.target.value))}
                      aria-label="Day of month"
                      className="w-16 rounded-lg bg-[#111110] border border-[#2E2C28] px-2.5 py-2 font-mono text-xs text-[#FAF8F4]"
                    />
                    <input
                      type="text"
                      value={msLabel}
                      onChange={(e) => setMsLabel(e.target.value)}
                      placeholder="Mom's Birthday, Anniversary..."
                      className="flex-1 rounded-lg bg-[#111110] border border-[#2E2C28] px-3 py-2 text-xs text-[#FAF8F4]"
                    />
                    <button
                      type="submit"
                      aria-label="Add personal event"
                      className="px-3 rounded-lg bg-[#C83E2B] hover:bg-[#A62F1F] text-[#FAF8F4] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </form>

                {/* List of Milestones in Active Month */}
                <div className="space-y-2">
                  {monthMilestones.length === 0 ? (
                    <p className="text-xs text-[#78716C] italic">
                      No custom birthdays or milestones in {getMonthName(activeMonth, activeLocale)} yet.
                    </p>
                  ) : (
                    monthMilestones.map((ms) => (
                      <div
                        key={ms.id}
                        className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#141413] border border-[#2A2825] text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[#C83E2B] font-semibold">
                            {getShortMonthName(ms.month, activeLocale)} {ms.day}
                          </span>
                          <span className="text-[#FAF8F4]">{ms.label}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setProject((p) => ({
                              ...p,
                              milestones: p.milestones.filter((m) => m.id !== ms.id),
                            }))
                          }
                          aria-label="Remove milestone"
                          className="text-[#78716C] hover:text-[#C83E2B] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const StudioMonthGrid: React.FC<{
  matrix: ReturnType<typeof buildMonthMatrix>;
  accentHex: string;
  holidayMap: ReturnType<typeof getHolidayMapForYear>;
  milestones: PhotoCalendarProject['milestones'];
  showGridLines: boolean;
  shadeWeekends: boolean;
}> = ({ matrix, accentHex, holidayMap, milestones, showGridLines, shadeWeekends }) => (
  <div className="flex-1 flex flex-col min-h-0">
    <div
      className="flex items-baseline justify-between pb-1 mb-1.5 border-b"
      style={{ borderColor: accentHex }}
    >
      <span className="font-serif text-lg sm:text-xl leading-none">{matrix.monthName}</span>
      <span className="font-mono text-[9.5px] tabular-nums" style={{ color: accentHex }}>
        {matrix.year}
      </span>
    </div>

    <div className="grid grid-cols-7 text-center font-mono text-[7px] uppercase text-[#78716C] mb-1">
      {matrix.shortWeekdayLabels.map((lbl, idx) => (
        <span key={idx}>{lbl.slice(0, 2)}</span>
      ))}
    </div>

    <div
      className={`flex-1 min-h-0 grid grid-cols-7 ${
        showGridLines ? 'border-t border-l border-[#E6E0D6]' : ''
      }`}
      style={{ gridTemplateRows: `repeat(${matrix.weeks.length}, minmax(0, 1fr))` }}
    >
      {matrix.weeks.flatMap((wk) =>
        wk.days.map((cell) => {
          const hol = holidayMap[cell.dateKey]?.[0];
          const ms = milestones.find((m) => m.day === cell.day && cell.inCurrentMonth);
          return (
            <div
              key={cell.dateKey}
              className={`p-1 flex flex-col justify-between overflow-hidden ${
                showGridLines ? 'border-r border-b border-[#E6E0D6]' : ''
              } ${shadeWeekends && cell.isWeekend ? 'bg-[#F6F2EA]/75' : ''}`}
            >
              {cell.inCurrentMonth && (
                <>
                  <span
                    className="tabular-nums text-[9px] sm:text-[10px] font-semibold leading-none"
                    style={{ color: hol || ms ? accentHex : '#141413' }}
                  >
                    {cell.day}
                  </span>
                  {(ms || hol) && (
                    <span
                      className="text-[6.5px] leading-tight truncate font-medium"
                      style={{ color: accentHex }}
                    >
                      {ms ? ms.label : hol?.name}
                    </span>
                  )}
                </>
              )}
            </div>
          );
        })
      )}
    </div>
  </div>
);
