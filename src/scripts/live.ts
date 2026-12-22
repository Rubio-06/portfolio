import { gsap } from 'gsap';

type Effect = (part: Element, origin: string) => gsap.core.Timeline;

const there = (part: Element, vars: gsap.TweenVars, duration: number) =>
  gsap.timeline().to(part, { ...vars, duration, repeat: 1, yoyo: true, ease: 'sine.inOut' });

/** What each part of a sketch can do. It always ends as it was drawn, see scripts/draw.mjs. */
const EFFECTS: Record<string, Effect> = {
  write: (part) =>
    gsap
      .timeline()
      .fromTo(
        part.querySelectorAll('path'),
        { drawSVG: '0%' },
        { drawSVG: '100%', duration: 0.8, stagger: 0.1, ease: 'power1.inOut' },
      ),
  grow: (part, svgOrigin) =>
    gsap
      .timeline()
      .fromTo(
        part,
        { scaleY: 0, svgOrigin },
        { scaleY: 1, svgOrigin, duration: 0.7, ease: 'back.out(1.6)' },
      ),
  rise: (part) =>
    gsap
      .timeline()
      .fromTo(part, { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, ease: 'power2.out' }),
  // The scale is on the lines and the movement on the group: an SVG origin would shift the path.
  fly: (part, svgOrigin) =>
    gsap
      .timeline()
      .fromTo(part, { x: -150, y: 40 }, { x: 0, y: 0, duration: 1.5, ease: 'power2.out' })
      .fromTo(
        part.children,
        { scale: 0.2, rotation: -18, svgOrigin },
        { scale: 1, rotation: 0, svgOrigin, duration: 1.5, ease: 'power2.out' },
        0,
      )
      .fromTo(part, { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0)
      .to(part, { y: -6, duration: 0.8, repeat: 3, yoyo: true, ease: 'sine.inOut' }),
  spin: (part, svgOrigin) =>
    gsap
      .timeline()
      .fromTo(
        part,
        { rotation: 0, svgOrigin },
        { rotation: 360, svgOrigin, duration: 1.8, ease: 'power2.inOut' },
      ),
  pulse: (part, svgOrigin) => there(part, { scale: 1.09, svgOrigin }, 0.25),
  blink: (part, svgOrigin) =>
    gsap
      .timeline({ defaults: { svgOrigin, duration: 0.09, repeat: 1, yoyo: true } })
      .to(part, { scaleY: 0.1 }, 1)
      .to(part, { scaleY: 0.1 }, 1.3)
      .to(part, { scaleY: 0.1 }, 3),
  wave: (part, svgOrigin) =>
    there(part, { rotation: Number.parseFloat(svgOrigin) < 200 ? 14 : -14, svgOrigin }, 0.45),
  hop: (part) => there(part, { y: -9 }, 0.3),
  sway: (part, svgOrigin) =>
    gsap
      .timeline({ defaults: { svgOrigin, ease: 'sine.inOut' } })
      .to(part, { rotation: 5, duration: 0.6 })
      .to(part, { rotation: -5, duration: 1.1 })
      .to(part, { rotation: 3, duration: 0.9 })
      .to(part, { rotation: 0, duration: 0.6 }),
  scribble: (part, svgOrigin) =>
    gsap
      .timeline({ defaults: { svgOrigin, ease: 'sine.inOut' } })
      .to(part, { rotation: 7, y: -3, duration: 0.16, repeat: 11, yoyo: true }),
  point: (part, svgOrigin) =>
    gsap
      .timeline({ defaults: { ease: 'power2.inOut' } })
      .fromTo(part, { x: 60, y: 44 }, { x: 0, y: 0, duration: 0.6 })
      .to(part, { scale: 0.8, svgOrigin, duration: 0.12, repeat: 1, yoyo: true }),
};

/** One loop for all the parts of a sketch, with a rest between two rounds. */
export const startLive = (sketch: Element): gsap.core.Timeline => {
  const loop = gsap.timeline({ repeat: -1, repeatDelay: 2.4, delay: 0.8 });
  for (const part of sketch.querySelectorAll('[data-play]')) {
    const effect = EFFECTS[part.getAttribute('data-play') ?? ''];
    if (!effect) continue;
    const motion = effect(part, part.getAttribute('data-origin') ?? '0 0');
    loop.add(motion, Number(part.getAttribute('data-at')));
  }
  return loop;
};

/** Sketches of the lists and of the pages. Those of the pile of cards are run by book.ts. */
export const initLive = (signal: AbortSignal) => {
  const sketches = [...document.querySelectorAll('[data-live]')].filter(
    (sketch) => !sketch.closest('.page'),
  );
  const loops = new Map<Element, gsap.core.Timeline>();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        const loop = loops.get(target);
        if (loop) loop.paused(!isIntersecting);
        else if (isIntersecting) loops.set(target, startLive(target));
      }
    },
    { threshold: 0.35 },
  );
  for (const sketch of sketches) {
    observer.observe(sketch);
    // On hover, the drawing starts again at once rather than waiting for its next round.
    sketch.closest('.card')?.addEventListener(
      'pointerenter',
      () => {
        const loop = loops.get(sketch);
        if (loop && loop.time() >= loop.duration()) loop.restart();
      },
      { signal },
    );
  }
  signal.addEventListener('abort', () => {
    observer.disconnect();
    for (const loop of loops.values()) loop.revert();
  });
};
