import React, { useEffect, useRef, useState } from 'react';

/**
 * 3D curved lens carousel — a WebGL photo rail where the outer slides bend
 * and grow around a flat centre card, with a soft chromatic fringe and a
 * spring settle. Drag, flick, use the arrows or click a neighbouring card.
 *
 * Adapted from Kedhareswer Naidu's "3D Curved Carousel" (MIT). The active
 * slide accepts custom HTML so a full post card — comments and all — can sit
 * on the centre card while the neighbours stay on the curved canvas.
 */

export interface CurvedLensSlide {
  id: string;
  image: string;
  alt?: string;
}

interface CurvedLensCarouselProps {
  slides: CurvedLensSlide[];
  initialIndex?: number;
  bend?: number;
  label?: string;
  onChange?: (index: number) => void;
  renderOverlay?: (index: number) => React.ReactNode;
  onRequestClose?: () => void;
}

const wrap = (value: number, length: number) =>
  length > 0 ? ((value % length) + length) % length : 0;

const offsetOf = (index: number, position: number, length: number) =>
  length <= 0 ? 0 : wrap(index - position + length / 2, length) - length / 2;

const restFor = (position: number, velocity: number, max = 3) => {
  const projected = position + Math.max(-max, Math.min(max, velocity * 0.18));
  return Math.round(projected);
};

const springStep = (
  position: number,
  velocity: number,
  target: number,
  delta: number,
  stiffness = 11
): [number, number] => {
  const force = (target - position) * stiffness * stiffness - velocity * 2 * stiffness;
  const nextVelocity = velocity + force * delta;
  return [position + nextVelocity * delta, nextVelocity];
};

const pad2 = (value: number) => (value < 10 ? `0${value}` : String(value));

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

/** Width of the centre card, always leaving a glimpse of its neighbours. */
const cardWidthFor = (width: number, height: number) => {
  const mobile = width < 640;
  const byWidth = mobile ? width * 0.7 : Math.min(460, width * 0.9);
  const byHeight = Math.max(190, (height * 0.88 - 140) * 0.8);
  return Math.round(Math.min(byWidth, byHeight, 460));
};

const VERTEX_SHADER = `
attribute vec2 aPos;
uniform vec2 uRes;
uniform vec2 uSize;
uniform float uX;
uniform float uBend;
uniform float uVel;
uniform float uIntro;
uniform float uLift;
varying vec2 vUv;
varying float vX;
void main() {
  vec2 p = vec2(uX + (aPos.x - .5) * uSize.x, (aPos.y - .5) * uSize.y);
  p.y -= (1. - uIntro) * uSize.y * .9;
  vec2 n = p / (uRes * .5);
  float x = clamp(n.x, -1.4, 1.4);
  n.y *= 1. + uBend * x * x;
  n.y += uVel * .05 * sin(aPos.x * 3.14159) * (aPos.y - .5);
  n.x *= 1. - .06 * uBend * x * x;
  n.y += uLift;
  vUv = aPos;
  vX = x;
  gl_Position = vec4(n, 0., 1.);
}
`;

const FRAGMENT_SHADER = `
precision highp float;
uniform sampler2D uTex;
uniform vec2 uSize;
uniform float uAspect;
uniform float uVel;
uniform float uIntro;
uniform float uShift;
uniform float uReady;
varying vec2 vUv;
varying float vX;

float box(vec2 q, vec2 b, float r) {
  vec2 d = abs(q) - b + r;
  return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r;
}

void main() {
  float a = uSize.x / uSize.y;
  vec2 uv = vUv - .5;
  if (uAspect > a) uv.x *= a / uAspect;
  else uv.y *= uAspect / a;
  uv = uv / 1.12 + .5;
  uv.x += uShift;
  float ca = (.0012 + .0045 * vX * vX) * (1. + abs(uVel) * 1.2);
  vec3 c = vec3(
    texture2D(uTex, uv + vec2(ca, 0.)).r,
    texture2D(uTex, uv).g,
    texture2D(uTex, uv - vec2(ca, 0.)).b
  );
  c = mix(vec3(.11, .11, .12), c, uReady);
  c *= 1. - .42 * min(1., vX * vX);
  float d = box((vUv - .5) * uSize, uSize * .5, 14.);
  float rim = smoothstep(-5., 0., d);
  c += rim * .10;
  c += .07 * smoothstep(.55, 1., vUv.y) * (1. - abs(vX));
  float al = smoothstep(.75, -.75, d) * uIntro;
  gl_FragColor = vec4(c * al, al);
}
`;

