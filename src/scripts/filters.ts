import { initChoice } from './choice';

/** Filters a list by one tag and a few selects. The choice lives in the address, so it can be shared. */
export const initFilters = (signal: AbortSignal) => {
  const form = document.querySelector<HTMLFormElement>('[data-filters]');
  const list = document.querySelector<HTMLElement>('[data-list]');
  if (!form || !list) return;

  const tagName = form.dataset['tag'] ?? 'skill';
  const separator = tagName === 'topic' ? '|' : ' ';
  const tags = [...form.querySelectorAll<HTMLButtonElement>('.tag')];
  const selects = [...form.querySelectorAll<HTMLElement>('[data-choice]')].flatMap(
    (root) => initChoice(root, () => change(currentTag()), signal) ?? [],
  );
  const count = form.querySelector<HTMLElement>('.count');
  const none = document.querySelector<HTMLElement>('[data-none]');
  const items = [...list.querySelectorAll<HTMLElement>('[data-item]')];

  const apply = (params: URLSearchParams) => {
    const tag = params.get(tagName) ?? '';
    for (const button of tags) button.setAttribute('aria-pressed', String(button.value === tag));
    for (const select of selects) select.set(params.get(select.name) ?? '');

    const ordered = params.get('sort') === 'oldest' ? items.toReversed() : items;
    const shown = ordered.filter(
      ({ dataset }) =>
        (!tag || (dataset[tagName] ?? '').split(separator).includes(tag)) &&
        selects.every(
          ({ name, value }) => name === 'sort' || !value() || dataset[name] === value(),
        ),
    );
    list.append(...ordered);
    for (const item of items) {
      item.hidden = !shown.includes(item);
      if (item.classList.contains('post')) item.classList.toggle('latest', item === shown[0]);
    }
    if (none) none.hidden = shown.length > 0;
    if (count) {
      const word = shown.length > 1 ? count.dataset['many'] : count.dataset['one'];
      count.textContent = `${shown.length} ${word}`;
    }
  };

  const change = (tag: string) => {
    const params = new URLSearchParams();
    if (tag) params.set(tagName, tag);
    for (const { name, value } of selects) if (value()) params.set(name, value());
    const query = params.toString();
    history.replaceState(history.state, '', location.pathname + (query ? `?${query}` : ''));
    apply(params);
  };
  const currentTag = () =>
    tags.find((button) => button.getAttribute('aria-pressed') === 'true')?.value ?? '';

  for (const button of tags) {
    button.addEventListener('click', () => change(button.value), { signal });
  }
  form.addEventListener('submit', (event) => event.preventDefault(), { signal });
  document.querySelector('[data-reset]')?.addEventListener(
    'click',
    () => {
      for (const select of selects) select.set('');
      change('');
      tags[0]?.focus();
    },
    { signal },
  );

  if (location.search) apply(new URLSearchParams(location.search));
};
