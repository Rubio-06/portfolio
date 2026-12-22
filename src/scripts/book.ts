import { gsap } from 'gsap';
import { onSwipe } from './swipe';

export const initBook = (signal: AbortSignal, calm: boolean) => {
  const root = document.querySelector<HTMLElement>('[data-book]');
  if (!root) return;
  const pages = [...root.querySelectorAll<HTMLElement>('.page')];
  const thumbs = [...root.querySelectorAll<HTMLElement>('.thumb')];
  let current = 0;
  let turning: gsap.core.Timeline | undefined;

  const drawSketch = (page: HTMLElement) =>
    gsap.from(page.querySelectorAll('.sketch path[stroke]'), {
      drawSVG: '0%',
      duration: 0.7,
      stagger: { amount: 0.9 },
      ease: 'power1.inOut',
    });

  /** Ends the movement at once: only the current card is left, back in its place. */
  const settle = () => {
    turning?.progress(1, true).kill();
    turning = undefined;
    pages.forEach((page, index) => page.classList.toggle('on', index === current));
    gsap.set(pages, { clearProps: 'transform,zIndex' });
  };

  const show = (index: number, direction: 1 | -1) => {
    const next = (index + pages.length) % pages.length;
    const from = pages[current];
    const to = pages[next];
    if (!from || !to || from === to) return;
    settle();
    thumbs.forEach((thumb, position) => {
      if (position === next) thumb.setAttribute('aria-current', 'true');
      else thumb.removeAttribute('aria-current');
    });
    current = next;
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
        .to(to, { ...top, duration: 0.42, ease: 'power2.inOut' });
    }
  };

  const step = (direction: 1 | -1) => show(current + direction, direction);
  root.querySelector('[data-previous]')?.addEventListener('click', () => step(-1), { signal });
  root.querySelector('[data-next]')?.addEventListener('click', () => step(1), { signal });
  thumbs.forEach((thumb, index) => {
    thumb.addEventListener('click', () => show(index, index > current ? 1 : -1), { signal });
  });
  onSwipe(root, step, signal);

  const first = pages[0];
  if (first && !calm) {
    const drawing = drawSketch(first).pause();
    gsap.timeline({
      scrollTrigger: {
        trigger: root,
        start: 'top 70%',
        once: true,
        onEnter: () => drawing.play(),
      },
    });
  }
};
