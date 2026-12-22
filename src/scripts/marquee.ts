export const initMarquee = (signal: AbortSignal) => {
  const marquee = document.querySelector('.marquee');
  const button = marquee?.querySelector('button');
  button?.addEventListener(
    'click',
    () => {
      const paused = marquee?.classList.toggle('paused');
      button.textContent = (paused ? button.dataset['play'] : button.dataset['pause']) ?? '';
    },
    { signal },
  );
};
