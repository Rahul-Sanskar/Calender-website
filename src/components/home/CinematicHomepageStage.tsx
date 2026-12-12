import React, { Suspense, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, Camera, Layers, Printer, Sliders, Sparkles } from 'lucide-react';
import { Hero3DCalendar } from './Hero3DCalendar';
import type { HoveredTemplateInfo, ScrollState } from './three/CinematicCalendarCanvas';

// Lazy-load Three.js / React Three Fiber / Drei ONLY when device supports WebGL & desktop viewport
const LazyCinematicCanvas = React.lazy(() => import('./three/CinematicCalendarCanvas'));

const SCENES = [
  { id: 'hero', num: '01', label: 'Studio Hero' },
  { id: 'pages', num: '02', label: 'Page Flip' },
  { id: 'photo', num: '03', label: 'Photo Frame' },
  { id: 'templates', num: '04', label: '3D Templates' },
  { id: 'studio', num: '05', label: 'Start Creating' },
] as const;

function detectWebGLCapability(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  // Reserve full Three.js WebGL scene for desktop screens (>= 1024px);
  // phones and tablets get instant CSS 3D stage with zero WebGL download & zero overlap.
  if (window.innerWidth < 1024) return false;

  // Respect Data-Saver / constrained connections and low-memory devices
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  if (nav.connection?.saveData) return false;
  if (nav.connection?.effectiveType === '2g' || nav.connection?.effectiveType === 'slow-2g') {
    return false;
  }
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory < 4) return false;
  if (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency < 4) {
    return false;
  }

  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

