import type {
  AccentPaletteId,
  CalendarConfig,
  PhotoFilterId,
  PhotoThemeId,
} from './types';

export interface PrintableTemplatePreset {
  id: string;
  name: string;
  tagline: string;
  category: 'Monthly' | 'Yearly' | 'Multi-Month' | 'Academic';
  badge?: string;
  config: Partial<CalendarConfig>;
}

export const PRINTABLE_TEMPLATES: PrintableTemplatePreset[] = [
  {
    id: 'one-page-year',
    name: 'One-Page Annual Overview',
    tagline: 'All 12 months arranged in a balanced architectural grid on a single sheet.',
    category: 'Yearly',
    badge: 'Most Popular',
    config: {
      layout: 'yearly',
      orientation: 'landscape',
      paperSize: 'letter',
      daySize: 'big',
      shadeWeekends: false,
      showGridLines: true,
      gridColor: 'gray',
      includeNotes: false,
      accent: 'vermilion',
    },
  },
  {
    id: 'monthly-classic',
    name: 'Classic Monthly Planner',
    tagline: 'One generous month per page with crisp hairline rules and spacious writing boxes.',
    category: 'Monthly',
    badge: 'Essential',
    config: {
      layout: 'monthly',
      orientation: 'landscape',
      paperSize: 'letter',
      daySize: 'small',
      shadeWeekends: false,
      showGridLines: true,
      gridColor: 'gray',
      includeNotes: false,
      accent: 'ink',
    },
  },
  {
    id: 'monthly-with-notes',
    name: 'Monthly + Editorial Notes Column',
    tagline: 'Dedicated lined notes & priorities margin alongside each full-page monthly grid.',
    category: 'Monthly',
    badge: 'Productivity',
    config: {
      layout: 'monthly',
      orientation: 'landscape',
      paperSize: 'letter',
      daySize: 'small',
      shadeWeekends: true,
      showGridLines: true,
      gridColor: 'gray',
      includeNotes: true,
      accent: 'forest',
    },
  },
  {
    id: 'yearly-shaded-minimal',
    name: 'Minimalist Year — Shaded Weekends',
    tagline: 'Borderless Swiss-inspired typography with soft sand weekend columns.',
    category: 'Yearly',
    config: {
      layout: 'yearly',
      orientation: 'landscape',
      paperSize: 'a4',
      daySize: 'big',
      shadeWeekends: true,
      showGridLines: false,
      gridColor: 'subtle',
      includeNotes: false,
      accent: 'ink',
    },
  },
  {
    id: 'four-month-overview',
    name: 'Four-Month Focus Overview',
    tagline: 'Current hero month framed below the previous month and upcoming two months.',
    category: 'Multi-Month',
    config: {
      layout: 'four-month-overview',
      orientation: 'landscape',
      paperSize: 'letter',
      daySize: 'small',
      shadeWeekends: true,
      showGridLines: true,
      gridColor: 'gray',
      includeNotes: false,
      accent: 'cobalt',
    },
  },
  {
    id: 'two-month-horizontal',
    name: 'Two-Month Spread (Horizontal)',
    tagline: 'Side-by-side bi-monthly view for sprint planning, travel, and home logistics.',
    category: 'Multi-Month',
    config: {
      layout: 'two-month',
      orientation: 'landscape',
      paperSize: 'letter',
      daySize: 'small',
      shadeWeekends: false,
      showGridLines: true,
      gridColor: 'gray',
      includeNotes: false,
      accent: 'vermilion',
    },
  },
  {
    id: 'two-month-vertical',
    name: 'Two-Month Stack (Portrait)',
    tagline: 'Vertical two-month layout ideal for binders, clipboards, and refrigerator doors.',
    category: 'Multi-Month',
    config: {
      layout: 'two-month',
      orientation: 'portrait',
      paperSize: 'letter',
      daySize: 'small',
      shadeWeekends: true,
      showGridLines: true,
      gridColor: 'gray',
      includeNotes: false,
      accent: 'ochre',
    },
  },
  {
    id: 'six-months-per-page',
    name: 'Two-Page Half-Year (6 Months / Page)',
    tagline: 'Full 12 months across two tidy portrait sheets — H1 and H2 at a glance.',
    category: 'Multi-Month',
    config: {
      layout: 'six-months-per-page',
      orientation: 'portrait',
      paperSize: 'letter',
      daySize: 'big',
      shadeWeekends: false,
      showGridLines: true,
      gridColor: 'gray',
      includeNotes: false,
      accent: 'ink',
    },
  },
  {
    id: 'four-months-per-page',
    name: 'Trimester Calendar (4 Months / Page)',
    tagline: 'Three portrait sheets covering the full year in clean quarterly-trimester blocks.',
    category: 'Multi-Month',
    config: {
      layout: 'four-months-per-page',
      orientation: 'portrait',
      paperSize: 'a4',
      daySize: 'big',
      shadeWeekends: true,
      showGridLines: true,
      gridColor: 'subtle',
      includeNotes: false,
      accent: 'forest',
    },
  },
  {
    id: 'academic-year',
    name: 'Academic Year (Aug – Jul)',
    tagline: 'Starts in August with Monday-first weeks, tailored for students and educators.',
    category: 'Academic',
    badge: 'School Ready',
    config: {
      layout: 'monthly',
      startMonth: 8,
      orientation: 'landscape',
      paperSize: 'letter',
      weekStartsOn: 'monday',
      includeNotes: true,
      shadeWeekends: true,
      showGridLines: true,
      gridColor: 'gray',
      accent: 'cobalt',
    },
  },
];

