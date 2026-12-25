import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { CERTIFICATES } from '../data/certificates';
import './CertificatesCarousel.css';

const PHOTO_CLASS = 'PhotosCarouselMenu-module--photo--61209';
const LANDSCAPE_CLASS = 'PhotosCarouselMenu-module--landscape--05e81';

export const CertificatesCarousel: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [landscapeIds, setLandscapeIds] = useState<Record<string, boolean>>({});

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
      <div className="w-full mb-4">
        <h2 className="text-sm font-bold tracking-tight text-black">
          Certificates ({CERTIFICATES.length})
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-black/55 max-w-[640px]">
          Digital marketing, sales &amp; CRM, AI &amp; data, business &amp; finance, web &amp;
          e-commerce, and career &amp; productivity essentials — certified by HubSpot, Google,
          Microsoft, HP LIFE, Coursera and Great Learning.
        </p>
      </div>

      {/* Static grid — all certificates at natural aspect ratio, manual scroll only */}
      <div
        className="PhotosCarouselMenu-module--container--dc273"
        role="region"
        aria-label={`Certificates (${CERTIFICATES.length})`}
      >
        {CERTIFICATES.map((certificate, index) => {
          const landscape = landscapeIds[certificate.id] ?? true;
          return (
            <button
              key={certificate.id}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`View ${certificate.title} certificate`}
              className={landscape ? `${PHOTO_CLASS} ${LANDSCAPE_CLASS}` : PHOTO_CLASS}
            >
              <img
                alt={certificate.title}
                loading={index < 10 ? 'eager' : 'lazy'}
                src={certificate.preview}
                draggable={false}
                onLoad={(e) => {
                  const img = e.currentTarget;
                  const isLandscape = img.naturalWidth > img.naturalHeight;
                  setLandscapeIds((prev) =>
                    prev[certificate.id] === isLandscape
                      ? prev
                      : { ...prev, [certificate.id]: isLandscape }
                  );
                }}
              />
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
                      (i) =>
                        i === null
                          ? null
                          : (i - 1 + CERTIFICATES.length) % CERTIFICATES.length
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
