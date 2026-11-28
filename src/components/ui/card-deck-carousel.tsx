"use client"

import * as React from "react"

/*
 * Certificates Carousel — horizontal scroll of certificate images.
 * No rounded corners, no container backgrounds, no arrows, no counter.
 * Clicking opens the certificate in the same tab.
 */

export type Slide = {
  image?: string
  title?: string
  caption?: string
  alt?: string
  href?: string
}

export type CardDeckCarouselProps = {
  slides?: Slide[]
  /** Any CSS length. Default 100svh. */
  height?: number | string
  /** Width of a card, any CSS length. */
  cardWidth?: string
  /** CSS aspect-ratio of a card. */
  aspect?: string
  /** ms per card; 0 turns autoplay off. */
  autoplay?: number
  background?: string
  ink?: string
  onChange?: (index: number) => void
  className?: string
  style?: React.CSSProperties
  ariaLabel?: string
}

const DEFAULT_SLIDES: Slide[] = [
  { title: "Slide 1", caption: "Caption 1" },
  { title: "Slide 2", caption: "Caption 2" },
  { title: "Slide 3", caption: "Caption 3" },
]

const CD_CSS = [
  ".cd-root{position:relative;width:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(20px,3vh,36px);overflow:hidden;background:transparent;color:var(--cd-ink);outline:none;padding:12px 16px;box-sizing:border-box}",
  ".cd-deck{position:relative;width:100%;display:flex;gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;padding:8px 0;touch-action:pan-y;scrollbar-width:none;-ms-overflow-style:none}",
  ".cd-deck::-webkit-scrollbar{display:none}",
  ".cd-card{flex:0 0 auto;width:var(--cd-w);aspect-ratio:var(--cd-aspect);border-radius:0;overflow:hidden;background:transparent;box-shadow:none;transition:transform .3s ease,opacity .3s ease;will-change:transform;scroll-snap-align:start}",
  ".cd-card img{width:100%;height:100%;object-fit:contain;display:block;pointer-events:none;user-select:none}",
  ".cd-meta{display:none}",
  ".cd-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}",
  "@media (prefers-reduced-motion:reduce){.cd-card{transition:opacity .3s ease}}",
].join("\n")

export default function CardDeckCarousel({
  slides = DEFAULT_SLIDES,
  height = "420px",
  cardWidth = "min(78vw, 320px)",
  aspect = "1.414 / 1",
  autoplay = 0,
  background = "transparent",
  ink = "#0b0b0b",
  onChange,
  className,
  style,
  ariaLabel = "Certificate carousel",
}: CardDeckCarouselProps) {
  const n = slides.length
  const deckRef = React.useRef<HTMLDivElement>(null)

  const scrollToSlide = (index: number) => {
    const deck = deckRef.current
    if (!deck) return
    const card = deck.querySelector<HTMLElement>('.cd-card')
    if (!card) return
    const scrollLeft = card.offsetWidth * index + 16 * index
    deck.scrollTo({ left: scrollLeft, behavior: 'smooth' })
  }

  // Autoplay for horizontal scroll
  React.useEffect(() => {
    if (!autoplay || n < 2) return
    const deck = deckRef.current
    if (!deck) return

    let seen = true
    const io = new IntersectionObserver(([e]) => (seen = e.isIntersecting))
    io.observe(deck)

    let currentIndex = 0
    const interval = setInterval(() => {
      if (!seen || document.hidden) return
      currentIndex = (currentIndex + 1) % n
      scrollToSlide(currentIndex)
    }, autoplay)

    return () => {
      clearInterval(interval)
      io.disconnect()
    }
  }, [autoplay, n])

  return (
    <div
      className={["cd-root", className].filter(Boolean).join(" ")}
      style={{
        height,
        ["--cd-h" as string]: typeof height === "number" ? height + "px" : height,
        ["--cd-w" as string]: cardWidth,
        ["--cd-aspect" as string]: aspect,
        ["--cd-ar" as string]: aspect,
        ["--cd-bg" as string]: background,
        ["--cd-ink" as string]: ink,
        ["--cd-muted" as string]: "color-mix(in srgb, var(--cd-ink) 55%, transparent)",
        ["--cd-line" as string]: "color-mix(in srgb, var(--cd-ink) 18%, transparent)",
        ...style,
      }}
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
    >
      <style>{CD_CSS}</style>
      <div ref={deckRef} className="cd-deck">
        {slides.map((sl, i) => (
          <div
            key={i}
            className="cd-card"
            onClick={() => {
              if (sl.href) {
                // Open in same tab instead of new tab
                window.location.href = sl.href
              }
            }}
            style={{ cursor: sl.href ? 'pointer' : 'default' }}
          >
            {sl.image ? <img src={sl.image} alt={sl.alt || sl.title || ""} draggable={false} /> : null}
          </div>
        ))}
      </div>
      <div className="cd-sr" aria-live="polite">
        {slides.length} certificates
      </div>
    </div>
  )
}
