export type PaperSizeId =
  | 'letter'
  | 'a4'
  | 'a3'
  | 'legal'
  | '11x17'
  | 'poster'
  | 'movie-poster';

export type Orientation = 'landscape' | 'portrait';

export type CalendarLayoutId =
  | 'monthly'
  | 'yearly'
  | 'two-month'
  | 'four-month-overview'
  | 'four-months-per-page'
  | 'six-months-per-page'
  | 'next-six-months';

export type WeekStart = 'sunday' | 'monday' | 'saturday';
export type DaySize = 'big' | 'small';
export type GridColor = 'gray' | 'black' | 'subtle';
export type AccentPaletteId = 'vermilion' | 'ink' | 'forest' | 'cobalt' | 'ochre';
export type CountryCode = 'NONE' | 'US' | 'UK' | 'CA' | 'AU' | 'IN' | 'ES' | 'DE' | 'FR' | 'PT';
export type LocaleCode =
  | 'en'
  | 'es'
  | 'fr'
  | 'de'
  | 'it'
  | 'pt'
  | 'nl'
  | 'sv'
  | 'no'
  | 'da'
  | 'fi'
  | 'pl'
  | 'tr'
  | 'id'
  | 'ru'
  | 'hi'
  | 'ja'
  | 'zh'
  | 'ko'
  | 'ar';

export interface PaperSpec {
  id: PaperSizeId;
  name: string;
  shortName: string;
  widthIn: number;
  heightIn: number;
  widthMm: number;
  heightMm: number;
  widthPt: number;
  heightPt: number;
  category: 'Standard' | 'Large Format' | 'Poster';
  description: string;
}

export interface CalendarConfig {
  year: number;
  startMonth: number; // 1-12
  layout: CalendarLayoutId;
  paperSize: PaperSizeId;
  orientation: Orientation;
  daySize: DaySize;
  includeNotes: boolean;
  shadeWeekends: boolean;
  showGridLines: boolean;
  gridColor: GridColor;
  weekStartsOn: WeekStart;
  showWeekNumbers: boolean;
  accent: AccentPaletteId;
  holidayCountry: CountryCode;
  locale: LocaleCode;
  title?: string;
}

export interface HolidayItem {
  id: string;
  slug: string;
  name: string;
  date: string; // YYYY-MM-DD
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  country: CountryCode;
  type: 'public' | 'observance' | 'cultural';
  description: string;
}

export interface CalendarDayCell {
  dateKey: string; // YYYY-MM-DD
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  inCurrentMonth: boolean;
  isWeekend: boolean;
  isToday: boolean;
  dayOfWeek: number; // 0 = Sun ... 6 = Sat
}

export interface CalendarWeekRow {
  isoWeek: number;
  days: CalendarDayCell[];
}

export interface MonthMatrix {
  year: number;
  month: number; // 1-12
  monthName: string;
  shortMonthName: string;
  weekdayLabels: string[];
  shortWeekdayLabels: string[];
  weeks: CalendarWeekRow[];
}

export type PhotoThemeId =
  | 'gallery-minimal'
  | 'kinfolk-split'
  | 'analog-film'
  | 'full-bleed'
  | 'botanical-type'
  | 'year-poster';

export type PhotoFilterId =
  | 'natural'
  | 'warm-film'
  | 'editorial-bw'
  | 'soft-matte'
  | 'crisp-vivid';

export interface MonthPhotoSlot {
  month: number; // 1-12
  imageDataUrl: string | null;
  presetArtworkId: string;
  caption: string;
  focalX: number; // 0-100
  focalY: number; // 0-100
  zoom: number; // 1.0-2.5
  filter: PhotoFilterId;
  naturalWidth: number;
  naturalHeight: number;
}

export interface PersonalMilestone {
  id: string;
  month: number; // 1-12
  day: number; // 1-31
  label: string;
  color: AccentPaletteId;
}

export interface PhotoCalendarProject {
  id: string;
  title: string;
  subtitle: string;
  year: number;
  theme: PhotoThemeId;
  paperSize: PaperSizeId;
  orientation: Orientation;
  weekStartsOn: WeekStart;
  holidayCountry: CountryCode;
  locale?: LocaleCode;
  accent: AccentPaletteId;
  showBleedGuides: boolean;
  months: Record<number, MonthPhotoSlot>;
  milestones: PersonalMilestone[];
  updatedAt: number;
}