export interface PhotoThemeSpec {
  id: PhotoThemeId;
  name: string;
  tagline: string;
  defaultOrientation: 'portrait' | 'landscape';
  defaultAccent: AccentPaletteId;
  surface: 'light' | 'dark' | 'warm';
}

export const PHOTO_THEMES: PhotoThemeSpec[] = [
  {
    id: 'gallery-minimal',
    name: 'Gallery Minimal',
    tagline: 'Museum-mat photography framed above a quiet, refined monthly typographic grid.',
    defaultOrientation: 'portrait',
    defaultAccent: 'ink',
    surface: 'light',
  },
  {
    id: 'kinfolk-split',
    name: 'Editorial Split',
    tagline: 'Asymmetric magazine spread placing full-height photography beside structured dates.',
    defaultOrientation: 'landscape',
    defaultAccent: 'vermilion',
    surface: 'warm',
  },
  {
    id: 'analog-film',
    name: 'Analog Contact Sheet',
    tagline: 'Subtle film frame borders, monospaced exposure captions, and warm archival stock.',
    defaultOrientation: 'portrait',
    defaultAccent: 'ochre',
    surface: 'warm',
  },
  {
    id: 'full-bleed',
    name: 'Full-Bleed Cinematic',
    tagline: 'Edge-to-edge hero photography paired with a sleek dark editorial date footer.',
    defaultOrientation: 'portrait',
    defaultAccent: 'vermilion',
    surface: 'dark',
  },
  {
    id: 'botanical-type',
    name: 'Botanical Serif',
    tagline: 'Expressive serif numerals, arched portrait frame, and delicate hairline borders.',
    defaultOrientation: 'portrait',
    defaultAccent: 'forest',
    surface: 'light',
  },
  {
    id: 'year-poster',
    name: 'Annual Photo Poster',
    tagline: 'One cherished signature photograph crowning all 12 months on a single frameable sheet.',
    defaultOrientation: 'portrait',
    defaultAccent: 'ink',
    surface: 'light',
  },
];

export const PHOTO_FILTERS: Record<
  PhotoFilterId,
  { id: PhotoFilterId; name: string; cssFilter: string }
> = {
  natural: { id: 'natural', name: 'Natural', cssFilter: 'none' },
  'warm-film': {
    id: 'warm-film',
    name: 'Warm Film',
    cssFilter: 'contrast(1.04) saturate(1.08) sepia(0.16) brightness(1.02)',
  },
  'editorial-bw': {
    id: 'editorial-bw',
    name: 'Editorial B&W',
    cssFilter: 'grayscale(1) contrast(1.14) brightness(1.02)',
  },
  'soft-matte': {
    id: 'soft-matte',
    name: 'Soft Matte',
    cssFilter: 'contrast(0.92) brightness(1.06) saturate(0.88)',
  },
  'crisp-vivid': {
    id: 'crisp-vivid',
    name: 'Crisp Vivid',
    cssFilter: 'contrast(1.1) saturate(1.18)',
  },
};

export interface CuratedArtwork {
  id: string;
  name: string;
  season: string;
  palette: [string, string, string, string];
  motif: 'horizon' | 'arch' | 'dunes' | 'botanical' | 'studio' | 'coastal';
  caption: string;
}

