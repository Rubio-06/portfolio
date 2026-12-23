import { gsap } from 'gsap';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { initBook } from './book';
import { initCareer } from './career';
import { initLandscape } from './landscape';
import { initLive } from './live';
import { initMarquee } from './marquee';
import { initSkills } from './skills';

gsap.registerPlugin(DrawSVGPlugin, ScrollTrigger);
gsap.defaults({ ease: 'power2.out' });

/** "settled": only the language has changed, the entrances are not played again. */
export const initMotion = (signal: AbortSignal, settled: boolean) => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Everything created inside the context is reverted at once when the page is left.
  const context = gsap.context(() => {
    initSkills(signal, calm);
    initBook(signal, calm);
    initMarquee(signal);
    if (!calm) {
      initLandscape(signal, settled);
      initLive(signal);
      if (!settled) initCareer();
    }
  });
  signal.addEventListener('abort', () => context.revert());
};
