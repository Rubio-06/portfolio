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

  const show = (index: number, direction: 1 | -1) => {
    const next = (index + pages.length) % pages.length;
    const from = pages[current];
    const to = pages[next];
    if (!from || !to || from === to) return;
    turning?.progress(1);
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

    // Forward, the sheet on top turns away. Backward, the previous one comes back over it.
    const moving = direction === 1 ? from : to;
    gsap.set(moving, { zIndex: 2 });
    turning = gsap.timeline({
      onComplete: () => {
        from.classList.remove('on');
        gsap.set([from, to], { clearProps: 'transform,zIndex' });
      },
    });
    const away = { rotationY: -105, rotationZ: -2 };
    const flat = { rotationY: 0, rotationZ: 0 };
    if (direction === 1) {
      turning.fromTo(moving, flat, { ...away, duration: 0.75, ease: 'power2.in' });
      turning.add(drawSketch(to), 0.35);
    } else {
      turning.fromTo(moving, away, { ...flat, duration: 0.75, ease: 'power2.out' });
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
