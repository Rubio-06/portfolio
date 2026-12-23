import { gsap } from 'gsap';

/** Origins are written by scripts/draw.mjs, in the coordinates of the drawing. */
const originOf = (element: Element) => element.getAttribute('data-origin') ?? '0 0';

export const initLandscape = (signal: AbortSignal, settled: boolean) => {
  const root = document.querySelector<HTMLElement>('[data-landscape]');
  if (!root) return;
  const all = gsap.utils.selector(root);

  if (!settled) {
    // On arrival, the ridges are drawn from left to right.
    gsap.from(all('.ridge path[stroke]'), {
      drawSVG: '0%',
      duration: 3,
      stagger: 0.12,
      ease: 'power1.inOut',
    });

    // Page not found: the zero, sun or moon, rises out of the lake.
    gsap.from(all('.rise'), { y: 190, duration: 2.2, ease: 'power2.out' });
  }

  // Slow loops, one timeline so that they stop together when the hero is out of sight.
  const loop = { repeat: -1, yoyo: true, ease: 'sine.inOut' } as const;
  const life = gsap.timeline();
  for (const ray of all('.ray')) {
    const odd = ray.getAttribute('data-odd') === '1';
    life.fromTo(
      ray,
      { scale: odd ? 0.93 : 1.05 },
      { scale: odd ? 1.05 : 0.93, svgOrigin: originOf(ray), duration: 1.6, ...loop },
      0,
    );
  }
  const boat = all('.boat')[0];
  if (boat) {
    life.fromTo(
      boat,
      { rotation: -1.8, y: 0 },
      { rotation: 1.8, y: 2.5, svgOrigin: originOf(boat), duration: 2.8, ...loop },
      0,
    );
  }
  const flag = all('.flag')[0];
  if (flag) {
    life.fromTo(
      flag,
      { skewY: -7, scaleX: 1 },
      { skewY: 7, scaleX: 0.9, svgOrigin: originOf(flag), duration: 0.8, ...loop },
      0,
    );
  }
  all('.digit').forEach((digit, index) => {
    life.fromTo(
      digit,
      { rotation: index ? 0.8 : -0.8 },
      { rotation: index ? -0.8 : 0.8, svgOrigin: originOf(digit), duration: 3.2, ...loop },
      0,
    );
  });
  all('.tree').forEach((tree, index) => {
    life.fromTo(
      tree,
      { rotation: -0.9 },
      {
        rotation: 1.3,
        svgOrigin: originOf(tree),
        duration: 2.6 + (index % 4) * 0.35,
        ...loop,
      },
      (index % 5) * 0.3,
    );
  });
  all('.wave').forEach((wave, index) => {
    life.fromTo(
      wave,
      { x: index % 2 ? -9 : 9 },
      { x: index % 2 ? 9 : -9, duration: 3 + (index % 3) * 0.6, ...loop },
      0,
    );
  });
  all('.bird').forEach((bird, index) => {
    life.to(bird, { x: 46, y: -12, duration: 8 + index * 1.5, ...loop }, 0);
  });
  all('.twinkle').forEach((star, index) => {
    life.to(star, { opacity: 0.25, duration: 1.1 + index * 0.25, ...loop }, index * 0.3);
  });

  // Depth: distant layers follow the scroll and the pointer less than close ones.
  const layers = all('.layer').map((layer) => ({
    layer,
    depth: Number(layer.getAttribute('data-depth')),
  }));
  const scroll = gsap.timeline({
    scrollTrigger: {
      trigger: root.parentElement,
      start: 'top top',
      end: 'bottom top',
      scrub: settled ? true : 0.6,
      onToggle: ({ isActive }) => {
        if (isActive) life.play();
        else life.pause();
      },
    },
  });
  for (const { layer, depth } of layers) {
    if (depth > 0.05) scroll.to(layer, { y: depth * 170, ease: 'none' }, 0);
  }
  if (matchMedia('(hover: hover)').matches) {
    const movers = layers.map(({ layer, depth }) => ({
      depth,
      move: gsap.quickTo(layer, 'x', { duration: 0.9, ease: 'power2.out' }),
    }));
    root.parentElement?.addEventListener(
      'pointermove',
      ({ clientX }) => {
        const shift = clientX / innerWidth - 0.5;
        for (const { depth, move } of movers) move(shift * depth * -70);
      },
      { signal },
    );
  }
};
