import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowUpRight, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { CERTIFICATES } from '../data/certificates';
import './CertificatesCarousel.css';

const PHOTO_CLASS = 'PhotosCarouselMenu-module--photo--61209';
const LANDSCAPE_CLASS = 'PhotosCarouselMenu-module--landscape--05e81';

const galleryCertificates = CERTIFICATES.filter((certificate) => certificate.preview);

export const CertificatesCarousel: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [landscapeIds, setLandscapeIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (activeIndex === null) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveIndex(null);
      if (e.key === 'ArrowRight') {
        setActiveIndex((i) => (i === null ? null : (i + 1) % galleryCertificates.length));
      }
      if (e.key === 'ArrowLeft') {
        setActiveIndex((i) =>
          i === null ? null : (i - 1 + galleryCertificates.length) % galleryCertificates.length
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

  const activeCertificate = activeIndex === null ? null : galleryCertificates[activeIndex];

  return (
    <section className="w-full max-w-[976px] mt-12 order-5 sm:order-5 min-w-0">
      {/* Header */}
      <div className="w-full mb-4">
        <h2 className="text-sm font-bold tracking-tight text-black">
          Certificates ({CERTIFICATES.length})
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-black/55 max-w-[640px]">
          Across AI &amp; Agentic AI, Marketing, Sales, Revenue Operations, Business,
          Entrepreneurship, Leadership, Finance, Data Analytics, IT, Networking, Cybersecurity,
          Politics, International Relations, Law, Criminology, Psychology, Health, Science,
          Environment, Sustainability, the Arts, and Languages — with certifications from
          Anthropic (Claude), OpenAI, Grok University, Cisco, IBM, Microsoft, Google, AWS,
          Salesforce, Simplilearn, HubSpot, HP LIFE, Deloitte, IndiaDigital, The Open University
          (OpenLearn), UNESCO, Aalto University, Art Explora Academy, and Sorbonne University.
        </p>
      </div>

      {/* Static grid — all certificates at natural aspect ratio, manual scroll only */}
      <div
        className="PhotosCarouselMenu-module--container--dc273"
        role="region"
        aria-label={`Certificates (${CERTIFICATES.length})`}
      >
        {CERTIFICATES.map((certificate) => {
          if (!certificate.preview) {
            return (
              <a
                key={certificate.id}
                href={certificate.credentialUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Verify ${certificate.title} credential`}
                className={`${PHOTO_CLASS} cert-link-tile`}
              >
                <span className="cert-link-title">{certificate.title}</span>
                <span>
                  {certificate.issuer && (
                    <span className="cert-link-issuer">{certificate.issuer}</span>
                  )}
                  <span className="cert-link-cta">
                    Verify credential
                    <ArrowUpRight size={12} strokeWidth={1.8} />
                  </span>
                </span>
              </a>
            );
          }

          const landscape = landscapeIds[certificate.id] ?? true;
          const galleryIndex = galleryCertificates.findIndex((c) => c.id === certificate.id);
          return (
            <button
              key={certificate.id}
              type="button"
              onClick={() => setActiveIndex(galleryIndex)}
              aria-label={`View ${certificate.title} certificate`}
              className={landscape ? `${PHOTO_CLASS} ${LANDSCAPE_CLASS}` : PHOTO_CLASS}
            >
              <img
                alt={certificate.title}
                loading={galleryIndex < 10 ? 'eager' : 'lazy'}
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

            {galleryCertificates.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveIndex(
                      (i) =>
                        i === null
                          ? null
                          : (i - 1 + galleryCertificates.length) % galleryCertificates.length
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
                    setActiveIndex((i) =>
                      i === null ? null : (i + 1) % galleryCertificates.length
                    );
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
