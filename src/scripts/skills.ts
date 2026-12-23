import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { onSwipe } from './swipe';
import { onWheel } from './wheel';

export const initSkills = (signal: AbortSignal, calm: boolean) => {
  const root = document.querySelector<HTMLElement>('[data-skills]');
  const dialog = document.querySelector<HTMLDialogElement>('.skill-dialog');
  if (!root || !dialog) return;
  initFamilies(root, signal, calm);

  const buttons = [...root.querySelectorAll<HTMLElement>('[data-skill]')];
  // Skills named in a sentence without being part of the list: reached by a link, never by the arrows.
  const entries = [...buttons, ...dialog.querySelectorAll<HTMLElement>('[data-extra]')];
  const panels = entries.map((button) =>
    dialog.querySelector<HTMLElement>(`[data-panel="${button.dataset['skill']}"]`),
  );
  const strip = dialog.querySelector<HTMLElement>('.strip');
  const scroll = dialog.querySelector<HTMLElement>('.scroll');
  const at = (index: number) => (index + buttons.length) % buttons.length;
  const bar = dialog.querySelector<HTMLElement>('.bar');
  if (bar) bar.hidden = buttons.length < 2;
  let current = 0;
  let origin = 0;
  /** The skill beside the current one. From an extra sheet, "previous" goes back to where it was opened. */
  const near = (offset: number) => {
    if (current < buttons.length) return at(current + offset);
    return offset === 0 ? current : at(origin + offset + (offset < 0 ? 1 : 0));
  };
  let motion: gsap.core.Timeline | undefined;

  const fillStrip = () => {
    const narrow = matchMedia('(max-width: 800px)').matches;
    // Never the same skill twice when there are only a few.
    const around = [-2, -1, 0, 1, 2]
      .filter((offset) => !narrow || Math.abs(offset) < 2)
      .filter((offset) => (offset < 0 ? 1 - 2 * offset : 2 * offset) <= buttons.length);
    strip?.replaceChildren(
      ...around.map((offset) => {
        const item = document.createElement('li');
        const index = near(offset);
        const copy = entries[index]?.cloneNode(true) as HTMLElement;
        copy.querySelector('small')?.remove();
        copy.removeAttribute('aria-haspopup');
        copy.querySelector('img')?.setAttribute('loading', 'eager');
        if (offset === 0) copy.setAttribute('aria-current', 'true');
        else copy.addEventListener('click', () => turn(index, offset > 0 ? 1 : -1));
        item.append(copy);
        return item;
      }),
    );
  };

  const select = (index: number) => {
    if (index < buttons.length) origin = index;
    current = index;
    panels.forEach((panel, position) => {
      if (panel) panel.hidden = position !== current;
    });
    const panel = panels[current];
    const title = panel?.querySelector('h2');
    dialog.querySelector('#skill-name')?.removeAttribute('id');
    title?.setAttribute('id', 'skill-name');
    fillStrip();
    scroll?.scrollTo(0, 0);
    return panel;
  };

  /** The level bar fills up each time a sheet arrives. */
  const fillLevel = (panel: HTMLElement) =>
    gsap.from(panel.querySelectorAll('.fill'), { scaleX: 0, duration: 0.6, ease: 'power2.out' });

  /** The sheets slide side by side: to the left going forward, to the right going backward. */
  const turn = (index: number, direction: 1 | -1) => {
    motion?.progress(1);
    const from = panels[current];
    const focused = strip?.contains(document.activeElement);
    const to = select(index);
    if (focused) strip?.querySelector<HTMLElement>('[aria-current]')?.focus();
    if (!from || !to || from === to || calm) return;
    from.hidden = false;
    motion = gsap.timeline({
      defaults: { duration: 0.42, ease: 'power2.inOut' },
      onComplete: () => {
        from.hidden = true;
        gsap.set([from, to], { clearProps: 'all' });
      },
    });
    motion
      .fromTo(from, { xPercent: 0 }, { xPercent: -104 * direction }, 0)
      .fromTo(to, { xPercent: 104 * direction }, { xPercent: 0 }, 0)
      .add(fillLevel(to), 0.25);
  };

  const step = (direction: 1 | -1) => turn(near(direction), direction);

  /** The icon grows from the tile that was clicked, and the window draws itself around it. */
  const open = (index: number, from = buttons[index]) => {
    const source = from?.querySelector('.tile')?.getBoundingClientRect();
    const panel = select(index);
    dialog.showModal();
    const tile = panel?.querySelector<HTMLElement>('.tile');
    if (calm || !panel || !tile || !source) return;
    const target = tile.getBoundingClientRect();
    const rest = [
      dialog.querySelector('.close'),
      ...panel.querySelectorAll('.sheet-head > div, .sheet-body > *'),
      dialog.querySelector('.bar'),
    ].filter((element) => element !== null);
    dialog.classList.add('moving');
    motion = gsap
      .timeline({
        onComplete: () => {
          dialog.classList.remove('moving');
          gsap.set([dialog, tile, rest, '.edge'], { clearProps: 'all' });
        },
      })
      .from(dialog, { backgroundColor: 'transparent', duration: 0.35 }, 0.15)
      .from(
        tile,
        {
          x: source.x + source.width / 2 - (target.x + target.width / 2),
          y: source.y + source.height / 2 - (target.y + target.height / 2),
          scale: source.width / target.width,
          duration: 0.55,
          ease: 'power3.inOut',
        },
        0,
      )
      .from('.edge.t, .edge.b', { scaleX: 0, transformOrigin: 'left', duration: 0.5 }, 0.15)
      .from('.edge.l, .edge.r', { scaleY: 0, transformOrigin: 'top', duration: 0.5 }, 0.25)
      .from(rest, { opacity: 0, y: 10, duration: 0.3, stagger: 0.05 }, 0.4)
      .add(fillLevel(panel), 0.55);
  };

  const close = () => {
    motion?.progress(1);
    if (calm) return dialog.close();
    dialog.classList.add('closing');
    motion = gsap.timeline().to(dialog, {
      opacity: 0,
      scale: 0.96,
      duration: 0.2,
      ease: 'power1.in',
      onComplete: () => {
        dialog.close();
        dialog.classList.remove('closing');
        gsap.set(dialog, { clearProps: 'all' });
      },
    });
  };

  buttons.forEach((button, index) => {
    button.addEventListener('click', () => open(index), { signal });
  });
  // Links to a sheet from elsewhere in the page, like the moving strip.
  for (const link of document.querySelectorAll<HTMLElement>('[data-open-skill]')) {
    const index = buttons.findIndex(
      ({ dataset }) => dataset['skill'] === link.dataset['openSkill'],
    );
    if (index >= 0) link.addEventListener('click', () => open(index, link), { signal });
  }
  // A skill named in the sentence of another one.
  for (const link of dialog.querySelectorAll<HTMLElement>('[data-go]')) {
    const index = entries.findIndex(({ dataset }) => dataset['skill'] === link.dataset['go']);
    link.addEventListener(
      'click',
      () => {
        turn(index, index > current ? 1 : -1);
        strip?.querySelector<HTMLElement>('[aria-current]')?.focus();
      },
      { signal },
    );
  }
  dialog.querySelector('[data-close]')?.addEventListener('click', close, { signal });
  dialog.querySelector('[data-previous]')?.addEventListener('click', () => step(-1), { signal });
  dialog.querySelector('[data-next]')?.addEventListener('click', () => step(1), { signal });
  dialog.addEventListener(
    'cancel',
    (event) => {
      event.preventDefault();
      close();
    },
    { signal },
  );
  // A click on the dialog itself, outside its box, is a click on the dark background.
  dialog.addEventListener(
    'click',
    ({ target, clientX, clientY }) => {
      if (target !== dialog) return;
      const { left, right, top, bottom } = dialog.getBoundingClientRect();
      if (clientX < left || clientX > right || clientY < top || clientY > bottom) close();
    },
    { signal },
  );
  // The wheel goes through the skills, except where a sheet is too long and needs to scroll.
  const mustScroll = ({ target }: Event) =>
    Boolean(
      scroll &&
      scroll.scrollHeight > scroll.clientHeight &&
      target instanceof Element &&
      scroll.contains(target) &&
      !target.closest('.bar'),
    );
  onWheel(
    dialog,
    (direction, event) => {
      if (mustScroll(event)) return false;
      step(direction);
      return true;
    },
    signal,
  );
  // The page behind stays still, without hiding its scrollbar.
  dialog.addEventListener(
    'wheel',
    (event) => {
      if (!mustScroll(event)) event.preventDefault();
    },
    { passive: false, signal },
  );
  dialog.addEventListener(
    'keydown',
    ({ key }) => {
      if (key === 'ArrowRight') step(1);
      if (key === 'ArrowLeft') step(-1);
    },
    { signal },
  );
  onSwipe(dialog, (direction) => step(direction), signal);
};

const initFamilies = (root: HTMLElement, signal: AbortSignal, calm: boolean) => {
  for (const family of root.querySelectorAll<HTMLElement>('.family')) {
    const toggle = family.querySelector<HTMLElement>('.toggle');
    const panel = family.querySelector<HTMLElement>('.panel');
    if (!toggle || !panel) continue;
    toggle.addEventListener(
      'click',
      () => {
        gsap.killTweensOf(family);
        const before = family.offsetHeight;
        const open = !family.classList.contains('open');
        family.classList.toggle('open', open);
        panel.hidden = !open;
        toggle.setAttribute('aria-expanded', String(open));
        gsap.set(family, { clearProps: 'height' });
        const refresh = () => {
          gsap.set(family, { clearProps: 'height' });
          ScrollTrigger.refresh();
        };
        if (calm) return refresh();
        gsap.from(family, {
          height: before,
          duration: 0.35,
          ease: 'power2.inOut',
          onComplete: refresh,
        });
        if (open) {
          gsap.from(panel.querySelectorAll('li'), {
            opacity: 0,
            y: 8,
            duration: 0.25,
            stagger: { amount: 0.2 },
            delay: 0.1,
            clearProps: 'all',
          });
        }
      },
      { signal },
    );
  }
};
