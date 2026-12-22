import { gsap } from 'gsap';

/** The line draws itself from one step to the next as the section comes into view. */
export const initCareer = () => {
  const career = document.querySelector('[data-career]');
  if (!career) return;
  const vertical = matchMedia('(max-width: 800px)').matches;
  gsap.from(career.querySelectorAll('.stroke'), {
    [vertical ? 'scaleY' : 'scaleX']: 0,
    duration: 0.7,
    stagger: 0.45,
    ease: 'power1.inOut',
    scrollTrigger: { trigger: career, start: 'top 75%', once: true },
  });
};
