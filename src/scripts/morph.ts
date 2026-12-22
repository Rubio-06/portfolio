import type { TransitionBeforePreparationEvent } from 'astro:transitions/client';

const NAME = 'sketch';

const find = (scope: ParentNode) => scope.querySelector<HTMLElement>('[data-morph]');

/** The drawing that travels: the one of the card clicked, of the page read, or of the open card. */
const departing = (source: Element | undefined): HTMLElement | null => {
  const scope = source?.closest('[data-morph-scope]');
  if (scope) return find(scope);
  // The window of the skills holds small copies of the drawings: they do not count.
  const all = [...document.querySelectorAll<HTMLElement>('[data-morph]')].filter(
    (drawing) => !drawing.closest('dialog'),
  );
  if (all.length === 1) return all[0] ?? null;
  return document.querySelector<HTMLElement>('.page.on [data-morph]');
};

/** Shared element transition: a drawing flies to its place on the next page. */
export const initMorph = () => {
  let key: string | undefined;

  document.addEventListener('astro:before-preparation', (event) => {
    const { sourceElement } = event as TransitionBeforePreparationEvent;
    const drawing = departing(sourceElement);
    key = drawing?.dataset['morph'];
    drawing?.style.setProperty('view-transition-name', NAME);
  });

  document.addEventListener('astro:after-swap', () => {
    const drawing = key
      ? document.querySelector<HTMLElement>(`[data-morph="${CSS.escape(key)}"]`)
      : null;
    if (!drawing) return;
    // In the pile of cards, the project we come from is put back on top.
    const card = drawing.closest('.page');
    if (card) {
      document.querySelector('.page.on')?.classList.remove('on');
      card.classList.add('on');
    }
    drawing.style.setProperty('view-transition-name', NAME);
    document.documentElement.dataset['morphed'] = 'true';
  });

  document.addEventListener('astro:page-load', () => {
    // Left in place for the length of the flight, then removed: a name must stay unique.
    setTimeout(() => {
      delete document.documentElement.dataset['morphed'];
      for (const drawing of document.querySelectorAll<HTMLElement>('[data-morph]')) {
        drawing.style.removeProperty('view-transition-name');
      }
    }, 700);
  });
};
