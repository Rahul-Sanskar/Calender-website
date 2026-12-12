import type {
  CountryCode,
  LocaleCode,
  Orientation,
  PaperSizeId,
  PhotoFilterId,
  WeekStart,
} from '../../lib/calendar/types';

export type StudioPaperSizeId = 'a4' | 'a3' | 'letter' | 'legal';

export type StudioCalendarLayout = 'monthly' | 'yearly' | 'weekly' | 'custom-notes';

export type StudioTextureId =
  | 'none'
  | 'cotton'
  | 'linen'
  | 'dot-grid'
  | 'botanical-wash'
  | 'blueprint';

export type PhotoShapeId = 'rect' | 'rounded' | 'arch' | 'circle';

export type DecorVariantId =
  | 'line'
  | 'rect-frame'
  | 'arch-outline'
  | 'circle-badge'
  | 'botanical-leaf'
  | 'sunburst'
  | 'tape-strip'
  | 'corner-brackets';

export interface ImportantDateItem {
  id: string;
  month: number; // 1-12
  day: number; // 1-31
  label: string;
  category: 'birthday' | 'anniversary' | 'event';
  color: string;
}

export interface StudioPageSettings {
  paperSize: StudioPaperSizeId;
  orientation: Orientation;
  marginPx: number;
  backgroundColor: string;
  texture: StudioTextureId;
  backgroundImage: string | null;
  backgroundOpacity: number;
}

export interface StudioCalendarBlock {
  visible: boolean;
  layout: StudioCalendarLayout;
  year: number;
  month: number; // 1-12
  weekAnchorDay: number; // 1-31 (used when layout === 'weekly')
  weekStartsOn: WeekStart;
  customWeekdays: string[] | null; // 7 custom labels matching weekStartsOn order
  holidayCountry: CountryCode;
  locale?: LocaleCode;
  showHolidays: boolean;
  showWeekNumbers: boolean;
  shadeWeekends: boolean;
  showGridLines: boolean;
  accentColor: string;
  textColor: string;
  gridColor: string;
  cardBgColor: string;
  cardOpacity: number; // 0..1
  fontFamily: string;
  headerFontFamily: string;
  showHeader: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PhotoLayer {
  id: string;
  type: 'photo';
  name: string;
  src: string;
  x: number;
  y: number;
  width: number;
  height: number;
  angle: number;
  opacity: number;
  cropZoom: number; // 1..2.5
  cropX: number; // 0..100
  cropY: number; // 0..100
  shape: PhotoShapeId;
  cornerRadius: number;
  borderWidth: number;
  borderColor: string;
  filter: PhotoFilterId;
}

export interface TextLayer {
  id: string;
  type: 'text';
  name: string;
  text: string;
  x: number;
  y: number;
  width: number;
  fontFamily: string;
  fontSize: number;
  fontWeight: '400' | '600' | '700';
  fontStyle: 'normal' | 'italic';
  fill: string;
  textAlign: 'left' | 'center' | 'right';
  letterSpacing: number;
  lineHeight: number;
  angle: number;
  opacity: number;
}

export interface DecorLayer {
  id: string;
  type: 'decor';
  name: string;
  variant: DecorVariantId;
  x: number;
  y: number;
  width: number;
  height: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
  angle: number;
  opacity: number;
}

export type StudioLayer = PhotoLayer | TextLayer | DecorLayer;

export interface StudioDocument {
  id: string;
  name: string;
  updatedAt: number;
  page: StudioPageSettings;
  calendar: StudioCalendarBlock;
  importantDates: ImportantDateItem[];
  layers: StudioLayer[];
  uploadedImages: Array<{ id: string; name: string; src: string }>;
}

export const STUDIO_FONTS = [
  { id: '"Instrument Serif", Georgia, serif', label: 'Instrument Serif' },
  { id: '"Plus Jakarta Sans", sans-serif', label: 'Plus Jakarta Sans' },
  { id: '"JetBrains Mono", monospace', label: 'JetBrains Mono' },
  { id: 'Georgia, "Times New Roman", serif', label: 'Georgia Editorial' },
  { id: '"Trebuchet MS", Helvetica, sans-serif', label: 'Modern Geometric' },
];

export const STUDIO_PAPER_SIZES: Array<{
  id: StudioPaperSizeId;
  label: string;
  dimsLabel: string;
  paperId: PaperSizeId;
}> = [
  { id: 'a4', label: 'A4', dimsLabel: '210 × 297 mm', paperId: 'a4' },
  { id: 'a3', label: 'A3', dimsLabel: '297 × 420 mm', paperId: 'a3' },
  { id: 'letter', label: 'US Letter', dimsLabel: '8.5 × 11 in', paperId: 'letter' },
  { id: 'legal', label: 'US Legal', dimsLabel: '8.5 × 14 in', paperId: 'legal' },
];

/** Compute logical canvas pixel size preserving exact physical aspect ratio */
export function getLogicalCanvasSize(
  paperSize: StudioPaperSizeId,
  orientation: Orientation
): { width: number; height: number } {
  const ratios: Record<StudioPaperSizeId, [number, number]> = {
    a4: [800, 1131],
    a3: [800, 1131],
    letter: [800, 1035],
    legal: [800, 1318],
  };
  const [pw, ph] = ratios[paperSize];
  if (orientation === 'landscape') {
    const scale = 1040 / ph;
    return { width: Math.round(ph * scale), height: Math.round(pw * scale) };
  }
  return { width: pw, height: ph };
}
