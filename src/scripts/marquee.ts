export const initMarquee = (signal: AbortSignal) => {
  const marquee = document.querySelector<HTMLElement>('.marquee');
  const button = marquee?.querySelector<HTMLElement>('[data-toggle]');
  button?.addEventListener(
    'click',
    () => {
      const paused = marquee?.classList.toggle('paused');
      button.textContent = (paused ? button.dataset['play'] : button.dataset['pause']) ?? '';
    },
    { signal },
  );
  // The browser scrolls the strip to show a focused item: put it back afterwards.
  marquee?.addEventListener('focusout', () => marquee.scrollTo(0, 0), { signal });
};