const compileShader = (gl: WebGLRenderingContext, type: number, source: string) => {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
};

const buildGrid = (columns: number, rows: number) => {
  const vertices: number[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const x0 = column / columns;
      const x1 = (column + 1) / columns;
      const y0 = row / rows;
      const y1 = (row + 1) / rows;
      vertices.push(x0, y0, x1, y0, x0, y1, x0, y1, x1, y0, x1, y1);
    }
  }
  return new Float32Array(vertices);
};

export function CurvedLensCarousel({
  slides,
  initialIndex = 0,
  bend = 0.55,
  label = 'Post carousel',
  onChange,
  renderOverlay,
  onRequestClose,
}: CurvedLensCarouselProps) {
  const total = slides.length;
  const startIndex = total > 0 ? wrap(initialIndex, total) : 0;

  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(startIndex);
  const [settled, setSettled] = useState(true);
  const [dragging, setDragging] = useState(false);
  const [size, setSize] = useState(() => ({
    width: typeof window === 'undefined' ? 1200 : window.innerWidth,
    height: typeof window === 'undefined' ? 800 : window.innerHeight,
  }));

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const cardWidth = cardWidthFor(size.width, size.height);
  const cardHeight = Math.round(cardWidth * 1.25);

  const animRef = useRef({
    position: startIndex,
    velocity: 0,
    target: startIndex,
    active: startIndex,
    dragging: false,
  });
  const overlayVisibleRef = useRef(true);

  const dragRef = useRef({
    startX: 0,
    startPosition: 0,
    lastX: 0,
    lastTime: 0,
    velocity: 0,
    moved: false,
    startedOnCard: false,
  });

  const apiRef = useRef({
    draw: () => {},
    kick: () => {},
    settle: () => {},
    sync: () => {},
  });

  const slidesKey = slides.map((slide) => slide.image).join('|');
  const metricsRef = useRef({ width: size.width, height: size.height, cardWidth, cardHeight });
  metricsRef.current = {
    width: size.width,
    height: size.height,
    cardWidth,
    cardHeight,
  };

  /* ---------------------------------------------------------------- WebGL */
  useEffect(() => {
    const container = rootRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas || total === 0) return;

    const gl = canvas.getContext('webgl', {
      premultipliedAlpha: true,
      antialias: true,
      alpha: true,
    });
    if (!gl) return;

    const program = gl.createProgram();
    const vertex = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fragment = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!program || !vertex || !fragment) return;

    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn('3d-curved-carousel:', gl.getProgramInfoLog(program));
      return;
    }
    gl.useProgram(program);

    const grid = buildGrid(36, 12);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, grid, gl.STATIC_DRAW);
    const positionLocation = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

    const uniforms: Record<string, WebGLUniformLocation | null> = {};
    [
      'uRes',
      'uSize',
      'uX',
      'uBend',
      'uVel',
      'uIntro',
      'uTex',
      'uAspect',
      'uShift',
      'uReady',
      'uLift',
    ].forEach((name) => {
      uniforms[name] = gl.getUniformLocation(program, name);
    });

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

    let disposed = false;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const textures = slides.map((slide) => {
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array([28, 28, 30, 255])
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

      const record = { texture, aspect: 0.8, ready: false };
      const image = new Image();
      if (!slide.image.startsWith('data:')) image.crossOrigin = 'anonymous';
      image.decoding = 'async';
      image.onload = () => {
        if (disposed) return;
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        record.aspect = image.naturalWidth / image.naturalHeight || 0.8;
        record.ready = true;
        apiRef.current.draw();
      };
      image.src = slide.image;
      return record;
    });

    let introStart = performance.now();
    let rafId = 0;
    let lastFrame = 0;

    const draw = () => {
      const metrics = metricsRef.current;
      const width = metrics.width;
      const height = metrics.height;
      const cw = metrics.cardWidth;
      const ch = metrics.cardHeight;
      const anim = animRef.current;

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uniforms.uRes, width, height);
      gl.uniform2f(uniforms.uSize, cw, ch);
      gl.uniform1f(uniforms.uBend, bend);
      gl.uniform1f(uniforms.uVel, reducedMotion?.matches ? 0 : clamp(anim.velocity * 0.12, -1, 1));
      gl.uniform1f(uniforms.uLift, 0);

      const intro = reducedMotion?.matches
        ? 1.5
        : Math.min(1.5, (performance.now() - introStart) / 1100);
      const gap = cw * 0.14;
      const step = cw + gap;

      for (let index = 0; index < total; index += 1) {
        // The HTML card is already sitting on the centre slide: don't draw
        // the canvas copy underneath it (short/wide posts would peek out).
        if (overlayVisibleRef.current && index === anim.active) continue;

        const offset = offsetOf(index, anim.position, total);
        const x = offset * step;
        if (Math.abs(x) > width * 0.5 + step * 1.5) continue;

        const distance = Math.abs(offset);
        const raw = Math.max(0, Math.min(1, (intro - distance * 0.12) / 0.6));
        const introFade = 1 - Math.pow(1 - raw, 3);

        gl.bindTexture(gl.TEXTURE_2D, textures[index].texture);
        gl.uniform1f(uniforms.uX, x);
        gl.uniform1f(uniforms.uIntro, introFade);
        gl.uniform1f(uniforms.uAspect, textures[index].aspect);
        gl.uniform1f(uniforms.uReady, textures[index].ready ? 1 : 0);
        gl.uniform1f(uniforms.uShift, clamp(-offset * 0.035, -0.05, 0.05));
        gl.drawArrays(gl.TRIANGLES, 0, grid.length / 2);
      }
    };

    const sync = () => {
      if (total === 0) return;
      const index = wrap(Math.round(animRef.current.position), total);
      if (index !== animRef.current.active) {
        animRef.current.active = index;
        setActive(index);
        onChangeRef.current?.(index);
      }
    };

    const frame = (time: number) => {
      rafId = 0;
      const anim = animRef.current;
      const delta = lastFrame ? Math.min(0.1, (time - lastFrame) / 1000) : 1 / 60;
      lastFrame = time;

      if (!anim.dragging) {
        const [position, velocity] = springStep(anim.position, anim.velocity, anim.target, delta);
        anim.position = position;
        anim.velocity = velocity;
      }

      const springDone =
        Math.abs(anim.target - anim.position) < 0.0005 && Math.abs(anim.velocity) < 0.001;
      const introDone =
        reducedMotion?.matches || performance.now() - introStart > 1600;

      if (springDone) {
        anim.position = anim.target;
        anim.velocity = 0;
      }

      sync();
      draw();

      if (springDone && introDone && !anim.dragging) {
        lastFrame = 0;
        setSettled(true);
        return;
      }
      rafId = requestAnimationFrame(frame);
    };

    const kick = () => {
      if (!rafId && !disposed) rafId = requestAnimationFrame(frame);
    };

    const resize = () => {
      const width = Math.max(1, container.clientWidth);
      const height = Math.max(1, container.clientHeight);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      setSize({ width, height });
      metricsRef.current = {
        width,
        height,
        cardWidth: cardWidthFor(width, height),
        cardHeight: Math.round(cardWidthFor(width, height) * 1.25),
      };
      draw();
    };

    apiRef.current.draw = () => {
      lastFrame = 0;
      draw();
    };
    apiRef.current.kick = kick;
    apiRef.current.settle = (target: number) => {
      animRef.current.target = target;
      animRef.current.dragging = false;
      kick();
    };
    apiRef.current.sync = sync;

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    if (!reducedMotion?.matches) introStart = performance.now();
    kick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      observer.disconnect();
      textures.forEach((record) => gl.deleteTexture(record.texture));
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slidesKey, bend, total]);

  /* -------------------------------------------------------------- pointers */
  const currentIndexRef = useRef(startIndex);
  currentIndexRef.current = active;

  const settleTimerRef = useRef<number | null>(null);

  const clearSettleTimer = () => {
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
  };

  // Even on a slow device the card should reappear promptly; the canvas is
  // snapped to its resting slot if the spring has not finished by then.
  const scheduleSettle = (delay = 700) => {
    clearSettleTimer();
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    settleTimerRef.current = window.setTimeout(
      () => {
        settleTimerRef.current = null;
        const anim = animRef.current;
        if (anim.dragging) return;
        anim.position = Math.round(anim.target);
        anim.target = anim.position;
        anim.velocity = 0;
        apiRef.current.draw();
        setDragging(false);
        setSettled(true);
      },
      reduced ? 0 : delay
    );
  };

  useEffect(() => () => clearSettleTimer(), []);

  const go = (direction: number) => {
    if (total < 2) return;
    const target = Math.round(animRef.current.target) + direction;
    animRef.current.dragging = false;
    setDragging(false);
    setSettled(false);
    apiRef.current.settle(target);
    scheduleSettle();
  };

  const goRef = useRef(go);
  goRef.current = go;
  const totalRef = useRef(total);
  totalRef.current = total;

  // Trackpad / Magic Mouse horizontal scrolling moves one slide per gesture.
  // Inertia events after a flick are ignored until the gesture comes to rest.
  const wheelStateRef = useRef({ accumulated: 0, lastTime: 0, armed: true });
  useEffect(() => {
    const element = rootRef.current;
    if (!element) return;

    const handleWheel = (event: WheelEvent) => {
      if (totalRef.current < 2) return;
      const horizontal =
        Math.abs(event.deltaX) > Math.abs(event.deltaY) || event.shiftKey;
      if (!horizontal) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('[data-media-track]')) return;

      event.preventDefault();
      const now = performance.now();
      const wheel = wheelStateRef.current;
      const primary =
        Math.abs(event.deltaX) >= Math.abs(event.deltaY) ? event.deltaX : event.deltaY;

      if (now - wheel.lastTime > 220) {
        wheel.accumulated = 0;
        wheel.armed = true;
      }
      wheel.lastTime = now;
      if (!wheel.armed) return;

      wheel.accumulated += primary;
      if (Math.abs(wheel.accumulated) >= 42) {
        const direction = wheel.accumulated > 0 ? 1 : -1;
        wheel.accumulated = 0;
        wheel.armed = false;
        goRef.current(direction);
      }
    };

    element.addEventListener('wheel', handleWheel, { passive: false });
    return () => element.removeEventListener('wheel', handleWheel);
  }, []);

  const handlePointerDown = (event: React.PointerEvent) => {
    if (total < 2) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.closest('button, input, textarea, a, [data-no-drag]')) return;
    // On touch devices let a post's own multi-image strip keep its swipe.
    if (event.pointerType !== 'mouse' && target.closest('[data-media-track]')) return;

    clearSettleTimer();
    const anim = animRef.current;
    anim.dragging = true;
    dragRef.current = {
      startX: event.clientX,
      startPosition: anim.position,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      velocity: 0,
      moved: false,
      startedOnCard: !!target.closest('[data-card]'),
    };
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent) => {
    const anim = animRef.current;
    if (!anim.dragging) return;
    const drag = dragRef.current;
    const dx = event.clientX - drag.startX;

    if (!drag.moved) {
      if (Math.abs(dx) < 6) return;
      drag.moved = true;
      setDragging(true);
      setSettled(false);
    }

    const step = Math.max(1, metricsRef.current.cardWidth * 1.14);
    const elapsed = Math.max(1, event.timeStamp - drag.lastTime) / 1000;
    const instantaneous = -(event.clientX - drag.lastX) / step / elapsed;
    drag.velocity = drag.velocity * 0.6 + instantaneous * 0.4;
    drag.lastX = event.clientX;
    drag.lastTime = event.timeStamp;

    anim.position = drag.startPosition - dx / step;
    anim.target = anim.position;
    anim.velocity = drag.velocity;
    apiRef.current.sync();
    apiRef.current.draw();
  };

  const handlePointerUp = (event: React.PointerEvent) => {
    const anim = animRef.current;
    if (!anim.dragging) return;
    anim.dragging = false;
    try {
      (event.currentTarget as HTMLElement).releasePointerCapture?.(event.pointerId);
    } catch {
      /* pointer capture may already be gone */
    }

    const drag = dragRef.current;
    if (drag.moved) {
      anim.target = restFor(anim.position, drag.velocity);
      anim.velocity = drag.velocity;
      setDragging(false);
      apiRef.current.kick();
      scheduleSettle();
      return;
    }

    setDragging(false);
    if (!drag.startedOnCard) {
      const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
      const dx = event.clientX - (rect.left + rect.width / 2);
      const dy = event.clientY - (rect.top + rect.height / 2);
      const cw = metricsRef.current.cardWidth;
      const ch = metricsRef.current.cardHeight;

      if (Math.abs(dx) < cw * 0.6 && Math.abs(dy) < ch * 0.8) {
        // Clicked the centre or the immediate padding: leave it alone.
      } else if (dx < -cw * 0.5 && dx > -cw * 1.9) {
        go(-1);
      } else if (dx > cw * 0.5 && dx < cw * 1.9) {
        go(1);
      } else {
        onRequestClose?.();
      }
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      go(1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      go(-1);
    } else if (event.key === 'Escape') {
      onRequestClose?.();
    }
  };

  const activeSlide = slides[currentIndexRef.current] ?? slides[0];
  const showCard = settled && !dragging && total > 0;
  overlayVisibleRef.current = showCard;

  return (
    <div
      ref={rootRef}
      data-curved-carousel
      tabIndex={0}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onDragStart={(event) => event.preventDefault()}
      className="relative h-full w-full overflow-hidden outline-none select-none cursor-grab active:cursor-grabbing"
      style={{ touchAction: 'pan-y' }}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_45%_at_50%_46%,rgba(255,240,220,0.08),transparent_72%)]" />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.07] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />

      <button
        type="button"
        onClick={onRequestClose}
        aria-label="Close full view"
        className="absolute right-4 top-4 z-40 rounded-full bg-white/10 p-2.5 text-white/70 backdrop-blur-sm transition-all duration-200 hover:bg-white/20 hover:text-white active:scale-90 sm:right-8 sm:top-6"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>

      {/* The full post card sits on the flat centre slide. */}
      {showCard && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center px-2">
          <div
            data-card
            onClick={(event) => event.stopPropagation()}
            style={{ width: cardWidth }}
            className="pointer-events-auto text-left transition-opacity duration-300"
          >
            <div className="group relative flex flex-col overflow-visible rounded-xl bg-white p-2.5 shadow-2xl">
              {renderOverlay?.(currentIndexRef.current)}
            </div>
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="absolute bottom-4 right-4 z-30 flex items-center gap-3 text-white sm:bottom-8 sm:right-10 sm:flex-col sm:items-end sm:gap-4">
        <span className="text-[11px] tracking-[0.18em] tabular-nums text-white/80">
          {pad2(currentIndexRef.current + 1)}
          <span className="ml-1 text-white/40">/&nbsp;{pad2(total)}</span>
        </span>
        <span className="hidden h-[2px] w-24 overflow-hidden rounded-full bg-white/15 sm:block">
          <span
            className="block h-full w-full origin-left bg-white transition-transform duration-700 ease-out"
            style={{ transform: `scaleX(${total ? (currentIndexRef.current + 1) / total : 0})` }}
          />
        </span>
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Previous post"
            className="grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-white/[0.06] text-white/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:scale-105 hover:bg-white/15 hover:text-white active:scale-95"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Next post"
            className="grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-white/[0.06] text-white/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:scale-105 hover:bg-white/15 hover:text-white active:scale-95"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>

      <span className="sr-only" aria-live="polite">
        {activeSlide?.alt ?? `Slide ${currentIndexRef.current + 1} of ${total}`}
      </span>
    </div>
  );
}

export default CurvedLensCarousel;