/** Original procedural editorial artwork presets so users can preview & export immediately without external copyrighted stock photos */
export const CURATED_ARTWORKS: CuratedArtwork[] = [
  {
    id: 'winter-ridge',
    name: 'Nordic Ridge',
    season: 'January',
    palette: ['#1D252C', '#465866', '#B9C4CC', '#F0ECE3'],
    motif: 'horizon',
    caption: 'Quiet winter light across the northern ridge.',
  },
  {
    id: 'terracotta-arch',
    name: 'Courtyard Arch',
    season: 'February',
    palette: ['#3F2A22', '#8D523D', '#D9A78B', '#F4ECE2'],
    motif: 'arch',
    caption: 'Afternoon shadow along terracotta plaster.',
  },
  {
    id: 'spring-meadow',
    name: 'Moss & Mist',
    season: 'March',
    palette: ['#1F3329', '#4A6B57', '#B3C4B4', '#F3F2EB'],
    motif: 'botanical',
    caption: 'Early spring foliage emerging through morning mist.',
  },
  {
    id: 'coastal-dawn',
    name: 'Pacific Calm',
    season: 'April',
    palette: ['#1D3549', '#49708A', '#A8C2D1', '#F2EEE6'],
    motif: 'coastal',
    caption: 'Still tide along the headland at first light.',
  },
  {
    id: 'ochre-dunes',
    name: 'Warm Dunes',
    season: 'May',
    palette: ['#4D3822', '#9C7242', '#DFC092', '#F7F1E5'],
    motif: 'dunes',
    caption: 'Wind-sculpted sand under late spring sun.',
  },
  {
    id: 'studio-still',
    name: 'Sunlit Atelier',
    season: 'June',
    palette: ['#282623', '#6E665C', '#CBBFA9', '#F6F2EA'],
    motif: 'studio',
    caption: 'High summer geometry on warm travertine.',
  },
  {
    id: 'amber-horizon',
    name: 'Solstice Glow',
    season: 'July',
    palette: ['#4E261B', '#B84B2E', '#E8A579', '#F8EFE6'],
    motif: 'horizon',
    caption: 'Golden hour settling over open hills.',
  },
  {
    id: 'olive-grove',
    name: 'Olive & Stone',
    season: 'August',
    palette: ['#263022', '#5A6B4A', '#BDC6A8', '#F4F1E8'],
    motif: 'botanical',
    caption: 'Mediterranean branches against sun-bleached limestone.',
  },
  {
    id: 'copper-arch',
    name: 'Autumn Colonnade',
    season: 'September',
    palette: ['#3A241C', '#8F482F', '#D89E7A', '#F5ECE2'],
    motif: 'arch',
    caption: 'Equinox light cutting across stone arches.',
  },
  {
    id: 'amber-dunes',
    name: 'October Mesa',
    season: 'October',
    palette: ['#3D2618', '#995328', '#DDA06B', '#F6EDE1'],
    motif: 'dunes',
    caption: 'Crisp autumn air and long desert shadows.',
  },
  {
    id: 'slate-coast',
    name: 'November Sea',
    season: 'November',
    palette: ['#1E262E', '#4C5B69', '#9BA9B5', '#EDEBE5'],
    motif: 'coastal',
    caption: 'Storm-cleared horizon above deep slate waters.',
  },
  {
    id: 'midnight-pine',
    name: 'Winter Solstice',
    season: 'December',
    palette: ['#141D1A', '#2F4A3E', '#8EA599', '#F2EFE8'],
    motif: 'studio',
    caption: 'Evergreen stillness at the turn of the year.',
  },
];

