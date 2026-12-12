import {
  PDFDocument,
  StandardFonts,
  rgb,
  type PDFFont,
  type PDFImage,
  type PDFPage,
  type RGB,
} from 'pdf-lib';
import {
  addMonths,
  buildMonthMatrix,
  getLocaleMeta,
  getMonthName,
  getMonthSequence,
} from '../calendar/dateEngine';
import { getHolidayMapForYear } from '../calendar/holidays';
import {
  ACCENT_PALETTES,
  getOrientedDimensionsPt,
} from '../calendar/paperSpecs';
import { PHOTO_FILTERS, renderArtworkToDataUrl } from '../calendar/templates';
import type {
  CalendarConfig,
  HolidayItem,
  PhotoCalendarProject,
} from '../calendar/types';
import type { NotesMap } from '../storage/calendarStorage';

const INK = rgb(20 / 255, 20 / 255, 19 / 255);
const MUTED = rgb(108 / 255, 102 / 255, 95 / 255);
const WEEKEND_BG = rgb(246 / 255, 243 / 255, 237 / 255);
const GRID_GRAY = rgb(202 / 255, 196 / 255, 186 / 255);
const GRID_SUBTLE = rgb(228 / 255, 223 / 255, 214 / 255);
const GRID_BLACK = rgb(36 / 255, 36 / 255, 34 / 255);
const PAPER_WARM = rgb(251 / 255, 249 / 255, 245 / 255);
const DARK_FOOTER = rgb(18 / 255, 18 / 255, 17 / 255);
const WHITE = rgb(1, 1, 1);

function getGridStroke(color: CalendarConfig['gridColor']) {
  if (color === 'black') return GRID_BLACK;
  if (color === 'subtle') return GRID_SUBTLE;
  return GRID_GRAY;
}

/** Sanitize text for WinAnsi standard PDF fonts */
function safePdfText(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[^\x20-\xFF]/g, '');
}

function hasNonWinAnsiChars(text: string): boolean {
  const normalized = text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...');
  return /[^\x20-\xFF]/.test(normalized);
}

function rgbToCss(color: RGB): string {
  const r = Math.round(color.red * 255);
  const g = Math.round(color.green * 255);
  const b = Math.round(color.blue * 255);
  return `rgb(${r}, ${g}, ${b})`;
}

/**
 * Draws text as pure vector StandardFonts for WinAnsi scripts (Latin languages),
 * or embeds a crisp 4x high-DPI transparent canvas PNG for non-Latin scripts
 * (Hindi, Japanese, Chinese, Korean, Arabic, Russian, Polish, Turkish) in browsers.
 */
