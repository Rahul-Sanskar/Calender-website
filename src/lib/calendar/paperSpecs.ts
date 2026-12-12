import type {
  AccentPaletteId,
  Orientation,
  PaperSizeId,
  PaperSpec,
} from './types';

export const PAPER_SPECS: Record<PaperSizeId, PaperSpec> = {
  letter: {
    id: 'letter',
    name: 'US Letter',
    shortName: 'Letter',
    widthIn: 8.5,
    heightIn: 11,
    widthMm: 215.9,
    heightMm: 279.4,
    widthPt: 612,
    heightPt: 792,
    category: 'Standard',
    description: 'North American home & office standard for everyday wall and desk printing.',
  },
  a4: {
    id: 'a4',
    name: 'ISO A4',
    shortName: 'A4',
    widthIn: 8.27,
    heightIn: 11.69,
    widthMm: 210,
    heightMm: 297,
    widthPt: 595.28,
    heightPt: 841.89,
    category: 'Standard',
    description: 'International metric standard used across Europe, Asia, and Oceania.',
  },
  a3: {
    id: 'a3',
    name: 'ISO A3',
    shortName: 'A3',
    widthIn: 11.69,
    heightIn: 16.54,
    widthMm: 297,
    heightMm: 420,
    widthPt: 841.89,
    heightPt: 1190.55,
    category: 'Large Format',
    description: 'Large international studio sheet ideal for wall photo calendars and architectural layouts.',
  },
  legal: {
    id: 'legal',
    name: 'US Legal',
    shortName: 'Legal',
    widthIn: 8.5,
    heightIn: 14,
    widthMm: 215.9,
    heightMm: 355.6,
    widthPt: 612,
    heightPt: 1008,
    category: 'Standard',
    description: 'Extended vertical or horizontal format with extra space for schedules and notes.',
  },
  '11x17': {
    id: '11x17',
    name: 'Tabloid / Ledger (11 × 17)',
    shortName: '11 × 17',
    widthIn: 11,
    heightIn: 17,
    widthMm: 279.4,
    heightMm: 431.8,
    widthPt: 792,
    heightPt: 1224,
    category: 'Large Format',
    description: 'Generous double-letter studio format ideal for family command centers and teams.',
  },
  poster: {
    id: 'poster',
    name: 'Wall Poster (18 × 24)',
    shortName: 'Poster',
    widthIn: 18,
    heightIn: 24,
    widthMm: 457.2,
    heightMm: 609.6,
    widthPt: 1296,
    heightPt: 1728,
    category: 'Poster',
    description: 'Gallery-grade annual wall calendar sized for standard architectural frames.',
  },
  'movie-poster': {
    id: 'movie-poster',
    name: 'Large Poster (27 × 40)',
    shortName: '27 × 40',
    widthIn: 27,
    heightIn: 40,
    widthMm: 685.8,
    heightMm: 1016,
    widthPt: 1944,
    heightPt: 2880,
    category: 'Poster',
    description: 'Oversized studio wall calendar for production rooms, studios, and annual planning.',
  },
};

export const PAPER_LIST: PaperSpec[] = [
  PAPER_SPECS.letter,
  PAPER_SPECS.a4,
  PAPER_SPECS.a3,
  PAPER_SPECS.legal,
  PAPER_SPECS['11x17'],
  PAPER_SPECS.poster,
  PAPER_SPECS['movie-poster'],
];

export const STUDIO_PAPER_IDS: PaperSizeId[] = ['a4', 'a3', 'letter', 'legal'];

export function getOrientedDimensionsPt(
  paperSize: PaperSizeId,
  orientation: Orientation
): { width: number; height: number; widthIn: number; heightIn: number } {
  const spec = PAPER_SPECS[paperSize];
  if (orientation === 'landscape') {
    return {
      width: spec.heightPt,
      height: spec.widthPt,
      widthIn: spec.heightIn,
      heightIn: spec.widthIn,
    };
  }
  return {
    width: spec.widthPt,
    height: spec.heightPt,
    widthIn: spec.widthIn,
    heightIn: spec.heightIn,
  };
}

export function estimatePrintDpi(
  naturalWidth: number,
  naturalHeight: number,
  paperSize: PaperSizeId,
  orientation: Orientation,
  frameWidthFraction = 0.88,
  frameHeightFraction = 0.52
): { dpi: number; status: 'excellent' | 'good' | 'low' } {
  if (!naturalWidth || !naturalHeight) {
    return { dpi: 300, status: 'excellent' };
  }
  const dims = getOrientedDimensionsPt(paperSize, orientation);
  const targetWidthIn = dims.widthIn * frameWidthFraction;
  const targetHeightIn = dims.heightIn * frameHeightFraction;
  const dpiX = naturalWidth / targetWidthIn;
  const dpiY = naturalHeight / targetHeightIn;
  const dpi = Math.round(Math.min(dpiX, dpiY));

  if (dpi >= 240) return { dpi, status: 'excellent' };
  if (dpi >= 150) return { dpi, status: 'good' };
  return { dpi, status: 'low' };
}

export const ACCENT_PALETTES: Record<
  AccentPaletteId,
  {
    id: AccentPaletteId;
    name: string;
    hex: string;
    softHex: string;
    rgb: [number, number, number];
    softRgb: [number, number, number];
  }
> = {
  vermilion: {
    id: 'vermilion',
    name: 'Vermilion',
    hex: '#C83E2B',
    softHex: '#FBF1EE',
    rgb: [200 / 255, 62 / 255, 43 / 255],
    softRgb: [251 / 255, 241 / 255, 238 / 255],
  },
  ink: {
    id: 'ink',
    name: 'Archival Ink',
    hex: '#141413',
    softHex: '#F3F1ED',
    rgb: [20 / 255, 20 / 255, 19 / 255],
    softRgb: [243 / 255, 241 / 255, 237 / 255],
  },
  forest: {
    id: 'forest',
    name: 'Botanical Forest',
    hex: '#2F5241',
    softHex: '#EEF3F0',
    rgb: [47 / 255, 82 / 255, 65 / 255],
    softRgb: [238 / 255, 243 / 255, 240 / 255],
  },
  cobalt: {
    id: 'cobalt',
    name: 'Prussian Ink',
    hex: '#1E466E',
    softHex: '#EEF3F8',
    rgb: [30 / 255, 70 / 255, 110 / 255],
    softRgb: [238 / 255, 243 / 255, 248 / 255],
  },
  ochre: {
    id: 'ochre',
    name: 'Warm Brass',
    hex: '#9E6B2B',
    softHex: '#F8F3EA',
    rgb: [158 / 255, 107 / 255, 43 / 255],
    softRgb: [248 / 255, 243 / 255, 234 / 255],
  },
};
