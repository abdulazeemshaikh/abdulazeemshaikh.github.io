/**
 * Cue Foundations · Chained Spring Arc Carousel
 * ────────────────────────────────────────────
 * A fanned wheel carousel where scroll input triggers a chained spring ripple,
 * propagating tension outward from the leading card like a plucked string.
 */

import React, { useEffect, useRef, useState } from 'react';
import { CERTIFICATES } from '../../data/certificates';

interface Props {
  count?: number;
}

export function CueChainedSpringArcCarousel({ count = 10 }: Props) {
  // Use the most recent certificates
  const images = CERTIFICATES.slice(-count).map(c => c.preview);
  const labels = CERTIFICATES.slice(-count).map(c => c.title.substring(0, 15).toUpperCase());

  const initialIndex = Math.floor(images.length / 2);
  const gapAngle = 16;
  const stiffness = 0.2;
  const damping = 0.4;

  const [focusedIndex, setFocusedIndex] = useState(initialIndex);
  const cardsElRef = useRef<Array<HTMLDivElement | null>>([]);
  const rafRef = useRef<number | null>(null);
  const stateRef = useRef({
    activeIndex: initialIndex,
    cards: images.map(() => ({ angle: 0, velocity: 0 })),
    isIntro: true,
    introFanning: false,
    isScrolling: false,
  });
  const reducedMotion = typeof window !== 'undefined'
    ? window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    : false;

  useEffect(() => {
    cardsElRef.current.forEach((el, i) => {
      if (el) el.style.zIndex = String(images.length - Math.abs(i - initialIndex));
    });

    let fanTimer: ReturnType<typeof setTimeout> | undefined;
    if (reducedMotion) {
      const st = stateRef.current;
      st.cards.forEach((c, i) => {
        c.angle = (i - st.activeIndex) * gapAngle;
        c.velocity = 0;
      });
      st.isIntro = false;
    } else {
      fanTimer = setTimeout(() => { stateRef.current.introFanning = true; }, 1000);
    }

    const step = () => {
      const st = stateRef.current;

      if (st.isIntro) {
        if (st.introFanning) {
          let settled = true;
          for (let i = 0; i < st.cards.length; i++) {
            const target = (i - st.activeIndex) * gapAngle;
            const force = (target - st.cards[i].angle) * 0.01;
            st.cards[i].velocity += force;
            st.cards[i].velocity *= 0.88;
            st.cards[i].angle    += st.cards[i].velocity;
            if (Math.abs(target - st.cards[i].angle) > 0.5 || Math.abs(st.cards[i].velocity) > 0.5) {
              settled = false;
            }
          }
          if (settled) st.isIntro = false;
        }
      } else {
        const n = st.cards.length;
        const leaderIdx = n - 1;
        const leaderTarget = (leaderIdx - st.activeIndex) * gapAngle;
        const leader = st.cards[leaderIdx];
        leader.velocity += (leaderTarget - leader.angle) * stiffness;
        leader.velocity *= damping;
        leader.angle    += leader.velocity;

        for (let i = leaderIdx - 1; i >= 0; i--) {
          const cur  = st.cards[i];
          const next = st.cards[i + 1];
          const target = next.angle - gapAngle;
          cur.velocity += (target - cur.angle) * stiffness;
          cur.velocity *= damping;
          cur.angle    += cur.velocity;
        }
      }

      let minAbs = Infinity;
      let closest = 0;
      st.cards.forEach((c, i) => {
        const el = cardsElRef.current[i];
        if (el) el.style.transform = `rotate(${c.angle}deg) translateY(-200px)`;
        if (Math.abs(c.angle) < minAbs) {
          minAbs = Math.abs(c.angle);
          closest = i;
        }
      });

      if (!st.isIntro) setFocusedIndex(prev => prev === closest ? prev : closest);
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);

    const onWheel = (e: WheelEvent) => {
      const st = stateRef.current;
      if (st.isIntro || Math.abs(e.deltaY) < 15 || st.isScrolling) return;
      if (e.deltaY > 0) st.activeIndex = Math.max(0, st.activeIndex - 1);
      else              st.activeIndex = Math.min(images.length - 1, st.activeIndex + 1);
      st.isScrolling = true;
      setTimeout(() => { st.isScrolling = false; }, 400);
    };
    window.addEventListener('wheel', onWheel, { passive: true });

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (fanTimer) clearTimeout(fanTimer);
      window.removeEventListener('wheel', onWheel);
    };
  }, [images.length, initialIndex, gapAngle, stiffness, damping, reducedMotion]);

  return (
    <div className="ac-carousel-wrapper">
      <style>{CSS}</style>
      <div className="ac-pivot">
        {images.map((src, i) => (
          <div key={i} className="ac-card" ref={el => (cardsElRef.current[i] = el)}>
            <div className="ac-card-inner" style={{ backgroundImage: `url('${src}')` }} />
          </div>
        ))}
      </div>
    </div>
  );
}

const CSS = `
.ac-carousel-wrapper {
  position: relative;
  width: 100%;
  max-width: 976px;
  margin: 0 auto;
  display: flex; justify-content: center; align-items: center;
  overflow: visible;
  height: 400px;
}
.ac-pivot {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex; justify-content: center; align-items: center;
}
.ac-card {
  position: absolute;
  width: 180px; height: 260px;
  left: 50%;
  transform-origin: center bottom;
  margin-left: -90px;
  bottom: 0;
  will-change: transform;
  display: flex; justify-content: center;
}
.ac-card-inner {
  position: absolute; inset: 0;
  border-radius: 6px;
  box-shadow: 0 10px 30px rgba(0,0,0,0.1);
  overflow: hidden;
  background-size: contain; background-position: center; background-repeat: no-repeat;
  background-color: #fff;
  transition: transform 0.4s ease, box-shadow 0.4s ease;
}
.ac-card:hover .ac-card-inner {
  transform: translateY(-20px);
  box-shadow: 0 20px 50px rgba(0,0,0,0.25);
}
`;
