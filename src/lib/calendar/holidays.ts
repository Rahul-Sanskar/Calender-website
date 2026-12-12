import { formatDateKey, getDaysInMonth } from './dateEngine';
import type { CountryCode, HolidayItem } from './types';

export interface CountryOption {
  code: CountryCode;
  name: string;
  flagLabel: string;
}

export const COUNTRY_OPTIONS: CountryOption[] = [
  { code: 'NONE', name: 'No Holidays', flagLabel: '—' },
  { code: 'US', name: 'United States', flagLabel: 'US' },
  { code: 'UK', name: 'United Kingdom', flagLabel: 'UK' },
  { code: 'CA', name: 'Canada', flagLabel: 'CA' },
  { code: 'AU', name: 'Australia', flagLabel: 'AU' },
  { code: 'IN', name: 'India', flagLabel: 'IN' },
  { code: 'ES', name: 'Spain', flagLabel: 'ES' },
  { code: 'DE', name: 'Germany', flagLabel: 'DE' },
  { code: 'FR', name: 'France', flagLabel: 'FR' },
  { code: 'PT', name: 'Portugal', flagLabel: 'PT' },
];

/** Anonymous Gregorian algorithm (Meeus/Jones/Butcher) for Western Easter Sunday */
export function getEasterSunday(year: number): { month: number; day: number } {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return { month, day };
}

function offsetDate(year: number, month: number, day: number, deltaDays: number) {
  const dt = new Date(Date.UTC(year, month - 1, day + deltaDays));
  return {
    year: dt.getUTCFullYear(),
    month: dt.getUTCMonth() + 1,
    day: dt.getUTCDate(),
  };
}

/** nth weekday in month (dow: 0=Sun..6=Sat, nth: 1..5 or -1 for last) */
function nthWeekday(year: number, month: number, dow: number, nth: number): number {
  if (nth > 0) {
    const firstDow = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    const diff = (dow - firstDow + 7) % 7;
    return 1 + diff + (nth - 1) * 7;
  }
  const lastDay = getDaysInMonth(year, month);
  const lastDow = new Date(Date.UTC(year, month - 1, lastDay)).getUTCDay();
  const diff = (lastDow - dow + 7) % 7;
  return lastDay - diff;
}

function makeHoliday(
  country: CountryCode,
  slug: string,
  name: string,
  year: number,
  month: number,
  day: number,
  type: HolidayItem['type'],
  description: string
): HolidayItem {
  return {
    id: `${country}-${slug}-${year}`,
    slug,
    name,
    date: formatDateKey(year, month, day),
    year,
    month,
    day,
    country,
    type,
    description,
  };
}

