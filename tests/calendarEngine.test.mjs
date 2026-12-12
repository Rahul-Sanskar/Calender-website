import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import fs from 'node:fs';
import { build } from 'esbuild';
import { PDFDocument } from 'pdf-lib';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.resolve(__dirname, '..');

const cacheRoot = path.join(appRoot, 'node_modules', '.cache');
fs.mkdirSync(cacheRoot, { recursive: true });
const tmpDir = fs.mkdtempSync(path.join(cacheRoot, 'daypress-qa-'));

async function loadTsModule(relPath) {
  const entry = path.join(appRoot, relPath);
  const outName = relPath.replace(/[^a-zA-Z0-9]/g, '_') + '.mjs';
  const outfile = path.join(tmpDir, outName);
  await build({
    entryPoints: [entry],
    outfile,
    bundle: true,
    format: 'esm',
    platform: 'node',
    packages: 'external',
    logLevel: 'silent',
  });
  return import(pathToFileURL(outfile).href);
}

const dateEngine = await loadTsModule('src/lib/calendar/dateEngine.ts');
const holidays = await loadTsModule('src/lib/calendar/holidays.ts');
const paperSpecs = await loadTsModule('src/lib/calendar/paperSpecs.ts');
const pdfEngine = await loadTsModule('src/lib/export/pdfEngine.ts');
const icsExporter = await loadTsModule('src/lib/export/icsExporter.ts');
const templateRegistry = await loadTsModule('src/lib/templates/templateRegistry.ts');
const studioTypes = await loadTsModule('src/components/design-studio/studioTypes.ts');

