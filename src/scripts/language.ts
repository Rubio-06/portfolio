/**
 * Changing the language only changes the text: the reader stays at the same place, with the same
 * families unfolded, the same card on top, the same filters and what was typed in the form.
 */
interface Place {
  /** Block at the top of the screen, and its distance from it. */
  block: number;
  top: number;
  scroll: number;
  families: boolean[];
  card: number;
  fields: Map<string, string>;
}

let place: Place | undefined;

// Both languages have the same blocks in the same order: a block is found again by its number.
const blocks = () => [
  ...document.querySelectorAll<HTMLElement>(
    ':is(main, footer) :is(section, h1, h2, h3, p, li, article, form)',
  ),
];
const families = () => [...document.querySelectorAll<HTMLElement>('.family')];
const cards = () => [...document.querySelectorAll<HTMLElement>('[data-book] .page')];
const fields = () => [
  ...document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
    '[data-contact] [aria-describedby]',
  ),
];

const remember = (): Place => {
  const header = document.querySelector('.header')?.getBoundingClientRect().bottom ?? 0;
  const all = blocks();
  const block = all.findIndex((element) => {
    const { top, height } = element.getBoundingClientRect();
    return height > 0 && top >= header;
  });
  return {
    block,
    top: all[block]?.getBoundingClientRect().top ?? 0,
    scroll: scrollY,
    families: families().map((family) => family.classList.contains('open')),
    card: cards().findIndex((card) => card.classList.contains('on')),
    fields: new Map(fields().map(({ name, value }) => [name, value])),
  };
};

const goBack = ({ block, top, scroll }: Place) => {
  const element = scroll > 0 ? blocks()[block] : undefined;
  const found = element && element.getBoundingClientRect().height > 0;
  scrollTo({
    top: found ? scrollY + element.getBoundingClientRect().top - top : scroll,
    behavior: 'instant',
  });
};

export const initLanguage = () => {
  // Capture: before the router reads the address of the link.
  document.addEventListener(
    'click',
    ({ target }) => {
      const link = target instanceof Element && target.closest<HTMLAnchorElement>('a[data-lang]');
      if (!link) return;
      place = remember();
      link.search = location.search;
    },
    { capture: true },
  );

  document.addEventListener('astro:after-swap', () => {
    if (!place) return;
    families().forEach((family, index) => {
      const open = place?.families[index] ?? false;
      family.classList.toggle('open', open);
      family.querySelector('.toggle')?.setAttribute('aria-expanded', String(open));
      const panel = family.querySelector<HTMLElement>('.panel');
      if (panel) panel.hidden = !open;
    });
    const { card } = place;
    if (card >= 0) cards().forEach((page, index) => page.classList.toggle('on', index === card));
    for (const field of fields()) field.value = place.fields.get(field.name) ?? '';
    goBack(place);
  });
};

/** To call once the page is set up, as the filters change its height. True after a change of language. */
export const keepPlace = (): boolean => {
  if (!place) return false;
  goBack(place);
  place = undefined;
  document.querySelector<HTMLElement>('[data-menu]')?.focus({ preventScroll: true });
  return true;
};
