import React, { useEffect, useState } from 'react';
import { Download, FileImage, FileText, X } from 'lucide-react';
import { PAPER_SPECS } from '../../lib/calendar/paperSpecs';
import type { StudioDocument } from './studioTypes';

interface StudioPreviewModalProps {
  doc: StudioDocument;
  previewDataUrl: string;
  onClose: () => void;
  onDownloadPdf: () => Promise<void>;
  onDownloadPng: () => Promise<void>;
}

export const StudioPreviewModal: React.FC<StudioPreviewModalProps> = ({
  doc,
  previewDataUrl,
  onClose,
  onDownloadPdf,
  onDownloadPng,
}) => {
  const [busy, setBusy] = useState<'pdf' | 'png' | null>(null);
  const [showProofGuide, setShowProofGuide] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const spec = PAPER_SPECS[doc.page.paperSize];
  const dimsText =
    doc.page.orientation === 'landscape'
      ? `${spec.heightMm} × ${spec.widthMm} mm · ${spec.heightIn} × ${spec.widthIn} in`
      : `${spec.widthMm} × ${spec.heightMm} mm · ${spec.widthIn} × ${spec.heightIn} in`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Print proof preview"
      className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] rounded-2xl bg-[#161514] border border-[#2C2A26] text-[#FAF8F4] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-[#262420] flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#D9775F]">
              Print Proof Preview · High-Resolution Output
            </p>
            <h2 className="font-serif text-2xl text-[#FAF8F4] leading-tight mt-0.5">
              {doc.name}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-block font-mono text-[11px] text-[#A6A095] px-3 py-1 rounded-full bg-[#1E1D1B] border border-[#2E2C28]">
              {spec.shortName} {doc.page.orientation} · {dimsText}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="w-9 h-9 rounded-full bg-[#22201D] hover:bg-[#2F2D29] flex items-center justify-center text-[#FAF8F4] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Rendered Proof Stage */}
        <div className="flex-1 overflow-auto darkroom-surface p-6 sm:p-10 flex items-center justify-center">
          <div className="relative inline-block studio-sheet-shadow bg-white">
            <img
              src={previewDataUrl}
              alt={`Print preview of ${doc.name}`}
              className="max-h-[64vh] max-w-full w-auto h-auto block"
            />
            {showProofGuide && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-[5%] border border-dashed border-[#C83E2B]/70"
              />
            )}
          </div>
        </div>

        {/* Modal Footer Export Bar */}
        <div className="px-5 py-4 border-t border-[#262420] bg-[#121110] flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-[#A6A095] cursor-pointer">
            <input
              type="checkbox"
              checked={showProofGuide}
              onChange={(e) => setShowProofGuide(e.target.checked)}
              className="accent-[#C83E2B]"
            />
            <span>Overlay 5% safe-trim guide (not exported)</span>
          </label>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={busy !== null}
              onClick={async () => {
                setBusy('png');
                try {
                  await onDownloadPng();
                } finally {
                  setBusy(null);
                }
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#3F3C37] hover:border-[#FAF8F4] bg-[#1E1D1B] text-xs font-semibold text-[#FAF8F4] transition-colors cursor-pointer disabled:opacity-50"
            >
              <FileImage className="w-4 h-4 text-[#D9775F]" />
              <span>{busy === 'png' ? 'Exporting PNG...' : 'Download High-Res PNG'}</span>
            </button>

            <button
              type="button"
              disabled={busy !== null}
              onClick={async () => {
                setBusy('pdf');
                try {
                  await onDownloadPdf();
                } finally {
                  setBusy(null);
                }
              }}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#C83E2B] hover:bg-[#A62F1F] text-xs font-semibold text-[#FAF8F4] transition-colors cursor-pointer shadow-lg disabled:opacity-50"
            >
              <FileText className="w-4 h-4" />
              <Download className="w-3.5 h-3.5" />
              <span>
                {busy === 'pdf'
                  ? 'Building Print PDF...'
                  : `Download ${spec.shortName} Print PDF`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
