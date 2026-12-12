import { getOrientedDimensionsPt } from '../../lib/calendar/paperSpecs';
import { bytesToBlob, triggerFileDownload } from '../../lib/export/icsExporter';
import type { Orientation } from '../../lib/calendar/types';
import type { StudioPaperSizeId } from './studioTypes';

export async function downloadStudioPng(dataUrl: string, docName: string): Promise<void> {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  const safeName = docName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'daypress-design';
  triggerFileDownload(blob, `${safeName}.png`);
}

export async function downloadStudioPdf(
  dataUrl: string,
  paperSize: StudioPaperSizeId,
  orientation: Orientation,
  docName: string
): Promise<void> {
  const { PDFDocument } = await import('pdf-lib');
  const doc = await PDFDocument.create();
  const dims = getOrientedDimensionsPt(paperSize, orientation);
  const page = doc.addPage([dims.width, dims.height]);

  const res = await fetch(dataUrl);
  const pngBytes = new Uint8Array(await res.arrayBuffer());
  const embedded = await doc.embedPng(pngBytes);

  page.drawImage(embedded, {
    x: 0,
    y: 0,
    width: dims.width,
    height: dims.height,
  });

  const pdfBytes = await doc.save();
  const safeName = docName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'daypress-design';
  triggerFileDownload(
    bytesToBlob(pdfBytes, 'application/pdf'),
    `${safeName}-${paperSize}-${orientation}.pdf`
  );
}
