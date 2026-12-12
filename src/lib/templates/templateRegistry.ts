import { CURATED_ARTWORKS, renderArtworkToDataUrl } from '../calendar/templates';
import { PAPER_SPECS } from '../calendar/paperSpecs';
import type {
  DecorLayer,
  ImportantDateItem,
  PhotoLayer,
  StudioCalendarLayout,
  StudioDocument,
  StudioLayer,
  StudioPaperSizeId,
  StudioTextureId,
  TextLayer,
} from '../../components/design-studio/studioTypes';
import type { Orientation, WeekStart } from '../calendar/types';

export type TemplateCategory =
  | 'Minimalist'
  | 'Modern'
  | 'Family Photo'
  | 'Travel Photo'
  | 'Nature & Landscape'
  | 'Business'
  | 'Academic'
  | 'Kids'
  | 'Floral'
  | 'Dark Premium'
  | 'Birthday'
  | 'Holiday'
  | 'Desk'
  | 'Wall';

export const TEMPLATE_CATEGORIES: TemplateCategory[] = [
  'Minimalist',
  'Modern',
  'Family Photo',
  'Travel Photo',
  'Nature & Landscape',
  'Business',
  'Academic',
  'Kids',
  'Floral',
  'Dark Premium',
  'Birthday',
  'Holiday',
  'Desk',
  'Wall',
];

export type TemplateStyleGroup =
  | 'Minimal'
  | 'Editorial'
  | 'Photo'
  | 'Structured'
  | 'Expressive'
  | 'Dark Luxury';

export interface EcosystemTemplate {
  id: string;
  name: string;
  tagline: string;
  categories: TemplateCategory[];
  styleGroup: TemplateStyleGroup;
  formatKind: 'Wall' | 'Desk' | 'Poster';
  badge?: string;
  featuredRank: number;
  photoCompatible: boolean;
  photoSlotCount: number;
  defaultPaper: StudioPaperSizeId;
  supportedPapers: StudioPaperSizeId[];
  defaultOrientation: Orientation;
  calendarLayout: StudioCalendarLayout;
  previewPalette: {
    bg: string;
    card: string;
    ink: string;
    accent: string;
    muted: string;
  };
  createDocument: (opts?: { id?: string; userPhotoSrc?: string | null; year?: number }) => StudioDocument;
}

function art(index: number, w = 1200, h = 900): string {
  return renderArtworkToDataUrl(CURATED_ARTWORKS[index % CURATED_ARTWORKS.length].id, w, h);
}

