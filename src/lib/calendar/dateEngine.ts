import type {
  CalendarDayCell,
  CalendarWeekRow,
  LocaleCode,
  MonthMatrix,
  WeekStart,
} from './types';

export interface CalendarLocaleOption {
  code: LocaleCode;
  name: string;
  nativeName: string;
  dir: 'ltr' | 'rtl';
  defaultWeekStart: WeekStart;
  notesHeading: string;
  weekLabel: string;
  wkShort: string;
  annualTitleSuffix: string;
}

export const CALENDAR_LOCALES: CalendarLocaleOption[] = [
  { code: 'en', name: 'English', nativeName: 'English', dir: 'ltr', defaultWeekStart: 'sunday', notesHeading: 'NOTES & PRIORITIES', weekLabel: 'Week', wkShort: 'WK', annualTitleSuffix: 'Calendar' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', dir: 'ltr', defaultWeekStart: 'monday', notesHeading: 'NOTAS Y PRIORIDADES', weekLabel: 'Semana', wkShort: 'SEM', annualTitleSuffix: 'Calendario' },
  { code: 'fr', name: 'French', nativeName: 'Français', dir: 'ltr', defaultWeekStart: 'monday', notesHeading: 'NOTES ET PRIORITÉS', weekLabel: 'Semaine', wkShort: 'SEM', annualTitleSuffix: 'Calendrier' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', dir: 'ltr', defaultWeekStart: 'monday', notesHeading: 'NOTIZEN & PRIORITÄTEN', weekLabel: 'Woche', wkShort: 'KW', annualTitleSuffix: 'Kalender' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', dir: 'ltr', defaultWeekStart: 'monday', notesHeading: 'NOTE E PRIORITÀ', weekLabel: 'Settimana', wkShort: 'SET', annualTitleSuffix: 'Calendario' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', dir: 'ltr', defaultWeekStart: 'sunday', notesHeading: 'NOTAS E PRIORIDADES', weekLabel: 'Semana', wkShort: 'SEM', annualTitleSuffix: 'Calendário' },
  { code: 'nl', name: 'Dutch', nativeName: 'Nederlands', dir: 'ltr', defaultWeekStart: 'monday', notesHeading: 'NOTITIES & PRIORITEITEN', weekLabel: 'Week', wkShort: 'WK', annualTitleSuffix: 'Kalender' },
  { code: 'sv', name: 'Swedish', nativeName: 'Svenska', dir: 'ltr', defaultWeekStart: 'monday', notesHeading: 'ANTECKNINGAR', weekLabel: 'Vecka', wkShort: 'V', annualTitleSuffix: 'Kalender' },
  { code: 'no', name: 'Norwegian', nativeName: 'Norsk', dir: 'ltr', defaultWeekStart: 'monday', notesHeading: 'NOTATER', weekLabel: 'Uke', wkShort: 'UKE', annualTitleSuffix: 'Kalender' },
  { code: 'da', name: 'Danish', nativeName: 'Dansk', dir: 'ltr', defaultWeekStart: 'monday', notesHeading: 'NOTER', weekLabel: 'Uge', wkShort: 'UGE', annualTitleSuffix: 'Kalender' },
  { code: 'fi', name: 'Finnish', nativeName: 'Suomi', dir: 'ltr', defaultWeekStart: 'monday', notesHeading: 'MUISTIINPANOT', weekLabel: 'Viikko', wkShort: 'VK', annualTitleSuffix: 'Kalenteri' },
  { code: 'pl', name: 'Polish', nativeName: 'Polski', dir: 'ltr', defaultWeekStart: 'monday', notesHeading: 'NOTATKI I PRIORYTETY', weekLabel: 'Tydzień', wkShort: 'TYD', annualTitleSuffix: 'Kalendarz' },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', dir: 'ltr', defaultWeekStart: 'monday', notesHeading: 'NOTLAR VE ÖNCELİKLER', weekLabel: 'Hafta', wkShort: 'HFT', annualTitleSuffix: 'Takvim' },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', dir: 'ltr', defaultWeekStart: 'monday', notesHeading: 'CATATAN & PRIORITAS', weekLabel: 'Minggu', wkShort: 'MGG', annualTitleSuffix: 'Kalender' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', dir: 'ltr', defaultWeekStart: 'monday', notesHeading: 'ЗАМЕТКИ И ПРИОРИТЕТЫ', weekLabel: 'Неделя', wkShort: 'НЕД', annualTitleSuffix: 'Календарь' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', dir: 'ltr', defaultWeekStart: 'sunday', notesHeading: 'नोट्स और प्राथमिकताएँ', weekLabel: 'सप्ताह', wkShort: 'स', annualTitleSuffix: 'कैलेंडर' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', dir: 'ltr', defaultWeekStart: 'sunday', notesHeading: 'メモ・予定', weekLabel: '週', wkShort: '週', annualTitleSuffix: 'カレンダー' },
  { code: 'zh', name: 'Chinese', nativeName: '中文', dir: 'ltr', defaultWeekStart: 'monday', notesHeading: '备忘与重点', weekLabel: '周', wkShort: '周', annualTitleSuffix: '日历' },
  { code: 'ko', name: 'Korean', nativeName: '한국어', dir: 'ltr', defaultWeekStart: 'sunday', notesHeading: '메모 및 일정', weekLabel: '주', wkShort: '주', annualTitleSuffix: '달력' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', dir: 'rtl', defaultWeekStart: 'saturday', notesHeading: 'ملاحظات وأولويات', weekLabel: 'أسبوع', wkShort: 'أ', annualTitleSuffix: 'تقويم' },
];

export const LOCALE_META: Record<LocaleCode, CalendarLocaleOption> = Object.fromEntries(
  CALENDAR_LOCALES.map((item) => [item.code, item])
) as Record<LocaleCode, CalendarLocaleOption>;

export function isValidLocale(code: string | null | undefined): code is LocaleCode {
  return Boolean(code && code in LOCALE_META);
}

export function isRtlLocale(locale: LocaleCode = 'en'): boolean {
  return (LOCALE_META[locale]?.dir ?? 'ltr') === 'rtl';
}

export function getLocaleMeta(locale: LocaleCode = 'en'): CalendarLocaleOption {
  return LOCALE_META[locale] ?? LOCALE_META.en;
}

export const MONTH_NAMES: Record<LocaleCode, string[]> = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  es: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'],
  fr: ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'],
  de: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
  it: ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'],
  pt: ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'],
  nl: ['Januari', 'Februari', 'Maart', 'April', 'Mei', 'Juni', 'Juli', 'Augustus', 'September', 'Oktober', 'November', 'December'],
  sv: ['Januari', 'Februari', 'Mars', 'April', 'Maj', 'Juni', 'Juli', 'Augusti', 'September', 'Oktober', 'November', 'December'],
  no: ['Januar', 'Februar', 'Mars', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Desember'],
  da: ['Januar', 'Februar', 'Marts', 'April', 'Maj', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'December'],
  fi: ['Tammikuu', 'Helmikuu', 'Maaliskuu', 'Huhtikuu', 'Toukokuu', 'Kesäkuu', 'Heinäkuu', 'Elokuu', 'Syyskuu', 'Lokakuu', 'Marraskuu', 'Joulukuu'],
  pl: ['Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień'],
  tr: ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'],
  id: ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'],
  ru: ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'],
  hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
  ja: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
  zh: ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'],
  ko: ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'],
  ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
};

export const MONTH_SLUGS: Record<'en' | 'es', string[]> = {
  en: ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'],
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
};

const WEEKDAY_NAMES_SUNDAY: Record<LocaleCode, string[]> = {
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  es: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
  fr: ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'],
  de: ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'],
  it: ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'],
  pt: ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'],
  nl: ['Zondag', 'Maandag', 'Dinsdag', 'Woensdag', 'Donderdag', 'Vrijdag', 'Zaterdag'],
  sv: ['Söndag', 'Måndag', 'Tisdag', 'Onsdag', 'Torsdag', 'Fredag', 'Lördag'],
  no: ['Søndag', 'Mandag', 'Tirsdag', 'Onsdag', 'Torsdag', 'Fredag', 'Lørdag'],
  da: ['Søndag', 'Mandag', 'Tirsdag', 'Onsdag', 'Torsdag', 'Fredag', 'Lørdag'],
  fi: ['Sunnuntai', 'Maanantai', 'Tiistai', 'Keskiviikko', 'Torstai', 'Perjantai', 'Lauantai'],
  pl: ['Niedziela', 'Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota'],
  tr: ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'],
  id: ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'],
  ru: ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'],
  hi: ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
  ja: ['日曜日', '月曜日', '火曜日', '水曜日', '木曜日', '金曜日', '土曜日'],
  zh: ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'],
  ko: ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'],
  ar: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
};

const WEEKDAY_SHORT_SUNDAY: Record<LocaleCode, string[]> = {
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  es: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'],
  fr: ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'],
  de: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'],
  it: ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'],
  pt: ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'],
  nl: ['Zo', 'Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za'],
  sv: ['Sön', 'Mån', 'Tis', 'Ons', 'Tor', 'Fre', 'Lör'],
  no: ['Søn', 'Man', 'Tir', 'Ons', 'Tor', 'Fre', 'Lør'],
  da: ['Søn', 'Man', 'Tir', 'Ons', 'Tor', 'Fre', 'Lør'],
  fi: ['Su', 'Ma', 'Ti', 'Ke', 'To', 'Pe', 'La'],
  pl: ['Nd', 'Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So'],
  tr: ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'],
  id: ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'],
  ru: ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'],
  hi: ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'],
  ja: ['日', '月', '火', '水', '木', '金', '土'],
  zh: ['日', '一', '二', '三', '四', '五', '六'],
  ko: ['일', '월', '화', '수', '목', '금', '토'],
  ar: ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'],
};

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function formatDateKey(year: number, month: number, day: number): string {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function getIsoWeekNumber(year: number, month: number, day: number): number {
  const date = new Date(Date.UTC(year, month - 1, day));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  return Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

export function getMonthNames(locale: LocaleCode = 'en'): string[] {
  return MONTH_NAMES[locale] ?? MONTH_NAMES.en;
}

export function getMonthName(month: number, locale: LocaleCode = 'en'): string {
  const list = MONTH_NAMES[locale] ?? MONTH_NAMES.en;
  return list[(month - 1 + 12) % 12];
}

export function getShortMonthName(month: number, locale: LocaleCode = 'en'): string {
  const name = getMonthName(month, locale);
  // Keep CJK / short native month names intact (e.g. 1月, 1월, 十二月)
  if (name.length <= 4) return name;
  return name.slice(0, 3);
}

export function getWeekdayLabels(
  weekStartsOn: WeekStart,
  locale: LocaleCode = 'en',
  short = false
): string[] {
  const table = short ? WEEKDAY_SHORT_SUNDAY : WEEKDAY_NAMES_SUNDAY;
  const base = table[locale] ?? table.en;
  if (weekStartsOn === 'monday') {
    return [...base.slice(1), base[0]];
  }
  if (weekStartsOn === 'saturday') {
    return [base[6], ...base.slice(0, 6)];
  }
  return [...base];
}

export function addMonths(year: number, month: number, delta: number): { year: number; month: number } {
  const zeroBased = year * 12 + (month - 1) + delta;
  const newYear = Math.floor(zeroBased / 12);
  const newMonth = ((zeroBased % 12) + 12) % 12 + 1;
  return { year: newYear, month: newMonth };
}

export function getMonthSequence(
  startYear: number,
  startMonth: number,
  count: number
): Array<{ year: number; month: number }> {
  const result: Array<{ year: number; month: number }> = [];
  for (let i = 0; i < count; i++) {
    result.push(addMonths(startYear, startMonth, i));
  }
  return result;
}

export function getTodayKey(): string {
  const now = new Date();
  return formatDateKey(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function buildMonthMatrix(
  year: number,
  month: number,
  weekStartsOn: WeekStart = 'sunday',
  locale: LocaleCode = 'en',
  todayKey?: string
): MonthMatrix {
  const resolvedTodayKey = todayKey ?? getTodayKey();
  const firstDayDate = new Date(Date.UTC(year, month - 1, 1));
  const firstDow = firstDayDate.getUTCDay(); // 0=Sun..6=Sat
  const offset =
    weekStartsOn === 'monday'
      ? (firstDow + 6) % 7
      : weekStartsOn === 'saturday'
        ? (firstDow + 1) % 7
        : firstDow;
  const daysInCurr = getDaysInMonth(year, month);

  const prev = addMonths(year, month, -1);
  const daysInPrev = getDaysInMonth(prev.year, prev.month);
  const next = addMonths(year, month, 1);

  const totalCells = Math.ceil((offset + daysInCurr) / 7) * 7;
  const cells: CalendarDayCell[] = [];

  for (let i = 0; i < totalCells; i++) {
    let cellYear = year;
    let cellMonth = month;
    let cellDay = i - offset + 1;
    let inCurrentMonth = true;

    if (cellDay <= 0) {
      cellYear = prev.year;
      cellMonth = prev.month;
      cellDay = daysInPrev + cellDay;
      inCurrentMonth = false;
    } else if (cellDay > daysInCurr) {
      cellYear = next.year;
      cellMonth = next.month;
      cellDay = cellDay - daysInCurr;
      inCurrentMonth = false;
    }

    const dow = new Date(Date.UTC(cellYear, cellMonth - 1, cellDay)).getUTCDay();
    const dateKey = formatDateKey(cellYear, cellMonth, cellDay);
    cells.push({
      dateKey,
      year: cellYear,
      month: cellMonth,
      day: cellDay,
      inCurrentMonth,
      isWeekend: dow === 0 || dow === 6,
      isToday: dateKey === resolvedTodayKey,
      dayOfWeek: dow,
    });
  }

  const weeks: CalendarWeekRow[] = [];
  for (let w = 0; w < cells.length; w += 7) {
    const slice = cells.slice(w, w + 7);
    // ISO-8601 defines a week's number by its Thursday
    const rep = slice.find((c) => c.dayOfWeek === 4) ?? slice[3];
    weeks.push({
      isoWeek: getIsoWeekNumber(rep.year, rep.month, rep.day),
      days: slice,
    });
  }

  return {
    year,
    month,
    monthName: getMonthName(month, locale),
    shortMonthName: getShortMonthName(month, locale),
    weekdayLabels: getWeekdayLabels(weekStartsOn, locale, false),
    shortWeekdayLabels: getWeekdayLabels(weekStartsOn, locale, true),
    weeks,
  };
}

export function getMonthSlug(month: number, locale: 'en' | 'es' = 'en'): string {
  return MONTH_SLUGS[locale][(month - 1 + 12) % 12];
}

export function parseMonthSlug(slug: string): number | null {
  const normalized = slug.toLowerCase().trim();
  const enIdx = MONTH_SLUGS.en.indexOf(normalized);
  if (enIdx !== -1) return enIdx + 1;
  const esIdx = MONTH_SLUGS.es.indexOf(normalized);
  if (esIdx !== -1) return esIdx + 1;
  const numeric = Number(normalized);
  if (Number.isInteger(numeric) && numeric >= 1 && numeric <= 12) return numeric;
  return null;
}

/** Build a 7-day weekly slice starting from the week containing (year, month, day) */
export function buildWeekSlice(
  year: number,
  month: number,
  day: number,
  weekStartsOn: WeekStart = 'sunday',
  locale: LocaleCode = 'en'
): {
  isoWeek: number;
  rangeLabel: string;
  weekdayLabels: string[];
  days: CalendarDayCell[];
} {
  const anchor = new Date(Date.UTC(year, month - 1, day));
  const dow = anchor.getUTCDay();
  const offset =
    weekStartsOn === 'monday'
      ? (dow + 6) % 7
      : weekStartsOn === 'saturday'
        ? (dow + 1) % 7
        : dow;
  const startUtc = new Date(Date.UTC(year, month - 1, day - offset));
  const todayKey = getTodayKey();

  const days: CalendarDayCell[] = [];
  for (let i = 0; i < 7; i++) {
    const dt = new Date(Date.UTC(startUtc.getUTCFullYear(), startUtc.getUTCMonth(), startUtc.getUTCDate() + i));
    const cy = dt.getUTCFullYear();
    const cm = dt.getUTCMonth() + 1;
    const cd = dt.getUTCDate();
    const cdow = dt.getUTCDay();
    const dateKey = formatDateKey(cy, cm, cd);
    days.push({
      dateKey,
      year: cy,
      month: cm,
      day: cd,
      inCurrentMonth: cm === month,
      isWeekend: cdow === 0 || cdow === 6,
      isToday: dateKey === todayKey,
      dayOfWeek: cdow,
    });
  }

  const first = days[0];
  const last = days[6];
  const rangeLabel =
    first.month === last.month
      ? `${getShortMonthName(first.month, locale)} ${first.day}–${last.day}, ${last.year}`
      : `${getShortMonthName(first.month, locale)} ${first.day} – ${getShortMonthName(last.month, locale)} ${last.day}, ${last.year}`;

  const isoRep = days.find((d) => d.dayOfWeek === 4) ?? days[3];
  return {
    isoWeek: getIsoWeekNumber(isoRep.year, isoRep.month, isoRep.day),
    rangeLabel,
    weekdayLabels: getWeekdayLabels(weekStartsOn, locale, false),
    days,
  };
}
