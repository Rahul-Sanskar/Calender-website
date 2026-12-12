import type { CountryCode, PaperSizeId, WeekStart } from '../calendar/types';

export interface CountryMarketSpec {
  slug: string;
  code: CountryCode;
  name: string;
  demonym: string;
  defaultPaper: PaperSizeId;
  paperLabel: string;
  weekStartsOn: WeekStart;
  fiscalWindow: string;
  summary: string;
  printingNote: string;
}

export const COUNTRY_MARKETS: CountryMarketSpec[] = [
  {
    slug: 'us',
    code: 'US',
    name: 'United States',
    demonym: 'US',
    defaultPaper: 'letter',
    paperLabel: 'US Letter (8.5 × 11 in)',
    weekStartsOn: 'sunday',
    fiscalWindow: 'October 1 – September 30 (Federal)',
    summary:
      'Complete United States federal holidays and cultural observances with Sunday-start grids formatted for US Letter and Legal paper.',
    printingNote:
      'US printers default to 8.5 × 11 inch US Letter stock. Enable “Actual Size” or “100%” in your print dialog to keep day cells razor sharp.',
  },
  {
    slug: 'uk',
    code: 'UK',
    name: 'United Kingdom',
    demonym: 'UK',
    defaultPaper: 'a4',
    paperLabel: 'ISO A4 (210 × 297 mm)',
    weekStartsOn: 'monday',
    fiscalWindow: 'April 6 – April 5 (Tax Year)',
    summary:
      'UK Bank Holidays for England, Wales, and Northern Ireland formatted on ISO A4 sheets with Monday-first calendar weeks.',
    printingNote:
      'Configured for standard ISO A4 (210 × 297 mm) home and office paper with Monday–Sunday week alignment used across the United Kingdom.',
  },
  {
    slug: 'ca',
    code: 'CA',
    name: 'Canada',
    demonym: 'Canadian',
    defaultPaper: 'letter',
    paperLabel: 'US Letter (8.5 × 11 in)',
    weekStartsOn: 'sunday',
    fiscalWindow: 'April 1 – March 31 (Federal)',
    summary:
      'Canadian statutory and national holidays including Victoria Day, Canada Day, Labour Day, and Canadian Thanksgiving in October.',
    printingNote:
      'Formatted for North American Letter (8.5 × 11 in) paper with instant switching to A4 or Monday-start layouts when needed.',
  },
  {
    slug: 'au',
    code: 'AU',
    name: 'Australia',
    demonym: 'Australian',
    defaultPaper: 'a4',
    paperLabel: 'ISO A4 (210 × 297 mm)',
    weekStartsOn: 'monday',
    fiscalWindow: 'July 1 – June 30 (Australian Financial Year)',
    summary:
      'Australian national public holidays including Australia Day, ANZAC Day, Good Friday, Easter Monday, and King’s Birthday.',
    printingNote:
      'Sized for standard ISO A4 paper with Monday-first weeks and optional ISO week numbers for Australian schools and offices.',
  },
  {
    slug: 'in',
    code: 'IN',
    name: 'India',
    demonym: 'Indian',
    defaultPaper: 'a4',
    paperLabel: 'ISO A4 (210 × 297 mm)',
    weekStartsOn: 'monday',
    fiscalWindow: 'April 1 – March 31 (Indian Financial Year)',
    summary:
      'Indian national and gazetted holidays including Republic Day, Independence Day, Gandhi Jayanti, Good Friday, and Christmas Day.',
    printingNote:
      'Optimized for ISO A4 paper commonly used in Indian offices, schools, and print shops, with instant Apr–Mar fiscal calendar links.',
  },
  {
    slug: 'es',
    code: 'ES',
    name: 'Spain',
    demonym: 'Spanish',
    defaultPaper: 'a4',
    paperLabel: 'ISO A4 (210 × 297 mm)',
    weekStartsOn: 'monday',
    fiscalWindow: 'January 1 – December 31',
    summary:
      'Spanish national public holidays (festivos nacionales) including Epifanía, Viernes Santo, Fiesta Nacional, and Día de la Constitución.',
    printingNote:
      'Prepared in ISO A4 with Monday–Sunday week grids; also available in full Spanish language at /es.',
  },
  {
    slug: 'de',
    code: 'DE',
    name: 'Germany',
    demonym: 'German',
    defaultPaper: 'a4',
    paperLabel: 'DIN A4 (210 × 297 mm)',
    weekStartsOn: 'monday',
    fiscalWindow: 'January 1 – December 31',
    summary:
      'German national public holidays (Feiertage) including Karfreitag, Ostermontag, Christi Himmelfahrt, Pfingstmontag, and Tag der Deutschen Einheit.',
    printingNote:
      'Formatted for DIN A4 sheets with Monday-first weeks and ISO-8601 week numbering (Kalenderwochen).',
  },
  {
    slug: 'fr',
    code: 'FR',
    name: 'France',
    demonym: 'French',
    defaultPaper: 'a4',
    paperLabel: 'ISO A4 (210 × 297 mm)',
    weekStartsOn: 'monday',
    fiscalWindow: 'January 1 – December 31',
    summary:
      'French public holidays (jours fériés) including Jour de l’An, Lundi de Pâques, Fête du Travail, Victoire 1945, and Fête Nationale (14 Juillet).',
    printingNote:
      'Sized for ISO A4 paper with European Monday-start grids and clean print margins.',
  },
  {
    slug: 'pt',
    code: 'PT',
    name: 'Portugal',
    demonym: 'Portuguese',
    defaultPaper: 'a4',
    paperLabel: 'ISO A4 (210 × 297 mm)',
    weekStartsOn: 'monday',
    fiscalWindow: 'January 1 – December 31',
    summary:
      'All 13 Portuguese national public holidays (feriados nacionais) including Dia da Liberdade (25 de Abril), Corpo de Deus, Dia de Portugal (10 de Junho), and Restauração da Independência.',
    printingNote:
      'Formatted for standard ISO A4 (210 × 297 mm) sheets with Monday-first weeks and optional Portuguese month and weekday names.',
  },
];

export function getCountryMarketBySlug(slug: string): CountryMarketSpec | undefined {
  return COUNTRY_MARKETS.find((c) => c.slug === slug.toLowerCase());
}