/** Lightweight original SVG motifs for Kids, Floral, Travel, and Dark Premium templates */
function makeKidsSunburstArt(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 760">
    <rect width="1200" height="760" fill="#FFF7E4"/>
    <circle cx="930" cy="210" r="128" fill="#F2B84B"/>
    <g stroke="#E38B2C" stroke-width="14" stroke-linecap="round">
      <line x1="930" y1="34" x2="930" y2="62"/><line x1="930" y1="358" x2="930" y2="386"/>
      <line x1="754" y1="210" x2="782" y2="210"/><line x1="1078" y1="210" x2="1106" y2="210"/>
      <line x1="806" y1="86" x2="826" y2="106"/><line x1="1034" y1="314" x2="1054" y2="334"/>
      <line x1="1054" y1="86" x2="1034" y2="106"/><line x1="826" y1="314" x2="806" y2="334"/>
    </g>
    <path d="M0 540 Q 260 390 540 520 T 1200 470 L 1200 760 L 0 760 Z" fill="#639A7E"/>
    <path d="M0 630 Q 340 530 700 640 T 1200 585 L 1200 760 L 0 760 Z" fill="#3B7259"/>
    <circle cx="240" cy="240" r="64" fill="#FFFFFF" opacity="0.9"/>
    <circle cx="305" cy="252" r="52" fill="#FFFFFF" opacity="0.9"/>
    <circle cx="195" cy="260" r="42" fill="#FFFFFF" opacity="0.9"/>
    <polygon points="480,145 495,184 536,184 503,208 515,248 480,224 445,248 457,208 424,184 465,184" fill="#D9533F"/>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function makeFloralArt(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900">
    <rect width="1200" height="900" fill="#F6F1E9"/>
    <circle cx="600" cy="460" r="320" fill="#E6DDD0" opacity="0.65"/>
    <path d="M600 840 Q 570 540 620 210" stroke="#2F5241" stroke-width="10" fill="none" stroke-linecap="round"/>
    <path d="M595 620 Q 430 560 340 430" stroke="#2F5241" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M605 510 Q 770 450 860 340" stroke="#2F5241" stroke-width="7" fill="none" stroke-linecap="round"/>
    <ellipse cx="440" cy="520" rx="95" ry="38" transform="rotate(-24 440 520)" fill="#4D735E"/>
    <ellipse cx="758" cy="432" rx="95" ry="38" transform="rotate(24 758 432)" fill="#4D735E"/>
    <ellipse cx="485" cy="360" rx="74" ry="30" transform="rotate(-32 485 360)" fill="#76957E"/>
    <circle cx="622" cy="205" r="56" fill="#D68B78"/>
    <circle cx="578" cy="242" r="44" fill="#E4A898"/>
    <circle cx="664" cy="246" r="44" fill="#C96A55"/>
    <circle cx="622" cy="222" r="22" fill="#F2D18A"/>
    <circle cx="338" cy="422" r="36" fill="#E2A492"/>
    <circle cx="866" cy="336" r="34" fill="#D68B78"/>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function makeDarkObsidianArt(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 840">
    <rect width="1200" height="840" fill="#141413"/>
    <defs>
      <radialGradient id="glow" cx="55%" cy="40%" r="55%">
        <stop offset="0%" stop-color="#C9A875" stop-opacity="0.34"/>
        <stop offset="100%" stop-color="#141413" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="1200" height="840" fill="url(#glow)"/>
    <circle cx="600" cy="390" r="215" fill="none" stroke="#C9A875" stroke-width="3" opacity="0.72"/>
    <circle cx="600" cy="390" r="145" fill="#1F1D1A" stroke="#8C6D3F" stroke-width="2"/>
    <path d="M 385 690 Q 600 470 815 690" fill="none" stroke="#C9A875" stroke-width="2.5" opacity="0.65"/>
    <circle cx="660" cy="330" r="46" fill="#E3C694" opacity="0.88"/>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

interface BuilderBlueprint {
  id: string;
  name: string;
  tagline: string;
  categories: TemplateCategory[];
  styleGroup: TemplateStyleGroup;
  formatKind: 'Wall' | 'Desk' | 'Poster';
  badge?: string;
  featuredRank: number;
  photoCompatible: boolean;
  photoSlotCount: number;
  paper: StudioPaperSizeId;
  supportedPapers: StudioPaperSizeId[];
  orientation: Orientation;
  layout: StudioCalendarLayout;
  bg: string;
  texture: StudioTextureId;
  accent: string;
  ink: string;
  gridColor: string;
  cardBg: string;
  cardOpacity: number;
  weekStartsOn?: WeekStart;
  month?: number;
  showWeekNumbers?: boolean;
  shadeWeekends?: boolean;
  showGridLines?: boolean;
  showHeader?: boolean;
  calBox: { x: number; y: number; width: number; height: number };
  headerFont?: string;
  bodyFont?: string;
  importantDates?: ImportantDateItem[];
  layers: (userPhotoSrc?: string | null) => StudioLayer[];
}

function makeTemplate(bp: BuilderBlueprint): EcosystemTemplate {
  return {
    id: bp.id,
    name: bp.name,
    tagline: bp.tagline,
    categories: bp.categories,
    styleGroup: bp.styleGroup,
    formatKind: bp.formatKind,
    badge: bp.badge,
    featuredRank: bp.featuredRank,
    photoCompatible: bp.photoCompatible,
    photoSlotCount: bp.photoSlotCount,
    defaultPaper: bp.paper,
    supportedPapers: bp.supportedPapers,
    defaultOrientation: bp.orientation,
    calendarLayout: bp.layout,
    previewPalette: {
      bg: bp.bg,
      card: bp.cardBg,
      ink: bp.ink,
      accent: bp.accent,
      muted: bp.gridColor,
    },
    createDocument: (opts) => {
      const year = opts?.year ?? 2027;
      const docId = opts?.id ?? `tpl-${bp.id}-${Date.now()}`;
      return {
        id: docId,
        name: `${year} ${bp.name}`,
        updatedAt: Date.now(),
        page: {
          paperSize: bp.paper,
          orientation: bp.orientation,
          marginPx: 38,
          backgroundColor: bp.bg,
          texture: bp.texture,
          backgroundImage: null,
          backgroundOpacity: 1,
        },
        calendar: {
          visible: true,
          layout: bp.layout,
          year,
          month: bp.month ?? 1,
          weekAnchorDay: 11,
          weekStartsOn: bp.weekStartsOn ?? 'sunday',
          customWeekdays: null,
          holidayCountry: 'US',
          showHolidays: true,
          showWeekNumbers: bp.showWeekNumbers ?? false,
          shadeWeekends: bp.shadeWeekends ?? true,
          showGridLines: bp.showGridLines ?? true,
          accentColor: bp.accent,
          textColor: bp.ink,
          gridColor: bp.gridColor,
          cardBgColor: bp.cardBg,
          cardOpacity: bp.cardOpacity,
          fontFamily: bp.bodyFont ?? '"Plus Jakarta Sans", sans-serif',
          headerFontFamily: bp.headerFont ?? '"Instrument Serif", Georgia, serif',
          showHeader: bp.showHeader ?? true,
          ...bp.calBox,
        },
        importantDates: bp.importantDates ?? [],
        layers: bp.layers(opts?.userPhotoSrc),
        uploadedImages: opts?.userPhotoSrc
          ? [{ id: 'user-tryon', name: 'Your Photo', src: opts.userPhotoSrc }]
          : [],
      };
    },
  };
}

function photoLayer(overrides: Partial<PhotoLayer> & { id: string; src: string }): PhotoLayer {
  return {
    type: 'photo',
    name: 'Photograph',
    x: 52,
    y: 52,
    width: 696,
    height: 440,
    angle: 0,
    opacity: 1,
    cropZoom: 1,
    cropX: 50,
    cropY: 50,
    shape: 'rounded',
    cornerRadius: 8,
    borderWidth: 6,
    borderColor: '#FFFFFF',
    filter: 'natural',
    ...overrides,
  };
}

function textLayer(overrides: Partial<TextLayer> & { id: string; text: string }): TextLayer {
  return {
    type: 'text',
    name: 'Heading',
    x: 56,
    y: 48,
    width: 688,
    fontFamily: '"Instrument Serif", Georgia, serif',
    fontSize: 44,
    fontWeight: '400',
    fontStyle: 'normal',
    fill: '#141413',
    textAlign: 'left',
    letterSpacing: 0,
    lineHeight: 1.15,
    angle: 0,
    opacity: 1,
    ...overrides,
  };
}

function decorLayer(overrides: Partial<DecorLayer> & { id: string; variant: DecorLayer['variant'] }): DecorLayer {
  return {
    type: 'decor',
    name: 'Accent',
    x: 56,
    y: 56,
    width: 240,
    height: 24,
    fill: '#C83E2B',
    stroke: '#C83E2B',
    strokeWidth: 2,
    angle: 0,
    opacity: 0.9,
    ...overrides,
  };
}

/** 22 Genuinely Distinct Original Editable Templates covering all 14 Categories */
export const ECOSYSTEM_TEMPLATES: EcosystemTemplate[] = [
  // 1. Minimalist + Wall
  makeTemplate({
    id: 'swiss-archival-minimal',
    name: 'Swiss Archival Minimal',
    tagline: 'Pure typographic grid on cotton stock with vermilion hairline and Monday start.',
    categories: ['Minimalist', 'Wall'],
    styleGroup: 'Minimal',
    formatKind: 'Wall',
    badge: 'Most Popular',
    featuredRank: 1,
    photoCompatible: false,
    photoSlotCount: 0,
    paper: 'a4',
    supportedPapers: ['a4', 'a3', 'letter', 'legal'],
    orientation: 'portrait',
    layout: 'monthly',
    bg: '#FAF8F4',
    texture: 'cotton',
    accent: '#C83E2B',
    ink: '#141413',
    gridColor: '#DFD9CE',
    cardBg: '#FFFFFF',
    cardOpacity: 0,
    weekStartsOn: 'monday',
    showGridLines: false,
    shadeWeekends: true,
    calBox: { x: 52, y: 210, width: 696, height: 840 },
    layers: () => [
      textLayer({
        id: 'sw-kicker',
        name: 'Edition Tag',
        text: 'SWISS TYPOGRAPHIC SERIES · MON–SUN',
        y: 62,
        fontFamily: '"JetBrains Mono", monospace',
        fontSize: 12,
        fontWeight: '600',
        fill: '#C83E2B',
        letterSpacing: 160,
      }),
      textLayer({
        id: 'sw-head',
        name: 'Editorial Title',
        text: 'Archival Calendar',
        y: 94,
        fontSize: 60,
      }),
      decorLayer({ id: 'sw-rule', variant: 'line', x: 56, y: 176, width: 688, height: 14, stroke: '#141413', fill: '#141413', strokeWidth: 2 }),
    ],
  }),

  // 2. Minimalist + Desk
  makeTemplate({
    id: 'monolith-quiet-desk',
    name: 'Monolith Quiet Desk',
    tagline: 'Bright horizontal US Letter desk sheet with crisp hairline rules and calm whitespace.',
    categories: ['Minimalist', 'Desk'],
    styleGroup: 'Minimal',
    formatKind: 'Desk',
    featuredRank: 9,
    photoCompatible: false,
    photoSlotCount: 0,
    paper: 'letter',
    supportedPapers: ['letter', 'a4', 'legal'],
    orientation: 'landscape',
    layout: 'monthly',
    bg: '#FFFFFF',
    texture: 'none',
    accent: '#141413',
    ink: '#141413',
    gridColor: '#E5E0D8',
    cardBg: '#FFFFFF',
    cardOpacity: 0,
    shadeWeekends: false,
    calBox: { x: 48, y: 88, width: 944, height: 670 },
    layers: () => [
      textLayer({
        id: 'mq-tag',
        name: 'Desk Header',
        text: 'QUIET DESK EDITION · LETTER LANDSCAPE',
        x: 50,
        y: 42,
        width: 500,
        fontFamily: '"JetBrains Mono", monospace',
        fontSize: 11,
        fontWeight: '600',
        fill: '#78716C',
        letterSpacing: 140,
      }),
    ],
  }),

  // 3. Modern + Desk + Photo
  makeTemplate({
    id: 'editorial-split-notes',
    name: 'Editorial Split + Notes',
    tagline: 'Magazine-style A4 landscape spread pairing an arched photograph with a notes column.',
    categories: ['Modern', 'Desk'],
    styleGroup: 'Editorial',
    formatKind: 'Desk',
    badge: 'Editor Pick',
    featuredRank: 2,
    photoCompatible: true,
    photoSlotCount: 1,
    paper: 'a4',
    supportedPapers: ['a4', 'letter', 'a3'],
    orientation: 'landscape',
    layout: 'custom-notes',
    bg: '#FAF8F4',
    texture: 'cotton',
    accent: '#C83E2B',
    ink: '#141413',
    gridColor: '#DDD6CA',
    cardBg: '#FFFFFF',
    cardOpacity: 0.94,
    weekStartsOn: 'monday',
    showWeekNumbers: true,
    month: 3,
    calBox: { x: 386, y: 44, width: 610, height: 646 },
    layers: (userPhoto) => [
      photoLayer({
        id: 'esp-photo',
        name: 'Hero Photo',
        src: userPhoto || art(2, 900, 1200),
        x: 42,
        y: 44,
        width: 318,
        height: 545,
        shape: 'arch',
        cornerRadius: 0,
      }),
      textLayer({
        id: 'esp-cap',
        name: 'Photo Caption',
        text: 'Studio Desk Notes — Early Spring',
        x: 42,
        y: 612,
        width: 318,
        fontSize: 22,
        fontStyle: 'italic',
        fill: '#57534E',
        textAlign: 'center',
      }),
    ],
  }),

  // 4. Modern + Wall
  makeTemplate({
    id: 'bauhaus-studio-block',
    name: 'Bauhaus Studio Block',
    tagline: 'Architectural A3 wall layout with geometric seal emblem and bold typographic balance.',
    categories: ['Modern', 'Wall'],
    styleGroup: 'Expressive',
    formatKind: 'Poster',
    featuredRank: 11,
    photoCompatible: false,
    photoSlotCount: 0,
    paper: 'a3',
    supportedPapers: ['a3', 'a4', 'letter'],
    orientation: 'portrait',
    layout: 'monthly',
    bg: '#F4EFE6',
    texture: 'cotton',
    accent: '#1E466E',
    ink: '#141413',
    gridColor: '#CFC8BA',
    cardBg: '#FFFFFF',
    cardOpacity: 0.85,
    calBox: { x: 52, y: 310, width: 696, height: 750 },
    layers: () => [
      decorLayer({ id: 'bh-seal', variant: 'circle-badge', x: 610, y: 54, width: 132, height: 132, fill: '#C83E2B', stroke: '#C83E2B', strokeWidth: 0 }),
      decorLayer({ id: 'bh-line', variant: 'line', x: 52, y: 266, width: 696, height: 16, fill: '#1E466E', stroke: '#1E466E', strokeWidth: 4 }),
      textLayer({
        id: 'bh-title',
        name: 'Poster Title',
        text: 'Form & Rhythm\nCalendar',
        x: 52,
        y: 68,
        width: 520,
        fontSize: 64,
        lineHeight: 0.98,
      }),
    ],
  }),

  // 5. Family Photo + Wall
  makeTemplate({
    id: 'heirloom-family-collage',
    name: 'Heirloom Family Collage',
    tagline: 'Two side-by-side family photographs mounted with archival tape above marked birthdays.',
    categories: ['Family Photo', 'Wall', 'Birthday'],
    styleGroup: 'Photo',
    formatKind: 'Wall',
    badge: '2 Photos',
    featuredRank: 3,
    photoCompatible: true,
    photoSlotCount: 2,
    paper: 'letter',
    supportedPapers: ['letter', 'a4', 'a3', 'legal'],
    orientation: 'portrait',
    layout: 'monthly',
    bg: '#F5F1E8',
    texture: 'linen',
    accent: '#2F5241',
    ink: '#141413',
    gridColor: '#D9D2C5',
    cardBg: '#FFFFFF',
    cardOpacity: 0.95,
    month: 2,
    importantDates: [
      { id: 'fc-1', month: 2, day: 14, label: 'Family Dinner', category: 'anniversary', color: '#C83E2B' },
      { id: 'fc-2', month: 2, day: 21, label: 'Noah Birthday', category: 'birthday', color: '#2F5241' },
    ],
    calBox: { x: 48, y: 540, width: 704, height: 445 },
    layers: (userPhoto) => [
      textLayer({
        id: 'fc-hdr',
        name: 'Family Title',
        text: 'OUR YEAR IN PHOTOGRAPHS · 2027',
        x: 60,
        y: 44,
        width: 680,
        fontFamily: '"JetBrains Mono", monospace',
        fontSize: 15,
        fontWeight: '600',
        fill: '#2F5241',
        textAlign: 'center',
        letterSpacing: 130,
      }),
      photoLayer({
        id: 'fc-p1',
        name: 'Left Family Photo',
        src: userPhoto || art(0, 900, 900),
        x: 52,
        y: 110,
        width: 334,
        height: 360,
        angle: -1.5,
        shape: 'rect',
        cornerRadius: 0,
        borderWidth: 10,
        filter: 'warm-film',
      }),
      photoLayer({
        id: 'fc-p2',
        name: 'Right Family Photo',
        src: userPhoto || art(3, 900, 900),
        x: 414,
        y: 110,
        width: 334,
        height: 360,
        angle: 1.5,
        shape: 'rect',
        cornerRadius: 0,
        borderWidth: 10,
      }),
      decorLayer({ id: 'fc-t1', variant: 'tape-strip', name: 'Tape Left', x: 174, y: 92, width: 96, height: 28, fill: '#D9C8AE', stroke: '#9E8B70', strokeWidth: 1, angle: -6 }),
      decorLayer({ id: 'fc-t2', variant: 'tape-strip', name: 'Tape Right', x: 536, y: 92, width: 96, height: 28, fill: '#D9C8AE', stroke: '#9E8B70', strokeWidth: 1, angle: 5 }),
    ],
  }),

  // 6. Family Photo + Wall (Legal Tall)
  makeTemplate({
    id: 'sunday-kitchen-board',
    name: 'Sunday Kitchen Command',
    tagline: 'Extra-tall US Legal wall calendar with warm family portrait and generous writing boxes.',
    categories: ['Family Photo', 'Wall'],
    styleGroup: 'Photo',
    formatKind: 'Wall',
    featuredRank: 12,
    photoCompatible: true,
    photoSlotCount: 1,
    paper: 'legal',
    supportedPapers: ['legal', 'letter', 'a4'],
    orientation: 'portrait',
    layout: 'monthly',
    bg: '#FAF7F0',
    texture: 'cotton',
    accent: '#9E6B2B',
    ink: '#141413',
    gridColor: '#DFD8CB',
    cardBg: '#FFFFFF',
    cardOpacity: 0.96,
    calBox: { x: 48, y: 585, width: 704, height: 675 },
    layers: (userPhoto) => [
      photoLayer({
        id: 'sk-photo',
        name: 'Family Portrait',
        src: userPhoto || art(4, 1200, 820),
        x: 48,
        y: 52,
        width: 704,
        height: 455,
        shape: 'rounded',
        cornerRadius: 12,
        borderWidth: 8,
        filter: 'warm-film',
      }),
      textLayer({
        id: 'sk-title',
        name: 'Family Name',
        text: 'The Alvarez Family Schedule',
        x: 48,
        y: 524,
        width: 704,
        fontSize: 34,
        textAlign: 'center',
        fill: '#9E6B2B',
      }),
    ],
  }),

  // 7. Travel Photo + Wall
  makeTemplate({
    id: 'passport-travel-journal',
    name: 'Passport Travel Journal',
    tagline: 'Analog gallery photo frame with destination caption and timeless archival calendar.',
    categories: ['Travel Photo', 'Wall'],
    styleGroup: 'Photo',
    formatKind: 'Wall',
    badge: 'Travel Pick',
    featuredRank: 4,
    photoCompatible: true,
    photoSlotCount: 1,
    paper: 'a4',
    supportedPapers: ['a4', 'letter', 'a3'],
    orientation: 'portrait',
    layout: 'monthly',
    bg: '#F8F4EC',
    texture: 'cotton',
    accent: '#C83E2B',
    ink: '#141413',
    gridColor: '#DDD6CA',
    cardBg: '#FFFFFF',
    cardOpacity: 0.92,
    month: 7,
    calBox: { x: 50, y: 625, width: 700, height: 445 },
    layers: (userPhoto) => [
      textLayer({
        id: 'tr-meta',
        name: 'Coordinates Tag',
        text: '35.0116° N, 135.7681° E · KYOTO DISPATCH',
        x: 56,
        y: 44,
        width: 688,
        fontFamily: '"JetBrains Mono", monospace',
        fontSize: 11,
        fontWeight: '600',
        fill: '#9E6B2B',
        letterSpacing: 140,
      }),
      photoLayer({
        id: 'tr-photo',
        name: 'Travel Photograph',
        src: userPhoto || art(1, 1200, 900),
        x: 56,
        y: 74,
        width: 688,
        height: 458,
        shape: 'rect',
        cornerRadius: 0,
        borderWidth: 12,
        borderColor: '#141413',
        filter: 'warm-film',
      }),
      textLayer({
        id: 'tr-cap',
        name: 'Destination Caption',
        text: '“Afternoon light across sunlit terracotta arches”',
        x: 56,
        y: 556,
        width: 688,
        fontSize: 24,
        fontStyle: 'italic',
        fill: '#57534E',
        textAlign: 'center',
      }),
    ],
  }),

  // 8. Travel Photo + Desk
  makeTemplate({
    id: 'postcard-duo-explorer',
    name: 'Postcard Duo Explorer',
    tagline: 'Landscape US Letter desk calendar featuring two travel snapshots beside your monthly grid.',
    categories: ['Travel Photo', 'Desk'],
    styleGroup: 'Photo',
    formatKind: 'Desk',
    featuredRank: 13,
    photoCompatible: true,
    photoSlotCount: 2,
    paper: 'letter',
    supportedPapers: ['letter', 'a4'],
    orientation: 'landscape',
    layout: 'monthly',
    bg: '#FAF8F4',
    texture: 'linen',
    accent: '#1E466E',
    ink: '#141413',
    gridColor: '#DDD6CA',
    cardBg: '#FFFFFF',
    cardOpacity: 0.94,
    month: 6,
    calBox: { x: 396, y: 52, width: 598, height: 696 },
    layers: (userPhoto) => [
      photoLayer({
        id: 'pd-1',
        name: 'Postcard One',
        src: userPhoto || art(6, 900, 680),
        x: 44,
        y: 56,
        width: 318,
        height: 290,
        angle: -1,
        borderWidth: 8,
      }),
      photoLayer({
        id: 'pd-2',
        name: 'Postcard Two',
        src: userPhoto || art(10, 900, 680),
        x: 44,
        y: 374,
        width: 318,
        height: 290,
        angle: 1,
        borderWidth: 8,
      }),
      textLayer({
        id: 'pd-cap',
        name: 'Journey Label',
        text: 'SUMMER ROAD TRIP · VOLUME 06',
        x: 44,
        y: 696,
        width: 318,
        fontFamily: '"JetBrains Mono", monospace',
        fontSize: 11,
        fontWeight: '600',
        fill: '#1E466E',
        textAlign: 'center',
        letterSpacing: 110,
      }),
    ],
  }),

  // 9. Nature & Landscape + Wall (A3 Annual Poster)
  makeTemplate({
    id: 'alpine-horizon-annual',
    name: 'Alpine Horizon Annual',
    tagline: 'Panoramic landscape art crowning a complete 12-month A3 annual wall calendar.',
    categories: ['Nature & Landscape', 'Wall'],
    styleGroup: 'Editorial',
    formatKind: 'Poster',
    badge: 'Annual A3',
    featuredRank: 5,
    photoCompatible: true,
    photoSlotCount: 1,
    paper: 'a3',
    supportedPapers: ['a3', 'a4', 'letter'],
    orientation: 'portrait',
    layout: 'yearly',
    bg: '#FAF8F4',
    texture: 'cotton',
    accent: '#2F5241',
    ink: '#141413',
    gridColor: '#E2DCD1',
    cardBg: '#FFFFFF',
    cardOpacity: 0.78,
    showHeader: false,
    showGridLines: false,
    calBox: { x: 52, y: 470, width: 696, height: 605 },
    layers: (userPhoto) => [
      photoLayer({
        id: 'ah-photo',
        name: 'Panoramic Landscape',
        src: userPhoto || art(0, 1400, 800),
        x: 52,
        y: 50,
        width: 696,
        height: 320,
        shape: 'rect',
        cornerRadius: 0,
        borderWidth: 0,
      }),
      textLayer({
        id: 'ah-title',
        name: 'Annual Heading',
        text: 'Wilderness & Seasons · 2027',
        x: 52,
        y: 392,
        width: 696,
        fontSize: 44,
        textAlign: 'center',
      }),
      decorLayer({ id: 'ah-corners', variant: 'corner-brackets', name: 'Poster Corners', x: 24, y: 24, width: 752, height: 1083, fill: '#2F5241', stroke: '#2F5241', strokeWidth: 1.5, opacity: 0.45 }),
    ],
  }),

  // 10. Nature & Landscape + Wall
  makeTemplate({
    id: 'pacific-coast-monthly',
    name: 'Pacific Coast Monthly',
    tagline: 'Tranquil ocean horizon paired with Prussian ink numerals and shaded weekend columns.',
    categories: ['Nature & Landscape', 'Wall'],
    styleGroup: 'Photo',
    formatKind: 'Wall',
    featuredRank: 14,
    photoCompatible: true,
    photoSlotCount: 1,
    paper: 'a4',
    supportedPapers: ['a4', 'letter', 'a3'],
    orientation: 'portrait',
    layout: 'monthly',
    bg: '#F4F6F7',
    texture: 'cotton',
    accent: '#1E466E',
    ink: '#141A21',
    gridColor: '#D2DCE4',
    cardBg: '#FFFFFF',
    cardOpacity: 0.92,
    month: 4,
    calBox: { x: 50, y: 590, width: 700, height: 480 },
    layers: (userPhoto) => [
      photoLayer({
        id: 'pc-photo',
        name: 'Coastal View',
        src: userPhoto || art(3, 1200, 840),
        x: 50,
        y: 50,
        width: 700,
        height: 470,
        shape: 'rounded',
        cornerRadius: 10,
        borderWidth: 8,
      }),
      textLayer({
        id: 'pc-cap',
        name: 'Caption',
        text: 'Still tide along the headland at first light',
        x: 50,
        y: 538,
        width: 700,
        fontSize: 22,
        fontStyle: 'italic',
        fill: '#475569',
        textAlign: 'center',
      }),
    ],
  }),

  // 11. Business + Desk (Weekly)
  makeTemplate({
    id: 'executive-weekly-sprint',
    name: 'Executive Weekly Sprint',
    tagline: 'Structured 7-day lined weekly planner on subtle dot-grid stock with ISO week numbering.',
    categories: ['Business', 'Desk'],
    styleGroup: 'Structured',
    formatKind: 'Desk',
    badge: 'Weekly',
    featuredRank: 6,
    photoCompatible: false,
    photoSlotCount: 0,
    paper: 'letter',
    supportedPapers: ['letter', 'a4', 'legal'],
    orientation: 'landscape',
    layout: 'weekly',
    bg: '#FAF8F4',
    texture: 'dot-grid',
    accent: '#1E466E',
    ink: '#141413',
    gridColor: '#D6D0C4',
    cardBg: '#FFFFFF',
    cardOpacity: 0.9,
    weekStartsOn: 'monday',
    calBox: { x: 44, y: 120, width: 952, height: 636 },
    layers: () => [
      textLayer({
        id: 'ew-title',
        name: 'Planner Title',
        text: 'Weekly Executive Schedule',
        x: 46,
        y: 38,
        width: 560,
        fontSize: 44,
      }),
      textLayer({
        id: 'ew-badge',
        name: 'Department Tag',
        text: 'OPERATIONS & DELIVERABLES · Q1',
        x: 640,
        y: 62,
        width: 356,
        fontFamily: '"JetBrains Mono", monospace',
        fontSize: 11,
        fontWeight: '600',
        fill: '#1E466E',
        textAlign: 'right',
        letterSpacing: 110,
      }),
    ],
  }),

  // 12. Business + Wall (A3 Blueprint Annual)
  makeTemplate({
    id: 'boardroom-annual-blueprint',
    name: 'Boardroom Annual Blueprint',
    tagline: 'Architectural drafting-grid A3 landscape wall calendar for project timelines and teams.',
    categories: ['Business', 'Wall'],
    styleGroup: 'Structured',
    formatKind: 'Poster',
    featuredRank: 15,
    photoCompatible: false,
    photoSlotCount: 0,
    paper: 'a3',
    supportedPapers: ['a3', 'a4', 'letter'],
    orientation: 'landscape',
    layout: 'yearly',
    bg: '#F4F7FA',
    texture: 'blueprint',
    accent: '#1E466E',
    ink: '#0F1C2A',
    gridColor: '#C9D6E3',
    cardBg: '#FFFFFF',
    cardOpacity: 0.86,
    weekStartsOn: 'monday',
    calBox: { x: 42, y: 100, width: 956, height: 594 },
    layers: () => [
      textLayer({
        id: 'bb-title',
        name: 'Roadmap Heading',
        text: 'FY 2027 Studio Roadmap & Milestones',
        x: 44,
        y: 34,
        width: 680,
        fontSize: 36,
        fill: '#0F1C2A',
      }),
      textLayer({
        id: 'bb-spec',
        name: 'Spec Label',
        text: 'ISO A3 · MONDAY START',
        x: 740,
        y: 50,
        width: 256,
        fontFamily: '"JetBrains Mono", monospace',
        fontSize: 11,
        fontWeight: '600',
        fill: '#1E466E',
        textAlign: 'right',
        letterSpacing: 120,
      }),
    ],
  }),

  // 13. Academic + Wall
  makeTemplate({
    id: 'campus-academic-year',
    name: 'Campus Academic Planner',
    tagline: 'August-start Monday-first monthly calendar with dedicated study priorities & exam sidebar.',
    categories: ['Academic', 'Wall'],
    styleGroup: 'Structured',
    formatKind: 'Wall',
    badge: 'School Ready',
    featuredRank: 7,
    photoCompatible: false,
    photoSlotCount: 0,
    paper: 'letter',
    supportedPapers: ['letter', 'a4', 'legal'],
    orientation: 'landscape',
    layout: 'custom-notes',
    bg: '#FAF8F4',
    texture: 'cotton',
    accent: '#2F5241',
    ink: '#141413',
    gridColor: '#DDD6CA',
    cardBg: '#FFFFFF',
    cardOpacity: 0.96,
    weekStartsOn: 'monday',
    month: 8,
    showWeekNumbers: true,
    importantDates: [
      { id: 'ac-1', month: 8, day: 24, label: 'Fall Term Begins', category: 'event', color: '#2F5241' },
    ],
    calBox: { x: 44, y: 108, width: 952, height: 648 },
    layers: () => [
      textLayer({
        id: 'ac-head',
        name: 'Academic Heading',
        text: 'Academic Year 2027–2028',
        x: 46,
        y: 34,
        width: 600,
        fontSize: 42,
      }),
      textLayer({
        id: 'ac-sub',
        name: 'Term Badge',
        text: 'ASSIGNMENTS · EXAMS · DEADLINES',
        x: 660,
        y: 54,
        width: 334,
        fontFamily: '"JetBrains Mono", monospace',
        fontSize: 11,
        fontWeight: '600',
        fill: '#2F5241',
        textAlign: 'right',
        letterSpacing: 110,
      }),
    ],
  }),

  // 14. Academic + Desk (Weekly Study)
  makeTemplate({
    id: 'semester-study-desk',
    name: 'Semester Study Timetable',
    tagline: 'Clean A4 landscape weekly study organizer with lined class & reading blocks.',
    categories: ['Academic', 'Desk'],
    styleGroup: 'Structured',
    formatKind: 'Desk',
    featuredRank: 16,
    photoCompatible: false,
    photoSlotCount: 0,
    paper: 'a4',
    supportedPapers: ['a4', 'letter'],
    orientation: 'landscape',
    layout: 'weekly',
    bg: '#FFFFFF',
    texture: 'dot-grid',
    accent: '#C83E2B',
    ink: '#141413',
    gridColor: '#E2DCD1',
    cardBg: '#FFFFFF',
    cardOpacity: 0.92,
    weekStartsOn: 'monday',
    month: 9,
    calBox: { x: 44, y: 112, width: 952, height: 582 },
    layers: () => [
      textLayer({
        id: 'ss-title',
        name: 'Timetable Title',
        text: 'Weekly Study & Lecture Schedule',
        x: 46,
        y: 38,
        width: 640,
        fontSize: 38,
      }),
      decorLayer({ id: 'ss-line', variant: 'line', x: 46, y: 92, width: 948, height: 12, stroke: '#C83E2B', fill: '#C83E2B', strokeWidth: 2 }),
    ],
  }),

  // 15. Kids' + Wall
  makeTemplate({
    id: 'sunny-playroom-explorer',
    name: 'Sunny Playroom Explorer',
    tagline: 'Warm, cheerful storybook illustration with sunburst accent and bold readable dates for kids.',
    categories: ['Kids', 'Wall'],
    styleGroup: 'Expressive',
    formatKind: 'Wall',
    badge: 'Kid Friendly',
    featuredRank: 10,
    photoCompatible: true,
    photoSlotCount: 1,
    paper: 'letter',
    supportedPapers: ['letter', 'a4'],
    orientation: 'portrait',
    layout: 'monthly',
    bg: '#FFFBF0',
    texture: 'cotton',
    accent: '#D9533F',
    ink: '#1F2933',
    gridColor: '#E9DFC8',
    cardBg: '#FFFFFF',
    cardOpacity: 0.96,
    calBox: { x: 48, y: 515, width: 704, height: 470 },
    layers: (userPhoto) => [
      photoLayer({
        id: 'kd-art',
        name: 'Storybook Banner',
        src: userPhoto || makeKidsSunburstArt(),
        x: 48,
        y: 106,
        width: 704,
        height: 365,
        shape: 'rounded',
        cornerRadius: 22,
        borderWidth: 8,
        borderColor: '#FFFFFF',
      }),
      textLayer({
        id: 'kd-title',
        name: 'Playroom Title',
        text: 'My Big Adventure Calendar!',
        x: 48,
        y: 38,
        width: 704,
        fontFamily: '"Plus Jakarta Sans", sans-serif',
        fontSize: 34,
        fontWeight: '700',
        fill: '#2F5241',
        textAlign: 'center',
      }),
    ],
  }),

  // 16. Kids' + Family Photo
  makeTemplate({
    id: 'little-star-milestones',
    name: 'Little Star Keepsake',
    tagline: 'Circular portrait frame with playful sunburst emblems and roomy squares for stickers.',
    categories: ['Kids', 'Family Photo'],
    styleGroup: 'Photo',
    formatKind: 'Wall',
    featuredRank: 17,
    photoCompatible: true,
    photoSlotCount: 1,
    paper: 'a4',
    supportedPapers: ['a4', 'letter'],
    orientation: 'portrait',
    layout: 'monthly',
    bg: '#FAF6EE',
    texture: 'cotton',
    accent: '#E07A2F',
    ink: '#1F2421',
    gridColor: '#E5DCCD',
    cardBg: '#FFFFFF',
    cardOpacity: 0.95,
    importantDates: [
      { id: 'ls-1', month: 1, day: 18, label: 'Soccer Game', category: 'event', color: '#2F5241' },
    ],
    calBox: { x: 48, y: 540, width: 704, height: 530 },
    layers: (userPhoto) => [
      photoLayer({
        id: 'ls-circle',
        name: 'Circular Portrait',
        src: userPhoto || makeKidsSunburstArt(),
        x: 220,
        y: 78,
        width: 360,
        height: 360,
        shape: 'circle',
        borderWidth: 10,
        borderColor: '#FFFFFF',
      }),
      decorLayer({ id: 'ls-sun1', variant: 'sunburst', name: 'Left Sun', x: 76, y: 196, width: 88, height: 88, fill: '#E07A2F', stroke: '#E07A2F', strokeWidth: 2 }),
      decorLayer({ id: 'ls-sun2', variant: 'sunburst', name: 'Right Sun', x: 636, y: 196, width: 88, height: 88, fill: '#E07A2F', stroke: '#E07A2F', strokeWidth: 2 }),
      textLayer({
        id: 'ls-cap',
        name: 'Child Name',
        text: 'Leo’s Monthly Chart · 2027',
        x: 60,
        y: 462,
        width: 680,
        fontFamily: '"Plus Jakarta Sans", sans-serif',
        fontSize: 28,
        fontWeight: '700',
        fill: '#1F2421',
        textAlign: 'center',
      }),
    ],
  }),

  // 17. Floral + Wall
  makeTemplate({
    id: 'botanical-herbarium-wall',
    name: 'Botanical Herbarium',
    tagline: 'Arched botanical print on soft watercolor-wash stock with forest olive serif typography.',
    categories: ['Floral', 'Wall'],
    styleGroup: 'Editorial',
    formatKind: 'Wall',
    badge: 'Botanical',
    featuredRank: 8,
    photoCompatible: true,
    photoSlotCount: 1,
    paper: 'a4',
    supportedPapers: ['a4', 'a3', 'letter'],
    orientation: 'portrait',
    layout: 'monthly',
    bg: '#FAF8F3',
    texture: 'botanical-wash',
    accent: '#2F5241',
    ink: '#1B241E',
    gridColor: '#DCE2DC',
    cardBg: '#FFFFFF',
    cardOpacity: 0.88,
    month: 5,
    calBox: { x: 52, y: 615, width: 696, height: 455 },
    layers: (userPhoto) => [
      photoLayer({
        id: 'fl-arch',
        name: 'Floral Arch Print',
        src: userPhoto || makeFloralArt(),
        x: 150,
        y: 52,
        width: 500,
        height: 495,
        shape: 'arch',
        borderWidth: 8,
        borderColor: '#FFFFFF',
      }),
      decorLayer({ id: 'fl-leaf1', variant: 'botanical-leaf', name: 'Left Sprig', x: 46, y: 290, width: 84, height: 150, fill: '#4D735E', stroke: '#2F5241', strokeWidth: 2, angle: -12, opacity: 0.75 }),
      decorLayer({ id: 'fl-leaf2', variant: 'botanical-leaf', name: 'Right Sprig', x: 670, y: 290, width: 84, height: 150, fill: '#4D735E', stroke: '#2F5241', strokeWidth: 2, angle: 12, opacity: 0.75 }),
      textLayer({
        id: 'fl-cap',
        name: 'Botanical Caption',
        text: 'Flora & Meadow · Botanical Series',
        x: 56,
        y: 564,
        width: 688,
        fontSize: 22,
        fontStyle: 'italic',
        fill: '#2F5241',
        textAlign: 'center',
      }),
    ],
  }),

  // 18. Floral + Desk
  makeTemplate({
    id: 'pressed-wildflower-desk',
    name: 'Pressed Wildflower Desk',
    tagline: 'Warm linen landscape desk calendar framed by delicate botanical motifs and terracotta ink.',
    categories: ['Floral', 'Desk'],
    styleGroup: 'Expressive',
    formatKind: 'Desk',
    featuredRank: 18,
    photoCompatible: false,
    photoSlotCount: 0,
    paper: 'letter',
    supportedPapers: ['letter', 'a4'],
    orientation: 'landscape',
    layout: 'monthly',
    bg: '#F7F2EA',
    texture: 'linen',
    accent: '#B8543B',
    ink: '#241E1B',
    gridColor: '#E1D7C8',
    cardBg: '#FFFFFF',
    cardOpacity: 0.9,
    month: 5,
    calBox: { x: 148, y: 66, width: 744, height: 670 },
    layers: () => [
      decorLayer({ id: 'pw-l1', variant: 'botanical-leaf', name: 'Left Botanical', x: 34, y: 240, width: 92, height: 220, fill: '#B8543B', stroke: '#2F5241', strokeWidth: 2, angle: -8, opacity: 0.7 }),
      decorLayer({ id: 'pw-l2', variant: 'botanical-leaf', name: 'Right Botanical', x: 914, y: 240, width: 92, height: 220, fill: '#B8543B', stroke: '#2F5241', strokeWidth: 2, angle: 8, opacity: 0.7 }),
    ],
  }),

  // 19. Dark Premium + Wall
  makeTemplate({
    id: 'obsidian-brass-nocturne',
    name: 'Obsidian & Brass Nocturne',
    tagline: 'Museum-dark charcoal stock accented with warm brushed brass typography and moody photo.',
    categories: ['Dark Premium', 'Wall', 'Modern'],
    styleGroup: 'Dark Luxury',
    formatKind: 'Wall',
    badge: 'Dark Luxury',
    featuredRank: 4,
    photoCompatible: true,
    photoSlotCount: 1,
    paper: 'a4',
    supportedPapers: ['a4', 'a3', 'letter'],
    orientation: 'portrait',
    layout: 'monthly',
    bg: '#141413',
    texture: 'none',
    accent: '#C9A875',
    ink: '#F5F2EC',
    gridColor: '#2E2B26',
    cardBg: '#1C1B19',
    cardOpacity: 0.95,
    month: 12,
    calBox: { x: 50, y: 600, width: 700, height: 470 },
    layers: (userPhoto) => [
      photoLayer({
        id: 'ob-photo',
        name: 'Nocturne Photo',
        src: userPhoto || makeDarkObsidianArt(),
        x: 50,
        y: 52,
        width: 700,
        height: 468,
        shape: 'rect',
        cornerRadius: 0,
        borderWidth: 2,
        borderColor: '#C9A875',
        filter: 'editorial-bw',
      }),
      textLayer({
        id: 'ob-cap',
        name: 'Edition Subtitle',
        text: 'NOCTURNE COLLECTOR EDITION · 2027',
        x: 50,
        y: 546,
        width: 700,
        fontFamily: '"JetBrains Mono", monospace',
        fontSize: 12,
        fontWeight: '600',
        fill: '#C9A875',
        textAlign: 'center',
        letterSpacing: 180,
      }),
    ],
  }),

  // 20. Dark Premium + Annual A3
  makeTemplate({
    id: 'midnight-atelier-annual',
    name: 'Midnight Atelier Annual',
    tagline: 'Dramatic dark A3 annual wall poster with crisp linen numerals and brass corner brackets.',
    categories: ['Dark Premium', 'Wall', 'Minimalist'],
    styleGroup: 'Dark Luxury',
    formatKind: 'Poster',
    featuredRank: 19,
    photoCompatible: false,
    photoSlotCount: 0,
    paper: 'a3',
    supportedPapers: ['a3', 'a4', 'letter'],
    orientation: 'portrait',
    layout: 'yearly',
    bg: '#121211',
    texture: 'none',
    accent: '#C9A875',
    ink: '#F5F2EC',
    gridColor: '#2B2925',
    cardBg: '#1A1917',
    cardOpacity: 0.72,
    showHeader: false,
    showGridLines: false,
    calBox: { x: 54, y: 205, width: 692, height: 865 },
    layers: () => [
      textLayer({
        id: 'ma-title',
        name: 'Annual Title',
        text: 'Two Thousand Twenty-Seven',
        x: 56,
        y: 72,
        width: 688,
        fontSize: 54,
        fill: '#FAF8F4',
        textAlign: 'center',
      }),
      textLayer({
        id: 'ma-sub',
        name: 'Sub Label',
        text: 'MIDNIGHT ATELIER · ARCHIVAL EDITION',
        x: 80,
        y: 146,
        width: 640,
        fontFamily: '"JetBrains Mono", monospace',
        fontSize: 12,
        fontWeight: '600',
        fill: '#C9A875',
        textAlign: 'center',
        letterSpacing: 180,
      }),
      decorLayer({ id: 'ma-br', variant: 'corner-brackets', name: 'Brass Corners', x: 28, y: 28, width: 744, height: 1075, fill: '#C9A875', stroke: '#C9A875', strokeWidth: 1.5, opacity: 0.75 }),
    ],
  }),

  // 21. Birthday + Family Photo (Legal)
  makeTemplate({
    id: 'perpetual-birthday-keepsake',
    name: 'Birthday & Celebrations',
    tagline: 'Highlight family birthdays and anniversaries cleanly alongside a framed keepsake photo.',
    categories: ['Birthday', 'Family Photo', 'Wall'],
    styleGroup: 'Photo',
    formatKind: 'Wall',
    badge: 'Milestones',
    featuredRank: 11,
    photoCompatible: true,
    photoSlotCount: 1,
    paper: 'legal',
    supportedPapers: ['legal', 'letter', 'a4'],
    orientation: 'portrait',
    layout: 'monthly',
    bg: '#FBF7F2',
    texture: 'cotton',
    accent: '#C83E2B',
    ink: '#141413',
    gridColor: '#E5DDD0',
    cardBg: '#FFFFFF',
    cardOpacity: 0.96,
    importantDates: [
      { id: 'bd-1', month: 1, day: 8, label: 'Mom Birthday', category: 'birthday', color: '#C83E2B' },
      { id: 'bd-2', month: 1, day: 16, label: 'Wedding Anniv.', category: 'anniversary', color: '#9E6B2B' },
      { id: 'bd-3', month: 1, day: 27, label: 'Lucas Turns 7', category: 'birthday', color: '#2F5241' },
    ],
    calBox: { x: 48, y: 580, width: 704, height: 680 },
    layers: (userPhoto) => [
      textLayer({
        id: 'bd-hdr',
        name: 'Celebration Title',
        text: 'Birthdays & Cherished Dates',
        x: 56,
        y: 44,
        width: 688,
        fontSize: 44,
        textAlign: 'center',
      }),
      photoLayer({
        id: 'bd-photo',
        name: 'Celebration Photo',
        src: userPhoto || art(7, 1200, 820),
        x: 56,
        y: 118,
        width: 688,
        height: 416,
        shape: 'rounded',
        cornerRadius: 14,
        borderWidth: 8,
      }),
      decorLayer({ id: 'bd-seal', variant: 'sunburst', name: 'Celebration Seal', x: 678, y: 38, width: 64, height: 64, fill: '#C83E2B', stroke: '#C83E2B', strokeWidth: 2 }),
    ],
  }),

  // 22. Holiday + Wall
  makeTemplate({
    id: 'festive-global-holidays',
    name: 'Global Holidays & Notes',
    tagline: 'Country-aware public holidays highlighted in vermilion alongside a dedicated planning column.',
    categories: ['Holiday', 'Wall', 'Desk'],
    styleGroup: 'Editorial',
    formatKind: 'Wall',
    badge: '8 Countries',
    featuredRank: 12,
    photoCompatible: false,
    photoSlotCount: 0,
    paper: 'letter',
    supportedPapers: ['letter', 'a4', 'a3', 'legal'],
    orientation: 'landscape',
    layout: 'custom-notes',
    bg: '#FAF8F4',
    texture: 'cotton',
    accent: '#C83E2B',
    ink: '#141413',
    gridColor: '#DFD9CE',
    cardBg: '#FFFFFF',
    cardOpacity: 0.96,
    month: 12,
    calBox: { x: 44, y: 112, width: 952, height: 644 },
    layers: () => [
      textLayer({
        id: 'hl-title',
        name: 'Holiday Title',
        text: 'Holidays & Seasonal Calendar',
        x: 46,
        y: 34,
        width: 640,
        fontSize: 44,
      }),
      textLayer({
        id: 'hl-tag',
        name: 'Country Note',
        text: 'PUBLIC HOLIDAYS INCLUDED · SWITCH COUNTRY ANYTIME',
        x: 640,
        y: 56,
        width: 356,
        fontFamily: '"JetBrains Mono", monospace',
        fontSize: 10.5,
        fontWeight: '600',
        fill: '#C83E2B',
        textAlign: 'right',
        letterSpacing: 90,
      }),
    ],
  }),
];

export function getTemplateDimensionsLabel(paper: StudioPaperSizeId, orientation: Orientation): string {
  const spec = PAPER_SPECS[paper];
  if (orientation === 'landscape') {
    return `${spec.shortName} Landscape · ${Math.round(spec.heightMm)}×${Math.round(spec.widthMm)} mm (${spec.heightIn}×${spec.widthIn}")`;
  }
  return `${spec.shortName} Portrait · ${Math.round(spec.widthMm)}×${Math.round(spec.heightMm)} mm (${spec.widthIn}×${spec.heightIn}")`;
}