export function getHolidaysForYear(year: number, country: CountryCode): HolidayItem[] {
  if (country === 'NONE') return [];

  const easter = getEasterSunday(year);
  const goodFriday = offsetDate(year, easter.month, easter.day, -2);
  const easterMonday = offsetDate(year, easter.month, easter.day, 1);
  const ascension = offsetDate(year, easter.month, easter.day, 39);
  const whitMonday = offsetDate(year, easter.month, easter.day, 50);
  const corpusChristi = offsetDate(year, easter.month, easter.day, 60);

  const items: HolidayItem[] = [];
  const add = (
    slug: string,
    name: string,
    month: number,
    day: number,
    type: HolidayItem['type'],
    description: string
  ) => {
    items.push(makeHoliday(country, slug, name, year, month, day, type, description));
  };

  switch (country) {
    case 'US': {
      add('new-years-day', "New Year's Day", 1, 1, 'public', 'First day of the Gregorian calendar year.');
      add('mlk-day', 'Martin Luther King Jr. Day', 1, nthWeekday(year, 1, 1, 3), 'public', 'Third Monday of January honoring civil rights leader Dr. Martin Luther King Jr.');
      add('valentines-day', "Valentine's Day", 2, 14, 'observance', 'Annual celebration of affection and appreciation.');
      add('presidents-day', "Presidents' Day", 2, nthWeekday(year, 2, 1, 3), 'public', 'Third Monday of February celebrating US presidents.');
      add('st-patricks-day', "St. Patrick's Day", 3, 17, 'cultural', 'Cultural celebration of Irish heritage.');
      add('easter', 'Easter Sunday', easter.month, easter.day, 'observance', 'Spring festival observed across Christian traditions.');
      add('earth-day', 'Earth Day', 4, 22, 'observance', 'Global day dedicated to environmental stewardship.');
      add('mothers-day', "Mother's Day", 5, nthWeekday(year, 5, 0, 2), 'observance', 'Second Sunday in May honoring mothers.');
      add('memorial-day', 'Memorial Day', 5, nthWeekday(year, 5, 1, -1), 'public', 'Last Monday of May remembering fallen service members.');
      add('juneteenth', 'Juneteenth', 6, 19, 'public', 'Federal holiday commemorating the end of slavery in the United States.');
      add('fathers-day', "Father's Day", 6, nthWeekday(year, 6, 0, 3), 'observance', 'Third Sunday in June honoring fathers.');
      add('independence-day', 'Independence Day', 7, 4, 'public', 'National holiday commemorating the Declaration of Independence.');
      add('labor-day', 'Labor Day', 9, nthWeekday(year, 9, 1, 1), 'public', 'First Monday in September honoring workers.');
      add('columbus-day', 'Indigenous Peoples / Columbus Day', 10, nthWeekday(year, 10, 1, 2), 'public', 'Second Monday in October.');
      add('halloween', 'Halloween', 10, 31, 'cultural', 'Autumn observance celebrated on October 31.');
      add('veterans-day', 'Veterans Day', 11, 11, 'public', 'Federal holiday honoring military veterans.');
      const thanksgivingDay = nthWeekday(year, 11, 4, 4);
      add('thanksgiving', 'Thanksgiving Day', 11, thanksgivingDay, 'public', 'Fourth Thursday in November.');
      add('black-friday', 'Black Friday', 11, thanksgivingDay + 1, 'observance', 'Day following US Thanksgiving.');
      add('christmas-day', 'Christmas Day', 12, 25, 'public', 'Annual holiday celebrated on December 25.');
      break;
    }
    case 'UK': {
      add('new-years-day', "New Year's Day", 1, 1, 'public', 'UK bank holiday starting the calendar year.');
      add('good-friday', 'Good Friday', goodFriday.month, goodFriday.day, 'public', 'Friday before Easter Sunday.');
      add('easter-monday', 'Easter Monday', easterMonday.month, easterMonday.day, 'public', 'Bank holiday following Easter Sunday.');
      add('early-may-bank', 'Early May Bank Holiday', 5, nthWeekday(year, 5, 1, 1), 'public', 'First Monday in May.');
      add('spring-bank', 'Spring Bank Holiday', 5, nthWeekday(year, 5, 1, -1), 'public', 'Last Monday in May.');
      add('summer-bank', 'Summer Bank Holiday', 8, nthWeekday(year, 8, 1, -1), 'public', 'Last Monday in August (England, Wales, NI).');
      add('christmas-day', 'Christmas Day', 12, 25, 'public', 'National public holiday.');
      add('boxing-day', 'Boxing Day', 12, 26, 'public', 'Bank holiday following Christmas Day.');
      break;
    }
    case 'CA': {
      add('new-years-day', "New Year's Day", 1, 1, 'public', 'Statutory holiday across Canada.');
      add('family-day', 'Family Day', 2, nthWeekday(year, 2, 1, 3), 'public', 'Third Monday in February in most provinces.');
      add('good-friday', 'Good Friday', goodFriday.month, goodFriday.day, 'public', 'Statutory holiday before Easter.');
      // Victoria Day: Monday preceding May 25
      const may24 = new Date(Date.UTC(year, 4, 24));
      const vDiff = (may24.getUTCDay() + 6) % 7;
      add('victoria-day', 'Victoria Day', 5, 24 - vDiff, 'public', 'Monday preceding May 25.');
      add('canada-day', 'Canada Day', 7, 1, 'public', 'National day celebrating Canadian Confederation.');
      add('civic-holiday', 'Civic Holiday', 8, nthWeekday(year, 8, 1, 1), 'observance', 'First Monday in August.');
      add('labour-day', 'Labour Day', 9, nthWeekday(year, 9, 1, 1), 'public', 'First Monday in September.');
      add('truth-reconciliation', 'National Day for Truth & Reconciliation', 9, 30, 'public', 'Federal statutory day of remembrance.');
      add('thanksgiving-ca', 'Thanksgiving (Canada)', 10, nthWeekday(year, 10, 1, 2), 'public', 'Second Monday in October.');
      add('remembrance-day', 'Remembrance Day', 11, 11, 'public', 'National memorial day.');
      add('christmas-day', 'Christmas Day', 12, 25, 'public', 'Statutory holiday on December 25.');
      add('boxing-day', 'Boxing Day', 12, 26, 'public', 'Holiday following Christmas.');
      break;
    }
    case 'AU': {
      add('new-years-day', "New Year's Day", 1, 1, 'public', 'National public holiday.');
      add('australia-day', 'Australia Day', 1, 26, 'public', 'Official national day of Australia.');
      add('good-friday', 'Good Friday', goodFriday.month, goodFriday.day, 'public', 'Public holiday before Easter.');
      add('easter-monday', 'Easter Monday', easterMonday.month, easterMonday.day, 'public', 'Public holiday after Easter.');
      add('anzac-day', 'ANZAC Day', 4, 25, 'public', 'National day of remembrance.');
      add('kings-birthday', "King's Birthday", 6, nthWeekday(year, 6, 1, 2), 'public', 'Second Monday in June in most states.');
      add('christmas-day', 'Christmas Day', 12, 25, 'public', 'Public holiday on December 25.');
      add('boxing-day', 'Boxing Day', 12, 26, 'public', 'Public holiday on December 26.');
      break;
    }
    case 'IN': {
      add('new-years-day', "New Year's Day", 1, 1, 'observance', 'Start of the Gregorian calendar year.');
      add('makar-sankranti', 'Makar Sankranti / Pongal', 1, 14, 'cultural', 'Harvest festival celebrated across India.');
      add('republic-day', 'Republic Day', 1, 26, 'public', 'National holiday honoring the Constitution of India.');
      add('good-friday', 'Good Friday', goodFriday.month, goodFriday.day, 'public', 'Gazetted holiday before Easter.');
      add('may-day', 'Labour Day', 5, 1, 'observance', 'International Workers Day.');
      add('independence-day-in', 'Independence Day', 8, 15, 'public', 'National holiday commemorating independence.');
      add('gandhi-jayanti', 'Gandhi Jayanti', 10, 2, 'public', 'National holiday honoring Mahatma Gandhi.');
      add('christmas-day', 'Christmas Day', 12, 25, 'public', 'Gazetted holiday celebrated on December 25.');
      break;
    }
    case 'ES': {
      add('ano-nuevo', 'Año Nuevo', 1, 1, 'public', 'Festivo nacional de inicio de año.');
      add('epifania', 'Día de Reyes (Epifanía)', 1, 6, 'public', 'Festivo nacional el 6 de enero.');
      add('viernes-santo', 'Viernes Santo', goodFriday.month, goodFriday.day, 'public', 'Festivo nacional de Semana Santa.');
      add('dia-trabajo', 'Día del Trabajador', 5, 1, 'public', 'Fiesta del Trabajo.');
      add('asuncion', 'Asunción de la Virgen', 8, 15, 'public', 'Festivo nacional el 15 de agosto.');
      add('fiesta-nacional', 'Fiesta Nacional de España', 10, 12, 'public', 'Día de la Hispanidad.');
      add('todos-los-santos', 'Todos los Santos', 11, 1, 'public', 'Festivo nacional el 1 de noviembre.');
      add('constitucion', 'Día de la Constitución', 12, 6, 'public', 'Conmemoración de la Constitución de 1978.');
      add('inmaculada', 'Inmaculada Concepción', 12, 8, 'public', 'Festivo nacional el 8 de diciembre.');
      add('navidad', 'Navidad', 12, 25, 'public', 'Festivo nacional el 25 de diciembre.');
      break;
    }
    case 'DE': {
      add('neujahr', 'Neujahr', 1, 1, 'public', 'National holiday on January 1.');
      add('karfreitag', 'Karfreitag', goodFriday.month, goodFriday.day, 'public', 'Good Friday public holiday.');
      add('ostermontag', 'Ostermontag', easterMonday.month, easterMonday.day, 'public', 'Easter Monday.');
      add('tag-der-arbeit', 'Tag der Arbeit', 5, 1, 'public', 'Labour Day.');
      add('christi-himmelfahrt', 'Christi Himmelfahrt', ascension.month, ascension.day, 'public', 'Ascension Day.');
      add('pfingstmontag', 'Pfingstmontag', whitMonday.month, whitMonday.day, 'public', 'Whit Monday.');
      add('tag-der-einheit', 'Tag der Deutschen Einheit', 10, 3, 'public', 'German Unity Day.');
      add('weihnachten-1', '1. Weihnachtstag', 12, 25, 'public', 'Christmas Day.');
      add('weihnachten-2', '2. Weihnachtstag', 12, 26, 'public', 'Second Day of Christmas.');
      break;
    }
    case 'FR': {
      add('jour-de-lan', "Jour de l'An", 1, 1, 'public', "New Year's Day.");
      add('lundi-paques', 'Lundi de Pâques', easterMonday.month, easterMonday.day, 'public', 'Easter Monday.');
      add('fete-travail', 'Fête du Travail', 5, 1, 'public', 'Labour Day.');
      add('victoire-1945', 'Victoire 1945', 5, 8, 'public', 'VE Day.');
      add('ascension', 'Ascension', ascension.month, ascension.day, 'public', 'Ascension Day.');
      add('pentecote', 'Lundi de Pentecôte', whitMonday.month, whitMonday.day, 'public', 'Whit Monday.');
      add('fete-nationale', 'Fête Nationale', 7, 14, 'public', 'Bastille Day.');
      add('assomption', 'Assomption', 8, 15, 'public', 'Assumption Day.');
      add('toussaint', 'La Toussaint', 11, 1, 'public', "All Saints' Day.");
      add('armistice', 'Armistice 1918', 11, 11, 'public', 'Armistice Day.');
      add('noel', 'Noël', 12, 25, 'public', 'Christmas Day.');
      break;
    }
    case 'PT': {
      add('ano-novo-pt', 'Ano Novo', 1, 1, 'public', 'Feriado nacional de início de ano em Portugal.');
      add('sexta-feira-santa', 'Sexta-feira Santa', goodFriday.month, goodFriday.day, 'public', 'Good Friday national public holiday in Portugal.');
      add('pascoa-pt', 'Domingo de Páscoa', easter.month, easter.day, 'public', 'Easter Sunday national public holiday in Portugal.');
      add('dia-da-liberdade', 'Dia da Liberdade', 4, 25, 'public', 'Freedom Day commemorating the April 25, 1974 Carnation Revolution.');
      add('dia-do-trabalhador', 'Dia do Trabalhador', 5, 1, 'public', 'International Workers Day public holiday.');
      add('corpo-de-deus', 'Corpo de Deus', corpusChristi.month, corpusChristi.day, 'public', 'Corpus Christi national public holiday (60 days after Easter).');
      add('dia-de-portugal', 'Dia de Portugal', 6, 10, 'public', 'Day of Portugal, Camões, and the Portuguese Communities.');
      add('assuncao-pt', 'Assunção de Nossa Senhora', 8, 15, 'public', 'Assumption of Mary national public holiday.');
      add('implantacao-republica', 'Implantação da República', 10, 5, 'public', 'Republic Day commemorating the 1910 establishment of the Portuguese Republic.');
      add('todos-os-santos-pt', 'Dia de Todos os Santos', 11, 1, 'public', "All Saints' Day national public holiday.");
      add('restauracao-independencia', 'Restauração da Independência', 12, 1, 'public', 'Restoration of Independence Day commemorating December 1, 1640.');
      add('imaculada-conceicao', 'Imaculada Conceição', 12, 8, 'public', 'Immaculate Conception national public holiday.');
      add('natal-pt', 'Dia de Natal', 12, 25, 'public', 'Christmas Day national public holiday.');
      break;
    }
  }

  return items.sort((a, b) => a.date.localeCompare(b.date));
}

export function getHolidayMapForYear(
  year: number,
  country: CountryCode
): Record<string, HolidayItem[]> {
  const map: Record<string, HolidayItem[]> = {};
  for (const h of getHolidaysForYear(year, country)) {
    if (!map[h.date]) map[h.date] = [];
    map[h.date].push(h);
  }
  return map;
}

export function getMultiYearHolidayDates(
  slug: string,
  country: CountryCode,
  startYear: number,
  span = 10
): HolidayItem[] {
  const rows: HolidayItem[] = [];
  for (let y = startYear; y < startYear + span; y++) {
    const match = getHolidaysForYear(y, country).find((h) => h.slug === slug);
    if (match) rows.push(match);
  }
  return rows;
}
