import * as THREE from 'three';
import { buildMonthMatrix, getMonthName } from '../../../lib/calendar/dateEngine';
import { getHolidayMapForYear } from '../../../lib/calendar/holidays';

/** Subtle cotton paper fiber bump texture for tactile studio lighting */
export function createPaperBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 122 + Math.floor((Math.random() - 0.5) * 28);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 4);
  return tex;
}

function drawCottonPaperBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  fill = '#FAF8F4'
) {
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, w, h);

  // Delicate warm vignette / archival stock tone
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, 'rgba(255,255,255,0.28)');
  grad.addColorStop(1, 'rgba(20,20,19,0.03)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle punched binding holes across top edge
  const holeCount = 11;
  const marginX = w * 0.085;
  const step = (w - marginX * 2) / (holeCount - 1);
  ctx.fillStyle = '#232220';
  for (let i = 0; i < holeCount; i++) {
    ctx.beginPath();
    ctx.arc(marginX + i * step, h * 0.032, w * 0.011, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** High-DPI archival monthly calendar sheet texture with real date calculations */
export function createMonthlyPageTexture(params: {
  year: number;
  month: number;
  accentHex?: string;
  editionLabel?: string;
  sampleNotes?: Record<number, string>;
}): THREE.CanvasTexture {
  const { year, month, accentHex = '#C83E2B', editionLabel, sampleNotes = {} } = params;
  const w = 768;
  const h = 960;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(0.75, 0.75);

  const logicalW = 1024;
  const logicalH = 1280;
  drawCottonPaperBackdrop(ctx, logicalW, logicalH);

  const matrix = buildMonthMatrix(year, month, 'sunday', 'en', '2026-12-11');
  const holidays = getHolidayMapForYear(year, 'US');

  const padX = 68;
  const topY = 104;

  // Edition eyebrow
  ctx.fillStyle = accentHex;
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText(
    editionLabel ?? `EDITION ${String(month).padStart(2, '0')} · ${year}`,
    padX,
    topY
  );

  // Month title in editorial serif
  ctx.fillStyle = '#141413';
  ctx.font = '400 102px "Instrument Serif", Georgia, serif';
  ctx.fillText(matrix.monthName, padX, topY + 94);

  // Year numeral right-aligned
  ctx.fillStyle = '#78716C';
  ctx.font = '500 32px "JetBrains Mono", monospace';
  const yrStr = String(year);
  const yrW = ctx.measureText(yrStr).width;
  ctx.fillText(yrStr, logicalW - padX - yrW, topY + 90);

  // Crisp letterpress rule
  ctx.fillStyle = '#141413';
  ctx.fillRect(padX, topY + 122, logicalW - padX * 2, 3);
  ctx.fillStyle = accentHex;
  ctx.fillRect(padX, topY + 122, (logicalW - padX * 2) * 0.24, 3);

  // Weekday headers
  const gridLeft = padX;
  const gridW = logicalW - padX * 2;
  const colW = gridW / 7;
  const dowY = topY + 168;

  ctx.fillStyle = '#78716C';
  ctx.font = '600 19px "JetBrains Mono", monospace';
  matrix.shortWeekdayLabels.forEach((lbl, idx) => {
    ctx.fillText(lbl.toUpperCase(), gridLeft + idx * colW + 10, dowY);
  });

  // Calendar grid cells
  const gridTop = dowY + 20;
  const gridBottom = logicalH - 98;
  const rows = matrix.weeks.length;
  const rowH = (gridBottom - gridTop) / rows;

  matrix.weeks.forEach((wk, rIdx) => {
    wk.days.forEach((cell, cIdx) => {
      const cx = gridLeft + cIdx * colW;
      const cy = gridTop + rIdx * rowH;

      // Weekend sand shading
      if (cell.isWeekend && cell.inCurrentMonth) {
        ctx.fillStyle = '#F2EDE4';
        ctx.fillRect(cx, cy, colW, rowH);
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.68)';
        ctx.fillRect(cx, cy, colW, rowH);
      }

      // Today highlight
      if (cell.isToday && cell.inCurrentMonth) {
        ctx.fillStyle = '#FBF1EE';
        ctx.fillRect(cx, cy, colW, rowH);
        ctx.strokeStyle = accentHex;
        ctx.lineWidth = 3;
        ctx.strokeRect(cx + 1.5, cy + 1.5, colW - 3, rowH - 3);
      }

      // Hairline borders
      ctx.strokeStyle = '#DDD6CA';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cx, cy, colW, rowH);

      if (!cell.inCurrentMonth) return;

      const hol = holidays[cell.dateKey]?.[0];
      const note = sampleNotes[cell.day];

      ctx.fillStyle = hol || cell.isToday ? accentHex : '#141413';
      ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(String(cell.day), cx + 12, cy + 36);

      const labelText = note ?? hol?.name;
      if (labelText) {
        ctx.fillStyle = hol ? accentHex : '#57534E';
        ctx.font = '500 15px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(labelText.slice(0, 14), cx + 12, cy + rowH - 18);
      }
    });
  });

  // Outer crisp frame
  ctx.strokeStyle = '#141413';
  ctx.lineWidth = 2;
  ctx.strokeRect(gridLeft, gridTop, gridW, gridBottom - gridTop);

  // Folio footer
  ctx.fillStyle = '#8C867C';
  ctx.font = '500 16px "JetBrains Mono", monospace';
  ctx.fillText('US LETTER · 8.5 × 11 IN · VECTOR PRINT', padX, logicalH - 46);
  const brand = 'DAYPRESS.APP';
  const bw = ctx.measureText(brand).width;
  ctx.fillText(brand, logicalW - padX - bw, logicalH - 46);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Fine-art editorial architectural photograph (100% original procedural painting on canvas) */
export function createEditorialPhotoTexture(variant: 'courtyard' | 'horizon' | 'coastal' = 'courtyard'): THREE.CanvasTexture {
  const w = 1024;
  const h = 720;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  if (variant === 'courtyard') {
    // Warm sunlit terracotta courtyard arch with architectural shadow play
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#E9DFD2');
    sky.addColorStop(0.55, '#D9C2AC');
    sky.addColorStop(1, '#B88968');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Sunlit plaster wall
    ctx.fillStyle = '#E6D6C3';
    ctx.fillRect(0, 0, w, h);

    // Warm diagonal afternoon light beam
    const beam = ctx.createLinearGradient(0, 0, w * 0.85, h * 0.9);
    beam.addColorStop(0, 'rgba(255, 248, 236, 0.72)');
    beam.addColorStop(0.5, 'rgba(217, 157, 118, 0.25)');
    beam.addColorStop(1, 'rgba(84, 46, 30, 0.35)');
    ctx.fillStyle = beam;
    ctx.fillRect(0, 0, w, h);

    // Outer architectural niche
    ctx.fillStyle = '#C99070';
    ctx.beginPath();
    ctx.moveTo(w * 0.18, h);
    ctx.lineTo(w * 0.18, h * 0.42);
    ctx.arc(w * 0.5, h * 0.42, w * 0.32, Math.PI, 0, false);
    ctx.lineTo(w * 0.82, h);
    ctx.closePath();
    ctx.fill();

    // Inner recessed terracotta archway
    const archGrad = ctx.createLinearGradient(w * 0.28, h * 0.2, w * 0.74, h);
    archGrad.addColorStop(0, '#5A2F21');
    archGrad.addColorStop(0.55, '#8F4A33');
    archGrad.addColorStop(1, '#2D1A14');
    ctx.fillStyle = archGrad;
    ctx.beginPath();
    ctx.moveTo(w * 0.29, h);
    ctx.lineTo(w * 0.29, h * 0.48);
    ctx.arc(w * 0.5, h * 0.48, w * 0.21, Math.PI, 0, false);
    ctx.lineTo(w * 0.71, h);
    ctx.closePath();
    ctx.fill();

    // Deep sunlit doorway opening showing calm pale sky & golden sun disc
    ctx.fillStyle = '#F3E8D8';
    ctx.beginPath();
    ctx.moveTo(w * 0.39, h);
    ctx.lineTo(w * 0.39, h * 0.56);
    ctx.arc(w * 0.5, h * 0.56, w * 0.11, Math.PI, 0, false);
    ctx.lineTo(w * 0.61, h);
    ctx.closePath();
    ctx.fill();

    // Horizon ridge inside arch
    ctx.fillStyle = '#B86A4A';
    ctx.beginPath();
    ctx.moveTo(w * 0.39, h);
    ctx.lineTo(w * 0.39, h * 0.8);
    ctx.quadraticCurveTo(w * 0.5, h * 0.72, w * 0.61, h * 0.82);
    ctx.lineTo(w * 0.61, h);
    ctx.closePath();
    ctx.fill();

    // Architectural shadow cast across courtyard floor
    ctx.fillStyle = 'rgba(26, 18, 15, 0.28)';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.74);
    ctx.lineTo(w * 0.42, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
  } else if (variant === 'horizon') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#D7E0E4');
    grad.addColorStop(0.55, '#F0EAE0');
    grad.addColorStop(1, '#3D4F5C');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#FAF6EE';
    ctx.beginPath();
    ctx.arc(w * 0.72, h * 0.32, 86, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#4B606E';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.62);
    ctx.quadraticCurveTo(w * 0.32, h * 0.44, w * 0.62, h * 0.6);
    ctx.quadraticCurveTo(w * 0.82, h * 0.7, w, h * 0.56);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#1E2A32';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.78);
    ctx.quadraticCurveTo(w * 0.42, h * 0.65, w * 0.75, h * 0.79);
    ctx.lineTo(w, h * 0.72);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#EFECE4';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#2F5241';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.48, 220, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#C83E2B';
    ctx.beginPath();
    ctx.arc(w * 0.62, h * 0.38, 72, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine photographic film grain
  ctx.fillStyle = 'rgba(20,20,19,0.035)';
  for (let i = 0; i < 2400; i++) {
    ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Photo-Calendar base sheet (recessed gallery mat frame on top + refined monthly grid beneath) */
export function createPhotoCalendarSheetTexture(year = 2027, month = 2): THREE.CanvasTexture {
  const w = 1024;
  const h = 1280;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  drawCottonPaperBackdrop(ctx, w, h, '#FFFFFF');

  const padX = 72;
  const frameTop = 98;
  const frameW = w - padX * 2;
  const frameH = 590;

  // Recessed gallery mat frame indicator where the 3D photograph lands
  ctx.fillStyle = '#F2EEE6';
  ctx.fillRect(padX, frameTop, frameW, frameH);
  ctx.strokeStyle = '#DDD6CA';
  ctx.lineWidth = 2;
  ctx.strokeRect(padX, frameTop, frameW, frameH);

  // Caption beneath photo frame
  ctx.fillStyle = '#6E675F';
  ctx.font = 'italic 24px "Instrument Serif", Georgia, serif';
  ctx.fillText('Afternoon shadow along terracotta plaster — Oaxaca, 2027', padX, frameTop + frameH + 38);

  // Editorial month header
  const matrix = buildMonthMatrix(year, month, 'sunday', 'en');
  const headerY = frameTop + frameH + 108;
  ctx.fillStyle = '#141413';
  ctx.font = '400 72px "Instrument Serif", Georgia, serif';
  ctx.fillText(matrix.monthName, padX, headerY);

  ctx.fillStyle = '#C83E2B';
  ctx.font = '600 24px "JetBrains Mono", monospace';
  const yText = String(year);
  ctx.fillText(yText, w - padX - ctx.measureText(yText).width, headerY - 6);

  ctx.fillStyle = '#141413';
  ctx.fillRect(padX, headerY + 18, frameW, 2);

  // Compact minimalist monthly grid beneath photo
  const dowY = headerY + 54;
  const colW = frameW / 7;
  ctx.fillStyle = '#78716C';
  ctx.font = '600 17px "JetBrains Mono", monospace';
  matrix.shortWeekdayLabels.forEach((lbl, i) => {
    const t = lbl.toUpperCase();
    const tw = ctx.measureText(t).width;
    ctx.fillText(t, padX + i * colW + (colW - tw) / 2, dowY);
  });

  const gridTop = dowY + 18;
  const gridBottom = h - 78;
  const rowH = (gridBottom - gridTop) / matrix.weeks.length;

  matrix.weeks.forEach((wk, rIdx) => {
    wk.days.forEach((cell, cIdx) => {
      if (!cell.inCurrentMonth) return;
      const cx = padX + cIdx * colW;
      const cy = gridTop + rIdx * rowH;
      const num = String(cell.day);
      ctx.fillStyle = cell.day === 14 ? '#C83E2B' : '#141413';
      ctx.font = cell.day === 14 ? '700 26px "Plus Jakarta Sans", sans-serif' : '500 25px "Plus Jakarta Sans", sans-serif';
      const nw = ctx.measureText(num).width;
      ctx.fillText(num, cx + (colW - nw) / 2, cy + rowH * 0.58);
    });
  });

  ctx.fillStyle = '#9A948A';
  ctx.font = '500 15px "JetBrains Mono", monospace';
  ctx.fillText('300 DPI PHOTO EDITION · GALLERY MINIMAL', padX, h - 38);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** 4 Distinct floating template showcase card textures */
export function createTemplateShowcaseTexture(
  kind: 'annual' | 'notes' | 'photo' | 'swiss'
): THREE.CanvasTexture {
  const w = 768;
  const h = 960;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  drawCottonPaperBackdrop(ctx, w, h, kind === 'photo' ? '#FFFFFF' : '#FAF8F4');
  const pad = 52;

  if (kind === 'annual') {
    ctx.fillStyle = '#C83E2B';
    ctx.font = '600 16px "JetBrains Mono", monospace';
    ctx.fillText('ONE-PAGE ANNUAL · 2027', pad, 92);
    ctx.fillStyle = '#141413';
    ctx.font = '400 66px "Instrument Serif", Georgia, serif';
    ctx.fillText('2027 Overview', pad, 158);
    ctx.fillRect(pad, 178, w - pad * 2, 2);

    const cols = 3;
    const rows = 4;
    const gap = 22;
    const cw = (w - pad * 2 - gap * (cols - 1)) / cols;
    const ch = (h - 240 - gap * (rows - 1)) / rows;

    for (let m = 1; m <= 12; m++) {
      const col = (m - 1) % cols;
      const row = Math.floor((m - 1) / cols);
      const x = pad + col * (cw + gap);
      const y = 204 + row * (ch + gap);
      ctx.fillStyle = '#141413';
      ctx.font = '600 18px "Instrument Serif", Georgia, serif';
      ctx.fillText(getMonthName(m, 'en'), x, y + 18);
      ctx.fillStyle = '#C83E2B';
      ctx.fillRect(x, y + 25, cw, 1.5);

      const mat = buildMonthMatrix(2027, m, 'sunday', 'en');
      ctx.font = '500 11px "Plus Jakarta Sans", sans-serif';
      mat.weeks.forEach((wk, r) => {
        wk.days.forEach((c, cIdx) => {
          if (!c.inCurrentMonth) return;
          ctx.fillStyle = c.isWeekend ? '#8C867C' : '#141413';
          ctx.fillText(String(c.day), x + cIdx * (cw / 7) + 2, y + 46 + r * 18);
        });
      });
    }
  } else if (kind === 'notes') {
    ctx.fillStyle = '#2F5241';
    ctx.font = '600 16px "JetBrains Mono", monospace';
    ctx.fillText('MONTHLY + NOTES MARGIN', pad, 92);
    ctx.fillStyle = '#141413';
    ctx.font = '400 66px "Instrument Serif", Georgia, serif';
    ctx.fillText('March 2027', pad, 158);
    ctx.fillStyle = '#2F5241';
    ctx.fillRect(pad, 178, w - pad * 2, 2.5);

    // Calendar grid on top 58%, lined notes area below
    const gridW = w - pad * 2;
    const gridH = 420;
    const cellW = gridW / 7;
    const cellH = gridH / 5;
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 7; c++) {
        ctx.fillStyle = c === 0 || c === 6 ? '#F2EEE5' : '#FFFFFF';
        ctx.fillRect(pad + c * cellW, 206 + r * cellH, cellW, cellH);
        ctx.strokeStyle = '#DDD6CA';
        ctx.strokeRect(pad + c * cellW, 206 + r * cellH, cellW, cellH);
        const day = r * 7 + c;
        if (day >= 1 && day <= 31) {
          ctx.fillStyle = '#141413';
          ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
          ctx.fillText(String(day), pad + c * cellW + 8, 206 + r * cellH + 24);
        }
      }
    }

    // Lined notes block
    ctx.fillStyle = '#F4F0E8';
    ctx.fillRect(pad, 654, gridW, 236);
    ctx.strokeStyle = '#DDD6CA';
    ctx.strokeRect(pad, 654, gridW, 236);
    ctx.fillStyle = '#2F5241';
    ctx.font = '600 15px "JetBrains Mono", monospace';
    ctx.fillText('PRIORITIES & NOTES', pad + 20, 688);
    ctx.strokeStyle = '#D7D0C4';
    for (let l = 0; l < 5; l++) {
      ctx.beginPath();
      ctx.moveTo(pad + 20, 728 + l * 34);
      ctx.lineTo(pad + gridW - 20, 728 + l * 34);
      ctx.stroke();
    }
  } else if (kind === 'photo') {
    // Mini Photo Wall Calendar card
    const artTex = createEditorialPhotoTexture('horizon');
    ctx.drawImage(artTex.image as HTMLCanvasElement, pad, 86, w - pad * 2, 410);
    artTex.dispose();

    ctx.fillStyle = '#141413';
    ctx.font = '400 58px "Instrument Serif", Georgia, serif';
    ctx.fillText('January', pad, 566);
    ctx.fillStyle = '#C83E2B';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText('2027', w - pad - 56, 562);
    ctx.fillStyle = '#141413';
    ctx.fillRect(pad, 584, w - pad * 2, 2);

    const mat = buildMonthMatrix(2027, 1, 'sunday', 'en');
    const colW = (w - pad * 2) / 7;
    mat.weeks.forEach((wk, r) => {
      wk.days.forEach((c, ci) => {
        if (!c.inCurrentMonth) return;
        ctx.fillStyle = c.day === 1 ? '#C83E2B' : '#141413';
        ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(String(c.day), pad + ci * colW + 18, 636 + r * 52);
      });
    });
  } else {
    // Swiss Minimalist Shaded
    ctx.fillStyle = '#141413';
    ctx.font = '600 15px "JetBrains Mono", monospace';
    ctx.fillText('SWISS MINIMALIST · MONDAY START', pad, 92);
    ctx.font = '400 72px "Instrument Serif", Georgia, serif';
    ctx.fillText('April', pad, 168);
    ctx.fillStyle = '#B07D3B';
    ctx.fillRect(pad, 190, w - pad * 2, 3);

    const mat = buildMonthMatrix(2027, 4, 'monday', 'en');
    const colW = (w - pad * 2) / 7;
    const rowH = 112;
    mat.weeks.forEach((wk, r) => {
      wk.days.forEach((c, ci) => {
        const x = pad + ci * colW;
        const y = 230 + r * rowH;
        if (c.isWeekend) {
          ctx.fillStyle = '#EFE9DD';
          ctx.fillRect(x, y, colW, rowH);
        }
        if (!c.inCurrentMonth) return;
        ctx.fillStyle = '#141413';
        ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(String(c.day), x + 14, y + 40);
      });
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

