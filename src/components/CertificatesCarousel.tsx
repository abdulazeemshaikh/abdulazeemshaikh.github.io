import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { CERTIFICATES } from '../data/certificates';
import './CertificatesCarousel.css';

const PHOTO_CLASS = 'PhotosCarouselMenu-module--photo--61209';
const LANDSCAPE_CLASS = 'PhotosCarouselMenu-module--landscape--05e81';
const META_CLASS = 'PhotosCarouselMenu-module--meta--6f42c';

export const CertificatesCarousel: React.FC = () => {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [landscapeIds, setLandscapeIds] = useState<Record<string, boolean>>({});

  const updateArrows = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateArrows();
    const el = scrollerRef.current;
    if (!el) return;
    el.addEventListener('scroll', updateArrows, { passive: true });
    window.addEventListener('resize', updateArrows);
    return () => {
      el.removeEventListener('scroll', updateArrows);
      window.removeEventListener('resize', updateArrows);
    };
  }, [updateArrows]);

  const scrollCarousel = (direction: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const item = el.querySelector<HTMLElement>('[data-cert-photo]');
    const amount = item ? item.offsetWidth + 14 : el.clientWidth * 0.8;
    el.scrollBy({ left: direction * amount, behavior: 'smooth' });
  };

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

  return (
    <section className="w-full max-w-[976px] mt-12 order-5 sm:order-5 min-w-0">
      {/* Header */}
      <div className="flex items-center gap-2.5 w-full mb-4">
        <h2 className="text-sm font-bold tracking-tight text-black">
          Certificates ({CERTIFICATES.length})
        </h2>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => scrollCarousel(-1)}
            disabled={!canScrollLeft}
            aria-label="Previous certificates"
            className="flex items-center justify-center w-8 h-8 rounded-full border border-black/10 text-black/60 hover:text-black hover:border-black/25 hover:bg-black/[0.03] transition-all disabled:opacity-20 disabled:cursor-not-allowed active:scale-95"
          >
            <ChevronLeft size={16} strokeWidth={1.8} />
          </button>
          <button
            type="button"
            onClick={() => scrollCarousel(1)}
            disabled={!canScrollRight}
            aria-label="Next certificates"
            className="flex items-center justify-center w-8 h-8 rounded-full border border-black/10 text-black/60 hover:text-black hover:border-black/25 hover:bg-black/[0.03] transition-all disabled:opacity-20 disabled:cursor-not-allowed active:scale-95"
          >
            <ChevronRight size={16} strokeWidth={1.8} />
          </button>
        </div>
      </div>

      {/* Photos carousel menu */}
      <div
        ref={scrollerRef}
        className="PhotosCarouselMenu-module--container--dc273"
      >
        {CERTIFICATES.map((certificate, index) => {
          const isLandscape = landscapeIds[certificate.id] ?? true;
          return (
            <button
              key={certificate.id}
              data-cert-photo
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`View ${certificate.title} certificate`}
              className={isLandscape ? `${PHOTO_CLASS} ${LANDSCAPE_CLASS}` : PHOTO_CLASS}
            >
              <img
                alt={certificate.title}
                loading={index < 10 ? 'eager' : 'lazy'}
                src={certificate.preview}
                draggable={false}
                onLoad={(e) => {
                  const img = e.currentTarget;
                  const landscape = img.naturalWidth > img.naturalHeight;
                  setLandscapeIds((prev) =>
                    prev[certificate.id] === landscape
                      ? prev
                      : { ...prev, [certificate.id]: landscape }
                  );
                }}
              />
              <div className={META_CLASS}>
                <div>{certificate.title}</div>
                <div>{certificate.issuer}</div>
              </div>
            </button>
          );
        })}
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