async function drawSmartText(params: {
  doc: PDFDocument;
  page: PDFPage;
  text: string;
  x: number;
  y: number;
  size: number;
  font: PDFFont;
  color: RGB;
  fontStyle?: 'serif' | 'bold' | 'regular';
  centerWidth?: number;
  cache: Map<string, { img: PDFImage; widthPt: number; heightPt: number }>;
}): Promise<void> {
  const {
    doc,
    page,
    text,
    x,
    y,
    size,
    font,
    color,
    fontStyle = 'regular',
    centerWidth,
    cache,
  } = params;

  if (!text) return;

  if (!hasNonWinAnsiChars(text)) {
    const clean = safePdfText(text);
    const drawX =
      centerWidth !== undefined
        ? x + Math.max(0, (centerWidth - font.widthOfTextAtSize(clean, size)) / 2)
        : x;
    page.drawText(clean, { x: drawX, y, size, font, color });
    return;
  }

  // Headless Node environment fallback (e.g. unit tests without DOM canvas)
  if (typeof document === 'undefined') {
    const clean = safePdfText(text) || '---';
    page.drawText(clean, { x, y, size, font, color });
    return;
  }

  const cssColor = rgbToCss(color);
  const key = `${text}|${size.toFixed(1)}|${fontStyle}|${cssColor}`;
  let entry = cache.get(key);

  if (!entry) {
    const scale = 4;
    const cssFont =
      fontStyle === 'serif'
        ? `700 ${size}px Georgia, "Noto Serif", serif`
        : fontStyle === 'bold'
          ? `700 ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`
          : `400 ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;

    const measureCanvas = document.createElement('canvas');
    const mCtx = measureCanvas.getContext('2d')!;
    mCtx.font = cssFont;
    const metrics = mCtx.measureText(text);
    const widthPt = Math.max(4, Math.ceil(metrics.width) + 2);
    const heightPt = Math.max(8, Math.ceil(size * 1.38));

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(widthPt * scale);
    canvas.height = Math.round(heightPt * scale);
    const ctx = canvas.getContext('2d')!;
    ctx.scale(scale, scale);
    ctx.font = cssFont;
    ctx.fillStyle = cssColor;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(text, 1, size * 1.05);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Unicode text PNG failed'))),
        'image/png'
      );
    });
    const pngBytes = new Uint8Array(await blob.arrayBuffer());
    const img = await doc.embedPng(pngBytes);
    entry = { img, widthPt, heightPt };
    cache.set(key, entry);
  }

  const drawX =
    centerWidth !== undefined
      ? x + Math.max(0, (centerWidth - entry.widthPt) / 2)
      : x;
  page.drawImage(entry.img, {
    x: drawX,
    y: y - entry.heightPt * 0.24,
    width: entry.widthPt,
    height: entry.heightPt,
  });
}

async function drawMonthBox(params: {
  doc: PDFDocument;
  unicodeCache: Map<string, { img: PDFImage; widthPt: number; heightPt: number }>;
  page: PDFPage;
  x: number;
  y: number; // bottom-left of box
  width: number;
  height: number;
  year: number;
  month: number;
  config: CalendarConfig;
  fontRegular: PDFFont;
  fontBold: PDFFont;
  fontSerif: PDFFont;
  holidaysByDate: Record<string, HolidayItem[]>;
  notes?: NotesMap;
  compact?: boolean;
}) {
  const {
    doc,
    unicodeCache,
    page,
    x,
    y,
    width,
    height,
    year,
    month,
    config,
    fontRegular,
    fontBold,
    fontSerif,
    holidaysByDate,
    notes,
    compact = false,
  } = params;

  const matrix = buildMonthMatrix(year, month, config.weekStartsOn, config.locale);
  const localeMeta = getLocaleMeta(config.locale);
  const accent = ACCENT_PALETTES[config.accent];
  const accentColor = rgb(accent.rgb[0], accent.rgb[1], accent.rgb[2]);
  const gridStroke = getGridStroke(config.gridColor);

  const headerH = compact ? Math.max(16, height * 0.14) : Math.max(28, height * 0.095);
  const dowH = compact ? Math.max(11, height * 0.095) : Math.max(18, height * 0.048);
  const gridTop = y + height - headerH - dowH;
  const gridHeight = Math.max(20, height - headerH - dowH);
  const rows = matrix.weeks.length;
  const rowH = gridHeight / rows;
  const wkColW = config.showWeekNumbers && !compact ? Math.min(28, width * 0.045) : 0;
  const colW = (width - wkColW) / 7;

  // Month Title
  const titleSize = compact
    ? Math.min(13, Math.max(8, headerH * 0.62))
    : Math.min(28, Math.max(15, headerH * 0.62));
  const titleText = compact ? matrix.monthName : `${matrix.monthName} ${matrix.year}`;
  await drawSmartText({
    doc,
    page,
    text: titleText,
    x,
    y: y + height - headerH + (headerH - titleSize) * 0.35,
    size: titleSize,
    font: fontSerif,
    color: INK,
    fontStyle: 'serif',
    cache: unicodeCache,
  });

  // Subtle accent rule under header
  page.drawLine({
    start: { x, y: y + height - headerH + 2 },
    end: { x: x + width, y: y + height - headerH + 2 },
    thickness: compact ? 0.6 : 1.1,
    color: accentColor,
  });

  // Weekday headers
  const dowSize = compact
    ? Math.min(7.5, Math.max(5.5, dowH * 0.56))
    : Math.min(10, Math.max(7.5, dowH * 0.48));
  const labels = compact
    ? matrix.shortWeekdayLabels.map((l) => (l.length <= 2 ? l : l.slice(0, 2)))
    : matrix.shortWeekdayLabels;

  if (wkColW > 0) {
    await drawSmartText({
      doc,
      page,
      text: localeMeta.wkShort,
      x: x + 3,
      y: gridTop + (dowH - dowSize) * 0.35,
      size: dowSize * 0.85,
      font: fontBold,
      color: MUTED,
      fontStyle: 'bold',
      cache: unicodeCache,
    });
  }

  for (let idx = 0; idx < labels.length; idx++) {
    const label = labels[idx];
    const cx = x + wkColW + idx * colW;
    await drawSmartText({
      doc,
      page,
      text: label.toUpperCase(),
      x: compact ? cx : cx + 5,
      y: gridTop + (dowH - dowSize) * 0.35,
      size: dowSize,
      font: fontBold,
      color: MUTED,
      fontStyle: 'bold',
      centerWidth: compact ? colW : undefined,
      cache: unicodeCache,
    });
  }

  // Cells
  const numSize = compact
    ? Math.min(9, Math.max(6, rowH * (config.daySize === 'big' ? 0.54 : 0.42)))
    : Math.min(20, Math.max(9.5, rowH * (config.daySize === 'big' ? 0.32 : 0.17)));

  for (let rIdx = 0; rIdx < matrix.weeks.length; rIdx++) {
    const week = matrix.weeks[rIdx];
    const cellBottom = gridTop - (rIdx + 1) * rowH;

    if (wkColW > 0) {
      page.drawText(String(week.isoWeek), {
        x: x + 4,
        y: cellBottom + rowH - numSize - 4,
        size: Math.min(8.5, numSize * 0.72),
        font: fontRegular,
        color: MUTED,
      });
    }

    for (let cIdx = 0; cIdx < week.days.length; cIdx++) {
      const cell = week.days[cIdx];
      const cellX = x + wkColW + cIdx * colW;

      if (config.shadeWeekends && cell.isWeekend) {
        page.drawRectangle({
          x: cellX,
          y: cellBottom,
          width: colW,
          height: rowH,
          color: WEEKEND_BG,
        });
      }

      if (config.showGridLines) {
        page.drawRectangle({
          x: cellX,
          y: cellBottom,
          width: colW,
          height: rowH,
          borderColor: gridStroke,
          borderWidth: compact ? 0.35 : 0.65,
        });
      }

      if (!cell.inCurrentMonth) continue;

      const dayHolidays = holidaysByDate[cell.dateKey] ?? [];
      const isHoliday = dayHolidays.length > 0;
      const dayLabel = String(cell.day);

      if (compact) {
        const tw = fontRegular.widthOfTextAtSize(dayLabel, numSize);
        page.drawText(dayLabel, {
          x: cellX + (colW - tw) / 2,
          y: cellBottom + (rowH - numSize) / 2 + 1,
          size: numSize,
          font: isHoliday ? fontBold : fontRegular,
          color: isHoliday ? accentColor : INK,
        });
      } else {
        const padX = Math.max(4, colW * 0.06);
        const padY = Math.max(4, rowH * 0.08);
        page.drawText(dayLabel, {
          x: cellX + padX,
          y: cellBottom + rowH - padY - numSize,
          size: numSize,
          font: fontBold,
          color: isHoliday ? accentColor : INK,
        });

        // Holiday & Note lines inside full-size cells
        let lineY = cellBottom + rowH - padY - numSize - 10;
        const bodyFontSize = Math.min(8.2, Math.max(6.2, rowH * 0.1));
        const maxChars = Math.max(8, Math.floor((colW - padX * 2) / (bodyFontSize * 0.54)));

        if (isHoliday && lineY > cellBottom + 4) {
          await drawSmartText({
            doc,
            page,
            text: dayHolidays[0].name.slice(0, maxChars),
            x: cellX + padX,
            y: lineY,
            size: bodyFontSize,
            font: fontBold,
            color: accentColor,
            fontStyle: 'bold',
            cache: unicodeCache,
          });
          lineY -= bodyFontSize + 3;
        }

        const noteText = notes?.[cell.dateKey];
        if (noteText && lineY > cellBottom + 4) {
          const noteLines = noteText.split('\n').slice(0, 3);
          for (const nl of noteLines) {
            if (lineY < cellBottom + 4) break;
            await drawSmartText({
              doc,
              page,
              text: nl.slice(0, maxChars),
              x: cellX + padX,
              y: lineY,
              size: bodyFontSize,
              font: fontRegular,
              color: INK,
              fontStyle: 'regular',
              cache: unicodeCache,
            });
            lineY -= bodyFontSize + 2.5;
          }
        }
      }
    }
  }

  // Outer crisp frame when grid lines enabled
  if (config.showGridLines) {
    page.drawRectangle({
      x: x + wkColW,
      y,
      width: width - wkColW,
      height: gridHeight,
      borderColor: compact ? gridStroke : INK,
      borderWidth: compact ? 0.5 : 0.9,
    });
  }
}

async function drawNotesSidebar(params: {
  doc: PDFDocument;
  unicodeCache: Map<string, { img: PDFImage; widthPt: number; heightPt: number }>;
  page: PDFPage;
  x: number;
  y: number;
  width: number;
  height: number;
  fontBold: PDFFont;
  accentColor: RGB;
  heading?: string;
}) {
  const {
    doc,
    unicodeCache,
    page,
    x,
    y,
    width,
    height,
    fontBold,
    accentColor,
    heading = 'NOTES & PRIORITIES',
  } = params;
  page.drawRectangle({
    x,
    y,
    width,
    height,
    color: PAPER_WARM,
    borderColor: GRID_GRAY,
    borderWidth: 0.65,
  });

  await drawSmartText({
    doc,
    page,
    text: heading,
    x: x + 12,
    y: y + height - 22,
    size: 9,
    font: fontBold,
    color: accentColor,
    fontStyle: 'bold',
    cache: unicodeCache,
  });

  const lineSpacing = 22;
  let ly = y + height - 42;
  while (ly > y + 14) {
    page.drawLine({
      start: { x: x + 12, y: ly },
      end: { x: x + width - 12, y: ly },
      thickness: 0.5,
      color: GRID_GRAY,
    });
    ly -= lineSpacing;
  }
}

async function drawPageFooter(
  doc: PDFDocument,
  unicodeCache: Map<string, { img: PDFImage; widthPt: number; heightPt: number }>,
  page: PDFPage,
  width: number,
  margin: number,
  fontRegular: PDFFont,
  label: string
) {
  await drawSmartText({
    doc,
    page,
    text: label,
    x: margin,
    y: Math.max(12, margin * 0.36),
    size: 7.5,
    font: fontRegular,
    color: MUTED,
    fontStyle: 'regular',
    cache: unicodeCache,
  });
  const brand = 'DAYPRESS.APP';
  const bw = fontRegular.widthOfTextAtSize(brand, 7.5);
  page.drawText(brand, {
    x: width - margin - bw,
    y: Math.max(12, margin * 0.36),
    size: 7.5,
    font: fontRegular,
    color: MUTED,
  });
}

export async function generatePrintableCalendarPdf(
  config: CalendarConfig,
  notes?: NotesMap,
  singleMonthOnly?: { year: number; month: number }
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const unicodeCache = new Map<string, { img: PDFImage; widthPt: number; heightPt: number }>();
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontSerif = await doc.embedFont(StandardFonts.TimesRomanBold);
  const localeMeta = getLocaleMeta(config.locale);

  const { width, height } = getOrientedDimensionsPt(config.paperSize, config.orientation);
  const margin = Math.max(28, Math.min(width, height) * 0.055);
  const contentW = width - margin * 2;
  const contentH = height - margin * 2 - 14;
  const contentY = margin + 10;

  const accent = ACCENT_PALETTES[config.accent];
  const accentColor = rgb(accent.rgb[0], accent.rgb[1], accent.rgb[2]);

  // Cache holiday maps across years
  const holidayCache: Record<number, Record<string, HolidayItem[]>> = {};
  const getHolidays = (yr: number) => {
    if (!holidayCache[yr]) {
      holidayCache[yr] = getHolidayMapForYear(yr, config.holidayCountry);
    }
    return holidayCache[yr];
  };

  if (singleMonthOnly) {
    const page = doc.addPage([width, height]);
    const notesW = config.includeNotes && config.orientation === 'landscape' ? contentW * 0.23 : 0;
    const notesH = config.includeNotes && config.orientation === 'portrait' ? contentH * 0.19 : 0;
    const gap = notesW > 0 || notesH > 0 ? 16 : 0;
    await drawMonthBox({
      doc,
      unicodeCache,
      page,
      x: margin,
      y: contentY + (notesH > 0 ? notesH + gap : 0),
      width: contentW - notesW - (notesW > 0 ? gap : 0),
      height: contentH - notesH - (notesH > 0 ? gap : 0),
      year: singleMonthOnly.year,
      month: singleMonthOnly.month,
      config,
      fontRegular,
      fontBold,
      fontSerif,
      holidaysByDate: getHolidays(singleMonthOnly.year),
      notes,
    });
    if (notesW > 0) {
      await drawNotesSidebar({
        doc,
        unicodeCache,
        page,
        x: margin + contentW - notesW,
        y: contentY,
        width: notesW,
        height: contentH - 34,
        fontBold,
        accentColor,
        heading: localeMeta.notesHeading,
      });
    } else if (notesH > 0) {
      await drawNotesSidebar({
        doc,
        unicodeCache,
        page,
        x: margin,
        y: contentY,
        width: contentW,
        height: notesH,
        fontBold,
        accentColor,
        heading: localeMeta.notesHeading,
      });
    }
    await drawPageFooter(
      doc,
      unicodeCache,
      page,
      width,
      margin,
      fontRegular,
      `${getMonthName(singleMonthOnly.month, config.locale)} ${singleMonthOnly.year}`
    );
    return doc.save();
  }

  const sequence12 = getMonthSequence(config.year, config.startMonth, 12);

  if (config.layout === 'yearly') {
    const page = doc.addPage([width, height]);
    const bannerH = Math.max(36, height * 0.065);
    const titleStr =
      config.startMonth === 1
        ? `${config.year} ${localeMeta.annualTitleSuffix}`
        : `${config.year}–${config.year + 1} ${localeMeta.annualTitleSuffix}`;
    await drawSmartText({
      doc,
      page,
      text: config.title || titleStr,
      x: margin,
      y: height - margin - bannerH * 0.65,
      size: Math.min(34, bannerH * 0.72),
      font: fontSerif,
      color: INK,
      fontStyle: 'serif',
      cache: unicodeCache,
    });

    const cols = config.orientation === 'landscape' ? 4 : 3;
    const rows = config.orientation === 'landscape' ? 3 : 4;
    const gapX = 16;
    const gapY = 16;
    const gridH = contentH - bannerH;
    const cellW = (contentW - gapX * (cols - 1)) / cols;
    const cellH = (gridH - gapY * (rows - 1)) / rows;

    for (let idx = 0; idx < sequence12.length; idx++) {
      const item = sequence12[idx];
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const bx = margin + col * (cellW + gapX);
      const by = contentY + gridH - (row + 1) * cellH - row * gapY;
      await drawMonthBox({
        doc,
        unicodeCache,
        page,
        x: bx,
        y: by,
        width: cellW,
        height: cellH,
        year: item.year,
        month: item.month,
        config,
        fontRegular,
        fontBold,
        fontSerif,
        holidaysByDate: getHolidays(item.year),
        compact: true,
      });
    }

    await drawPageFooter(doc, unicodeCache, page, width, margin, fontRegular, titleStr);
  } else if (config.layout === 'monthly') {
    const notesW = config.includeNotes && config.orientation === 'landscape' ? contentW * 0.23 : 0;
    const notesH = config.includeNotes && config.orientation === 'portrait' ? contentH * 0.19 : 0;
    const gap = notesW > 0 || notesH > 0 ? 16 : 0;

    for (const item of sequence12) {
      const page = doc.addPage([width, height]);
      await drawMonthBox({
        doc,
        unicodeCache,
        page,
        x: margin,
        y: contentY + (notesH > 0 ? notesH + gap : 0),
        width: contentW - notesW - (notesW > 0 ? gap : 0),
        height: contentH - notesH - (notesH > 0 ? gap : 0),
        year: item.year,
        month: item.month,
        config,
        fontRegular,
        fontBold,
        fontSerif,
        holidaysByDate: getHolidays(item.year),
        notes,
      });
      if (notesW > 0) {
        await drawNotesSidebar({
          doc,
          unicodeCache,
          page,
          x: margin + contentW - notesW,
          y: contentY,
          width: notesW,
          height: contentH - 34,
          fontBold,
          accentColor,
          heading: localeMeta.notesHeading,
        });
      } else if (notesH > 0) {
        await drawNotesSidebar({
          doc,
          unicodeCache,
          page,
          x: margin,
          y: contentY,
          width: contentW,
          height: notesH,
          fontBold,
          accentColor,
          heading: localeMeta.notesHeading,
        });
      }
      await drawPageFooter(
        doc,
        unicodeCache,
        page,
        width,
        margin,
        fontRegular,
        `${getMonthName(item.month, config.locale)} ${item.year}`
      );
    }
  } else if (config.layout === 'two-month') {
    for (let i = 0; i < sequence12.length; i += 2) {
      const page = doc.addPage([width, height]);
      const pair = sequence12.slice(i, i + 2);
      const isHorizontal = config.orientation === 'landscape';
      const gap = 20;

      for (let pIdx = 0; pIdx < pair.length; pIdx++) {
        const item = pair[pIdx];
        const bx = isHorizontal ? margin + pIdx * ((contentW - gap) / 2 + gap) : margin;
        const by = isHorizontal
          ? contentY
          : contentY + (1 - pIdx) * ((contentH - gap) / 2 + gap);
        const bw = isHorizontal ? (contentW - gap) / 2 : contentW;
        const bh = isHorizontal ? contentH : (contentH - gap) / 2;

        await drawMonthBox({
          doc,
          unicodeCache,
          page,
          x: bx,
          y: by,
          width: bw,
          height: bh,
          year: item.year,
          month: item.month,
          config,
          fontRegular,
          fontBold,
          fontSerif,
          holidaysByDate: getHolidays(item.year),
          notes,
        });
      }

      await drawPageFooter(
        doc,
        unicodeCache,
        page,
        width,
        margin,
        fontRegular,
        `${config.year} ${localeMeta.annualTitleSuffix}`
      );
    }
  } else if (config.layout === 'four-month-overview') {
    for (const item of sequence12) {
      const page = doc.addPage([width, height]);
      const miniH = contentH * 0.24;
      const gapY = 16;
      const miniGapX = 14;
      const miniW = (contentW - miniGapX * 2) / 3;
      const minis = [
        addMonths(item.year, item.month, -1),
        addMonths(item.year, item.month, 1),
        addMonths(item.year, item.month, 2),
      ];

      for (let idx = 0; idx < minis.length; idx++) {
        const mItem = minis[idx];
        await drawMonthBox({
          doc,
          unicodeCache,
          page,
          x: margin + idx * (miniW + miniGapX),
          y: contentY + contentH - miniH,
          width: miniW,
          height: miniH,
          year: mItem.year,
          month: mItem.month,
          config,
          fontRegular,
          fontBold,
          fontSerif,
          holidaysByDate: getHolidays(mItem.year),
          compact: true,
        });
      }

      await drawMonthBox({
        doc,
        unicodeCache,
        page,
        x: margin,
        y: contentY,
        width: contentW,
        height: contentH - miniH - gapY,
        year: item.year,
        month: item.month,
        config,
        fontRegular,
        fontBold,
        fontSerif,
        holidaysByDate: getHolidays(item.year),
        notes,
      });

      await drawPageFooter(
        doc,
        unicodeCache,
        page,
        width,
        margin,
        fontRegular,
        `${getMonthName(item.month, config.locale)} ${item.year}`
      );
    }
  } else if (config.layout === 'four-months-per-page') {
    for (let i = 0; i < sequence12.length; i += 4) {
      const page = doc.addPage([width, height]);
      const chunk = sequence12.slice(i, i + 4);
      const gap = 18;
      const cw = (contentW - gap) / 2;
      const ch = (contentH - gap) / 2;
      for (let idx = 0; idx < chunk.length; idx++) {
        const item = chunk[idx];
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        await drawMonthBox({
          doc,
          unicodeCache,
          page,
          x: margin + col * (cw + gap),
          y: contentY + (1 - row) * (ch + gap),
          width: cw,
          height: ch,
          year: item.year,
          month: item.month,
          config,
          fontRegular,
          fontBold,
          fontSerif,
          holidaysByDate: getHolidays(item.year),
          compact: true,
        });
      }
      await drawPageFooter(
        doc,
        unicodeCache,
        page,
        width,
        margin,
        fontRegular,
        `${config.year} ${localeMeta.annualTitleSuffix}`
      );
    }
  } else {
    // six-months-per-page OR next-six-months
    const totalMonths = config.layout === 'next-six-months' ? sequence12.slice(0, 6) : sequence12;
    for (let i = 0; i < totalMonths.length; i += 6) {
      const page = doc.addPage([width, height]);
      const chunk = totalMonths.slice(i, i + 6);
      const cols = config.orientation === 'landscape' ? 3 : 2;
      const rows = config.orientation === 'landscape' ? 2 : 3;
      const gap = 18;
      const cw = (contentW - gap * (cols - 1)) / cols;
      const ch = (contentH - gap * (rows - 1)) / rows;
      for (let idx = 0; idx < chunk.length; idx++) {
        const item = chunk[idx];
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        await drawMonthBox({
          doc,
          unicodeCache,
          page,
          x: margin + col * (cw + gap),
          y: contentY + (rows - 1 - row) * (ch + gap),
          width: cw,
          height: ch,
          year: item.year,
          month: item.month,
          config,
          fontRegular,
          fontBold,
          fontSerif,
          holidaysByDate: getHolidays(item.year),
          compact: true,
        });
      }
      await drawPageFooter(
        doc,
        unicodeCache,
        page,
        width,
        margin,
        fontRegular,
        `${config.year} ${localeMeta.annualTitleSuffix}`
      );
    }
  }

  return doc.save();
}

/* ------------------ Photo-Calendar Studio 300-DPI PDF Export ------------------ */

async function rasterizePhotoSlotToJpeg(params: {
  imageSrc: string;
  targetWidthPx: number;
  targetHeightPx: number;
  focalX: number;
  focalY: number;
  zoom: number;
  cssFilter: string;
}): Promise<Uint8Array> {
  const { imageSrc, targetWidthPx, targetHeightPx, focalX, focalY, zoom, cssFilter } = params;

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = (err) => reject(err);
    el.src = imageSrc;
  });

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(targetWidthPx);
  canvas.height = Math.round(targetHeightPx);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  ctx.fillStyle = '#F3EFE8';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (cssFilter && cssFilter !== 'none') {
    ctx.filter = cssFilter;
  }

  const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxAspect = canvas.width / Math.max(1, canvas.height);

  let drawW: number;
  let drawH: number;
  if (imgAspect > boxAspect) {
    drawH = canvas.height * zoom;
    drawW = drawH * imgAspect;
  } else {
    drawW = canvas.width * zoom;
    drawH = drawW / imgAspect;
  }

  const maxOffsetX = Math.max(0, drawW - canvas.width);
  const maxOffsetY = Math.max(0, drawH - canvas.height);
  const offsetX = -(focalX / 100) * maxOffsetX;
  const offsetY = -(focalY / 100) * maxOffsetY;

  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Failed to encode photo canvas'))),
      'image/jpeg',
      0.92
    );
  });

  const arrayBuffer = await blob.arrayBuffer();
  return new Uint8Array(arrayBuffer);
}

export async function generatePhotoCalendarPdf(
  project: PhotoCalendarProject,
  selectedMonths?: number[]
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const unicodeCache = new Map<string, { img: PDFImage; widthPt: number; heightPt: number }>();
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontSerif = await doc.embedFont(StandardFonts.TimesRomanBold);
  const fontSerifItalic = await doc.embedFont(StandardFonts.TimesRomanItalic);

  const { width, height } = getOrientedDimensionsPt(project.paperSize, project.orientation);
  const margin = Math.max(26, Math.min(width, height) * 0.055);
  const accent = ACCENT_PALETTES[project.accent];
  const accentColor = rgb(accent.rgb[0], accent.rgb[1], accent.rgb[2]);
  const holidaysByDate = getHolidayMapForYear(project.year, project.holidayCountry);
  const activeLocale = project.locale ?? 'en';

  const baseConfig: CalendarConfig = {
    year: project.year,
    startMonth: 1,
    layout: 'monthly',
    paperSize: project.paperSize,
    orientation: project.orientation,
    daySize: 'small',
    includeNotes: false,
    shadeWeekends: project.theme !== 'full-bleed',
    showGridLines: project.theme !== 'botanical-type',
    gridColor: 'subtle',
    weekStartsOn: project.weekStartsOn,
    showWeekNumbers: false,
    accent: project.accent,
    holidayCountry: project.holidayCountry,
    locale: activeLocale,
  };

  // Convert personal milestones into NotesMap for vector rendering
  const milestoneNotes: NotesMap = {};
  for (const ms of project.milestones) {
    const key = `${project.year}-${String(ms.month).padStart(2, '0')}-${String(ms.day).padStart(2, '0')}`;
    milestoneNotes[key] = milestoneNotes[key] ? `${milestoneNotes[key]}\n${ms.label}` : ms.label;
  }

  // Year Poster Theme (single sheet)
  if (project.theme === 'year-poster') {
    const page = doc.addPage([width, height]);
    page.drawRectangle({ x: 0, y: 0, width, height, color: PAPER_WARM });
    const slot = project.months[1];
    const photoSrc = slot.imageDataUrl || renderArtworkToDataUrl(slot.presetArtworkId, 1600, 1000);
    const photoH = (height - margin * 2) * 0.44;
    const photoW = width - margin * 2;
    const jpegBytes = await rasterizePhotoSlotToJpeg({
      imageSrc: photoSrc,
      targetWidthPx: Math.min(2000, photoW * 2.4),
      targetHeightPx: Math.min(1400, photoH * 2.4),
      focalX: slot.focalX,
      focalY: slot.focalY,
      zoom: slot.zoom,
      cssFilter: PHOTO_FILTERS[slot.filter].cssFilter,
    });
    const jpg = await doc.embedJpg(jpegBytes);
    page.drawImage(jpg, {
      x: margin,
      y: height - margin - photoH,
      width: photoW,
      height: photoH,
    });

    const titleY = height - margin - photoH - 28;
    page.drawText(safePdfText(project.title), {
      x: margin,
      y: titleY,
      size: 20,
      font: fontSerif,
      color: INK,
    });
    page.drawText(safePdfText(String(project.year)), {
      x: width - margin - fontBold.widthOfTextAtSize(String(project.year), 16),
      y: titleY + 2,
      size: 16,
      font: fontBold,
      color: accentColor,
    });

    const gridTopY = titleY - 14;
    const gridH = gridTopY - margin - 14;
    const cols = 4;
    const rows = 3;
    const gx = 12;
    const gy = 10;
    const cw = (photoW - gx * (cols - 1)) / cols;
    const ch = (gridH - gy * (rows - 1)) / rows;

    for (let m = 1; m <= 12; m++) {
      const col = (m - 1) % cols;
      const row = Math.floor((m - 1) / cols);
      await drawMonthBox({
        doc,
        unicodeCache,
        page,
        x: margin + col * (cw + gx),
        y: margin + 14 + (rows - 1 - row) * (ch + gy),
        width: cw,
        height: ch,
        year: project.year,
        month: m,
        config: baseConfig,
        fontRegular,
        fontBold,
        fontSerif,
        holidaysByDate,
        compact: true,
      });
    }

    await drawPageFooter(doc, unicodeCache, page, width, margin, fontRegular, project.subtitle);
    return doc.save();
  }

  const monthsToExport = selectedMonths ?? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

  for (const monthNum of monthsToExport) {
    const slot = project.months[monthNum];
    const page = doc.addPage([width, height]);
    const photoSrc = slot.imageDataUrl || renderArtworkToDataUrl(slot.presetArtworkId, 1600, 1100);

    // Background stock
    if (project.theme === 'kinfolk-split' || project.theme === 'analog-film') {
      page.drawRectangle({ x: 0, y: 0, width, height, color: PAPER_WARM });
    } else if (project.theme === 'full-bleed') {
      page.drawRectangle({ x: 0, y: 0, width, height, color: DARK_FOOTER });
    } else {
      page.drawRectangle({ x: 0, y: 0, width, height, color: WHITE });
    }

    if (project.theme === 'kinfolk-split') {
      // Left 48% photo, Right 52% editorial calendar
      const splitGap = 20;
      const photoW = (width - margin * 2 - splitGap) * 0.48;
      const photoH = height - margin * 2 - 18;
      const jpegBytes = await rasterizePhotoSlotToJpeg({
        imageSrc: photoSrc,
        targetWidthPx: Math.min(1800, photoW * 2.5),
        targetHeightPx: Math.min(1800, photoH * 2.5),
        focalX: slot.focalX,
        focalY: slot.focalY,
        zoom: slot.zoom,
        cssFilter: PHOTO_FILTERS[slot.filter].cssFilter,
      });
      const jpg = await doc.embedJpg(jpegBytes);
      page.drawImage(jpg, {
        x: margin,
        y: margin + 18,
        width: photoW,
        height: photoH,
      });
      if (slot.caption) {
        page.drawText(safePdfText(slot.caption).slice(0, 58), {
          x: margin,
          y: margin + 4,
          size: 8.5,
          font: fontSerifItalic,
          color: MUTED,
        });
      }

      await drawMonthBox({
        doc,
        unicodeCache,
        page,
        x: margin + photoW + splitGap,
        y: margin + 18,
        width: width - margin * 2 - photoW - splitGap,
        height: photoH,
        year: project.year,
        month: monthNum,
        config: baseConfig,
        fontRegular,
        fontBold,
        fontSerif,
        holidaysByDate,
        notes: milestoneNotes,
      });
    } else if (project.theme === 'full-bleed') {
      // Top 56% full-bleed photo, Bottom 44% crisp calendar on light inset card
      const photoH = height * 0.56;
      const jpegBytes = await rasterizePhotoSlotToJpeg({
        imageSrc: photoSrc,
        targetWidthPx: Math.min(2000, width * 2.3),
        targetHeightPx: Math.min(1600, photoH * 2.3),
        focalX: slot.focalX,
        focalY: slot.focalY,
        zoom: slot.zoom,
        cssFilter: PHOTO_FILTERS[slot.filter].cssFilter,
      });
      const jpg = await doc.embedJpg(jpegBytes);
      page.drawImage(jpg, {
        x: 0,
        y: height - photoH,
        width,
        height: photoH,
      });

      const cardH = height - photoH - margin * 1.1;
      page.drawRectangle({
        x: margin * 0.7,
        y: margin * 0.6,
        width: width - margin * 1.4,
        height: cardH,
        color: WHITE,
      });

      await drawMonthBox({
        doc,
        unicodeCache,
        page,
        x: margin,
        y: margin * 0.85,
        width: width - margin * 2,
        height: cardH - margin * 0.5,
        year: project.year,
        month: monthNum,
        config: baseConfig,
        fontRegular,
        fontBold,
        fontSerif,
        holidaysByDate,
        notes: milestoneNotes,
      });
    } else {
      // Gallery Minimal, Analog Film, Botanical Serif (Top Photo + Caption + Bottom Grid)
      const isFilm = project.theme === 'analog-film';
      const photoW = width - margin * 2;
      const photoH = (height - margin * 2) * 0.5;
      const photoY = height - margin - photoH;

      const jpegBytes = await rasterizePhotoSlotToJpeg({
        imageSrc: photoSrc,
        targetWidthPx: Math.min(2000, photoW * 2.4),
        targetHeightPx: Math.min(1500, photoH * 2.4),
        focalX: slot.focalX,
        focalY: slot.focalY,
        zoom: slot.zoom,
        cssFilter: PHOTO_FILTERS[slot.filter].cssFilter,
      });
      const jpg = await doc.embedJpg(jpegBytes);

      if (isFilm) {
        page.drawRectangle({
          x: margin - 6,
          y: photoY - 6,
          width: photoW + 12,
          height: photoH + 12,
          color: INK,
        });
      }

      page.drawImage(jpg, {
        x: margin,
        y: photoY,
        width: photoW,
        height: photoH,
      });

      if (slot.caption) {
        page.drawText(safePdfText(slot.caption).slice(0, 74), {
          x: margin,
          y: photoY - (isFilm ? 20 : 16),
          size: 9,
          font: fontSerifItalic,
          color: MUTED,
        });
      }

      const calHeight = photoY - margin - 34;
      await drawMonthBox({
        doc,
        unicodeCache,
        page,
        x: margin,
        y: margin + 12,
        width: photoW,
        height: calHeight,
        year: project.year,
        month: monthNum,
        config: baseConfig,
        fontRegular,
        fontBold,
        fontSerif,
        holidaysByDate,
        notes: milestoneNotes,
      });
    }

    // Optional print trim marks when bleed guides are enabled
    if (project.showBleedGuides) {
      const m = 10;
      const len = 12;
      const markColor = rgb(0.5, 0.5, 0.5);
      const corners = [
        [m, m],
        [width - m, m],
        [m, height - m],
        [width - m, height - m],
      ];
      for (const [cx, cy] of corners) {
        page.drawLine({
          start: { x: cx - len / 2, y: cy },
          end: { x: cx + len / 2, y: cy },
          thickness: 0.4,
          color: markColor,
        });
        page.drawLine({
          start: { x: cx, y: cy - len / 2 },
          end: { x: cx, y: cy + len / 2 },
          thickness: 0.4,
          color: markColor,
        });
      }
    }

    if (project.theme !== 'full-bleed') {
      await drawPageFooter(
        doc,
        unicodeCache,
        page,
        width,
        margin,
        fontRegular,
        `${project.title} — ${getMonthName(monthNum, activeLocale)} ${project.year}`
      );
    }
  }

  return doc.save();
}
