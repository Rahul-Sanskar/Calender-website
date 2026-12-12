import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Eye,
  Heart,
  ImagePlus,
  Ruler,
  Search,
  ShieldCheck,
  Sliders,
  X,
} from 'lucide-react';
import {
  ECOSYSTEM_TEMPLATES,
  TEMPLATE_CATEGORIES,
  getTemplateDimensionsLabel,
  type EcosystemTemplate,
  type TemplateCategory,
} from '../../lib/templates/templateRegistry';
import { TemplateLiveCardPreview } from './TemplateLiveCardPreview';
import { TemplatePreviewModal } from './TemplatePreviewModal';

const FAVORITES_STORAGE_KEY = 'daypress_favorite_templates_v1';
export const HANDOFF_PHOTO_STORAGE_KEY = 'daypress_handoff_photo_v1';

type SortOption =
  | 'featured'
  | 'style-minimal'
  | 'style-dark'
  | 'format-wall'
  | 'format-desk'
  | 'photo-first'
  | 'name-asc';

type FormatFilter = 'all' | 'photo' | 'monthly' | 'yearly' | 'weekly' | 'portrait' | 'landscape';

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export const TemplatesCatalog: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'All' | 'Favorites' | TemplateCategory>('All');
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [year, setYear] = useState<number>(2027);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [userPhotoSrc, setUserPhotoSrc] = useState<string | null>(null);
  const [userPhotoName, setUserPhotoName] = useState<string>('');
  const [previewTemplate, setPreviewTemplate] = useState<EcosystemTemplate | null>(null);

  const photoInputRef = useRef<HTMLInputElement | null>(null);

  // Load saved favorites & optional session try-on photo locally
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setFavorites(parsed);
      }
      const savedPhoto = window.sessionStorage.getItem(HANDOFF_PHOTO_STORAGE_KEY);
      if (savedPhoto) {
        setUserPhotoSrc(savedPhoto);
        setUserPhotoName('Your uploaded photo');
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handlePhotoUpload = async (file: File) => {
    const dataUrl = await readFileAsDataUrl(file);
    setUserPhotoSrc(dataUrl);
    setUserPhotoName(file.name);
    try {
      window.sessionStorage.setItem(HANDOFF_PHOTO_STORAGE_KEY, dataUrl);
    } catch {
      // ignore if image exceeds sessionStorage quota; still previewed live in memory
    }
  };

  const handleClearPhoto = () => {
    setUserPhotoSrc(null);
    setUserPhotoName('');
    try {
      window.sessionStorage.removeItem(HANDOFF_PHOTO_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const handleCustomizeTemplate = (tpl: EcosystemTemplate) => {
    if (userPhotoSrc && tpl.photoCompatible) {
      try {
        window.sessionStorage.setItem(HANDOFF_PHOTO_STORAGE_KEY, userPhotoSrc);
      } catch {
        // ignore quota errors
      }
    }
    const url = `/studio?template=${encodeURIComponent(tpl.id)}&year=${year}${
      userPhotoSrc && tpl.photoCompatible ? '&applyPhoto=1' : ''
    }`;
    window.location.href = url;
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      All: ECOSYSTEM_TEMPLATES.length,
      Favorites: favorites.length,
    };
    for (const cat of TEMPLATE_CATEGORIES) {
      counts[cat] = ECOSYSTEM_TEMPLATES.filter((t) => t.categories.includes(cat)).length;
    }
    return counts;
  }, [favorites.length]);

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = ECOSYSTEM_TEMPLATES.filter((tpl) => {
      if (activeCategory === 'Favorites' && !favorites.includes(tpl.id)) return false;
      if (
        activeCategory !== 'All' &&
        activeCategory !== 'Favorites' &&
        !tpl.categories.includes(activeCategory)
      ) {
        return false;
      }

      if (formatFilter === 'photo' && !tpl.photoCompatible) return false;
      if (formatFilter === 'monthly' && tpl.calendarLayout !== 'monthly' && tpl.calendarLayout !== 'custom-notes') {
        return false;
      }
      if (formatFilter === 'yearly' && tpl.calendarLayout !== 'yearly') return false;
      if (formatFilter === 'weekly' && tpl.calendarLayout !== 'weekly') return false;
      if (formatFilter === 'portrait' && tpl.defaultOrientation !== 'portrait') return false;
      if (formatFilter === 'landscape' && tpl.defaultOrientation !== 'landscape') return false;

      if (q) {
        const hay = [
          tpl.name,
          tpl.tagline,
          tpl.styleGroup,
          tpl.formatKind,
          tpl.defaultPaper,
          tpl.calendarLayout,
          ...tpl.categories,
          ...tpl.supportedPapers,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const styleOrder: Record<EcosystemTemplate['styleGroup'], number> = {
      Minimal: 1,
      Structured: 2,
      Editorial: 3,
      Photo: 4,
      Expressive: 5,
      'Dark Luxury': 6,
    };

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'style-minimal':
          return styleOrder[a.styleGroup] - styleOrder[b.styleGroup] || a.featuredRank - b.featuredRank;
        case 'style-dark':
          return (
            (b.styleGroup === 'Dark Luxury' ? 1 : 0) - (a.styleGroup === 'Dark Luxury' ? 1 : 0) ||
            a.featuredRank - b.featuredRank
          );
        case 'format-wall':
          return (
            (b.formatKind === 'Wall' || b.formatKind === 'Poster' ? 1 : 0) -
              (a.formatKind === 'Wall' || a.formatKind === 'Poster' ? 1 : 0) ||
            a.featuredRank - b.featuredRank
          );
        case 'format-desk':
          return (
            (b.formatKind === 'Desk' ? 1 : 0) - (a.formatKind === 'Desk' ? 1 : 0) ||
            a.featuredRank - b.featuredRank
          );
        case 'photo-first':
          return (
            (b.photoCompatible ? 1 : 0) - (a.photoCompatible ? 1 : 0) ||
            b.photoSlotCount - a.photoSlotCount ||
            a.featuredRank - b.featuredRank
          );
        case 'name-asc':
          return a.name.localeCompare(b.name);
        default:
          return a.featuredRank - b.featuredRank;
      }
    });
  }, [searchQuery, activeCategory, formatFilter, sortBy, favorites]);

  return (
    <div className="space-y-8">
      {/* Live Personal Photo Try-On Bar */}
      <div className="rounded-2xl bg-[#141413] text-[#FAF8F4] border border-[#2A2825] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          {userPhotoSrc ? (
            <img
              src={userPhotoSrc}
              alt="Uploaded preview"
              className="w-12 h-12 rounded-xl object-cover border border-[#C83E2B] shrink-0"
            />
          ) : (
            <div className="w-12 h-12 rounded-xl bg-[#22201D] border border-[#35322D] flex items-center justify-center shrink-0">
              <Camera className="w-5 h-5 text-[#C83E2B]" />
            </div>
          )}

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-serif text-xl sm:text-2xl leading-none">
                {userPhotoSrc
                  ? 'Your photograph is live across photo templates'
                  : 'Try your own photograph across compatible templates'}
              </h2>
              <span className="inline-flex items-center gap-1 font-mono text-[9.5px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#2F5241]/35 text-[#8EC9AA] border border-[#2F5241]">
                <ShieldCheck className="w-3 h-3" />
                Browser-Local
              </span>
            </div>
            <p className="text-xs text-[#A6A095] mt-1 truncate">
              {userPhotoSrc
                ? `Active photo: ${userPhotoName} — click Customize on any photo template to carry it straight into the Design Studio.`
                : 'Upload one photo privately to preview it inside Family, Travel, Nature, Floral, Kids, Dark Luxury, and Birthday calendars.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {userPhotoSrc && (
            <button
              type="button"
              onClick={handleClearPhoto}
              className="px-3.5 py-2.5 rounded-full border border-[#3A3732] hover:border-[#FAF8F4] text-xs font-medium text-[#C7C1B6] hover:text-[#FAF8F4] cursor-pointer"
            >
              Clear Photo
            </button>
          )}
          <button
            type="button"
            onClick={() => photoInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#C83E2B] hover:bg-[#A62F1F] text-xs font-semibold text-[#FAF8F4] transition-colors cursor-pointer shadow-sm"
          >
            <ImagePlus className="w-4 h-4" />
            <span>{userPhotoSrc ? 'Change Photo' : 'Upload Photo to Apply'}</span>
          </button>
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) {
                handlePhotoUpload(f);
                setFormatFilter('photo');
              }
              e.target.value = '';
            }}
            className="hidden"
          />
        </div>
      </div>

      {/* Search, Format Filter, Sort & Year Controls */}
      <div className="bg-white rounded-2xl border border-[#E4DFD5] p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Search Input */}
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-[#8C867C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search minimal, floral, A3, weekly, travel, dark..."
              aria-label="Search calendar templates"
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-[#FAF8F4] border border-[#DFD9CE] focus:border-[#141413] text-xs sm:text-sm text-[#141413] placeholder:text-[#8C867C] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C867C] hover:text-[#141413] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Format / Layout Filter */}
          <div className="md:col-span-3">
            <select
              aria-label="Filter by layout or format"
              value={formatFilter}
              onChange={(e) => setFormatFilter(e.target.value as FormatFilter)}
              className="w-full py-2.5 px-3 rounded-xl bg-[#FAF8F4] border border-[#DFD9CE] text-xs sm:text-sm text-[#141413] focus:outline-none"
            >
              <option value="all">All Layouts & Orientations</option>
              <option value="photo">Photo-Compatible Only</option>
              <option value="monthly">Monthly & Notes Layouts</option>
              <option value="yearly">Yearly 12-Month Posters</option>
              <option value="weekly">Weekly Planners</option>
              <option value="portrait">Portrait Sheets</option>
              <option value="landscape">Landscape Sheets</option>
            </select>
          </div>

          {/* Sort by Style & Format */}
          <div className="md:col-span-3">
            <select
              aria-label="Sort templates by style or format"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="w-full py-2.5 px-3 rounded-xl bg-[#FAF8F4] border border-[#DFD9CE] text-xs sm:text-sm text-[#141413] focus:outline-none"
            >
              <option value="featured">Sort: Featured Curated</option>
              <option value="style-minimal">Style: Minimal → Bold</option>
              <option value="style-dark">Style: Dark Premium First</option>
              <option value="format-wall">Format: Wall & Poster First</option>
              <option value="format-desk">Format: Desk & Compact First</option>
              <option value="photo-first">Layout: Photo Templates First</option>
              <option value="name-asc">Name: A → Z</option>
            </select>
          </div>

          {/* Target Year */}
          <div className="md:col-span-1">
            <select
              aria-label="Target calendar year"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="w-full py-2.5 px-2 rounded-xl bg-[#FAF8F4] border border-[#DFD9CE] font-mono text-xs text-[#141413] text-center focus:outline-none"
            >
              {[2025, 2026, 2027, 2028, 2029].map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* All 14 Categories + Favorites Pill Rail */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#F1EDE5]">
          <button
            type="button"
            onClick={() => setActiveCategory('All')}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
              activeCategory === 'All'
                ? 'bg-[#141413] text-[#FAF8F4]'
                : 'bg-[#FAF8F4] border border-[#E4DFD5] text-[#57534E] hover:border-[#141413]'
            }`}
          >
            All ({categoryCounts.All})
          </button>

          <button
            type="button"
            onClick={() => setActiveCategory('Favorites')}
            className={`px-3 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeCategory === 'Favorites'
                ? 'bg-[#C83E2B] text-[#FAF8F4]'
                : 'bg-[#FBF1EE] border border-[#F0CFC7] text-[#C83E2B] hover:border-[#C83E2B]'
            }`}
          >
            <Heart className={`w-3 h-3 ${activeCategory === 'Favorites' ? 'fill-white' : 'fill-[#C83E2B]'}`} />
            <span>Favorites ({favorites.length})</span>
          </button>

          {TEMPLATE_CATEGORIES.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#141413] text-[#FAF8F4]'
                    : 'bg-[#FAF8F4] border border-[#E4DFD5] text-[#57534E] hover:border-[#141413] hover:text-[#141413]'
                }`}
              >
                {cat === 'Kids' ? "Kids'" : cat}{' '}
                <span className="opacity-60 font-mono text-[10px]">({categoryCounts[cat]})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Readout */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E]">
        <span>
          Showing <strong className="text-[#141413]">{filteredTemplates.length}</strong> of{' '}
          {ECOSYSTEM_TEMPLATES.length} editable starter templates
          {activeCategory !== 'All' ? ` in ${activeCategory}` : ''}
        </span>
        {(searchQuery || activeCategory !== 'All' || formatFilter !== 'all') && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setActiveCategory('All');
              setFormatFilter('all');
            }}
            className="text-[#C83E2B] font-medium hover:underline cursor-pointer"
          >
            Reset all filters
          </button>
        )}
      </div>

      {/* Empty State */}
      {filteredTemplates.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#E4DFD5] p-12 text-center space-y-3">
          <p className="font-serif text-3xl text-[#141413]">No matching templates found</p>
          <p className="text-sm text-[#57534E] max-w-md mx-auto">
            {activeCategory === 'Favorites'
              ? 'Click the heart icon on any calendar design to save it to your local favorites.'
              : 'Try clearing your search terms or switching to All Categories.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setActiveCategory('All');
              setFormatFilter('all');
            }}
            className="mt-2 px-5 py-2.5 rounded-full bg-[#141413] text-[#FAF8F4] text-xs font-semibold cursor-pointer"
          >
            Show All {ECOSYSTEM_TEMPLATES.length} Templates
          </button>
        </div>
      ) : (
        /* Fast-Loading Interactive Template Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {filteredTemplates.map((tpl) => {
            const isFav = favorites.includes(tpl.id);
            return (
              <article
                key={tpl.id}
                className="cv-card group bg-white rounded-2xl border border-[#E4DFD5] hover:border-[#BEB7AA] overflow-hidden flex flex-col transition-all duration-300 hover:shadow-xl hover:shadow-black/[0.04]"
              >
                {/* Live SVG/CSS Editable Preview Stage */}
                <div className="drafting-surface p-6 flex items-center justify-center min-h-[275px] relative">
                  {/* Top-Left Badge */}
                  <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5">
                    {tpl.badge && (
                      <span className="px-2.5 py-1 rounded-full bg-[#141413] text-[#FAF8F4] font-mono text-[9px] uppercase tracking-wider">
                        {tpl.badge}
                      </span>
                    )}
                    {tpl.photoCompatible && (
                      <span className="px-2 py-1 rounded-full bg-white/95 border border-[#DFD9CE] text-[#141413] font-mono text-[9px] uppercase tracking-wider inline-flex items-center gap-1">
                        <Camera className="w-2.5 h-2.5 text-[#C83E2B]" />
                        {tpl.photoSlotCount > 1 ? `${tpl.photoSlotCount} Photos` : 'Photo'}
                      </span>
                    )}
                  </div>

                  {/* Top-Right Favorite Button */}
                  <button
                    type="button"
                    onClick={() => toggleFavorite(tpl.id)}
                    aria-label={isFav ? `Remove ${tpl.name} from favorites` : `Save ${tpl.name} to favorites`}
                    className={`absolute top-3 right-3 z-10 w-8 h-8 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                      isFav
                        ? 'bg-[#C83E2B] border-[#C83E2B] text-white'
                        : 'bg-white/90 border-[#DFD9CE] text-[#57534E] hover:border-[#C83E2B] hover:text-[#C83E2B]'
                    }`}
                  >
                    <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-white' : ''}`} />
                  </button>

                  {/* Clickable Live Sheet Preview */}
                  <button
                    type="button"
                    onClick={() => setPreviewTemplate(tpl)}
                    aria-label={`Preview ${tpl.name}`}
                    className={`w-full transition-transform duration-300 group-hover:-translate-y-1 cursor-pointer focus:outline-none ${
                      tpl.defaultOrientation === 'portrait' ? 'max-w-[172px]' : 'max-w-[262px]'
                    }`}
                  >
                    <TemplateLiveCardPreview
                      template={tpl}
                      year={year}
                      userPhotoSrc={tpl.photoCompatible ? userPhotoSrc : null}
                      size="card"
                    />
                  </button>
                </div>

                {/* Card Details & Actions */}
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                      {tpl.categories.slice(0, 3).map((cat) => (
                        <span
                          key={cat}
                          className="font-mono text-[9.5px] uppercase tracking-wider text-[#78716C] bg-[#FAF8F4] border border-[#EFECE4] px-2 py-0.5 rounded-full"
                        >
                          {cat === 'Kids' ? "Kids'" : cat}
                        </span>
                      ))}
                    </div>

                    <h3 className="font-serif text-[25px] leading-tight text-[#141413]">
                      {tpl.name}
                    </h3>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[#57534E]">
                      {tpl.tagline}
                    </p>

                    {/* Dimensions & Supported Formats */}
                    <div className="mt-3 pt-2.5 border-t border-[#F4F0E8] space-y-1 font-mono text-[10px] text-[#78716C]">
                      <div className="flex items-center gap-1.5">
                        <Ruler className="w-3 h-3 text-[#C83E2B] shrink-0" />
                        <span className="truncate">
                          {getTemplateDimensionsLabel(tpl.defaultPaper, tpl.defaultOrientation)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[9.5px] text-[#8C867C]">
                        <span>Supports: {tpl.supportedPapers.map((p) => p.toUpperCase()).join(', ')}</span>
                        <span>PDF · PNG</span>
                      </div>
                    </div>
                  </div>

                  {/* One-Click Actions */}
                  <div className="pt-3 border-t border-[#EFECE4] flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCustomizeTemplate(tpl)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-full bg-[#141413] hover:bg-[#C83E2B] text-[#FAF8F4] text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Sliders className="w-3.5 h-3.5" />
                      <span>Customize</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPreviewTemplate(tpl)}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-full border border-[#DFD9CE] hover:border-[#141413] text-[#141413] text-xs font-medium transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Preview</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Full Interactive Preview Modal */}
      {previewTemplate && (
        <TemplatePreviewModal
          template={previewTemplate}
          year={year}
          userPhotoSrc={previewTemplate.photoCompatible ? userPhotoSrc : null}
          isFavorite={favorites.includes(previewTemplate.id)}
          onToggleFavorite={toggleFavorite}
          onUploadPhoto={handlePhotoUpload}
          onClearPhoto={handleClearPhoto}
          onCustomize={handleCustomizeTemplate}
          onClose={() => setPreviewTemplate(null)}
        />
      )}
    </div>
  );
};
