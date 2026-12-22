const store = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage blocked: the choice lasts for this visit only.
  }
};

/** A button that shows and hides a block, closed by Escape or by a click elsewhere. */
const menu = (button: HTMLElement, show: (open: boolean) => void, signal: AbortSignal) => {
  const isOpen = () => button.getAttribute('aria-expanded') === 'true';
  const set = (open: boolean) => {
    button.setAttribute('aria-expanded', String(open));
    show(open);
  };
  button.addEventListener('click', () => set(!isOpen()), { signal });
  document.addEventListener(
    'click',
    ({ target }) => {
      const list = document.getElementById(button.getAttribute('aria-controls') ?? '');
      if (!isOpen() || !(target instanceof Node)) return;
      if (!button.contains(target) && !list?.contains(target)) set(false);
    },
    { signal },
  );
  document.addEventListener(
    'keydown',
    ({ key }) => {
      if (key !== 'Escape' || !isOpen()) return;
      set(false);
      button.focus();
    },
    { signal },
  );
};

export const initHeader = (signal: AbortSignal) => {
  const languages = document.querySelector<HTMLElement>('#languages');
  const languageButton = document.querySelector<HTMLElement>('[data-menu]');
  if (languages && languageButton) {
    menu(languageButton, (open) => (languages.hidden = !open), signal);
    for (const link of languages.querySelectorAll<HTMLElement>('[data-lang]')) {
      link.addEventListener('click', () => store('lang', link.dataset['lang'] ?? 'fr'), { signal });
    }
  }

  const nav = document.querySelector<HTMLElement>('#nav');
  const burger = document.querySelector<HTMLElement>('[data-burger]');
  if (nav && burger) menu(burger, (open) => nav.classList.toggle('open', open), signal);

  document.querySelector('[data-theme-toggle]')?.addEventListener(
    'click',
    () => {
      const root = document.documentElement;
      const current =
        root.dataset['theme'] ??
        (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
      const next = current === 'dark' ? 'light' : 'dark';
      const apply = () => (root.dataset['theme'] = next);
      store('theme', next);
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (still || !('startViewTransition' in document)) apply();
      else document.startViewTransition(apply);
    },
    { signal },
  );

  document.querySelector('[data-top]')?.addEventListener(
    'click',
    () => {
      // Smooth or not: the style sheet decides, from the settings of the visitor.
      scrollTo({ top: 0 });
      document.querySelector<HTMLElement>('.brand')?.focus({ preventScroll: true });
    },
    { signal },
  );
};
