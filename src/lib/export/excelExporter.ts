import ExcelJS from 'exceljs';
import { buildMonthMatrix, getMonthName } from '../calendar/dateEngine';
import { getHolidayMapForYear } from '../calendar/holidays';
import type {
  CountryCode,
  LocaleCode,
  Orientation,
  PaperSizeId,
  WeekStart,
} from '../calendar/types';

export interface ExcelCalendarOptions {
  year: number;
  paperSize: PaperSizeId;
  orientation: Orientation;
  weekStartsOn: WeekStart;
  holidayCountry: CountryCode;
  shadeWeekends: boolean;
  locale?: LocaleCode;
}

function mapExcelPaperSize(paperSize: PaperSizeId): number {
  switch (paperSize) {
    case 'a4':
      return 9;
    case 'legal':
      return 5;
    case '11x17':
      return 17;
    default:
      return 1; // US Letter
  }
}

export async function generateExcelCalendarWorkbook(
  options: ExcelCalendarOptions
): Promise<Uint8Array> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Daypress Calendar Platform';
  wb.created = new Date();

  const holidaysByDate = getHolidayMapForYear(options.year, options.holidayCountry);

  const locale: LocaleCode = options.locale ?? 'en';

  for (let m = 1; m <= 12; m++) {
    const monthName = getMonthName(m, locale);
    const matrix = buildMonthMatrix(options.year, m, options.weekStartsOn, locale);
    const safeTabName = monthName.replace(/[\\/*?:[\]]/g, '').slice(0, 31) || `Month ${m}`;
    const ws = wb.addWorksheet(safeTabName, {
      pageSetup: {
        paperSize: mapExcelPaperSize(options.paperSize),
        orientation: options.orientation,
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 1,
        margins: {
          left: 0.4,
          right: 0.4,
          top: 0.45,
          bottom: 0.45,
          header: 0.2,
          footer: 0.2,
        },
      },
    });

    // Configure 7 equal columns
    ws.columns = Array.from({ length: 7 }, () => ({ width: 20 }));

    // Title Row
    ws.mergeCells('A1:G1');
    const titleCell = ws.getCell('A1');
    titleCell.value = `${monthName.toUpperCase()} ${options.year}`;
    titleCell.font = { name: 'Calibri', size: 22, bold: true, color: { argb: 'FF141413' } };
    titleCell.alignment = { vertical: 'middle', horizontal: 'left' };
    ws.getRow(1).height = 36;

    // Accent bar via bottom border
    for (let c = 1; c <= 7; c++) {
      ws.getCell(1, c).border = {
        bottom: { style: 'medium', color: { argb: 'FFC83E2B' } },
      };
    }

    // Weekday Header Row
    const headerRow = ws.getRow(2);
    headerRow.height = 24;
    matrix.weekdayLabels.forEach((label, idx) => {
      const cell = headerRow.getCell(idx + 1);
      cell.value = label.toUpperCase();
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF57534E' } };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFF5F2EC' },
      };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFD6D1C7' } },
        bottom: { style: 'thin', color: { argb: 'FF141413' } },
        left: { style: 'thin', color: { argb: 'FFD6D1C7' } },
        right: { style: 'thin', color: { argb: 'FFD6D1C7' } },
      };
    });

    // Calendar week rows
    matrix.weeks.forEach((week, wIdx) => {
      const rowNum = 3 + wIdx;
      const row = ws.getRow(rowNum);
      row.height = options.orientation === 'portrait' ? 92 : 70;

      week.days.forEach((day, dIdx) => {
        const cell = row.getCell(dIdx + 1);
        const dayHolidays = holidaysByDate[day.dateKey] ?? [];
        if (day.inCurrentMonth) {
          cell.value =
            dayHolidays.length > 0
              ? `${day.day}\n${dayHolidays.map((h) => h.name).join('\n')}`
              : day.day;
        } else {
          cell.value = '';
        }

        cell.font = {
          name: 'Calibri',
          size: 11,
          bold: dayHolidays.length > 0,
          color: { argb: dayHolidays.length > 0 ? 'FFC83E2B' : 'FF141413' },
        };
        cell.alignment = { vertical: 'top', horizontal: 'left', wrapText: true };

        if (options.shadeWeekends && day.isWeekend) {
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFF7F4EE' },
          };
        }

        cell.border = {
          top: { style: 'thin', color: { argb: 'FFD6D1C7' } },
          bottom: { style: 'thin', color: { argb: 'FFD6D1C7' } },
          left: { style: 'thin', color: { argb: 'FFD6D1C7' } },
          right: { style: 'thin', color: { argb: 'FFD6D1C7' } },
        };
      });
    });
  }

  const buffer = await wb.xlsx.writeBuffer();
  return new Uint8Array(buffer);
}
