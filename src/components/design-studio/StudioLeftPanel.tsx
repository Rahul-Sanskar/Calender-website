import React, { useRef, useState } from 'react';
import {
  Calendar,
  CalendarHeart,
  ImagePlus,
  LayoutTemplate,
  Palette,
  Plus,
  Shapes,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import {
  CALENDAR_LOCALES,
  getMonthNames,
  getShortMonthName,
  getWeekdayLabels,
} from '../../lib/calendar/dateEngine';
import { COUNTRY_OPTIONS } from '../../lib/calendar/holidays';
import { CURATED_ARTWORKS, renderArtworkToDataUrl } from '../../lib/calendar/templates';
import {
  ECOSYSTEM_TEMPLATES,
  TEMPLATE_CATEGORIES,
  type TemplateCategory,
} from '../../lib/templates/templateRegistry';
import type {
  CountryCode,
  LocaleCode,
  WeekStart,
} from '../../lib/calendar/types';
import type {
  DecorVariantId,
  ImportantDateItem,
  StudioCalendarLayout,
  StudioDocument,
  StudioTextureId,
} from './studioTypes';

export type LeftToolTab =
  | 'templates'
  | 'calendar'
  | 'images'
  | 'text'
  | 'elements'
  | 'background'
  | 'dates';

interface StudioLeftPanelProps {
  activeTab: LeftToolTab;
  onTabChange: (tab: LeftToolTab) => void;
  doc: StudioDocument;
  savedProjects: StudioDocument[];
  onApplyStarterTemplate: (templateId: string) => void;
  onLoadProject: (doc: StudioDocument) => void;
  onImportTemplateJson: (file: File) => void;
  onExportTemplateJson: () => void;
  onUpdateCalendar: (patch: Partial<StudioDocument['calendar']>) => void;
  onUpdatePage: (patch: Partial<StudioDocument['page']>) => void;
  onUploadPhotos: (files: FileList) => void;
  onAddPhotoToCanvas: (src: string, name: string) => void;
  onUploadBackgroundImage: (file: File) => void;
  onAddTextPreset: (kind: 'heading' | 'subheading' | 'caption' | 'mono') => void;
  onAddDecor: (variant: DecorVariantId, label: string) => void;
  onAddImportantDate: (item: Omit<ImportantDateItem, 'id'>) => void;
  onDeleteImportantDate: (id: string) => void;
}

const PAPER_SWATCHES = [
  '#FFFFFF',
  '#FAF8F4',
  '#F3EFE6',
  '#EAE3D6',
  '#E8EFEA',
  '#EAEFF5',
  '#F7ECE9',
  '#191817',
];

const TEXTURE_OPTIONS: Array<{ id: StudioTextureId; label: string }> = [
  { id: 'none', label: 'Smooth' },
  { id: 'cotton', label: 'Cotton Stock' },
  { id: 'linen', label: 'Warm Linen' },
  { id: 'dot-grid', label: 'Dot Grid' },
  { id: 'botanical-wash', label: 'Botanical Wash' },
  { id: 'blueprint', label: 'Drafting Grid' },
];

const DECOR_OPTIONS: Array<{ id: DecorVariantId; label: string; desc: string }> = [
  { id: 'line', label: 'Hairline Rule', desc: 'Clean horizontal divider' },
  { id: 'rect-frame', label: 'Editorial Frame', desc: 'Crisp rectangular border' },
  { id: 'arch-outline', label: 'Arch Frame', desc: 'Architectural curved line' },
  { id: 'corner-brackets', label: 'Corner Brackets', desc: 'Gallery print corners' },
  { id: 'botanical-leaf', label: 'Botanical Sprig', desc: 'Organic leaf motif' },
  { id: 'sunburst', label: 'Sun Emblem', desc: 'Minimalist geometric sun' },
  { id: 'tape-strip', label: 'Archival Tape', desc: 'Washi photo mount strip' },
  { id: 'circle-badge', label: 'Color Seal', desc: 'Solid accent medallion' },
];

export const StudioLeftPanel: React.FC<StudioLeftPanelProps> = ({
  activeTab,
  onTabChange,
  doc,
  savedProjects,
  onApplyStarterTemplate,
  onLoadProject,
  onImportTemplateJson,
  onExportTemplateJson,
  onUpdateCalendar,
  onUpdatePage,
  onUploadPhotos,
  onAddPhotoToCanvas,
  onUploadBackgroundImage,
  onAddTextPreset,
  onAddDecor,
  onAddImportantDate,
  onDeleteImportantDate,
}) => {
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const bgInputRef = useRef<HTMLInputElement | null>(null);
  const templateInputRef = useRef<HTMLInputElement | null>(null);
  const [tplCategoryFilter, setTplCategoryFilter] = useState<'All' | TemplateCategory>('All');

  // Important date form state
  const [dateMonth, setDateMonth] = useState<number>(doc.calendar.month);
  const [dateDay, setDateDay] = useState<number>(15);
  const [dateLabel, setDateLabel] = useState<string>('');
  const [dateCategory, setDateCategory] = useState<ImportantDateItem['category']>('birthday');
  const [dateColor, setDateColor] = useState<string>('#C83E2B');

  const tabs: Array<{ id: LeftToolTab; label: string; icon: React.ReactNode }> = [
    { id: 'templates', label: 'Templates', icon: <LayoutTemplate className="w-4 h-4" /> },
    { id: 'calendar', label: 'Calendar', icon: <Calendar className="w-4 h-4" /> },
    { id: 'images', label: 'Photos', icon: <ImagePlus className="w-4 h-4" /> },
    { id: 'text', label: 'Text', icon: <Type className="w-4 h-4" /> },
    { id: 'elements', label: 'Elements', icon: <Shapes className="w-4 h-4" /> },
    { id: 'background', label: 'Backdrop', icon: <Palette className="w-4 h-4" /> },
    { id: 'dates', label: 'Dates', icon: <CalendarHeart className="w-4 h-4" /> },
  ];

  const calendarLocale: LocaleCode = doc.calendar.locale ?? 'en';

  const activeWeekdayNames =
    doc.calendar.customWeekdays ??
    getWeekdayLabels(doc.calendar.weekStartsOn, calendarLocale, true);

  const handleWeekdayInput = (index: number, value: string) => {
    const next = [...activeWeekdayNames];
    next[index] = value;
    onUpdateCalendar({ customWeekdays: next });
  };

  const handleSubmitImportantDate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dateLabel.trim()) return;
    onAddImportantDate({
      month: dateMonth,
      day: Math.min(31, Math.max(1, dateDay)),
      label: dateLabel.trim(),
      category: dateCategory,
      color: dateColor,
    });
    setDateLabel('');
  };

  return (
    <div className="flex h-full bg-[#161514] text-[#FAF8F4] border-r border-[#262420]">
      {/* Narrow Icon Rail */}
      <div className="w-[68px] shrink-0 border-r border-[#262420] flex flex-col items-center py-2.5 gap-1 bg-[#121110]">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`w-14 py-2.5 rounded-xl flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#252320] text-[#FAF8F4] ring-1 ring-[#C83E2B]/60'
                  : 'text-[#8C867C] hover:text-[#FAF8F4] hover:bg-white/5'
              }`}
            >
              <span className={active ? 'text-[#C83E2B]' : ''}>{tab.icon}</span>
              <span className="text-[10px] font-medium leading-none">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tool Drawer Content */}
      <div className="flex-1 min-w-0 overflow-y-auto p-4 space-y-5">
        {/* TEMPLATES TAB */}
        {activeTab === 'templates' && (
          <>
            <div>
              <h3 className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#D9775F]">
                Starter Templates
              </h3>
              <p className="text-xs text-[#9E988D] mt-1">
                Start from an editorial design or upload your own `.json` template.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => templateInputRef.current?.click()}
                className="px-3 py-2 rounded-xl border border-dashed border-[#44403A] hover:border-[#C83E2B] bg-[#1C1B19] text-[11px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-[#C83E2B]" />
                <span>Upload JSON</span>
              </button>
              <button
                type="button"
                onClick={onExportTemplateJson}
                className="px-3 py-2 rounded-xl border border-[#2E2C28] hover:border-[#FAF8F4] bg-[#1C1B19] text-[11px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Save Template</span>
              </button>
              <input
                ref={templateInputRef}
                type="file"
                accept=".json,application/json"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onImportTemplateJson(f);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </div>

            <select
              aria-label="Filter templates by category"
              value={tplCategoryFilter}
              onChange={(e) => setTplCategoryFilter(e.target.value as 'All' | TemplateCategory)}
              className="w-full rounded-lg bg-[#111110] border border-[#2E2C28] px-2.5 py-1.5 text-xs text-[#FAF8F4]"
            >
              <option value="All">All 14 Categories ({ECOSYSTEM_TEMPLATES.length} Templates)</option>
              {TEMPLATE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'Kids' ? "Kids'" : cat}
                </option>
              ))}
            </select>

            <div className="space-y-2">
              {ECOSYSTEM_TEMPLATES.filter(
                (t) => tplCategoryFilter === 'All' || t.categories.includes(tplCategoryFilter)
              ).map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => onApplyStarterTemplate(tpl.id)}
                  className="w-full text-left p-3 rounded-xl bg-[#1D1C1A] border border-[#2C2A26] hover:border-[#C83E2B] transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#FAF8F4] truncate">{tpl.name}</span>
                    <span className="font-mono text-[9px] uppercase px-2 py-0.5 rounded-full bg-[#2A2825] text-[#D9775F] shrink-0">
                      {tpl.defaultPaper.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#9E988D] mt-1 leading-snug line-clamp-2">
                    {tpl.tagline}
                  </p>
                </button>
              ))}
            </div>

            {savedProjects.length > 0 && (
              <div className="pt-4 border-t border-[#262420] space-y-2">
                <h4 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8C867C]">
                  Saved Local Designs ({savedProjects.length})
                </h4>
                {savedProjects.slice(0, 6).map((proj) => (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => onLoadProject(proj)}
                    className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                      proj.id === doc.id
                        ? 'bg-[#252320] border-[#C83E2B] text-[#FAF8F4]'
                        : 'bg-[#191817] border-[#2A2825] text-[#B8B2A7] hover:text-[#FAF8F4]'
                    }`}
                  >
                    <div className="font-medium truncate">{proj.name}</div>
                    <div className="font-mono text-[9.5px] text-[#78716C] uppercase">
                      {proj.page.paperSize} · {proj.page.orientation} · {proj.calendar.layout}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {/* CALENDAR TAB */}
        {activeTab === 'calendar' && (
          <>
            <div>
              <h3 className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#D9775F]">
                Calendar Engine
              </h3>
              <p className="text-xs text-[#9E988D] mt-1">
                Accurate date math independent of canvas styling.
              </p>
            </div>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <span className="text-[11px] text-[#A6A095]">Layout Mode</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'monthly', label: 'Monthly' },
                      { id: 'yearly', label: 'Yearly 12-in-1' },
                      { id: 'weekly', label: 'Weekly Planner' },
                      { id: 'custom-notes', label: 'Monthly + Notes' },
                    ] as Array<{ id: StudioCalendarLayout; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateCalendar({ layout: opt.id })}
                      className={`px-2.5 py-2 rounded-lg border text-[11px] font-medium cursor-pointer ${
                        doc.calendar.layout === opt.id
                          ? 'bg-[#C83E2B] border-[#C83E2B] text-[#FAF8F4]'
                          : 'bg-[#1D1C1A] border-[#2C2A26] text-[#C7C1B6]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Calendar Language Selector */}
              <label className="block space-y-1">
                <span className="text-[11px] text-[#A6A095]">Calendar Language</span>
                <select
                  aria-label="Calendar language"
                  value={calendarLocale}
                  onChange={(e) =>
                    onUpdateCalendar({
                      locale: e.target.value as LocaleCode,
                      customWeekdays: null,
                    })
                  }
                  className="w-full rounded-lg bg-[#111110] border border-[#2E2C28] px-2.5 py-1.5 text-xs text-[#FAF8F4]"
                >
                  {CALENDAR_LOCALES.map((loc) => (
                    <option key={loc.code} value={loc.code}>
                      {loc.nativeName === loc.name ? loc.name : `${loc.nativeName} (${loc.name})`}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="space-y-1">
                  <span className="text-[11px] text-[#A6A095]">Year</span>
                  <input
                    type="number"
                    min={1900}
                    max={2100}
                    value={doc.calendar.year}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (val >= 1900 && val <= 2100) onUpdateCalendar({ year: val });
                    }}
                    className="w-full rounded-lg bg-[#111110] border border-[#2E2C28] px-2.5 py-1.5 font-mono text-xs text-[#FAF8F4]"
                  />
                </label>

                {doc.calendar.layout !== 'yearly' && (
                  <label className="space-y-1">
                    <span className="text-[11px] text-[#A6A095]">Month</span>
                    <select
                      value={doc.calendar.month}
                      onChange={(e) => onUpdateCalendar({ month: Number(e.target.value) })}
                      className="w-full rounded-lg bg-[#111110] border border-[#2E2C28] px-2 py-1.5 text-xs text-[#FAF8F4]"
                    >
                      {getMonthNames(calendarLocale).map((m, i) => (
                        <option key={`${calendarLocale}-${i}`} value={i + 1}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>

              {doc.calendar.layout === 'weekly' && (
                <label className="block space-y-1">
                  <span className="text-[11px] text-[#A6A095]">Week Containing Day</span>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={doc.calendar.weekAnchorDay}
                    onChange={(e) =>
                      onUpdateCalendar({
                        weekAnchorDay: Math.min(31, Math.max(1, Number(e.target.value) || 1)),
                      })
                    }
                    className="w-full rounded-lg bg-[#111110] border border-[#2E2C28] px-2.5 py-1.5 font-mono text-xs text-[#FAF8F4]"
                  />
                </label>
              )}

              {/* Week start */}
              <div className="space-y-1.5">
                <span className="text-[11px] text-[#A6A095]">Week Starts On</span>
                <div className="grid grid-cols-3 gap-1">
                  {(['sunday', 'monday', 'saturday'] as WeekStart[]).map((ws) => (
                    <button
                      key={ws}
                      type="button"
                      onClick={() => onUpdateCalendar({ weekStartsOn: ws, customWeekdays: null })}
                      className={`py-1.5 rounded-lg text-[11px] capitalize cursor-pointer border ${
                        doc.calendar.weekStartsOn === ws
                          ? 'bg-[#FAF8F4] text-[#141413] border-[#FAF8F4] font-semibold'
                          : 'bg-[#1D1C1A] border-[#2C2A26] text-[#A6A095]'
                      }`}
                    >
                      {ws.slice(0, 3)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Editable Custom Weekday Labels */}
              <div className="space-y-1.5 pt-2 border-t border-[#262420]">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-[#A6A095]">Custom Weekday Names</span>
                  {doc.calendar.customWeekdays && (
                    <button
                      type="button"
                      onClick={() => onUpdateCalendar({ customWeekdays: null })}
                      className="text-[10px] text-[#C83E2B] hover:underline cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {activeWeekdayNames.map((lbl, idx) => (
                    <input
                      key={idx}
                      type="text"
                      value={lbl}
                      maxLength={6}
                      onChange={(e) => handleWeekdayInput(idx, e.target.value)}
                      className="w-full rounded bg-[#111110] border border-[#2E2C28] px-1 py-1 text-center font-mono text-[10px] text-[#FAF8F4]"
                    />
                  ))}
                </div>
              </div>

              {/* Grid Toggles */}
              <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-[#262420]">
                {[
                  { key: 'showHeader', label: 'Month Title' },
                  { key: 'showGridLines', label: 'Grid Lines' },
                  { key: 'shadeWeekends', label: 'Shade Weekends' },
                  { key: 'showWeekNumbers', label: 'ISO Weeks' },
                  { key: 'showHolidays', label: 'Holidays' },
                  { key: 'visible', label: 'Show Calendar' },
                ].map((t) => {
                  const val = Boolean(doc.calendar[t.key as keyof StudioDocument['calendar']]);
                  return (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => onUpdateCalendar({ [t.key]: !val })}
                      className={`px-2.5 py-2 rounded-lg border text-[11px] flex items-center justify-between cursor-pointer ${
                        val
                          ? 'bg-[#252320] border-[#4A463F] text-[#FAF8F4]'
                          : 'bg-[#171615] border-[#262420] text-[#78716C]'
                      }`}
                    >
                      <span>{t.label}</span>
                      <span
                        className={`w-2 h-2 rounded-full ${
                          val ? 'bg-[#C83E2B]' : 'bg-[#3A3732]'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              <label className="block space-y-1">
                <span className="text-[11px] text-[#A6A095]">Public Holidays Country</span>
                <select
                  value={doc.calendar.holidayCountry}
                  onChange={(e) =>
                    onUpdateCalendar({ holidayCountry: e.target.value as CountryCode })
                  }
                  className="w-full rounded-lg bg-[#111110] border border-[#2E2C28] px-2.5 py-1.5 text-xs text-[#FAF8F4]"
                >
                  {COUNTRY_OPTIONS.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </>
        )}

        {/* IMAGES / PHOTOS TAB */}
        {activeTab === 'images' && (
          <>
            <div>
              <h3 className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#D9775F]">
                Personal Photographs
              </h3>
              <p className="text-xs text-[#9E988D] mt-1">
                Processed locally in your browser. Add multiple photos to one calendar.
              </p>
            </div>

            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              className="w-full py-5 px-4 rounded-xl border border-dashed border-[#49453E] hover:border-[#C83E2B] bg-[#1C1B19] flex flex-col items-center gap-1.5 cursor-pointer transition-colors"
            >
              <ImagePlus className="w-5 h-5 text-[#C83E2B]" />
              <span className="text-xs font-semibold text-[#FAF8F4]">Upload Personal Photos</span>
              <span className="text-[10.5px] text-[#8C867C]">Select 1 or multiple JPG/PNG/WebP</span>
            </button>
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => {
                if (e.target.files?.length) onUploadPhotos(e.target.files);
                e.target.value = '';
              }}
              className="hidden"
            />

            {doc.uploadedImages.length > 0 && (
              <div className="space-y-2">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#A6A095]">
                  Your Uploaded Photos (Click to Place)
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {doc.uploadedImages.map((img) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => onAddPhotoToCanvas(img.src, img.name)}
                      className="group relative aspect-[4/3] rounded-lg overflow-hidden border border-[#2E2C28] hover:border-[#C83E2B] cursor-pointer"
                    >
                      <img src={img.src} alt={img.name} className="w-full h-full object-cover" />
                      <span className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[10px] font-semibold">
                        + Add to Canvas
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2 pt-2 border-t border-[#262420]">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#8C867C]">
                Editorial Artwork Prints (Click to Add)
              </span>
              <div className="grid grid-cols-2 gap-2">
                {CURATED_ARTWORKS.slice(0, 8).map((art) => {
                  const thumb = renderArtworkToDataUrl(art.id, 300, 220);
                  return (
                    <button
                      key={art.id}
                      type="button"
                      onClick={() =>
                        onAddPhotoToCanvas(renderArtworkToDataUrl(art.id, 1200, 900), art.name)
                      }
                      className="group relative aspect-[4/3] rounded-lg overflow-hidden border border-[#2E2C28] hover:border-[#C83E2B] cursor-pointer"
                    >
                      <img src={thumb} alt={art.name} className="w-full h-full object-cover" />
                      <span className="absolute bottom-0 inset-x-0 bg-black/65 px-1.5 py-0.5 text-[9.5px] truncate text-left">
                        {art.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {/* TEXT TAB */}
        {activeTab === 'text' && (
          <>
            <div>
              <h3 className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#D9775F]">
                Typography & Captions
              </h3>
              <p className="text-xs text-[#9E988D] mt-1">
                Click to add text. Double-click any text on the canvas to type inline.
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => onAddTextPreset('heading')}
                className="w-full text-left p-4 rounded-xl bg-[#1D1C1A] border border-[#2C2A26] hover:border-[#C83E2B] cursor-pointer"
              >
                <div className="font-serif text-2xl text-[#FAF8F4]">Add Editorial Heading</div>
                <div className="text-[10.5px] text-[#8C867C] mt-1">Instrument Serif · 46px</div>
              </button>

              <button
                type="button"
                onClick={() => onAddTextPreset('subheading')}
                className="w-full text-left p-3.5 rounded-xl bg-[#1D1C1A] border border-[#2C2A26] hover:border-[#C83E2B] cursor-pointer"
              >
                <div className="text-base font-semibold text-[#FAF8F4]">Add Subheading</div>
                <div className="text-[10.5px] text-[#8C867C] mt-0.5">Plus Jakarta Sans · 22px</div>
              </button>

              <button
                type="button"
                onClick={() => onAddTextPreset('caption')}
                className="w-full text-left p-3.5 rounded-xl bg-[#1D1C1A] border border-[#2C2A26] hover:border-[#C83E2B] cursor-pointer"
              >
                <div className="font-serif italic text-lg text-[#D4CEC2]">
                  “Add photo caption or quote”
                </div>
                <div className="text-[10.5px] text-[#8C867C] mt-0.5">Italic Serif · 20px</div>
              </button>

              <button
                type="button"
                onClick={() => onAddTextPreset('mono')}
                className="w-full text-left p-3.5 rounded-xl bg-[#1D1C1A] border border-[#2C2A26] hover:border-[#C83E2B] cursor-pointer"
              >
                <div className="font-mono text-xs uppercase tracking-[0.2em] text-[#D9775F]">
                  ADD ARCHIVAL LABEL
                </div>
                <div className="text-[10.5px] text-[#8C867C] mt-1">JetBrains Mono · 12px</div>
              </button>
            </div>
          </>
        )}

        {/* DECORATIVE ELEMENTS TAB */}
        {activeTab === 'elements' && (
          <>
            <div>
              <h3 className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#D9775F]">
                Decorative Elements
              </h3>
              <p className="text-xs text-[#9E988D] mt-1">
                Crisp editorial frames, rules, tape strips, and botanical accents.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {DECOR_OPTIONS.map((el) => (
                <button
                  key={el.id}
                  type="button"
                  onClick={() => onAddDecor(el.id, el.label)}
                  className="text-left p-3 rounded-xl bg-[#1D1C1A] border border-[#2C2A26] hover:border-[#C83E2B] transition-colors cursor-pointer"
                >
                  <div className="text-xs font-semibold text-[#FAF8F4]">{el.label}</div>
                  <div className="text-[10px] text-[#8C867C] mt-0.5">{el.desc}</div>
                </button>
              ))}
            </div>
          </>
        )}

        {/* BACKGROUND & TEXTURES TAB */}
        {activeTab === 'background' && (
          <>
            <div>
              <h3 className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#D9775F]">
                Paper & Backgrounds
              </h3>
              <p className="text-xs text-[#9E988D] mt-1">
                Choose archival stock colors, textures, or upload a custom background image.
              </p>
            </div>

            <div className="space-y-2">
              <span className="text-[11px] text-[#A6A095]">Paper Color</span>
              <div className="flex flex-wrap items-center gap-2">
                {PAPER_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => onUpdatePage({ backgroundColor: hex })}
                    className={`w-7 h-7 rounded-full border cursor-pointer ${
                      doc.page.backgroundColor.toLowerCase() === hex.toLowerCase()
                        ? 'ring-2 ring-[#C83E2B] border-white'
                        : 'border-[#3A3732]'
                    }`}
                    style={{ backgroundColor: hex }}
                    title={hex}
                  />
                ))}
                <input
                  type="color"
                  aria-label="Custom background color"
                  value={doc.page.backgroundColor}
                  onChange={(e) => onUpdatePage({ backgroundColor: e.target.value })}
                  className="w-7 h-7 rounded-full overflow-hidden border border-[#3A3732] bg-transparent cursor-pointer"
                />
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#262420]">
              <span className="text-[11px] text-[#A6A095]">Procedural Paper Texture</span>
              <div className="grid grid-cols-2 gap-1.5">
                {TEXTURE_OPTIONS.map((tex) => (
                  <button
                    key={tex.id}
                    type="button"
                    onClick={() => onUpdatePage({ texture: tex.id, backgroundImage: null })}
                    className={`px-2.5 py-2 rounded-lg border text-[11px] font-medium cursor-pointer ${
                      doc.page.texture === tex.id && !doc.page.backgroundImage
                        ? 'bg-[#C83E2B] border-[#C83E2B] text-[#FAF8F4]'
                        : 'bg-[#1D1C1A] border-[#2C2A26] text-[#C7C1B6]'
                    }`}
                  >
                    {tex.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-[#262420]">
              <span className="text-[11px] text-[#A6A095]">Custom Background Image</span>
              <button
                type="button"
                onClick={() => bgInputRef.current?.click()}
                className="w-full py-3.5 px-3 rounded-xl border border-dashed border-[#49453E] hover:border-[#C83E2B] bg-[#1C1B19] text-xs font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4 text-[#C83E2B]" />
                <span>Upload Background Image</span>
              </button>
              <input
                ref={bgInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onUploadBackgroundImage(f);
                  e.target.value = '';
                }}
                className="hidden"
              />
              {doc.page.backgroundImage && (
                <div className="space-y-2">
                  <label className="block space-y-1">
                    <div className="flex justify-between text-[11px] text-[#A6A095]">
                      <span>Background Opacity</span>
                      <span className="font-mono">{Math.round(doc.page.backgroundOpacity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={doc.page.backgroundOpacity}
                      onChange={(e) =>
                        onUpdatePage({ backgroundOpacity: Number(e.target.value) })
                      }
                      className="w-full accent-[#C83E2B]"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => onUpdatePage({ backgroundImage: null })}
                    className="text-xs text-[#C83E2B] hover:underline cursor-pointer"
                  >
                    Remove Custom Background
                  </button>
                </div>
              )}
            </div>
          </>
        )}

        {/* IMPORTANT DATES & HOLIDAYS TAB */}
        {activeTab === 'dates' && (
          <>
            <div>
              <h3 className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#D9775F]">
                Birthdays & Milestones
              </h3>
              <p className="text-xs text-[#9E988D] mt-1">
                Marked directly inside the matching dates on your calendar.
              </p>
            </div>

            <form onSubmit={handleSubmitImportantDate} className="space-y-2.5 p-3 rounded-xl bg-[#1D1C1A] border border-[#2C2A26]">
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={dateMonth}
                  onChange={(e) => setDateMonth(Number(e.target.value))}
                  className="rounded-lg bg-[#111110] border border-[#2E2C28] px-2 py-1.5 text-xs text-[#FAF8F4]"
                >
                  {getMonthNames(calendarLocale).map((m, idx) => (
                    <option key={`${calendarLocale}-${idx}`} value={idx + 1}>
                      {m}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  max={31}
                  value={dateDay}
                  onChange={(e) => setDateDay(Number(e.target.value))}
                  className="rounded-lg bg-[#111110] border border-[#2E2C28] px-2.5 py-1.5 font-mono text-xs text-[#FAF8F4]"
                />
              </div>

              <input
                type="text"
                value={dateLabel}
                onChange={(e) => setDateLabel(e.target.value)}
                placeholder="Mom's Birthday, Wedding..."
                className="w-full rounded-lg bg-[#111110] border border-[#2E2C28] px-2.5 py-1.5 text-xs text-[#FAF8F4]"
              />

              <div className="flex items-center gap-2">
                <select
                  value={dateCategory}
                  onChange={(e) =>
                    setDateCategory(e.target.value as ImportantDateItem['category'])
                  }
                  className="flex-1 rounded-lg bg-[#111110] border border-[#2E2C28] px-2 py-1.5 text-xs text-[#FAF8F4]"
                >
                  <option value="birthday">★ Birthday</option>
                  <option value="anniversary">♥ Anniversary</option>
                  <option value="event">• Important Date</option>
                </select>
                <input
                  type="color"
                  value={dateColor}
                  onChange={(e) => setDateColor(e.target.value)}
                  aria-label="Date highlight color"
                  className="w-8 h-8 rounded bg-transparent border border-[#2E2C28] cursor-pointer"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 rounded-lg bg-[#C83E2B] hover:bg-[#A62F1F] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Date to Calendar</span>
              </button>
            </form>

            <div className="space-y-1.5">
              {doc.importantDates.length === 0 ? (
                <p className="text-xs text-[#78716C] italic">No personal dates added yet.</p>
              ) : (
                doc.importantDates.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#1D1C1A] border border-[#2A2825] text-xs"
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: d.color }}
                      />
                      <span className="font-mono text-[10.5px] text-[#A6A095] shrink-0">
                        {getShortMonthName(d.month, calendarLocale)} {d.day}
                      </span>
                      <span className="truncate text-[#FAF8F4]">{d.label}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteImportantDate(d.id)}
                      aria-label="Remove date"
                      className="text-[#78716C] hover:text-[#C83E2B] cursor-pointer ml-2"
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
  );
};
