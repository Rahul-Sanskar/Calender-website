import {
  buildMonthMatrix,
  buildWeekSlice,
  getLocaleMeta,
  getMonthName,
} from '../../lib/calendar/dateEngine';
import { getHolidayMapForYear } from '../../lib/calendar/holidays';
import { PHOTO_FILTERS } from '../../lib/calendar/templates';
import type {
  DecorVariantId,
  ImportantDateItem,
  PhotoLayer,
  StudioCalendarBlock,
  StudioTextureId,
} from './studioTypes';

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0');
  const r = parseInt(full.slice(0, 2), 16) || 255;
  const g = parseInt(full.slice(2, 4), 16) || 255;
  const b = parseInt(full.slice(4, 6), 16) || 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Renders the Calendar Block completely independently of Fabric.js using our pure dateEngine & holiday engine.
 * Output is a crisp 2x high-DPI data URL placed into the Fabric.js canvas so users can drag, resize, and layer it.
 */
export function renderCalendarBlockToDataUrl(
  cal: StudioCalendarBlock,
  importantDates: ImportantDateItem[],
  scale = 2
): string {
  const w = Math.max(220, Math.round(cal.width * scale));
  const h = Math.max(180, Math.round(cal.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);

  const cw = cal.width;
  const ch = cal.height;

  // Card background
  if (cal.cardOpacity > 0.01) {
    ctx.fillStyle = hexToRgba(cal.cardBgColor, cal.cardOpacity);
    ctx.fillRect(0, 0, cw, ch);
  }

  const holidaysByDate = cal.showHolidays
    ? getHolidayMapForYear(cal.year, cal.holidayCountry)
    : {};

  // Map important dates by "M-D"
  const importantByMd: Record<string, ImportantDateItem[]> = {};
  for (const item of importantDates) {
    const key = `${item.month}-${item.day}`;
    if (!importantByMd[key]) importantByMd[key] = [];
    importantByMd[key].push(item);
  }

  const pad = Math.max(10, Math.min(20, cw * 0.025));

  if (cal.layout === 'yearly') {
    drawYearlyGrid(ctx, cal, cw, ch, pad, holidaysByDate, importantByMd);
  } else if (cal.layout === 'weekly') {
    drawWeeklyGrid(ctx, cal, cw, ch, pad, holidaysByDate, importantByMd);
  } else {
    drawMonthlyOrNotesGrid(
      ctx,
      cal,
      cw,
      ch,
      pad,
      holidaysByDate,
      importantByMd,
      cal.layout === 'custom-notes'
    );
  }

  return canvas.toDataURL('image/png');
}

function drawMonthlyOrNotesGrid(
  ctx: CanvasRenderingContext2D,
  cal: StudioCalendarBlock,
  cw: number,
  ch: number,
  pad: number,
  holidaysByDate: ReturnType<typeof getHolidayMapForYear>,
  importantByMd: Record<string, ImportantDateItem[]>,
  withNotesColumn: boolean
) {
  const locale = cal.locale ?? 'en';
  const localeMeta = getLocaleMeta(locale);
  const matrix = buildMonthMatrix(cal.year, cal.month, cal.weekStartsOn, locale);
  const weekdayLabels =
    cal.customWeekdays && cal.customWeekdays.length === 7
      ? cal.customWeekdays
      : matrix.shortWeekdayLabels;

  let topY = pad;
  if (cal.showHeader) {
    const headerSize = Math.max(20, Math.min(44, cw * 0.056));
    ctx.fillStyle = cal.textColor;
    ctx.font = `400 ${headerSize}px ${cal.headerFontFamily}`;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(matrix.monthName, pad, topY + headerSize * 0.85);

    const yrStr = String(cal.year);
    const yrSize = Math.max(11, Math.min(18, headerSize * 0.42));
    ctx.fillStyle = cal.accentColor;
    ctx.font = `600 ${yrSize}px "JetBrains Mono", monospace`;
    const yrW = ctx.measureText(yrStr).width;
    ctx.fillText(yrStr, cw - pad - yrW, topY + headerSize * 0.82);

    topY += headerSize + 8;
    ctx.fillStyle = cal.accentColor;
    ctx.fillRect(pad, topY, cw - pad * 2, 1.5);
    topY += 10;
  }

  const notesW = withNotesColumn ? Math.max(110, (cw - pad * 2) * 0.25) : 0;
  const notesGap = withNotesColumn ? 14 : 0;
  const gridW = cw - pad * 2 - notesW - notesGap;
  const wkW = cal.showWeekNumbers ? Math.max(20, gridW * 0.045) : 0;
  const colW = (gridW - wkW) / 7;

  // Weekday headers
  const dowH = Math.max(16, Math.min(24, ch * 0.055));
  const dowSize = Math.max(8, Math.min(11.5, colW * 0.14));
  ctx.fillStyle = hexToRgba(cal.textColor, 0.62);
  ctx.font = `600 ${dowSize}px ${cal.fontFamily}`;

  if (cal.showWeekNumbers) {
    ctx.fillText(localeMeta.wkShort, pad + 3, topY + dowH * 0.68);
  }
  weekdayLabels.forEach((lbl, idx) => {
    ctx.fillText(lbl.toUpperCase().slice(0, 8), pad + wkW + idx * colW + 5, topY + dowH * 0.68);
  });

  const gridTop = topY + dowH + 3;
  const gridH = Math.max(60, ch - gridTop - pad);
  const rows = matrix.weeks.length;
  const rowH = gridH / rows;

  matrix.weeks.forEach((wk, rIdx) => {
    const cy = gridTop + rIdx * rowH;

    if (cal.showWeekNumbers) {
      if (cal.showGridLines) {
        ctx.strokeStyle = cal.gridColor;
        ctx.lineWidth = 0.75;
        ctx.strokeRect(pad, cy, wkW, rowH);
      }
      ctx.fillStyle = hexToRgba(cal.textColor, 0.5);
      ctx.font = `500 ${Math.max(8, dowSize * 0.9)}px "JetBrains Mono", monospace`;
      ctx.fillText(String(wk.isoWeek), pad + 4, cy + 14);
    }

    wk.days.forEach((cell, cIdx) => {
      const cx = pad + wkW + cIdx * colW;

      if (cal.shadeWeekends && cell.isWeekend && cell.inCurrentMonth) {
        ctx.fillStyle = hexToRgba(cal.accentColor, 0.06);
        ctx.fillRect(cx, cy, colW, rowH);
      }

      if (cal.showGridLines) {
        ctx.strokeStyle = cal.gridColor;
        ctx.lineWidth = 0.75;
        ctx.strokeRect(cx, cy, colW, rowH);
      }

      if (!cell.inCurrentMonth) return;

      const dayHols = holidaysByDate[cell.dateKey] ?? [];
      const dayEvents = importantByMd[`${cell.month}-${cell.day}`] ?? [];
      const highlighted = dayHols.length > 0 || dayEvents.length > 0;

      const numSize = Math.max(9.5, Math.min(18, rowH * 0.24));
      ctx.fillStyle =
        dayEvents.length > 0
          ? dayEvents[0].color
          : highlighted
            ? cal.accentColor
            : cal.textColor;
      ctx.font = `600 ${numSize}px ${cal.fontFamily}`;
      ctx.fillText(String(cell.day), cx + 6, cy + numSize + 4);

      // Draw event / holiday badges
      let labelY = cy + numSize + 15;
      const badgeSize = Math.max(7.2, Math.min(10, rowH * 0.145));
      const maxChars = Math.max(7, Math.floor((colW - 10) / (badgeSize * 0.56)));

      for (const ev of dayEvents.slice(0, 2)) {
        if (labelY > cy + rowH - 4) break;
        const prefix = ev.category === 'birthday' ? '★ ' : ev.category === 'anniversary' ? '♥ ' : '• ';
        ctx.fillStyle = ev.color;
        ctx.font = `600 ${badgeSize}px ${cal.fontFamily}`;
        ctx.fillText((prefix + ev.label).slice(0, maxChars), cx + 5, labelY);
        labelY += badgeSize + 3;
      }

      if (dayHols.length > 0 && labelY <= cy + rowH - 4) {
        ctx.fillStyle = cal.accentColor;
        ctx.font = `500 ${badgeSize}px ${cal.fontFamily}`;
        ctx.fillText(dayHols[0].name.slice(0, maxChars), cx + 5, labelY);
      }
    });
  });

  if (cal.showGridLines) {
    ctx.strokeStyle = hexToRgba(cal.textColor, 0.55);
    ctx.lineWidth = 1;
    ctx.strokeRect(pad + wkW, gridTop, gridW - wkW, gridH);
  }

  // Optional Notes Sidebar
  if (withNotesColumn) {
    const nx = pad + gridW + notesGap;
    ctx.fillStyle = hexToRgba(cal.textColor, 0.03);
    ctx.fillRect(nx, gridTop, notesW, gridH);
    ctx.strokeStyle = cal.gridColor;
    ctx.lineWidth = 0.8;
    ctx.strokeRect(nx, gridTop, notesW, gridH);

    ctx.fillStyle = cal.accentColor;
    ctx.font = `600 9.5px "JetBrains Mono", monospace`;
    ctx.fillText(localeMeta.notesHeading, nx + 10, gridTop + 18);

    ctx.strokeStyle = cal.gridColor;
    ctx.lineWidth = 0.6;
    for (let ly = gridTop + 36; ly < gridTop + gridH - 12; ly += 22) {
      ctx.beginPath();
      ctx.moveTo(nx + 10, ly);
      ctx.lineTo(nx + notesW - 10, ly);
      ctx.stroke();
    }
  }
}

function drawYearlyGrid(
  ctx: CanvasRenderingContext2D,
  cal: StudioCalendarBlock,
  cw: number,
  ch: number,
  pad: number,
  holidaysByDate: ReturnType<typeof getHolidayMapForYear>,
  importantByMd: Record<string, ImportantDateItem[]>
) {
  const locale = cal.locale ?? 'en';
  const localeMeta = getLocaleMeta(locale);
  let topY = pad;
  if (cal.showHeader) {
    const titleSize = Math.max(22, Math.min(40, cw * 0.048));
    ctx.fillStyle = cal.textColor;
    ctx.font = `400 ${titleSize}px ${cal.headerFontFamily}`;
    ctx.fillText(`${cal.year} ${localeMeta.annualTitleSuffix}`, pad, topY + titleSize * 0.85);
    topY += titleSize + 10;
    ctx.fillStyle = cal.accentColor;
    ctx.fillRect(pad, topY, cw - pad * 2, 1.5);
    topY += 12;
  }

  const isWide = cw > ch * 1.05;
  const cols = isWide ? 4 : 3;
  const rows = isWide ? 3 : 4;
  const gapX = 14;
  const gapY = 14;
  const boxW = (cw - pad * 2 - gapX * (cols - 1)) / cols;
  const boxH = (ch - topY - pad - gapY * (rows - 1)) / rows;

  for (let m = 1; m <= 12; m++) {
    const col = (m - 1) % cols;
    const row = Math.floor((m - 1) / cols);
    const bx = pad + col * (boxW + gapX);
    const by = topY + row * (boxH + gapY);

    const matrix = buildMonthMatrix(cal.year, m, cal.weekStartsOn, locale);
    const labels =
      cal.customWeekdays && cal.customWeekdays.length === 7
        ? cal.customWeekdays
        : matrix.shortWeekdayLabels;

    const mTitleSize = Math.max(11, Math.min(16, boxH * 0.13));
    ctx.fillStyle = cal.textColor;
    ctx.font = `600 ${mTitleSize}px ${cal.headerFontFamily}`;
    ctx.fillText(getMonthName(m, locale), bx, by + mTitleSize);

    ctx.fillStyle = cal.accentColor;
    ctx.fillRect(bx, by + mTitleSize + 4, boxW, 1);

    const dowY = by + mTitleSize + 16;
    const cellW = boxW / 7;
    const miniDowSize = Math.max(6.5, Math.min(8.5, cellW * 0.36));
    ctx.fillStyle = hexToRgba(cal.textColor, 0.55);
    ctx.font = `600 ${miniDowSize}px ${cal.fontFamily}`;
    labels.forEach((l, i) => {
      const ch1 = l.slice(0, 2).toUpperCase();
      const tw = ctx.measureText(ch1).width;
      ctx.fillText(ch1, bx + i * cellW + (cellW - tw) / 2, dowY);
    });

    const bodyTop = dowY + 5;
    const cellH = (boxH - (bodyTop - by)) / matrix.weeks.length;
    const daySize = Math.max(7.5, Math.min(11, Math.min(cellW * 0.44, cellH * 0.62)));

    matrix.weeks.forEach((wk, rIdx) => {
      wk.days.forEach((cell, cIdx) => {
        const dx = bx + cIdx * cellW;
        const dy = bodyTop + rIdx * cellH;
        if (cal.shadeWeekends && cell.isWeekend && cell.inCurrentMonth) {
          ctx.fillStyle = hexToRgba(cal.accentColor, 0.07);
          ctx.fillRect(dx, dy, cellW, cellH);
        }
        if (cal.showGridLines) {
          ctx.strokeStyle = hexToRgba(cal.gridColor, 0.5);
          ctx.lineWidth = 0.4;
          ctx.strokeRect(dx, dy, cellW, cellH);
        }
        if (!cell.inCurrentMonth) return;

        const isHol = (holidaysByDate[cell.dateKey]?.length ?? 0) > 0;
        const ev = importantByMd[`${cell.month}-${cell.day}`]?.[0];
        ctx.fillStyle = ev ? ev.color : isHol ? cal.accentColor : cal.textColor;
        ctx.font = `${ev || isHol ? '700' : '500'} ${daySize}px ${cal.fontFamily}`;
        const str = String(cell.day);
        const tw = ctx.measureText(str).width;
        ctx.fillText(str, dx + (cellW - tw) / 2, dy + cellH * 0.68);
      });
    });
  }
}

function drawWeeklyGrid(
  ctx: CanvasRenderingContext2D,
  cal: StudioCalendarBlock,
  cw: number,
  ch: number,
  pad: number,
  holidaysByDate: ReturnType<typeof getHolidayMapForYear>,
  importantByMd: Record<string, ImportantDateItem[]>
) {
  const locale = cal.locale ?? 'en';
  const localeMeta = getLocaleMeta(locale);
  const week = buildWeekSlice(cal.year, cal.month, cal.weekAnchorDay, cal.weekStartsOn, locale);
  const labels =
    cal.customWeekdays && cal.customWeekdays.length === 7
      ? cal.customWeekdays
      : week.weekdayLabels;

  let topY = pad;
  if (cal.showHeader) {
    const titleSize = Math.max(20, Math.min(36, cw * 0.048));
    ctx.fillStyle = cal.textColor;
    ctx.font = `400 ${titleSize}px ${cal.headerFontFamily}`;
    ctx.fillText(week.rangeLabel, pad, topY + titleSize * 0.85);

    const wkBadge = `${localeMeta.weekLabel.toUpperCase()} ${week.isoWeek}`;
    ctx.fillStyle = cal.accentColor;
    ctx.font = `600 12px "JetBrains Mono", monospace`;
    ctx.fillText(wkBadge, cw - pad - ctx.measureText(wkBadge).width, topY + titleSize * 0.8);

    topY += titleSize + 10;
    ctx.fillStyle = cal.accentColor;
    ctx.fillRect(pad, topY, cw - pad * 2, 1.5);
    topY += 12;
  }

  const bodyW = cw - pad * 2;
  const bodyH = ch - topY - pad;
  const colW = bodyW / 7;

  week.days.forEach((cell, idx) => {
    const cx = pad + idx * colW;
    if (cal.shadeWeekends && cell.isWeekend) {
      ctx.fillStyle = hexToRgba(cal.accentColor, 0.06);
      ctx.fillRect(cx, topY, colW, bodyH);
    }
    if (cal.showGridLines) {
      ctx.strokeStyle = cal.gridColor;
      ctx.lineWidth = 0.8;
      ctx.strokeRect(cx, topY, colW, bodyH);
    }

    ctx.fillStyle = hexToRgba(cal.textColor, 0.6);
    ctx.font = `600 9.5px "JetBrains Mono", monospace`;
    ctx.fillText(labels[idx].toUpperCase().slice(0, 9), cx + 8, topY + 18);

    const dayHols = holidaysByDate[cell.dateKey] ?? [];
    const dayEvs = importantByMd[`${cell.month}-${cell.day}`] ?? [];

    ctx.fillStyle = dayEvs.length > 0 ? dayEvs[0].color : dayHols.length > 0 ? cal.accentColor : cal.textColor;
    ctx.font = `600 22px ${cal.headerFontFamily}`;
    ctx.fillText(String(cell.day), cx + 8, topY + 42);

    let lineStart = topY + 58;
    if (dayEvs.length > 0) {
      ctx.fillStyle = dayEvs[0].color;
      ctx.font = `600 9px ${cal.fontFamily}`;
      ctx.fillText(`★ ${dayEvs[0].label}`.slice(0, 14), cx + 8, lineStart);
      lineStart += 14;
    } else if (dayHols.length > 0) {
      ctx.fillStyle = cal.accentColor;
      ctx.font = `600 9px ${cal.fontFamily}`;
      ctx.fillText(dayHols[0].name.slice(0, 14), cx + 8, lineStart);
      lineStart += 14;
    }

    // Lined daily planning slots
    ctx.strokeStyle = hexToRgba(cal.gridColor, 0.7);
    ctx.lineWidth = 0.6;
    for (let ly = lineStart + 14; ly < topY + bodyH - 10; ly += 24) {
      ctx.beginPath();
      ctx.moveTo(cx + 8, ly);
      ctx.lineTo(cx + colW - 8, ly);
      ctx.stroke();
    }
  });
}

/** Non-destructive cropped, masked, and color-graded Photo renderer for Fabric.js photo frames */
export async function renderPhotoLayerToDataUrl(layer: PhotoLayer, scale = 2): Promise<string> {
  const w = Math.max(80, Math.round(layer.width * scale));
  const h = Math.max(80, Math.round(layer.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = layer.src;
  });

  const bw = layer.borderWidth * scale;
  const innerX = bw;
  const innerY = bw;
  const innerW = Math.max(10, w - bw * 2);
  const innerH = Math.max(10, h - bw * 2);

  const traceShape = (x: number, y: number, sw: number, sh: number) => {
    ctx.beginPath();
    if (layer.shape === 'circle') {
      const r = Math.min(sw, sh) / 2;
      ctx.arc(x + sw / 2, y + sh / 2, r, 0, Math.PI * 2);
    } else if (layer.shape === 'arch') {
      const r = sw / 2;
      ctx.moveTo(x, y + sh);
      ctx.lineTo(x, y + Math.min(r, sh));
      ctx.arc(x + r, y + Math.min(r, sh), r, Math.PI, 0, false);
      ctx.lineTo(x + sw, y + sh);
      ctx.closePath();
    } else if (layer.shape === 'rounded' || layer.cornerRadius > 0) {
      const rad =
        layer.shape === 'rounded'
          ? Math.max(18 * scale, layer.cornerRadius * scale)
          : layer.cornerRadius * scale;
      const r = Math.min(rad, sw / 2, sh / 2);
      ctx.roundRect(x, y, sw, sh, r);
    } else {
      ctx.rect(x, y, sw, sh);
    }
  };

  // Optional outer frame border
  if (bw > 0) {
    ctx.save();
    traceShape(0, 0, w, h);
    ctx.fillStyle = layer.borderColor;
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  traceShape(innerX, innerY, innerW, innerH);
  ctx.clip();

  ctx.fillStyle = '#EFECE4';
  ctx.fillRect(innerX, innerY, innerW, innerH);

  const cssFilter = PHOTO_FILTERS[layer.filter]?.cssFilter;
  if (cssFilter && cssFilter !== 'none') {
    ctx.filter = cssFilter;
  }

  const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxAspect = innerW / Math.max(1, innerH);
  let drawW: number;
  let drawH: number;
  if (imgAspect > boxAspect) {
    drawH = innerH * layer.cropZoom;
    drawW = drawH * imgAspect;
  } else {
    drawW = innerW * layer.cropZoom;
    drawH = drawW / imgAspect;
  }
  const maxOx = Math.max(0, drawW - innerW);
  const maxOy = Math.max(0, drawH - innerH);
  const dx = innerX - (layer.cropX / 100) * maxOx;
  const dy = innerY - (layer.cropY / 100) * maxOy;

  ctx.drawImage(img, dx, dy, drawW, drawH);
  ctx.restore();

  return canvas.toDataURL('image/png');
}

/** Procedural paper & studio background texture generator */
export function renderStudioBackgroundDataUrl(
  width: number,
  height: number,
  backgroundColor: string,
  texture: StudioTextureId
): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = backgroundColor;
  ctx.fillRect(0, 0, width, height);

  if (texture === 'cotton') {
    ctx.fillStyle = 'rgba(20, 20, 19, 0.025)';
    for (let i = 0; i < 4200; i++) {
      ctx.fillRect(Math.random() * width, Math.random() * height, 1.5, 1.5);
    }
  } else if (texture === 'linen') {
    ctx.strokeStyle = 'rgba(20, 20, 19, 0.035)';
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += 6) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += 8) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  } else if (texture === 'dot-grid') {
    ctx.fillStyle = 'rgba(20, 20, 19, 0.14)';
    for (let y = 24; y < height; y += 24) {
      for (let x = 24; x < width; x += 24) {
        ctx.beginPath();
        ctx.arc(x, y, 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (texture === 'botanical-wash') {
    const g1 = ctx.createRadialGradient(width * 0.15, height * 0.12, 20, width * 0.15, height * 0.12, width * 0.65);
    g1.addColorStop(0, 'rgba(47, 82, 65, 0.12)');
    g1.addColorStop(1, 'rgba(47, 82, 65, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, width, height);

    const g2 = ctx.createRadialGradient(width * 0.88, height * 0.85, 20, width * 0.88, height * 0.85, width * 0.6);
    g2.addColorStop(0, 'rgba(176, 125, 59, 0.12)');
    g2.addColorStop(1, 'rgba(176, 125, 59, 0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, width, height);
  } else if (texture === 'blueprint') {
    ctx.strokeStyle = 'rgba(30, 70, 110, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }

  return canvas.toDataURL('image/png');
}

/** Render crisp decorative vector element to PNG dataURL so every variant supports resize, rotate, color & stroke cleanly */
export function renderDecorLayerToDataUrl(
  variant: DecorVariantId,
  width: number,
  height: number,
  fill: string,
  stroke: string,
  strokeWidth: number
): string {
  const scale = 2;
  const w = Math.max(40, Math.round(width * scale));
  const h = Math.max(20, Math.round(height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);

  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = Math.max(1, strokeWidth);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const pad = Math.max(4, strokeWidth + 2);

  switch (variant) {
    case 'line': {
      ctx.beginPath();
      ctx.moveTo(pad, height / 2);
      ctx.lineTo(width - pad, height / 2);
      ctx.stroke();
      break;
    }
    case 'rect-frame': {
      ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);
      break;
    }
    case 'arch-outline': {
      const r = (width - pad * 2) / 2;
      ctx.beginPath();
      ctx.moveTo(pad, height - pad);
      ctx.lineTo(pad, pad + Math.min(r, height - pad * 2));
      ctx.arc(width / 2, pad + Math.min(r, height - pad * 2), r, Math.PI, 0, false);
      ctx.lineTo(width - pad, height - pad);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'circle-badge': {
      const r = Math.min(width, height) / 2 - pad;
      ctx.beginPath();
      ctx.arc(width / 2, height / 2, r, 0, Math.PI * 2);
      ctx.fill();
      if (strokeWidth > 0) ctx.stroke();
      break;
    }
    case 'botanical-leaf': {
      ctx.beginPath();
      ctx.moveTo(width * 0.5, height * 0.92);
      ctx.quadraticCurveTo(width * 0.48, height * 0.5, width * 0.52, height * 0.1);
      ctx.stroke();
      const leaves = [
        { cx: width * 0.36, cy: height * 0.62, rot: -0.55 },
        { cx: width * 0.64, cy: height * 0.5, rot: 0.52 },
        { cx: width * 0.38, cy: height * 0.34, rot: -0.45 },
        { cx: width * 0.62, cy: height * 0.25, rot: 0.45 },
      ];
      for (const lf of leaves) {
        ctx.save();
        ctx.translate(lf.cx, lf.cy);
        ctx.rotate(lf.rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, width * 0.18, height * 0.08, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'sunburst': {
      const cx = width / 2;
      const cy = height / 2;
      const outer = Math.min(width, height) * 0.45;
      const inner = outer * 0.45;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
        ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(cx, cy, inner * 0.62, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'tape-strip': {
      ctx.fillStyle = hexToRgba(fill, 0.72);
      ctx.fillRect(pad, pad, width - pad * 2, height - pad * 2);
      ctx.strokeStyle = hexToRgba(stroke, 0.25);
      ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);
      break;
    }
    case 'corner-brackets': {
      const len = Math.min(width, height) * 0.18;
      const corners: Array<[number, number, number, number]> = [
        [pad, pad, 1, 1],
        [width - pad, pad, -1, 1],
        [pad, height - pad, 1, -1],
        [width - pad, height - pad, -1, -1],
      ];
      for (const [x, y, sx, sy] of corners) {
        ctx.beginPath();
        ctx.moveTo(x, y + sy * len);
        ctx.lineTo(x, y);
        ctx.lineTo(x + sx * len, y);
        ctx.stroke();
      }
      break;
    }
  }

  return canvas.toDataURL('image/png');
}