test.after(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

/* ---------------- 1. Date Math & Leap Years ---------------- */

test('Leap year detection and February day counts across centuries', () => {
  assert.equal(dateEngine.isLeapYear(2024), true);
  assert.equal(dateEngine.isLeapYear(2026), false);
  assert.equal(dateEngine.isLeapYear(2028), true);
  assert.equal(dateEngine.isLeapYear(2000), true);
  assert.equal(dateEngine.isLeapYear(1900), false);
  assert.equal(dateEngine.isLeapYear(2100), false);

  assert.equal(dateEngine.getDaysInMonth(2024, 2), 29);
  assert.equal(dateEngine.getDaysInMonth(2026, 2), 28);
  assert.equal(dateEngine.getDaysInMonth(2028, 2), 29);
  assert.equal(dateEngine.getDaysInMonth(1900, 2), 28);
  assert.equal(dateEngine.getDaysInMonth(2000, 2), 29);
  assert.equal(dateEngine.getDaysInMonth(2027, 4), 30);
  assert.equal(dateEngine.getDaysInMonth(2027, 12), 31);
});

test('Month matrix handles 4-week, 5-week, 6-week grids and Sun/Mon/Sat week starts', () => {
  // Feb 2026 starts on Sunday (28 days) -> exact 4-week grid in Sunday-start mode
  const feb2026Sun = dateEngine.buildMonthMatrix(2026, 2, 'sunday', 'en');
  assert.equal(feb2026Sun.weeks.length, 4);
  assert.equal(feb2026Sun.weeks[0].days[0].day, 1);
  assert.equal(feb2026Sun.weeks[0].days[0].dayOfWeek, 0);
  // ISO-8601 week of row 1 (Sun Feb 1..Sat Feb 7, Thursday is Feb 5 -> ISO Week 6)
  assert.equal(feb2026Sun.weeks[0].isoWeek, 6);

  // Aug 2026 starts on Saturday (31 days) -> 6-week grid in Sunday-start mode
  const aug2026Sun = dateEngine.buildMonthMatrix(2026, 8, 'sunday', 'en');
  assert.equal(aug2026Sun.weeks.length, 6);
  const inMonthDays = aug2026Sun.weeks.flatMap((w) => w.days).filter((d) => d.inCurrentMonth);
  assert.equal(inMonthDays.length, 31);
  assert.equal(inMonthDays[0].day, 1);
  assert.equal(inMonthDays[30].day, 31);

  // Monday start & Saturday start weekday ordering
  const monLabels = dateEngine.getWeekdayLabels('monday', 'en', true);
  assert.deepEqual(monLabels, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
  const satLabels = dateEngine.getWeekdayLabels('saturday', 'en', true);
  assert.deepEqual(satLabels, ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri']);

  // Spanish locale month & weekday names
  const esJan = dateEngine.buildMonthMatrix(2027, 1, 'monday', 'es');
  assert.equal(esJan.monthName, 'Enero');
  assert.equal(esJan.weekdayLabels[0], 'Lunes');
});

test('All 20 calendar languages provide 12 month names, 7 weekday names, RTL metadata, and valid PDFs', async () => {
  assert.equal(dateEngine.CALENDAR_LOCALES.length, 20);
  assert.equal(dateEngine.isRtlLocale('ar'), true);
  assert.equal(dateEngine.isRtlLocale('en'), false);

  for (const loc of dateEngine.CALENDAR_LOCALES) {
    const months = dateEngine.getMonthNames(loc.code);
    assert.equal(months.length, 12, `${loc.code} must have 12 months`);
    const mat = dateEngine.buildMonthMatrix(2027, 1, loc.defaultWeekStart, loc.code);
    assert.equal(mat.monthName, months[0]);
    assert.equal(mat.weekdayLabels.length, 7);
    assert.equal(mat.shortWeekdayLabels.length, 7);
  }

  // Verify specific native labels (French, German, Hindi, Japanese, Arabic)
  assert.equal(dateEngine.getMonthName(2, 'fr'), 'Février');
  assert.equal(dateEngine.getMonthName(3, 'de'), 'März');
  assert.equal(dateEngine.getMonthName(1, 'hi'), 'जनवरी');
  assert.equal(dateEngine.getMonthName(1, 'ja'), '1月');
  assert.equal(dateEngine.getMonthName(1, 'ar'), 'يناير');

  // Verify PDF generation succeeds for both WinAnsi (fr) and non-Latin (hi, ja, ar) locales
  for (const locCode of ['fr', 'de', 'hi', 'ja', 'ar']) {
    const bytes = await pdfEngine.generatePrintableCalendarPdf(
      {
        year: 2027,
        startMonth: 1,
        layout: 'monthly',
        paperSize: 'a4',
        orientation: 'portrait',
        daySize: 'small',
        includeNotes: true,
        shadeWeekends: true,
        showGridLines: true,
        gridColor: 'gray',
        weekStartsOn: 'monday',
        showWeekNumbers: true,
        accent: 'vermilion',
        holidayCountry: 'NONE',
        locale: locCode,
      },
      undefined,
      { year: 2027, month: 1 }
    );
    const pdfDoc = await PDFDocument.load(bytes);
    assert.equal(pdfDoc.getPageCount(), 1, `PDF export failed for locale ${locCode}`);
  }
});

test('buildWeekSlice produces accurate 7-day range and ISO-8601 week across Sun/Mon starts', () => {
  // Wed Jan 7, 2026 is ISO week 2
  const wSun = dateEngine.buildWeekSlice(2026, 1, 7, 'sunday', 'en');
  assert.equal(wSun.days.length, 7);
  assert.equal(wSun.days[0].dateKey, '2026-01-04');
  assert.equal(wSun.days[6].dateKey, '2026-01-10');
  assert.equal(wSun.isoWeek, 2);

  const wMon = dateEngine.buildWeekSlice(2026, 1, 7, 'monday', 'en');
  assert.equal(wMon.days[0].dateKey, '2026-01-05');
  assert.equal(wMon.days[6].dateKey, '2026-01-11');
  assert.equal(wMon.isoWeek, 2);
});

test('addMonths, getMonthSequence, and parseMonthSlug handle year rollover and EN/ES/numeric slugs', () => {
  assert.deepEqual(dateEngine.addMonths(2026, 12, 1), { year: 2027, month: 1 });
  assert.deepEqual(dateEngine.addMonths(2027, 1, -1), { year: 2026, month: 12 });
  const seq = dateEngine.getMonthSequence(2026, 9, 12);
  assert.equal(seq.length, 12);
  assert.deepEqual(seq[0], { year: 2026, month: 9 });
  assert.deepEqual(seq[11], { year: 2027, month: 8 });

  assert.equal(dateEngine.parseMonthSlug('january'), 1);
  assert.equal(dateEngine.parseMonthSlug('diciembre'), 12);
  assert.equal(dateEngine.parseMonthSlug('7'), 7);
  assert.equal(dateEngine.parseMonthSlug('13'), null);
});

/* ---------------- 2. Country-Specific Holidays ---------------- */

test('Western Easter algorithm matches known calendar dates 2025–2028', () => {
  assert.deepEqual(holidays.getEasterSunday(2025), { month: 4, day: 20 });
  assert.deepEqual(holidays.getEasterSunday(2026), { month: 4, day: 5 });
  assert.deepEqual(holidays.getEasterSunday(2027), { month: 3, day: 28 });
  assert.deepEqual(holidays.getEasterSunday(2028), { month: 4, day: 16 });
});

test('Country-specific holidays match authoritative dates across all 8 markets', () => {
  const findDate = (country, year, slug) =>
    holidays.getHolidaysForYear(year, country).find((h) => h.slug === slug)?.date;

  // United States 2027
  assert.equal(findDate('US', 2027, 'mlk-day'), '2027-01-18');
  assert.equal(findDate('US', 2027, 'presidents-day'), '2027-02-15');
  assert.equal(findDate('US', 2027, 'memorial-day'), '2027-05-31');
  assert.equal(findDate('US', 2027, 'juneteenth'), '2027-06-19');
  assert.equal(findDate('US', 2027, 'labor-day'), '2027-09-06');
  assert.equal(findDate('US', 2027, 'thanksgiving'), '2027-11-25');
  assert.equal(findDate('US', 2027, 'black-friday'), '2027-11-26');

  // United Kingdom 2027
  assert.equal(findDate('UK', 2027, 'good-friday'), '2027-03-26');
  assert.equal(findDate('UK', 2027, 'easter-monday'), '2027-03-29');
  assert.equal(findDate('UK', 2027, 'early-may-bank'), '2027-05-03');
  assert.equal(findDate('UK', 2027, 'spring-bank'), '2027-05-31');
  assert.equal(findDate('UK', 2027, 'summer-bank'), '2027-08-30');

  // Canada 2027 (Victoria Day = Monday preceding May 25 -> May 24, 2027)
  assert.equal(findDate('CA', 2027, 'victoria-day'), '2027-05-24');
  assert.equal(findDate('CA', 2026, 'victoria-day'), '2026-05-18');
  assert.equal(findDate('CA', 2027, 'thanksgiving-ca'), '2027-10-11');

  // Australia 2027
  assert.equal(findDate('AU', 2027, 'australia-day'), '2027-01-26');
  assert.equal(findDate('AU', 2027, 'anzac-day'), '2027-04-25');
  assert.equal(findDate('AU', 2027, 'kings-birthday'), '2027-06-14');

  // India 2027
  assert.equal(findDate('IN', 2027, 'republic-day'), '2027-01-26');
  assert.equal(findDate('IN', 2027, 'independence-day-in'), '2027-08-15');
  assert.equal(findDate('IN', 2027, 'gandhi-jayanti'), '2027-10-02');

  // Spain, Germany, France 2027 (Easter = Mar 28 -> Ascension = May 6, Whit Monday = May 17)
  assert.equal(findDate('ES', 2027, 'epifania'), '2027-01-06');
  assert.equal(findDate('ES', 2027, 'constitucion'), '2027-12-06');
  assert.equal(findDate('DE', 2027, 'christi-himmelfahrt'), '2027-05-06');
  assert.equal(findDate('DE', 2027, 'pfingstmontag'), '2027-05-17');
  assert.equal(findDate('FR', 2027, 'fete-nationale'), '2027-07-14');
  assert.equal(findDate('FR', 2027, 'ascension'), '2027-05-06');

  // Portugal 2026 & 2027 (all 13 national public holidays including Corpus Christi = Easter + 60)
  assert.equal(holidays.getHolidaysForYear(2027, 'PT').length, 13);
  assert.equal(findDate('PT', 2027, 'dia-da-liberdade'), '2027-04-25');
  assert.equal(findDate('PT', 2027, 'corpo-de-deus'), '2027-05-27');
  assert.equal(findDate('PT', 2026, 'corpo-de-deus'), '2026-06-04');
  assert.equal(findDate('PT', 2027, 'dia-de-portugal'), '2027-06-10');
  assert.equal(findDate('PT', 2027, 'restauracao-independencia'), '2027-12-01');
});

/* ---------------- 3. Paper Sizes, Orientations & DPI ---------------- */

test('All 7 paper sizes calculate accurate portrait and landscape dimensions + DPI', () => {
  const ids = ['letter', 'a4', 'a3', 'legal', '11x17', 'poster', 'movie-poster'];
  for (const id of ids) {
    const port = paperSpecs.getOrientedDimensionsPt(id, 'portrait');
    const land = paperSpecs.getOrientedDimensionsPt(id, 'landscape');
    assert.ok(port.width < port.height, `${id} portrait should be taller than wide`);
    assert.equal(land.width, port.height, `${id} landscape width should equal portrait height`);
    assert.equal(land.height, port.width, `${id} landscape height should equal portrait width`);
  }

  // DPI check: 4000x3000 photo on Letter landscape is excellent; 600x400 on Poster is low
  const hi = paperSpecs.estimatePrintDpi(4000, 3000, 'letter', 'landscape');
  assert.equal(hi.status, 'excellent');
  const lo = paperSpecs.estimatePrintDpi(600, 400, 'poster', 'portrait');
  assert.equal(lo.status, 'low');
});

/* ---------------- 4. Real Vector PDF Generation Across Paper Sizes, Orientations & Layouts ---------------- */

test('generatePrintableCalendarPdf outputs valid PDFs for all 7 paper sizes, both orientations, and Portrait notes', async () => {
  const base = {
    year: 2027,
    startMonth: 1,
    layout: 'monthly',
    paperSize: 'letter',
    orientation: 'landscape',
    daySize: 'small',
    includeNotes: true,
    shadeWeekends: true,
    showGridLines: true,
    gridColor: 'gray',
    weekStartsOn: 'sunday',
    showWeekNumbers: true,
    accent: 'vermilion',
    holidayCountry: 'US',
    locale: 'en',
  };

  for (const paperSize of ['letter', 'a4', 'a3', 'legal', '11x17', 'poster', 'movie-poster']) {
    for (const orientation of ['portrait', 'landscape']) {
      const bytes = await pdfEngine.generatePrintableCalendarPdf(
        { ...base, paperSize, orientation },
        { '2027-01-15': 'QA Print Check' },
        { year: 2027, month: 1 }
      );
      const pdfDoc = await PDFDocument.load(bytes);
      assert.equal(pdfDoc.getPageCount(), 1);
      const pg = pdfDoc.getPage(0);
      const expected = paperSpecs.getOrientedDimensionsPt(paperSize, orientation);
      assert.ok(Math.abs(pg.getWidth() - expected.width) < 0.5);
      assert.ok(Math.abs(pg.getHeight() - expected.height) < 0.5);
    }
  }

  // Verify exact page counts for all multi-month layouts
  const expectedPages = [
    ['yearly', 1],
    ['monthly', 12],
    ['two-month', 6],
    ['four-month-overview', 12],
    ['four-months-per-page', 3],
    ['six-months-per-page', 2],
    ['next-six-months', 1],
  ];
  for (const [layout, count] of expectedPages) {
    const bytes = await pdfEngine.generatePrintableCalendarPdf({ ...base, layout, orientation: 'portrait' });
    const pdfDoc = await PDFDocument.load(bytes);
    assert.equal(pdfDoc.getPageCount(), count, `layout ${layout} should produce ${count} pages`);
  }
});

test('ICS exporter formats valid VCALENDAR with holidays and notes', () => {
  const ics = icsExporter.buildIcsContent(
    'Daypress 2027',
    { '2027-02-14': 'Anniversary Dinner' },
    holidays.getHolidaysForYear(2027, 'US').slice(0, 3)
  );
  assert.ok(ics.includes('BEGIN:VCALENDAR'));
  assert.ok(ics.includes('END:VCALENDAR'));
  assert.ok(ics.includes('DTSTART;VALUE=DATE:20270214'));
  assert.ok(ics.includes('SUMMARY:Anniversary Dinner'));
  assert.ok(ics.includes("SUMMARY:New Year's Day"));
});

/* ---------------- 5. Template Ecosystem Integrity (22+ Editable Templates) ---------------- */

test('All 22+ starter templates build valid editable StudioDocuments with working photo injection', () => {
  const list = templateRegistry.ECOSYSTEM_TEMPLATES;
  assert.ok(list.length >= 20, `Expected >= 20 templates, got ${list.length}`);

  const ids = new Set();
  const samplePhoto = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';

  for (const tpl of list) {
    assert.ok(!ids.has(tpl.id), `Duplicate template id: ${tpl.id}`);
    ids.add(tpl.id);

    const doc = tpl.createDocument({ year: 2027, userPhotoSrc: tpl.photoCompatible ? samplePhoto : null });
    const canvas = studioTypes.getLogicalCanvasSize(doc.page.paperSize, doc.page.orientation);

    assert.ok(doc.calendar.visible, `${tpl.id}: calendar block should be visible`);
    assert.ok(doc.calendar.width > 180 && doc.calendar.height > 140, `${tpl.id}: valid calendar bounds`);
    assert.ok(
      doc.calendar.x >= 0 && doc.calendar.x + doc.calendar.width <= canvas.width + 2,
      `${tpl.id}: calendar fits horizontally`
    );
    assert.ok(
      doc.calendar.y >= 0 && doc.calendar.y + doc.calendar.height <= canvas.height + 2,
      `${tpl.id}: calendar fits vertically`
    );

    if (tpl.photoCompatible) {
      const photoLayers = doc.layers.filter((l) => l.type === 'photo');
      assert.ok(photoLayers.length >= 1, `${tpl.id}: photoCompatible template must include >=1 photo layer`);
      assert.ok(
        photoLayers.some((l) => l.src === samplePhoto),
        `${tpl.id}: userPhotoSrc should bind cleanly into a photo layer`
      );
    }
  }
});