export const CinematicHomepageStage: React.FC = () => {
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const heroCopyRef = useRef<HTMLDivElement | null>(null);
  const scrollStateRef = useRef<ScrollState>({
    progress: 0,
    pointerX: 0,
    pointerY: 0,
  });

  const [useWebGL, setUseWebGL] = useState<boolean>(false);
  const [canvasReady, setCanvasReady] = useState<boolean>(false);
  const [activeScene, setActiveScene] = useState<number>(0);
  const [isLightTransition, setIsLightTransition] = useState<boolean>(false);
  const [hoveredTemplate, setHoveredTemplate] = useState<HoveredTemplateInfo | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotionChange = (e: MediaQueryListEvent) => {
      if (e.matches) setUseWebGL(false);
    };
    mq.addEventListener('change', onMotionChange);

    const capable = detectWebGLCapability();
    if (!capable) {
      return () => mq.removeEventListener('change', onMotionChange);
    }
    // Defer WebGL chunk activation until after initial Hero LCP paint settles
    const activate = () => setUseWebGL(true);
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(activate, { timeout: 220 });
      return () => {
        mq.removeEventListener('change', onMotionChange);
        w.cancelIdleCallback?.(id);
      };
    }
    const t = window.setTimeout(activate, 60);
    return () => {
      mq.removeEventListener('change', onMotionChange);
      window.clearTimeout(t);
    };
  }, []);

  // Wire GSAP ScrollTrigger + Lenis smooth scrolling cleanly (no scroll hijacking)
  useEffect(() => {
    if (!useWebGL) return;

    let cleanup: (() => void) | undefined;
    let cancelled = false;

    (async () => {
      const [{ default: gsap }, { ScrollTrigger }, { default: Lenis }] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
        import('lenis'),
      ]);

      if (cancelled || !stageContainerRef.current) return;

      gsap.registerPlugin(ScrollTrigger);

      // Gentle entrance choreography for Hero headline & CTAs
      if (heroCopyRef.current) {
        const children = heroCopyRef.current.querySelectorAll('[data-hero-reveal]');
        gsap.fromTo(
          children,
          { y: 18, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.75,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          }
        );
      }

      // Smooth scrolling via Lenis on wheel/trackpad, respecting native touch scrolling
      const lenis = new Lenis({
        lerp: 0.095,
        smoothWheel: true,
        syncTouch: false,
      });

      lenis.on('scroll', ScrollTrigger.update);

      const rafTick = (time: number) => {
        lenis.raf(time * 1000);
      };
      gsap.ticker.add(rafTick);
      gsap.ticker.lagSmoothing(0);

      // Master ScrollTrigger driving all 5 3D scenes via progress (0..1)
      const st = ScrollTrigger.create({
        trigger: stageContainerRef.current,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.45,
        onUpdate: (self) => {
          const p = self.progress;
          scrollStateRef.current.progress = p;

          let sceneIdx = 0;
          if (p >= 0.86) sceneIdx = 4;
          else if (p >= 0.66) sceneIdx = 3;
          else if (p >= 0.44) sceneIdx = 2;
          else if (p >= 0.2) sceneIdx = 1;

          setActiveScene((prev) => (prev === sceneIdx ? prev : sceneIdx));
          setIsLightTransition(p >= 0.87);
        },
      });

      // Subtle pointer parallax tracking (GPU-friendly mutable ref)
      const handlePointerMove = (e: PointerEvent) => {
        scrollStateRef.current.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
        scrollStateRef.current.pointerY = (e.clientY / window.innerHeight) * 2 - 1;
      };
      window.addEventListener('pointermove', handlePointerMove, { passive: true });

      cleanup = () => {
        window.removeEventListener('pointermove', handlePointerMove);
        st.kill();
        gsap.ticker.remove(rafTick);
        lenis.destroy();
      };
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [useWebGL]);

  const jumpToScene = (idx: number) => {
    const el = stageContainerRef.current;
    if (!el) return;
    const targets = [0.0, 0.27, 0.53, 0.75, 0.94];
    const totalScrollable = Math.max(0, el.offsetHeight - window.innerHeight);
    const targetTop = el.offsetTop + totalScrollable * targets[idx];
    window.scrollTo({ top: targetTop, behavior: 'smooth' });
  };

  // Fallback for mobile, weaker hardware, WebGL-unavailable, or prefers-reduced-motion:
  // Instant crisp CSS 3D hero + lightweight transition straight into the studio.
  if (!useWebGL) {
    return (
      <div>
        <Hero3DCalendar />
        <section className="bg-[#FAF8F4] py-14 border-b border-[#E4DFD5]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <a
                href="/builder"
                className="rounded-2xl bg-white border border-[#E4DFD5] p-5 hover:border-[#C83E2B] transition-colors"
              >
                <span className="font-mono text-[10px] uppercase tracking-widest text-[#C83E2B]">
                  01 · Vector PDF Builder
                </span>
                <h3 className="font-serif text-2xl text-[#141413] mt-1">Customize Any Layout</h3>
                <p className="text-xs text-[#57534E] mt-1.5">
                  7 layouts, 6 paper sizes up to 27×40 poster, notes, and holidays.
                </p>
              </a>
              <a
                href="/photo-calendar"
                className="rounded-2xl bg-white border border-[#E4DFD5] p-5 hover:border-[#C83E2B] transition-colors"
              >
                <span className="font-mono text-[10px] uppercase tracking-widest text-[#C83E2B]">
                  02 · Photo Studio
                </span>
                <h3 className="font-serif text-2xl text-[#141413] mt-1">300-DPI Photo Calendars</h3>
                <p className="text-xs text-[#57534E] mt-1.5">
                  Frame 12 personal photos locally in your browser with zero uploads.
                </p>
              </a>
              <a
                href="/calendar"
                className="rounded-2xl bg-white border border-[#E4DFD5] p-5 hover:border-[#C83E2B] transition-colors"
              >
                <span className="font-mono text-[10px] uppercase tracking-widest text-[#C83E2B]">
                  03 · Quick Note Planner
                </span>
                <h3 className="font-serif text-2xl text-[#141413] mt-1">Type & Print Now</h3>
                <p className="text-xs text-[#57534E] mt-1.5">
                  Click any day to type notes, toggle holidays, and print cleanly.
                </p>
              </a>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div
      ref={stageContainerRef}
      className="relative min-h-[470vh] bg-[#111110]"
      aria-label="Cinematic 3D Calendar Studio Experience"
    >
      {/* Sticky Full-Viewport 3D Stage */}
      <div className="sticky top-16 h-[calc(100vh-4rem)] w-full overflow-hidden">
        {/* Layer 1: Lazy-Loaded Three.js / R3F WebGL Canvas */}
        <div
          className={`absolute inset-0 transition-opacity duration-700 ${
            canvasReady ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <Suspense fallback={null}>
            <LazyCinematicCanvas
              scrollStateRef={scrollStateRef}
              onReady={() => setCanvasReady(true)}
              onHoverTemplate={setHoveredTemplate}
            />
          </Suspense>
        </div>

        {/* Instant First-Paint Studio Backdrop while WebGL boots (zero delay for headline/CTA) */}
        {!canvasReady && (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[#111110]"
            style={{
              background:
                'radial-gradient(ellipse 60% 55% at 72% 48%, rgba(250,244,232,0.08), #111110 70%)',
            }}
          />
        )}

        {/* Layer 2: Scene Narrative & Interactive UI Overlays (pointer-events-none wrapper so 3D cards remain interactive!) */}
        <div className="pointer-events-none relative z-10 h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* SCENE 1 — HERO */}
          <div
            className={`absolute left-4 sm:left-6 lg:left-8 right-4 top-1/2 -translate-y-1/2 max-w-xl transition-opacity duration-500 ${
              activeScene === 0 ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
            }`}
          >
            <div
              ref={heroCopyRef}
              className={`space-y-6 transition-transform duration-500 ${
                activeScene === 0 ? 'translate-y-0' : '-translate-y-5'
              }`}
            >
            <div
              data-hero-reveal
              className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full border border-[#2C2A26] bg-[#191817]/90 text-xs text-[#C7C1B6]"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#C83E2B]" />
              <span className="font-mono uppercase tracking-[0.16em] text-[10.5px]">
                Free Vector PDF · 300-DPI Photo Studio · Zero Sign-Up
              </span>
            </div>

            <h1
              data-hero-reveal
              className="font-serif text-[48px] sm:text-[60px] lg:text-[68px] leading-[1.01] tracking-[-0.025em] text-[#FAF8F4]"
            >
              Printable calendars,{' '}
              <span className="italic text-[#E8DFD1]">elevated</span> to archival print.
            </h1>

            <p
              data-hero-reveal
              className="text-[16px] sm:text-[17.5px] leading-[1.65] text-[#B8B2A7] max-w-lg"
            >
              Design precision-grid monthly, annual, and personalized photo calendars directly in
              your browser. Export crisp print-shop PDFs on any paper size from Letter and A4 to
              studio wall posters.
            </p>

            <div data-hero-reveal className="flex flex-wrap items-center gap-3.5 pt-1">
              <a
                href="/builder"
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full bg-[#C83E2B] hover:bg-[#A62F1F] text-[#FAF8F4] text-[14.5px] font-semibold transition-colors shadow-lg shadow-black/40"
              >
                <span>Create a Calendar</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href="/templates"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-[#383530] hover:border-[#78716C] bg-[#181715]/90 hover:bg-[#22201D] text-[#FAF8F4] text-[14.5px] font-medium transition-colors"
              >
                <span>Explore Templates</span>
              </a>
            </div>

            <div
              data-hero-reveal
              className="pt-4 border-t border-[#252320] flex flex-wrap items-center gap-6 text-xs text-[#9E988D]"
            >
              <a href="/studio" className="inline-flex items-center gap-1.5 hover:text-[#FAF8F4] transition-colors">
                <Sliders className="w-3.5 h-3.5 text-[#C83E2B]" />
                <span>Design Studio</span>
              </a>
              <a href="/photo-calendar" className="inline-flex items-center gap-1.5 hover:text-[#FAF8F4] transition-colors">
                <Camera className="w-3.5 h-3.5 text-[#C83E2B]" />
                <span>12-Month Photo Books</span>
              </a>
              <a href="/calendar" className="inline-flex items-center gap-1.5 hover:text-[#FAF8F4] transition-colors">
                <Printer className="w-3.5 h-3.5 text-[#C83E2B]" />
                <span>Quick Monthly Print</span>
              </a>
            </div>
            </div>
          </div>

          {/* SCENE 2 — PAGE TRANSFORMATION */}
          <div
            className={`absolute left-4 sm:left-6 lg:left-8 right-4 top-1/2 -translate-y-1/2 max-w-md transition-opacity duration-500 ${
              activeScene === 1 ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
            }`}
          >
            <div
              className={`space-y-5 transition-transform duration-500 ${
                activeScene === 1 ? 'translate-y-0' : 'translate-y-5'
              }`}
            >
            <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-[#D9775F]">
              <Layers className="w-3.5 h-3.5" />
              <span>02 · Page Transformation</span>
            </div>
            <h2 className="font-serif text-[40px] sm:text-[50px] leading-[1.03] tracking-[-0.02em] text-[#FAF8F4]">
              Every month separates into crisp, <span className="italic">tactile</span> layers.
            </h2>
            <p className="text-[15.5px] leading-relaxed text-[#B8B2A7]">
              Watch twelve months unfold with real Gregorian accuracy, ISO week alignments, shaded
              weekends, and optional national holidays — rendered in razor-sharp vector typography
              instead of blurry raster screenshots.
            </p>
            <div className="flex flex-wrap gap-2 pt-1 font-mono text-[10.5px] text-[#D4CEC2]">
              <span className="px-3 py-1 rounded-full bg-[#1C1B19] border border-[#2E2C28]">
                Dec 2026 → Mar 2027
              </span>
              <span className="px-3 py-1 rounded-full bg-[#1C1B19] border border-[#2E2C28]">
                Sun / Mon Start
              </span>
              <span className="px-3 py-1 rounded-full bg-[#1C1B19] border border-[#2E2C28]">
                Any Year 1900–2100
              </span>
            </div>
            <div className="pt-2">
              <a
                href="/calendar"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#FAF8F4] hover:text-[#C83E2B] transition-colors"
              >
                <span>Open Interactive Monthly Planner</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
            </div>
          </div>

          {/* SCENE 3 — PHOTO TRANSFORMATION */}
          <div
            className={`absolute left-4 sm:left-6 lg:left-8 right-4 top-1/2 -translate-y-1/2 max-w-md transition-opacity duration-500 ${
              activeScene === 2 ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
            }`}
          >
            <div
              className={`space-y-5 transition-transform duration-500 ${
                activeScene === 2 ? 'translate-y-0' : 'translate-y-5'
              }`}
            >
            <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-[#D9775F]">
              <Camera className="w-3.5 h-3.5" />
              <span>03 · Photo-Calendar Studio</span>
            </div>
            <h2 className="font-serif text-[40px] sm:text-[50px] leading-[1.03] tracking-[-0.02em] text-[#FAF8F4]">
              Drop your photograph into <span className="italic">gallery</span> framing.
            </h2>
            <p className="text-[15.5px] leading-relaxed text-[#B8B2A7]">
              Images seat seamlessly into museum-mat borders above refined date typography. Fine-tune
              focal crops, analog film grades, and personal birthdays privately in your browser —
              zero server uploads, 300-DPI print-shop PDF export.
            </p>
            <div className="pt-2">
              <a
                href="/photo-calendar"
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-[#C83E2B] hover:bg-[#A62F1F] text-[#FAF8F4] text-sm font-semibold transition-colors shadow-lg shadow-black/40"
              >
                <Camera className="w-4 h-4" />
                <span>Launch Photo-Calendar Studio</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
            </div>
          </div>

          {/* SCENE 4 — FLOATING 3D TEMPLATE SHOWCASE */}
          <div
            className={`absolute inset-x-0 top-8 bottom-10 flex flex-col justify-between items-center text-center px-4 transition-all duration-500 ${
              activeScene === 3 ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            <div className="space-y-2 max-w-xl">
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#D9775F]">
                04 · Interactive 3D Template Showcase
              </p>
              <h2 className="font-serif text-[34px] sm:text-[44px] leading-none text-[#FAF8F4]">
                Move your cursor across each <span className="italic">edition</span>.
              </h2>
            </div>

            <div className="pointer-events-auto flex flex-col items-center gap-3">
              {hoveredTemplate ? (
                <a
                  href={hoveredTemplate.href}
                  className="px-5 py-2.5 rounded-full bg-[#FAF8F4] text-[#141413] shadow-xl flex items-center gap-3 transition-all"
                >
                  <span className="font-serif text-lg leading-none">{hoveredTemplate.title}</span>
                  <span className="text-xs text-[#57534E] hidden sm:inline">
                    · {hoveredTemplate.subtitle}
                  </span>
                  <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#C83E2B] font-semibold">
                    Open →
                  </span>
                </a>
              ) : (
                <div className="px-4 py-2 rounded-full bg-[#1A1917]/90 border border-[#2F2D29] text-xs font-mono text-[#A6A095]">
                  Hover any floating calendar card to inspect · Click to customize
                </div>
              )}
            </div>
          </div>

          {/* SCENE 5 — TRANSITION TO BRIGHT CALENDAR STUDIO */}
          <div
            className={`absolute inset-x-0 bottom-10 flex flex-col items-center text-center px-4 transition-all duration-500 ${
              activeScene === 4
                ? 'opacity-100 translate-y-0 pointer-events-auto'
                : 'opacity-0 translate-y-8 pointer-events-none'
            }`}
          >
            <div className="max-w-3xl rounded-2xl bg-[#FAF8F4]/95 backdrop-blur-md border border-[#DED8CE] p-6 sm:p-8 shadow-2xl text-[#141413]">
              <p className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-[#C83E2B]">
                05 · Ready to Create
              </p>
              <h2 className="font-serif text-[34px] sm:text-[44px] leading-[1.05] mt-1.5">
                Step straight into your <span className="italic">calendar studio</span>.
              </h2>
              <p className="text-sm text-[#57534E] mt-2 max-w-xl mx-auto">
                Choose how you want to begin — customize every print specification, frame personal
                photographs, or type notes directly on this month’s grid.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <a
                  href="/studio"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#C83E2B] hover:bg-[#A62F1F] text-[#FAF8F4] text-xs sm:text-sm font-semibold transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Open Design Studio</span>
                </a>
                <a
                  href="/builder"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#141413] hover:bg-[#2B2926] text-[#FAF8F4] text-xs sm:text-sm font-semibold transition-colors"
                >
                  <Sliders className="w-4 h-4" />
                  <span>Quick PDF Builder</span>
                </a>
                <a
                  href="/calendar"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-[#141413] hover:bg-[#141413] hover:text-[#FAF8F4] text-[#141413] text-xs sm:text-sm font-semibold transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  <span>Monthly Note Planner</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Right-Edge Minimal Archival Scene Navigation Rail */}
        <nav
          aria-label="Cinematic scene navigation"
          className="hidden lg:flex flex-col items-end gap-2.5 absolute right-6 top-1/2 -translate-y-1/2 z-20"
        >
          {SCENES.map((sc, idx) => {
            const active = idx === activeScene;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => jumpToScene(idx)}
                className="group flex items-center gap-2.5 cursor-pointer py-0.5"
                aria-label={`Jump to scene ${sc.num}: ${sc.label}`}
              >
                <span
                  className={`font-mono text-[10px] uppercase tracking-[0.16em] transition-all ${
                    active
                      ? isLightTransition
                        ? 'text-[#141413] opacity-100'
                        : 'text-[#FAF8F4] opacity-100'
                      : isLightTransition
                        ? 'text-[#78716C] opacity-0 group-hover:opacity-100'
                        : 'text-[#8C867C] opacity-0 group-hover:opacity-100'
                  }`}
                >
                  {sc.num} · {sc.label}
                </span>
                <span
                  className={`block h-[2px] rounded-full transition-all ${
                    active
                      ? 'w-7 bg-[#C83E2B]'
                      : isLightTransition
                        ? 'w-3 bg-[#C8C2B7] group-hover:w-5 group-hover:bg-[#141413]'
                        : 'w-3 bg-[#3F3C37] group-hover:w-5 group-hover:bg-[#FAF8F4]'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Bottom Scroll Cue (Hero) / Skip to Workspace */}
        <div className="absolute bottom-5 left-6 sm:left-8 right-6 sm:right-8 z-20 flex items-center justify-between pointer-events-none">
          <div
            className={`inline-flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.18em] transition-opacity duration-300 ${
              activeScene === 0 ? 'opacity-100 text-[#9E988D]' : 'opacity-0'
            }`}
          >
            <ArrowDown className="w-3.5 h-3.5 text-[#C83E2B] animate-bounce" />
            <span>Scroll to transform calendar</span>
          </div>

          <a
            href="#studio-workspace"
            className={`pointer-events-auto font-mono text-[10px] uppercase tracking-[0.16em] px-3 py-1.5 rounded-full border transition-colors ${
              isLightTransition
                ? 'border-[#D8D2C7] bg-white/90 text-[#141413] hover:border-[#141413]'
                : 'border-[#2E2C28] bg-[#191817]/85 text-[#A6A095] hover:text-[#FAF8F4]'
            }`}
          >
            Jump to Tools ↓
          </a>
        </div>
      </div>
    </div>
  );
};
