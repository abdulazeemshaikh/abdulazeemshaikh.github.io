import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { CERTIFICATES } from '../data/certificates';
import './CertificatesCarousel.css';

const PHOTO_CLASS = 'PhotosCarouselMenu-module--photo--61209';
const LANDSCAPE_CLASS = 'PhotosCarouselMenu-module--landscape--05e81';
const META_CLASS = 'PhotosCarouselMenu-module--meta--6f42c';

const GAP = 10;
// 72 cells = 9 full 8-item pattern blocks (desktop) and 18 full 4-item blocks
// (mobile), so each copy of the grid ends on a complete row and the loop is seamless.
const LOOP_CELLS = 72;

type TileSize = 'normal' | 'wide' | 'tall';

const sizeFor = (index: number, cols: number): TileSize => {
  if (cols <= 2) {
    const m = index % 4;
    return m === 0 || m === 1 ? 'wide' : 'normal';
  }
  const m = index % 8;
  if (m === 3) return 'tall';
  if (m === 0 || m === 4 || m === 7) return 'wide';
  return 'normal';
};

export const CertificatesCarousel: React.FC = () => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const firstGridRef = useRef<HTMLDivElement>(null);

  const [cols, setCols] = useState(4);
  const [paused, setPaused] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [landscapeIds, setLandscapeIds] = useState<Record<string, boolean>>({});

  const pausedRef = useRef(false);
  pausedRef.current = paused || activeIndex !== null;

  // Measure the viewport so every grid row is exactly one column wide.
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const apply = (width: number) => {
      if (width <= 0) return;
      const nextCols = width < 560 ? 2 : 4;
      const cell = (width - GAP * (nextCols - 1)) / nextCols;
      el.style.setProperty('--pm-cols', String(nextCols));
      el.style.setProperty('--pm-cell', `${cell}px`);
      setCols((prev) => (prev === nextCols ? prev : nextCols));
    };

    apply(el.clientWidth);
    const observer = new ResizeObserver((entries) => {
      apply(entries[0].contentRect.width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const cells = useMemo(
    () =>
      Array.from({ length: LOOP_CELLS }, (_, i) => {
        const certificateIndex = i % CERTIFICATES.length;
        return {
          key: `${i}-${CERTIFICATES[certificateIndex].id}`,
          certificateIndex,
          certificate: CERTIFICATES[certificateIndex],
          size: sizeFor(i, cols),
        };
      }),
    [cols]
  );

  // Continuous downward scroll: translate the two stacked copies and wrap.
  useEffect(() => {
    const track = trackRef.current;
    const firstGrid = firstGridRef.current;
    if (!track || !firstGrid) return;

    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduceMotion) {
      track.style.transform = 'none';
      return;
    }

    let raf = 0;
    let last = performance.now();
    let offset = 0;
    const SPEED = 32; // px per second

    const tick = (now: number) => {
      const dt = Math.min(now - last, 64);
      last = now;
      const distance = firstGrid.offsetHeight + GAP;

      if (!pausedRef.current && !document.hidden && distance > 0) {
        offset = (offset + (SPEED * dt) / 1000) % distance;
        track.style.transform = `translate3d(0, ${-offset.toFixed(2)}px, 0)`;
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (activeIndex === null) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveIndex(null);
      if (e.key === 'ArrowRight') {
        setActiveIndex((i) => (i === null ? null : (i + 1) % CERTIFICATES.length));
      }
      if (e.key === 'ArrowLeft') {
        setActiveIndex((i) =>
          i === null ? null : (i - 1 + CERTIFICATES.length) % CERTIFICATES.length
        );
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeIndex]);

  const activeCertificate = activeIndex === null ? null : CERTIFICATES[activeIndex];

  const handleImageLoad = (id: string, naturalWidth: number, naturalHeight: number) => {
    const landscape = naturalWidth > naturalHeight;
    setLandscapeIds((prev) =>
      prev[id] === landscape ? prev : { ...prev, [id]: landscape }
    );
  };

  const renderGrid = (copy: 0 | 1) => (
    <div
      key={copy}
      ref={copy === 0 ? firstGridRef : undefined}
      className={`pm-grid${copy === 1 ? ' pm-clone' : ''}`}
      aria-hidden={copy === 1 ? true : undefined}
    >
      {cells.map(({ key, certificate, certificateIndex, size }, index) => {
        const landscape = landscapeIds[certificate.id] ?? true;
        return (
          <button
            key={`${copy}-${key}`}
            type="button"
            tabIndex={copy === 1 ? -1 : undefined}
            onClick={() => setActiveIndex(certificateIndex)}
            aria-label={`View ${certificate.title} certificate`}
            className={[
              PHOTO_CLASS,
              landscape ? LANDSCAPE_CLASS : '',
              size === 'wide' ? 'pm-wide' : '',
              size === 'tall' ? 'pm-tall' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <img
              alt={certificate.title}
              loading={copy === 0 && index < 10 ? 'eager' : 'lazy'}
              src={certificate.preview}
              draggable={false}
              onLoad={(e) => {
                const img = e.currentTarget;
                handleImageLoad(certificate.id, img.naturalWidth, img.naturalHeight);
              }}
            />
            <div className={META_CLASS}>
              <div>{certificate.title}</div>
              <div>{certificate.issuer.split('|')[0].trim()}</div>
            </div>
          </button>
        );
      })}
    </div>
  );

  return (
    <section className="w-full max-w-[976px] mt-12 order-5 sm:order-5 min-w-0">
      {/* Header */}
      <div className="flex items-center gap-2.5 w-full mb-4">
        <h2 className="text-sm font-bold tracking-tight text-black">
          Certificates ({CERTIFICATES.length})
        </h2>
      </div>

      {/* Infinite downward photo grid */}
      <div
        ref={viewportRef}
        className="PhotosCarouselMenu-module--container--dc273"
        role="region"
        aria-roledescription="carousel"
        aria-label={`Certificates (${CERTIFICATES.length})`}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={() => setPaused(false)}
      >
        <div ref={trackRef} className="pm-track">
          {renderGrid(0)}
          {renderGrid(1)}
        </div>
      </div>

      {/* Large image pop-up */}
      <AnimatePresence>
        {activeCertificate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveIndex(null)}
            className="fixed inset-0 bg-transparent backdrop-blur-xl z-[130] flex items-center justify-center p-4 sm:p-8 cursor-zoom-out"
          >
            <button
              type="button"
              onClick={() => setActiveIndex(null)}
              className="absolute top-5 right-5 sm:top-6 sm:right-6 text-black/70 hover:text-black bg-black/5 hover:bg-black/10 border border-black/10 p-2.5 rounded-full transition-all duration-200 z-20 shadow-sm"
              aria-label="Close certificate"
            >
              <X size={20} />
            </button>

            {CERTIFICATES.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveIndex(
                      (i) => (i === null ? null : (i - 1 + CERTIFICATES.length) % CERTIFICATES.length)
                    );
                  }}
                  aria-label="Previous certificate"
                  className="absolute left-2 sm:left-5 top-1/2 -translate-y-1/2 z-20 text-black/70 hover:text-black bg-black/5 hover:bg-black/10 border border-black/10 p-2.5 rounded-full transition-all duration-200 active:scale-95 shadow-sm"
                >
                  <ChevronLeft size={22} />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveIndex((i) => (i === null ? null : (i + 1) % CERTIFICATES.length));
                  }}
                  aria-label="Next certificate"
                  className="absolute right-2 sm:right-5 top-1/2 -translate-y-1/2 z-20 text-black/70 hover:text-black bg-black/5 hover:bg-black/10 border border-black/10 p-2.5 rounded-full transition-all duration-200 active:scale-95 shadow-sm"
                >
                  <ChevronRight size={22} />
                </button>
              </>
            )}

            <motion.div
              key={activeCertificate.id}
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              onClick={(e) => e.stopPropagation()}
              className="w-[92vw] sm:w-[86vw] max-w-[900px] bg-white rounded-lg shadow-2xl border border-black/10 overflow-hidden flex flex-col cursor-default select-none"
            >
              <div className="aspect-[1.414/1] flex items-center justify-center overflow-hidden">
                <img
                  src={activeCertificate.preview}
                  alt={`${activeCertificate.title} certificate`}
                  className="w-full h-full object-contain pointer-events-none"
                />
              </div>
              <div className="flex items-baseline justify-between gap-4 px-5 py-3 border-t border-black/10">
                <span className="text-sm text-black truncate">{activeCertificate.title}</span>
                <span className="text-[11px] uppercase tracking-[0.12em] text-black/50 shrink-0">
                  {activeCertificate.issuer}
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};

export default CertificatesCarousel;
