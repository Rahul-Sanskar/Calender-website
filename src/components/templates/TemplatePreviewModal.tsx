import React, { useEffect, useMemo, useRef } from 'react';
import {
  ArrowRight,
  Calendar,
  Camera,
  Heart,
  ImagePlus,
  Layers,
  Ruler,
  Sliders,
  X,
} from 'lucide-react';
import { TemplateLiveCardPreview } from './TemplateLiveCardPreview';
import {
  getTemplateDimensionsLabel,
  type EcosystemTemplate,
} from '../../lib/templates/templateRegistry';

interface TemplatePreviewModalProps {
  template: EcosystemTemplate;
  year: number;
  userPhotoSrc: string | null;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  onUploadPhoto: (file: File) => void;
  onClearPhoto: () => void;
  onCustomize: (template: EcosystemTemplate) => void;
  onClose: () => void;
}

export const TemplatePreviewModal: React.FC<TemplatePreviewModalProps> = ({
  template,
  year,
  userPhotoSrc,
  isFavorite,
  onToggleFavorite,
  onUploadPhoto,
  onClearPhoto,
  onCustomize,
  onClose,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const structure = useMemo(() => {
    const doc = template.createDocument({ year, userPhotoSrc });
    return {
      photos: doc.layers.filter((l) => l.type === 'photo').length,
      texts: doc.layers.filter((l) => l.type === 'text').length,
      decors: doc.layers.filter((l) => l.type === 'decor').length,
      dates: doc.importantDates.length,
    };
  }, [template, year, userPhotoSrc]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Preview ${template.name}`}
      className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] rounded-2xl bg-[#FAF8F4] border border-[#DDD6CA] shadow-2xl overflow-hidden flex flex-col lg:flex-row"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left Live Rendered Preview Stage */}
        <div className="lg:w-[58%] drafting-surface p-6 sm:p-10 flex items-center justify-center overflow-auto relative min-h-[320px]">
          <div
            className={`w-full ${
              template.defaultOrientation === 'portrait' ? 'max-w-[340px]' : 'max-w-[490px]'
            }`}
          >
            <TemplateLiveCardPreview
              template={template}
              year={year}
              userPhotoSrc={userPhotoSrc}
              size="modal"
            />
          </div>
        </div>

        {/* Right Specs & One-Click Launch Panel */}
        <div className="lg:w-[42%] bg-white border-t lg:border-t-0 lg:border-l border-[#E4DFD5] p-6 sm:p-7 flex flex-col justify-between overflow-y-auto gap-6">
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-1.5 mb-2">
                  {template.categories.map((cat) => (
                    <span
                      key={cat}
                      className="px-2.5 py-0.5 rounded-full bg-[#F4F0E8] font-mono text-[9.5px] uppercase tracking-wider text-[#57534E]"
                    >
                      {cat}
                    </span>
                  ))}
                </div>
                <h2 className="font-serif text-[32px] leading-tight text-[#141413]">
                  {template.name}
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close template preview"
                className="w-9 h-9 rounded-full border border-[#E4DFD5] hover:border-[#141413] flex items-center justify-center text-[#57534E] hover:text-[#141413] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm leading-relaxed text-[#57534E]">{template.tagline}</p>

            {/* Dimensions & Supported Formats */}
            <div className="rounded-xl bg-[#FAF8F4] border border-[#E4DFD5] p-4 space-y-2.5 text-xs">
              <div className="flex items-start gap-2.5">
                <Ruler className="w-4 h-4 text-[#C83E2B] shrink-0 mt-0.5" />
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#78716C]">
                    Default Dimensions
                  </div>
                  <div className="font-medium text-[#141413] mt-0.5">
                    {getTemplateDimensionsLabel(template.defaultPaper, template.defaultOrientation)}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5 pt-2 border-t border-[#ECE7DF]">
                <Calendar className="w-4 h-4 text-[#2F5241] shrink-0 mt-0.5" />
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#78716C]">
                    Supported Formats & Export
                  </div>
                  <div className="font-medium text-[#141413] mt-0.5">
                    {template.supportedPapers.map((p) => p.toUpperCase()).join(' · ')} — Export 300-DPI PDF & PNG
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5 pt-2 border-t border-[#ECE7DF]">
                <Layers className="w-4 h-4 text-[#57534E] shrink-0 mt-0.5" />
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#78716C]">
                    Editable Studio Layers
                  </div>
                  <div className="text-[#141413] mt-0.5">
                    1 Live Calendar ({template.calendarLayout})
                    {structure.photos > 0 ? ` · ${structure.photos} Photo Frame${structure.photos > 1 ? 's' : ''}` : ''}
                    {structure.texts > 0 ? ` · ${structure.texts} Text Layer${structure.texts > 1 ? 's' : ''}` : ''}
                    {structure.decors > 0 ? ` · ${structure.decors} Vector Accent${structure.decors > 1 ? 's' : ''}` : ''}
                  </div>
                </div>
              </div>
            </div>

            {/* Live Personal Photo Try-On for Photo-Compatible Templates */}
            {template.photoCompatible && (
              <div className="rounded-xl border border-dashed border-[#D6CFC2] bg-[#FAF8F4]/70 p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141413]">
                    <Camera className="w-3.5 h-3.5 text-[#C83E2B]" />
                    <span>Test With Your Own Photograph</span>
                  </span>
                  {userPhotoSrc && (
                    <button
                      type="button"
                      onClick={onClearPhoto}
                      className="text-[11px] text-[#C83E2B] hover:underline cursor-pointer"
                    >
                      Remove Photo
                    </button>
                  )}
                </div>
                <p className="text-[11.5px] text-[#78716C]">
                  Preview your image live inside this template before opening the editor. Stays 100% private in your browser.
                </p>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="w-full py-2 px-3 rounded-lg bg-white border border-[#DDD6CA] hover:border-[#141413] text-xs font-medium text-[#141413] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ImagePlus className="w-3.5 h-3.5 text-[#C83E2B]" />
                  <span>{userPhotoSrc ? 'Swap Test Photograph' : 'Upload Photo to Preview'}</span>
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onUploadPhoto(f);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </div>
            )}
          </div>

          {/* Action Footer */}
          <div className="pt-4 border-t border-[#EFECE4] flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onToggleFavorite(template.id)}
              aria-label={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
              className={`px-4 py-3 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                isFavorite
                  ? 'bg-[#FBF1EE] border-[#C83E2B] text-[#C83E2B]'
                  : 'bg-white border-[#DDD6CA] text-[#57534E] hover:border-[#141413] hover:text-[#141413]'
              }`}
            >
              <Heart className={`w-4 h-4 ${isFavorite ? 'fill-[#C83E2B]' : ''}`} />
              <span>{isFavorite ? 'Saved' : 'Favorite'}</span>
            </button>

            <button
              type="button"
              onClick={() => onCustomize(template)}
              className="flex-1 py-3 px-5 rounded-full bg-[#C83E2B] hover:bg-[#A62F1F] text-[#FAF8F4] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
            >
              <Sliders className="w-4 h-4" />
              <span>Customize in Design Studio</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
