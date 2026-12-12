import React, { useEffect, useRef } from 'react';

/**
 * Orchestrates GPU-accelerated GSAP ScrollTrigger transitions, scrubbed 3D sheet
 * unfolding, photo parallax, light-to-dark section expansion, hairline rule draws,
 * and a hairline top scroll progress bar across all homepage sections below the hero.
 *
 * Respects prefers-reduced-motion cleanly (renders everything crisp & visible with
 * zero scroll-triggered hiding when reduced motion is preferred).
 */
export const HomepageScrollChoreography: React.FC = () => {
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let cancelled = false;
    let revertCtx: (() => void) | undefined;

    (async () => {
      const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ]);

      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);

      const ctx = gsap.context(() => {
        // 1. Hairline top scroll progress bar across the full document
        if (progressBarRef.current) {
          gsap.to(progressBarRef.current, {
            scaleX: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: document.documentElement,
              start: 'top top',
              end: 'bottom bottom',
              scrub: 0.15,
            },
          });
        }

        // 2. Editorial hairline rules draw smoothly left -> right
        gsap.utils.toArray<HTMLElement>('[data-rule-draw]').forEach((rule) => {
          gsap.fromTo(
            rule,
            { scaleX: 0, transformOrigin: 'left center' },
            {
              scaleX: 1,
              duration: 0.9,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: rule,
                start: 'top 90%',
                once: true,
              },
            }
          );
        });

        // 3. Editorial headline & narrative block reveals
        gsap.utils.toArray<HTMLElement>('[data-reveal-group]').forEach((group) => {
          const items = group.querySelectorAll<HTMLElement>('[data-reveal-item]');
          if (!items.length) return;
          gsap.fromTo(
            items,
            { y: 28, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.8,
              stagger: 0.09,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
              scrollTrigger: {
                trigger: group,
                start: 'top 84%',
                once: true,
              },
            }
          );
        });

        // 4. Scrubbed 3D Sheet Unfolding (tactile paper sheet rises & levels on scroll)
        gsap.utils.toArray<HTMLElement>('[data-parallax-sheet]').forEach((sheet) => {
          gsap.fromTo(
            sheet,
            {
              y: 44,
              rotateX: 8,
              rotateY: -5,
              scale: 0.955,
              transformPerspective: 1400,
            },
            {
              y: -14,
              rotateX: 0,
              rotateY: 0,
              scale: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: sheet,
                start: 'top 94%',
                end: 'center 42%',
                scrub: 0.75,
              },
            }
          );
        });

        // 5. Darkroom Photo Lightbox stage lift + subtle inner photograph parallax
        gsap.utils.toArray<HTMLElement>('[data-darkroom-stage]').forEach((stage) => {
          gsap.fromTo(
            stage,
            { y: 38, scale: 0.96, opacity: 0.82 },
            {
              y: -10,
              scale: 1,
              opacity: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: stage,
                start: 'top 92%',
                end: 'center 46%',
                scrub: 0.7,
              },
            }
          );
        });

        gsap.utils.toArray<HTMLElement>('[data-photo-parallax]').forEach((img) => {
          gsap.fromTo(
            img,
            { yPercent: -6, scale: 1.09 },
            {
              yPercent: 6,
              scale: 1.09,
              ease: 'none',
              scrollTrigger: {
                trigger: img,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
              },
            }
          );
        });

        // 6. Scroll-driven horizontal archival spec ribbon
        gsap.utils.toArray<HTMLElement>('[data-scroll-marquee]').forEach((track) => {
          const dir = track.dataset.scrollMarquee === 'reverse' ? 1 : -1;
          gsap.fromTo(
            track,
            { xPercent: dir < 0 ? 0 : -14 },
            {
              xPercent: dir < 0 ? -14 : 0,
              ease: 'none',
              scrollTrigger: {
                trigger: track.parentElement || track,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.5,
              },
            }
          );
        });

        // 7. Staggered 3D card cascade waves (Template Gallery, Paper Sizes, Tools)
        gsap.utils.toArray<HTMLElement>('[data-stagger-grid]').forEach((grid) => {
          const cards = grid.querySelectorAll<HTMLElement>('[data-stagger-card]');
          if (!cards.length) return;
          gsap.fromTo(
            cards,
            {
              y: 36,
              opacity: 0,
              rotateX: 5,
              transformPerspective: 1100,
            },
            {
              y: 0,
              opacity: 1,
              rotateX: 0,
              duration: 0.72,
              stagger: { each: 0.075, from: 'start' },
              ease: 'power3.out',
              clearProps: 'transform,opacity',
              scrollTrigger: {
                trigger: grid,
                start: 'top 84%',
                once: true,
              },
            }
          );
        });

        // 8. Dramatic light-to-obsidian architectural band expansion (Paper Sizes section)
        gsap.utils.toArray<HTMLElement>('[data-dark-band]').forEach((band) => {
          gsap.fromTo(
            band,
            {
              scale: 0.965,
              borderRadius: '32px',
            },
            {
              scale: 1,
              borderRadius: '0px',
              ease: 'none',
              scrollTrigger: {
                trigger: band,
                start: 'top 95%',
                end: 'top 35%',
                scrub: 0.6,
              },
            }
          );
        });

        // 9. FAQ items clean progressive reveal
        gsap.utils.toArray<HTMLElement>('[data-faq-list]').forEach((list) => {
          const rows = list.querySelectorAll<HTMLElement>('[data-faq-row]');
          if (!rows.length) return;
          gsap.fromTo(
            rows,
            { y: 18, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.55,
              stagger: 0.06,
              ease: 'power2.out',
              clearProps: 'transform,opacity',
              scrollTrigger: {
                trigger: list,
                start: 'top 86%',
                once: true,
              },
            }
          );
        });
      });

      // Refresh triggers cleanly once lazy client:visible islands settle
      const refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 450);

      revertCtx = () => {
        window.clearTimeout(refreshTimer);
        ctx.revert();
      };
    })();

    return () => {
      cancelled = true;
      revertCtx?.();
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="no-print fixed top-16 left-0 right-0 h-[2px] z-40 pointer-events-none bg-transparent"
    >
      <div
        ref={progressBarRef}
        className="h-full w-full bg-[#C83E2B] origin-left"
        style={{ transform: 'scaleX(0)' }}
      />
    </div>
  );
};