export function renderArtworkToDataUrl(
  artworkId: string,
  width = 1600,
  height = 1100
): string {
  const art = CURATED_ARTWORKS.find((a) => a.id === artworkId) ?? CURATED_ARTWORKS[0];
  const [c0, c1, c2, c3] = art.palette;

  let shapes = '';
  if (art.motif === 'horizon') {
    shapes = `
      <rect width="${width}" height="${height}" fill="${c3}"/>
      <rect width="${width}" height="${height * 0.62}" fill="${c2}" opacity="0.55"/>
      <circle cx="${width * 0.72}" cy="${height * 0.34}" r="${Math.min(width, height) * 0.14}" fill="#FAF6EE" opacity="0.88"/>
      <path d="M0 ${height * 0.62} Q ${width * 0.28} ${height * 0.45} ${width * 0.56} ${height * 0.6} T ${width} ${height * 0.54} L ${width} ${height} L 0 ${height} Z" fill="${c1}"/>
      <path d="M0 ${height * 0.76} Q ${width * 0.35} ${height * 0.64} ${width * 0.7} ${height * 0.78} T ${width} ${height * 0.72} L ${width} ${height} L 0 ${height} Z" fill="${c0}"/>
    `;
  } else if (art.motif === 'arch') {
    shapes = `
      <rect width="${width}" height="${height}" fill="${c3}"/>
      <rect x="${width * 0.14}" y="${height * 0.12}" width="${width * 0.72}" height="${height * 0.88}" fill="${c2}" opacity="0.5"/>
      <path d="M ${width * 0.25} ${height} L ${width * 0.25} ${height * 0.42} A ${width * 0.25} ${width * 0.25} 0 0 1 ${width * 0.75} ${height * 0.42} L ${width * 0.75} ${height} Z" fill="${c1}"/>
      <path d="M ${width * 0.36} ${height} L ${width * 0.36} ${height * 0.5} A ${width * 0.16} ${width * 0.16} 0 0 1 ${width * 0.68} ${height * 0.5} L ${width * 0.68} ${height} Z" fill="${c0}"/>
      <circle cx="${width * 0.52}" cy="${height * 0.3}" r="${Math.min(width, height) * 0.06}" fill="${c3}" opacity="0.85"/>
    `;
  } else if (art.motif === 'dunes') {
    shapes = `
      <rect width="${width}" height="${height}" fill="${c3}"/>
      <circle cx="${width * 0.24}" cy="${height * 0.28}" r="${Math.min(width, height) * 0.11}" fill="${c2}" opacity="0.7"/>
      <path d="M0 ${height * 0.54} C ${width * 0.3} ${height * 0.42}, ${width * 0.6} ${height * 0.68}, ${width} ${height * 0.48} L ${width} ${height} L 0 ${height} Z" fill="${c2}"/>
      <path d="M0 ${height * 0.68} C ${width * 0.38} ${height * 0.54}, ${width * 0.65} ${height * 0.8}, ${width} ${height * 0.62} L ${width} ${height} L 0 ${height} Z" fill="${c1}"/>
      <path d="M0 ${height * 0.84} C ${width * 0.28} ${height * 0.75}, ${width * 0.72} ${height * 0.9}, ${width} ${height * 0.79} L ${width} ${height} L 0 ${height} Z" fill="${c0}"/>
    `;
  } else if (art.motif === 'botanical') {
    shapes = `
      <rect width="${width}" height="${height}" fill="${c3}"/>
      <circle cx="${width * 0.5}" cy="${height * 0.48}" r="${Math.min(width, height) * 0.32}" fill="${c2}" opacity="0.45"/>
      <path d="M ${width * 0.5} ${height * 0.92} Q ${width * 0.48} ${height * 0.55} ${width * 0.54} ${height * 0.16}" stroke="${c0}" stroke-width="${width * 0.008}" fill="none"/>
      <ellipse cx="${width * 0.41}" cy="${height * 0.56}" rx="${width * 0.11}" ry="${height * 0.045}" transform="rotate(-24 ${width * 0.41} ${height * 0.56})" fill="${c1}"/>
      <ellipse cx="${width * 0.61}" cy="${height * 0.44}" rx="${width * 0.11}" ry="${height * 0.045}" transform="rotate(20 ${width * 0.61} ${height * 0.44})" fill="${c1}"/>
      <ellipse cx="${width * 0.43}" cy="${height * 0.34}" rx="${width * 0.09}" ry="${height * 0.038}" transform="rotate(-28 ${width * 0.43} ${height * 0.34})" fill="${c0}" opacity="0.88"/>
      <ellipse cx="${width * 0.59}" cy="${height * 0.66}" rx="${width * 0.12}" ry="${height * 0.048}" transform="rotate(22 ${width * 0.59} ${height * 0.66})" fill="${c0}" opacity="0.82"/>
    `;
  } else if (art.motif === 'coastal') {
    shapes = `
      <rect width="${width}" height="${height}" fill="${c3}"/>
      <rect y="0" width="${width}" height="${height * 0.56}" fill="${c2}" opacity="0.45"/>
      <rect y="${height * 0.56}" width="${width}" height="${height * 0.44}" fill="${c1}"/>
      <rect y="${height * 0.72}" width="${width}" height="${height * 0.28}" fill="${c0}" opacity="0.85"/>
      <line x1="${width * 0.18}" y1="${height * 0.63}" x2="${width * 0.82}" y2="${height * 0.63}" stroke="${c3}" stroke-width="3" opacity="0.6"/>
      <line x1="${width * 0.28}" y1="${height * 0.68}" x2="${width * 0.72}" y2="${height * 0.68}" stroke="${c3}" stroke-width="2" opacity="0.45"/>
      <circle cx="${width * 0.5}" cy="${height * 0.38}" r="${Math.min(width, height) * 0.1}" fill="#FAF8F4" opacity="0.9"/>
    `;
  } else {
    shapes = `
      <rect width="${width}" height="${height}" fill="${c3}"/>
      <rect x="${width * 0.12}" y="${height * 0.14}" width="${width * 0.34}" height="${height * 0.72}" fill="${c0}"/>
      <rect x="${width * 0.52}" y="${height * 0.14}" width="${width * 0.36}" height="${height * 0.38}" fill="${c1}"/>
      <circle cx="${width * 0.7}" cy="${height * 0.72}" r="${Math.min(width, height) * 0.16}" fill="${c2}"/>
    `;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${shapes}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
