export interface Choice {
  name: string;
  value: () => string;
  /** Words shown on the button. */
  text: () => string;
  /** Unknown values fall back on the first option. */
  set: (value: string) => void;
}

/** A drop-down list in the style of the site. The focus stays on the button, as in a native one. */
export const initChoice = (
  root: HTMLElement,
  onChange: () => void,
  signal: AbortSignal,
): Choice | undefined => {
  const button = root.querySelector('button');
  const text = button?.querySelector('span');
  const list = root.querySelector<HTMLElement>('[role="listbox"]');
  const input = root.querySelector('input');
  const options = [...root.querySelectorAll<HTMLElement>('[role="option"]')];
  if (!button || !text || !list || !input) return;

  let active = 0;
  const selected = () =>
    Math.max(
      0,
      options.findIndex(({ dataset }) => dataset['value'] === input.value),
    );
  const point = (index: number) => {
    active = Math.min(options.length - 1, Math.max(0, index));
    options.forEach((option, position) => option.classList.toggle('active', position === active));
    button.setAttribute('aria-activedescendant', options[active]?.id ?? '');
  };
  const isOpen = () => !list.hidden;
  const open = () => {
    list.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    point(selected());
  };
  const close = () => {
    list.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    button.removeAttribute('aria-activedescendant');
  };
  const set = (value: string) => {
    input.value = value;
    const chosen = options[selected()];
    input.value = chosen?.dataset['value'] ?? '';
    text.textContent = chosen?.textContent?.trim() ?? '';
    for (const option of options) option.setAttribute('aria-selected', String(option === chosen));
  };
  const choose = (index: number) => {
    set(options[index]?.dataset['value'] ?? '');
    close();
    onChange();
  };

  button.addEventListener('click', () => (isOpen() ? close() : open()), { signal });
  options.forEach((option, index) => {
    option.addEventListener('click', () => choose(index), { signal });
    option.addEventListener('pointermove', () => point(index), { signal });
  });
  // Pressing an option must not take the focus away from the button.
  list.addEventListener('pointerdown', (event) => event.preventDefault(), { signal });
  button.addEventListener('blur', close, { signal });
  button.addEventListener(
    'keydown',
    (event) => {
      const { key } = event;
      const moves: Record<string, number> = {
        ArrowDown: active + 1,
        ArrowUp: active - 1,
        Home: 0,
        End: options.length - 1,
      };
      const move = moves[key];
      if (!isOpen()) {
        if (key !== 'ArrowDown' && key !== 'ArrowUp') return;
        open();
      } else if (move !== undefined) point(move);
      else if (key === 'Enter' || key === ' ') choose(active);
      else if (key === 'Escape') close();
      else if (key.length === 1) {
        // Typing a letter goes to the next option starting with it.
        const turn = options.map((_, offset) => (active + 1 + offset) % options.length);
        const found = turn.find((index) =>
          options[index]?.textContent?.trim().toLowerCase().startsWith(key.toLowerCase()),
        );
        if (found !== undefined) point(found);
      } else return;
      event.preventDefault();
    },
    { signal },
  );
  return { name: input.name, value: () => input.value, text: () => text.textContent ?? '', set };
};
