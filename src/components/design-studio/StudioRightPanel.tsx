import React, { useRef } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bold,
  Copy,
  Crop,
  ImagePlus,
  Italic,
  Layers,
  Maximize2,
  Trash2,
} from 'lucide-react';
import { PHOTO_FILTERS } from '../../lib/calendar/templates';
import {
  STUDIO_FONTS,
  STUDIO_PAPER_SIZES,
  type PhotoShapeId,
  type StudioDocument,
  type StudioLayer,
  type StudioPaperSizeId,
} from './studioTypes';
import type { Orientation, PhotoFilterId } from '../../lib/calendar/types';

interface StudioRightPanelProps {
  doc: StudioDocument;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onUpdatePage: (patch: Partial<StudioDocument['page']>) => void;
  onUpdateCalendar: (patch: Partial<StudioDocument['calendar']>) => void;
  onFitCalendarToMargins: () => void;
  onUpdateLayer: (id: string, patch: Partial<StudioLayer>) => void;
  onReplacePhoto: (id: string, file: File) => void;
  onDuplicateLayer: (id: string) => void;
  onDeleteLayer: (id: string) => void;
  onMoveLayer: (id: string, direction: 'up' | 'down') => void;
}

export const StudioRightPanel: React.FC<StudioRightPanelProps> = ({
  doc,
  selectedId,
  onSelect,
  onUpdatePage,
  onUpdateCalendar,
  onFitCalendarToMargins,
  onUpdateLayer,
  onReplacePhoto,
  onDuplicateLayer,
  onDeleteLayer,
  onMoveLayer,
}) => {
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const selectedLayer = doc.layers.find((l) => l.id === selectedId) ?? null;

  return (
    <div className="h-full bg-[#161514] text-[#FAF8F4] border-l border-[#262420] overflow-y-auto p-4 space-y-6">
      {/* CONTEXTUAL SELECTED ELEMENT INSPECTOR */}
      {selectedLayer?.type === 'photo' && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#D9775F]">
                Photo Properties
              </p>
              <h3 className="text-sm font-semibold truncate max-w-[160px]">
                {selectedLayer.name}
              </h3>
            </div>
            <LayerQuickButtons
              id={selectedLayer.id}
              onDuplicate={onDuplicateLayer}
              onDelete={onDeleteLayer}
              onMove={onMoveLayer}
            />
          </div>

          <button
            type="button"
            onClick={() => replaceInputRef.current?.click()}
            className="w-full py-2 px-3 rounded-xl bg-[#22201D] border border-[#35322D] hover:border-[#C83E2B] text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ImagePlus className="w-3.5 h-3.5 text-[#C83E2B]" />
            <span>Replace Photograph</span>
          </button>
          <input
            ref={replaceInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onReplacePhoto(selectedLayer.id, f);
              e.target.value = '';
            }}
            className="hidden"
          />

          {/* Non-destructive Crop & Reposition inside Frame */}
          <div className="p-3 rounded-xl bg-[#1D1C1A] border border-[#2C2A26] space-y-2.5">
            <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#D9775F]">
              <Crop className="w-3.5 h-3.5" />
              <span>Crop & Reposition</span>
            </div>

            <label className="block space-y-1">
              <div className="flex justify-between text-[11px] text-[#A6A095]">
                <span>Crop Zoom</span>
                <span className="font-mono">{Math.round(selectedLayer.cropZoom * 100)}%</span>
              </div>
              <input
                type="range"
                min={1}
                max={2.5}
                step={0.05}
                value={selectedLayer.cropZoom}
                onChange={(e) =>
                  onUpdateLayer(selectedLayer.id, { cropZoom: Number(e.target.value) })
                }
                className="w-full accent-[#C83E2B]"
              />
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <div className="flex justify-between text-[10.5px] text-[#A6A095]">
                  <span>Pan X</span>
                  <span className="font-mono">{selectedLayer.cropX}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={selectedLayer.cropX}
                  onChange={(e) =>
                    onUpdateLayer(selectedLayer.id, { cropX: Number(e.target.value) })
                  }
                  className="w-full accent-[#C83E2B]"
                />
              </label>
              <label className="block space-y-1">
                <div className="flex justify-between text-[10.5px] text-[#A6A095]">
                  <span>Pan Y</span>
                  <span className="font-mono">{selectedLayer.cropY}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={selectedLayer.cropY}
                  onChange={(e) =>
                    onUpdateLayer(selectedLayer.id, { cropY: Number(e.target.value) })
                  }
                  className="w-full accent-[#C83E2B]"
                />
              </label>
            </div>
          </div>

          {/* Frame Mask Shape */}
          <div className="space-y-1.5">
            <span className="text-[11px] text-[#A6A095]">Frame Shape</span>
            <div className="grid grid-cols-4 gap-1">
              {(['rect', 'rounded', 'arch', 'circle'] as PhotoShapeId[]).map((sh) => (
                <button
                  key={sh}
                  type="button"
                  onClick={() => onUpdateLayer(selectedLayer.id, { shape: sh })}
                  className={`py-1.5 rounded-lg border text-[10.5px] capitalize cursor-pointer ${
                    selectedLayer.shape === sh
                      ? 'bg-[#C83E2B] border-[#C83E2B] text-[#FAF8F4]'
                      : 'bg-[#1D1C1A] border-[#2C2A26] text-[#A6A095]'
                  }`}
                >
                  {sh}
                </button>
              ))}
            </div>
          </div>

          {/* Filter Grade */}
          <div className="space-y-1.5">
            <span className="text-[11px] text-[#A6A095]">Color Grade</span>
            <div className="flex flex-wrap gap-1">
              {(Object.keys(PHOTO_FILTERS) as PhotoFilterId[]).map((fid) => (
                <button
                  key={fid}
                  type="button"
                  onClick={() => onUpdateLayer(selectedLayer.id, { filter: fid })}
                  className={`px-2.5 py-1 rounded-full text-[10.5px] border cursor-pointer ${
                    selectedLayer.filter === fid
                      ? 'bg-[#FAF8F4] text-[#141413] border-[#FAF8F4] font-semibold'
                      : 'border-[#33302B] text-[#A6A095]'
                  }`}
                >
                  {PHOTO_FILTERS[fid].name}
                </button>
              ))}
            </div>
          </div>

          {/* Border & Opacity */}
          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="text-[11px] text-[#A6A095]">Mat Border ({selectedLayer.borderWidth}px)</span>
              <input
                type="range"
                min={0}
                max={24}
                value={selectedLayer.borderWidth}
                onChange={(e) =>
                  onUpdateLayer(selectedLayer.id, { borderWidth: Number(e.target.value) })
                }
                className="w-full accent-[#C83E2B]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-[#A6A095]">Border Color</span>
              <input
                type="color"
                value={selectedLayer.borderColor}
                onChange={(e) =>
                  onUpdateLayer(selectedLayer.id, { borderColor: e.target.value })
                }
                className="w-full h-7 rounded bg-transparent border border-[#2E2C28] cursor-pointer"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <div className="flex justify-between text-[11px] text-[#A6A095]">
              <span>Opacity</span>
              <span className="font-mono">{Math.round(selectedLayer.opacity * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.05}
              value={selectedLayer.opacity}
              onChange={(e) =>
                onUpdateLayer(selectedLayer.id, { opacity: Number(e.target.value) })
              }
              className="w-full accent-[#C83E2B]"
            />
          </label>
        </section>
      )}

      {selectedLayer?.type === 'text' && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#D9775F]">
                Text Properties
              </p>
              <h3 className="text-sm font-semibold">{selectedLayer.name}</h3>
            </div>
            <LayerQuickButtons
              id={selectedLayer.id}
              onDuplicate={onDuplicateLayer}
              onDelete={onDeleteLayer}
              onMove={onMoveLayer}
            />
          </div>

          <textarea
            rows={3}
            value={selectedLayer.text}
            onChange={(e) => onUpdateLayer(selectedLayer.id, { text: e.target.value })}
            className="w-full rounded-xl bg-[#111110] border border-[#2E2C28] focus:border-[#C83E2B] px-3 py-2 text-xs text-[#FAF8F4] focus:outline-none"
          />

          <label className="block space-y-1">
            <span className="text-[11px] text-[#A6A095]">Font Family</span>
            <select
              value={selectedLayer.fontFamily}
              onChange={(e) => onUpdateLayer(selectedLayer.id, { fontFamily: e.target.value })}
              className="w-full rounded-lg bg-[#111110] border border-[#2E2C28] px-2.5 py-1.5 text-xs text-[#FAF8F4]"
            >
              {STUDIO_FONTS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="text-[11px] text-[#A6A095]">Size (px)</span>
              <input
                type="number"
                min={10}
                max={140}
                value={selectedLayer.fontSize}
                onChange={(e) =>
                  onUpdateLayer(selectedLayer.id, {
                    fontSize: Math.max(10, Number(e.target.value) || 14),
                  })
                }
                className="w-full rounded-lg bg-[#111110] border border-[#2E2C28] px-2.5 py-1.5 font-mono text-xs text-[#FAF8F4]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-[#A6A095]">Color</span>
              <input
                type="color"
                value={selectedLayer.fill}
                onChange={(e) => onUpdateLayer(selectedLayer.id, { fill: e.target.value })}
                className="w-full h-8 rounded bg-transparent border border-[#2E2C28] cursor-pointer"
              />
            </label>
          </div>

          {/* Style & Alignment Controls */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() =>
                  onUpdateLayer(selectedLayer.id, {
                    fontWeight: selectedLayer.fontWeight === '700' ? '400' : '700',
                  })
                }
                aria-label="Toggle bold"
                className={`p-2 rounded-lg border cursor-pointer ${
                  selectedLayer.fontWeight === '700'
                    ? 'bg-[#C83E2B] border-[#C83E2B]'
                    : 'bg-[#1D1C1A] border-[#2C2A26] text-[#A6A095]'
                }`}
              >
                <Bold className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateLayer(selectedLayer.id, {
                    fontStyle: selectedLayer.fontStyle === 'italic' ? 'normal' : 'italic',
                  })
                }
                aria-label="Toggle italic"
                className={`p-2 rounded-lg border cursor-pointer ${
                  selectedLayer.fontStyle === 'italic'
                    ? 'bg-[#C83E2B] border-[#C83E2B]'
                    : 'bg-[#1D1C1A] border-[#2C2A26] text-[#A6A095]'
                }`}
              >
                <Italic className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex gap-1">
              {(
                [
                  { id: 'left', icon: <AlignLeft className="w-3.5 h-3.5" /> },
                  { id: 'center', icon: <AlignCenter className="w-3.5 h-3.5" /> },
                  { id: 'right', icon: <AlignRight className="w-3.5 h-3.5" /> },
                ] as const
              ).map((al) => (
                <button
                  key={al.id}
                  type="button"
                  onClick={() => onUpdateLayer(selectedLayer.id, { textAlign: al.id })}
                  aria-label={`Align ${al.id}`}
                  className={`p-2 rounded-lg border cursor-pointer ${
                    selectedLayer.textAlign === al.id
                      ? 'bg-[#FAF8F4] text-[#141413] border-[#FAF8F4]'
                      : 'bg-[#1D1C1A] border-[#2C2A26] text-[#A6A095]'
                  }`}
                >
                  {al.icon}
                </button>
              ))}
            </div>
          </div>

          <label className="block space-y-1">
            <div className="flex justify-between text-[11px] text-[#A6A095]">
              <span>Letter Spacing</span>
              <span className="font-mono">{selectedLayer.letterSpacing}</span>
            </div>
            <input
              type="range"
              min={-40}
              max={240}
              step={10}
              value={selectedLayer.letterSpacing}
              onChange={(e) =>
                onUpdateLayer(selectedLayer.id, { letterSpacing: Number(e.target.value) })
              }
              className="w-full accent-[#C83E2B]"
            />
          </label>
        </section>
      )}

      {selectedLayer?.type === 'decor' && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#D9775F]">
                Element Properties
              </p>
              <h3 className="text-sm font-semibold">{selectedLayer.name}</h3>
            </div>
            <LayerQuickButtons
              id={selectedLayer.id}
              onDuplicate={onDuplicateLayer}
              onDelete={onDeleteLayer}
              onMove={onMoveLayer}
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="text-[11px] text-[#A6A095]">Fill Color</span>
              <input
                type="color"
                value={selectedLayer.fill}
                onChange={(e) => onUpdateLayer(selectedLayer.id, { fill: e.target.value })}
                className="w-full h-8 rounded bg-transparent border border-[#2E2C28] cursor-pointer"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-[#A6A095]">Stroke Color</span>
              <input
                type="color"
                value={selectedLayer.stroke}
                onChange={(e) => onUpdateLayer(selectedLayer.id, { stroke: e.target.value })}
                className="w-full h-8 rounded bg-transparent border border-[#2E2C28] cursor-pointer"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <div className="flex justify-between text-[11px] text-[#A6A095]">
              <span>Stroke Width</span>
              <span className="font-mono">{selectedLayer.strokeWidth}px</span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              step={0.5}
              value={selectedLayer.strokeWidth}
              onChange={(e) =>
                onUpdateLayer(selectedLayer.id, { strokeWidth: Number(e.target.value) })
              }
              className="w-full accent-[#C83E2B]"
            />
          </label>

          <label className="block space-y-1">
            <div className="flex justify-between text-[11px] text-[#A6A095]">
              <span>Opacity</span>
              <span className="font-mono">{Math.round(selectedLayer.opacity * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.05}
              value={selectedLayer.opacity}
              onChange={(e) =>
                onUpdateLayer(selectedLayer.id, { opacity: Number(e.target.value) })
              }
              className="w-full accent-[#C83E2B]"
            />
          </label>
        </section>
      )}

      {selectedId === 'calendar' && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#D9775F]">
                Calendar Grid Styling
              </p>
              <h3 className="text-sm font-semibold capitalize">
                {doc.calendar.layout} · {doc.calendar.year}
              </h3>
            </div>
            <button
              type="button"
              onClick={onFitCalendarToMargins}
              title="Fit calendar neatly within print margins"
              aria-label="Fit calendar within print margins"
              className="p-2 rounded-lg bg-[#22201D] border border-[#35322D] hover:border-[#C83E2B] text-[#FAF8F4] cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <label className="space-y-1">
              <span className="text-[10.5px] text-[#A6A095]">Accent</span>
              <input
                type="color"
                value={doc.calendar.accentColor}
                onChange={(e) => onUpdateCalendar({ accentColor: e.target.value })}
                className="w-full h-7 rounded bg-transparent border border-[#2E2C28] cursor-pointer"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10.5px] text-[#A6A095]">Text Ink</span>
              <input
                type="color"
                value={doc.calendar.textColor}
                onChange={(e) => onUpdateCalendar({ textColor: e.target.value })}
                className="w-full h-7 rounded bg-transparent border border-[#2E2C28] cursor-pointer"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10.5px] text-[#A6A095]">Card Fill</span>
              <input
                type="color"
                value={doc.calendar.cardBgColor}
                onChange={(e) => onUpdateCalendar({ cardBgColor: e.target.value })}
                className="w-full h-7 rounded bg-transparent border border-[#2E2C28] cursor-pointer"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <div className="flex justify-between text-[11px] text-[#A6A095]">
              <span>Card Opacity</span>
              <span className="font-mono">{Math.round(doc.calendar.cardOpacity * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={doc.calendar.cardOpacity}
              onChange={(e) => onUpdateCalendar({ cardOpacity: Number(e.target.value) })}
              className="w-full accent-[#C83E2B]"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-[11px] text-[#A6A095]">Header Typography</span>
            <select
              value={doc.calendar.headerFontFamily}
              onChange={(e) => onUpdateCalendar({ headerFontFamily: e.target.value })}
              className="w-full rounded-lg bg-[#111110] border border-[#2E2C28] px-2.5 py-1.5 text-xs text-[#FAF8F4]"
            >
              {STUDIO_FONTS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-[11px] text-[#A6A095]">Date Grid Typography</span>
            <select
              value={doc.calendar.fontFamily}
              onChange={(e) => onUpdateCalendar({ fontFamily: e.target.value })}
              className="w-full rounded-lg bg-[#111110] border border-[#2E2C28] px-2.5 py-1.5 text-xs text-[#FAF8F4]"
            >
              {STUDIO_FONTS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>
        </section>
      )}

      {/* ALWAYS-AVAILABLE PAGE SETUP (A4, A3, Letter, Legal + Portrait/Landscape + Margins) */}
      <section className="pt-4 border-t border-[#262420] space-y-3.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A6A095]">
          Print Page Setup
        </p>

        <div className="grid grid-cols-2 gap-1.5">
          {STUDIO_PAPER_SIZES.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onUpdatePage({ paperSize: p.id as StudioPaperSizeId })}
              className={`px-2.5 py-2 rounded-lg border text-left cursor-pointer ${
                doc.page.paperSize === p.id
                  ? 'bg-[#FAF8F4] text-[#141413] border-[#FAF8F4]'
                  : 'bg-[#1D1C1A] border-[#2C2A26] text-[#C7C1B6]'
              }`}
            >
              <div className="text-xs font-semibold leading-none">{p.label}</div>
              <div
                className={`font-mono text-[9px] mt-1 ${
                  doc.page.paperSize === p.id ? 'text-[#57534E]' : 'text-[#78716C]'
                }`}
              >
                {p.dimsLabel}
              </div>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {(['portrait', 'landscape'] as Orientation[]).map((o) => (
            <button
              key={o}
              type="button"
              onClick={() => onUpdatePage({ orientation: o })}
              className={`py-1.5 rounded-lg border text-[11px] font-medium capitalize cursor-pointer ${
                doc.page.orientation === o
                  ? 'bg-[#C83E2B] border-[#C83E2B] text-[#FAF8F4]'
                  : 'bg-[#1D1C1A] border-[#2C2A26] text-[#A6A095]'
              }`}
            >
              {o}
            </button>
          ))}
        </div>

        <label className="block space-y-1">
          <div className="flex justify-between text-[11px] text-[#A6A095]">
            <span>Print-Safe Margin</span>
            <span className="font-mono">{doc.page.marginPx}px</span>
          </div>
          <input
            type="range"
            min={16}
            max={80}
            value={doc.page.marginPx}
            onChange={(e) => onUpdatePage({ marginPx: Number(e.target.value) })}
            className="w-full accent-[#C83E2B]"
          />
        </label>
      </section>

      {/* LAYERS STACK (Easy selection of Calendar + All Photos/Text/Elements) */}
      <section className="pt-4 border-t border-[#262420] space-y-2">
        <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#A6A095]">
          <Layers className="w-3.5 h-3.5" />
          <span>Canvas Layers</span>
        </div>

        <div className="space-y-1">
          {[...doc.layers].reverse().map((layer) => (
            <button
              key={layer.id}
              type="button"
              onClick={() => onSelect(layer.id)}
              className={`w-full px-2.5 py-2 rounded-lg border text-left text-xs flex items-center justify-between cursor-pointer ${
                selectedId === layer.id
                  ? 'bg-[#252320] border-[#C83E2B] text-[#FAF8F4]'
                  : 'bg-[#1A1917] border-[#262420] text-[#B8B2A7] hover:text-[#FAF8F4]'
              }`}
            >
              <span className="truncate">{layer.name}</span>
              <span className="font-mono text-[9px] uppercase text-[#78716C] ml-2">
                {layer.type}
              </span>
            </button>
          ))}

          {doc.calendar.visible && (
            <button
              type="button"
              onClick={() => onSelect('calendar')}
              className={`w-full px-2.5 py-2 rounded-lg border text-left text-xs flex items-center justify-between cursor-pointer ${
                selectedId === 'calendar'
                  ? 'bg-[#252320] border-[#C83E2B] text-[#FAF8F4]'
                  : 'bg-[#1A1917] border-[#262420] text-[#B8B2A7] hover:text-[#FAF8F4]'
              }`}
            >
              <span className="truncate">Calendar Grid ({doc.calendar.layout})</span>
              <span className="font-mono text-[9px] uppercase text-[#D9775F] ml-2">GRID</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
};

const LayerQuickButtons: React.FC<{
  id: string;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onMove: (id: string, dir: 'up' | 'down') => void;
}> = ({ id, onDuplicate, onDelete, onMove }) => (
  <div className="flex items-center gap-1">
    <button
      type="button"
      onClick={() => onMove(id, 'up')}
      title="Bring forward"
      aria-label="Bring layer forward"
      className="p-1.5 rounded-md bg-[#22201D] hover:bg-[#2F2D29] text-[#C7C1B6] cursor-pointer"
    >
      <ArrowUp className="w-3.5 h-3.5" />
    </button>
    <button
      type="button"
      onClick={() => onMove(id, 'down')}
      title="Send backward"
      aria-label="Send layer backward"
      className="p-1.5 rounded-md bg-[#22201D] hover:bg-[#2F2D29] text-[#C7C1B6] cursor-pointer"
    >
      <ArrowDown className="w-3.5 h-3.5" />
    </button>
    <button
      type="button"
      onClick={() => onDuplicate(id)}
      title="Duplicate layer"
      aria-label="Duplicate layer"
      className="p-1.5 rounded-md bg-[#22201D] hover:bg-[#2F2D29] text-[#C7C1B6] cursor-pointer"
    >
      <Copy className="w-3.5 h-3.5" />
    </button>
    <button
      type="button"
      onClick={() => onDelete(id)}
      title="Delete layer"
      aria-label="Delete layer"
      className="p-1.5 rounded-md bg-[#22201D] hover:bg-[#C83E2B] text-[#C7C1B6] hover:text-white cursor-pointer"
    >
      <Trash2 className="w-3.5 h-3.5" />
    </button>
  </div>
);
