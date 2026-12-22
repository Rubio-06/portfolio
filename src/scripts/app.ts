import { navigate } from 'astro:transitions/client';
import { initContact } from './contact';
import { initFilters } from './filters';
import { initHeader } from './header';
import { initMorph } from './morph';

// The page is swapped without a reload: everything is set up on arrival and undone on departure.
let page = new AbortController();

initMorph();

document.addEventListener('astro:page-load', () => {
  page = new AbortController();
  const { signal } = page;
  initHeader(signal);
  initFilters(signal);
  initContact(signal, navigate);
  if (document.querySelector('[data-motion]')) {
    void import('./motion').then(({ initMotion }) => {
      if (!signal.aborted) initMotion(signal);
    });
  }
});
document.addEventListener('astro:before-swap', () => page.abort());
