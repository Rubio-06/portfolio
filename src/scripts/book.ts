import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { startLive } from './live';
import { onSwipe } from './swipe';
import { onWheel } from './wheel';

export const initBook = (signal: AbortSignal, calm: boolean) => {
  const root = document.querySelector<HTMLElement>('[data-book]');
  if (!root) return;
  const pages = [...root.querySelectorAll<HTMLElement>('.page')];
  const thumbs = [...root.querySelectorAll<HTMLElement>('.thumb')];
  // Another page can be open already: the one we are coming back from (see morph.ts).
  let current = Math.max(
    0,
    pages.findIndex((page) => page.classList.contains('on')),
  );
  let live: gsap.core.Timeline | undefined;
  let turning: gsap.core.Timeline | undefined;

  /** Draws the lines of a sketch, except those its own loop makes appear (see live.ts). */
  const drawSketch = (page: HTMLElement) =>
    gsap.from(
      [...page.querySelectorAll('.sketch path[stroke]')].filter(
        (path) => !path.closest('[data-play="write"], [data-play="grow"], [data-play="rise"]'),
      ),
      { drawSVG: '0%', duration: 0.7, stagger: { amount: 0.9 }, ease: 'power1.inOut' },
    );

  /** Ends the movement at once: only the current card is left, back in its place. */
  const settle = () => {
    turning?.progress(1, true).kill();
    turning = undefined;
    pages.forEach((page, index) => page.classList.toggle('on', index === current));
    gsap.set(pages, { clearProps: 'transform,zIndex' });
  };

  /**
   * The parts of the open sketch move in a loop. Started before the card is seen: the parts that
   * appear are already hidden, so the finished drawing never shows ahead of its animation.
   */
  const liven = () => {
    live?.revert();
    const sketch = pages[current]?.querySelector('.sketch');
    live = sketch && !calm && !signal.aborted ? startLive(sketch) : undefined;
  };
  signal.addEventListener('abort', () => live?.revert());
  const markThumb = () =>
    thumbs.forEach((thumb, position) => {
      if (position === current) thumb.setAttribute('aria-current', 'true');
      else thumb.removeAttribute('aria-current');
    });

  const show = (index: number, direction: 1 | -1) => {
    const next = (index + pages.length) % pages.length;
    const from = pages[current];
    const to = pages[next];
    if (!from || !to || from === to) return;
    settle();
    live?.revert();
    live = undefined;
    current = next;
    markThumb();
    to.classList.add('on');
    if (calm) {
      from.classList.remove('on');
      return;
    }

    // Forward, the card on top slides out and goes back under the pile.
    // Backward, the previous one comes out from under it and lands on top.
    const aside = { xPercent: -104, x: 0, y: 0, rotation: -4 };
    const under = { xPercent: 0, x: 22, y: 13, rotation: 0 };
    const top = { xPercent: 0, x: 0, y: 0, rotation: 0 };
    turning = gsap.timeline({
      onComplete: settle,
    });
    liven();
    if (direction === 1) {
      turning
        .set(from, { zIndex: 2 })
        .fromTo(from, top, { ...aside, duration: 0.42, ease: 'power2.inOut' })
        .set(from, { zIndex: -1 })
        .to(from, { ...under, duration: 0.42, ease: 'power2.inOut' })
        .fromTo(to, under, { ...top, duration: 0.42 }, 0.12)
        .add(drawSketch(to), 0.2);
    } else {
      turning
        .set(to, { zIndex: -1 })
        .fromTo(to, under, { ...aside, duration: 0.42, ease: 'power2.inOut' })
        .set(to, { zIndex: 2 })
        .to(to, { ...top, duration: 0.42, ease: 'power2.inOut' })
        .add(drawSketch(to), 0.2);
    }
  };

  const step = (direction: 1 | -1) => show(current + direction, direction);
  root.querySelector('[data-previous]')?.addEventListener('click', () => step(-1), { signal });
  root.querySelector('[data-next]')?.addEventListener('click', () => step(1), { signal });
  thumbs.forEach((thumb, index) => {
    thumb.addEventListener('click', () => show(index, index > current ? 1 : -1), { signal });
  });
  onSwipe(root, step, signal);
  onWheel(
    root,
    (direction) => {
      if (!pages[current + direction]) return false;
      step(direction);
      return true;
    },
    signal,
  );

  markThumb();
  if (calm) return;
  const open = pages[current];
  const arriving = document.documentElement.dataset['morphed'];
  const drawing = open && !arriving ? drawSketch(open).pause() : undefined;
  let seen = false;
  if (drawing) {
    liven();
    live?.pause();
  }
  ScrollTrigger.create({
    trigger: root,
    start: 'top 70%',
    once: true,
    onEnter: () => {
      seen = true;
      drawing?.play();
      if (live) live.play();
      else liven();
    },
  });
  // Nothing moves out of sight.
  ScrollTrigger.create({
    trigger: root,
    start: 'top bottom',
    end: 'bottom top',
    onToggle: ({ isActive }) => live?.paused(!isActive || !seen),
  });
};
