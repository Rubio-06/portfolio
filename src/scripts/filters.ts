import { initChoice } from './choice';

import type { t } from '../lib/i18n';

type Sentence = ReturnType<typeof t>['filters']['sentence'];

/** "Référencé" and "reference" must match each other. */
const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

/**
 * Filters a list by words, by tags (an item must have them all) and by a few menus.
 * The choices live in the address, so a filtered list can be shared.
 */
export const initFilters = (signal: AbortSignal) => {
  const form = document.querySelector<HTMLFormElement>('[data-filters]');
  const list = document.querySelector<HTMLElement>('[data-list]');
  const search = form?.querySelector<HTMLInputElement>('[type="search"]');
  const active = form?.querySelector<HTMLElement>('[data-active]');
  const model = form?.querySelector('template')?.content.firstElementChild;
  if (!form || !list || !search || !active || !model) return;

  const tagName = form.dataset['tag'] ?? 'skill';
  const separator = tagName === 'topic' ? '|' : ' ';
  const tags = [...form.querySelectorAll<HTMLButtonElement>('fieldset .tag')];
  const count = form.querySelector<HTMLElement>('.count');
  const none = document.querySelector<HTMLElement>('[data-none]');
  const items = [...list.querySelectorAll<HTMLElement>('[data-item]')].map((element) => {
    const own = (element.dataset[tagName] ?? '').split(separator);
    // A card does not show all its tags, but the search must find them.
    const labels = tags.filter(({ value }) => own.includes(value)).map((tag) => tag.textContent);
    return { element, tags: own, text: plain([element.textContent, ...labels].join(' ')) };
  });
  const chosen = new Set<string>();
  const menus = [...form.querySelectorAll<HTMLElement>('[data-choice]')].flatMap(
    (root) => initChoice(root, () => update(), signal) ?? [],
  );

  /** One removable label per filter in use. */
  const showActive = () => {
    const chips: { label: string; remove: () => void }[] = [];
    const words = search.value.trim();
    if (words) chips.push({ label: `« ${words} »`, remove: () => (search.value = '') });
    for (const { value, textContent } of tags) {
      if (chosen.has(value)) {
        chips.push({ label: textContent?.trim() ?? value, remove: () => chosen.delete(value) });
      }
    }
    for (const menu of menus) {
      if (menu.value()) chips.push({ label: menu.text(), remove: () => menu.set('') });
    }
    active.querySelectorAll('li').forEach((chip) => chip.remove());
    active.querySelector('ul')?.append(
      ...chips.map(({ label, remove }) => {
        const chip = model.cloneNode(true) as HTMLElement;
        const text = chip.querySelector('[data-label]');
        if (text) text.textContent = label;
        chip.querySelector('button')?.addEventListener('click', () => {
          remove();
          update();
          // The label is gone: the focus goes to the next one, or back to the search.
          (active.querySelector<HTMLElement>('li button') ?? search).focus();
        });
        return chip;
      }),
    );
    active.hidden = chips.length === 0;
  };

  const summary = form.querySelector<HTMLElement>('[data-summary]');
  const words = JSON.parse(form.dataset['sentence'] ?? '{}') as Sentence;

  /** "Vous trouverez ci-dessous les projets réalisés avec TypeScript", from the filters in use. */
  const showSummary = (total: number) => {
    if (!summary) return;
    const own = tagName === 'topic' ? words.topic : words.skill;
    const number = total > 1 ? 1 : 0;
    const strong = (text: string) => {
      const mark = document.createElement('mark');
      mark.textContent = text;
      return mark;
    };
    const value = (name: string) => menus.find((menu) => menu.name === name)?.value() ?? '';

    const labels = tags.filter((tag) => chosen.has(tag.value)).map((tag) => tag.textContent.trim());
    const about: (string | HTMLElement)[] = labels.flatMap((label, index) => {
      const link = index === 0 ? own.tags : index === labels.length - 1 ? words.and : ',';
      return [link, strong(label)];
    });
    const made: (string | HTMLElement)[] = [];
    const setting = words.setting[value('setting') as keyof Sentence['setting']];
    if (setting) made.push(strong(setting));
    if (value('year')) made.push(words.year, strong(value('year')));

    const verb = own.verb[number] ?? '';
    const parts: (string | HTMLElement)[] = [own.start[number] ?? ''];
    if (own.tagsFirst) parts.push(...about, ...(made.length ? [verb, ...made] : []));
    else if (about.length || made.length) parts.push(verb, ...about, ...made);

    const access = words.access[value('access') as keyof Sentence['access']];
    if (access) parts.push(strong(access));
    if (search.value.trim()) {
      if (access) parts.push(words.and);
      parts.push(words.search[number] ?? '', strong(`« ${search.value.trim()} »`));
    }

    summary.replaceChildren();
    parts.forEach((part, index) => {
      if (index > 0 && part !== ',') summary.append(' ');
      summary.append(part);
    });
    summary.append('.');
    summary.hidden = total === 0 || parts.length === 1;
  };

  const show = () => {
    for (const button of tags) {
      const on = button.value ? chosen.has(button.value) : chosen.size === 0;
      button.setAttribute('aria-pressed', String(on));
    }
    const wanted = plain(search.value).split(/\s+/).filter(Boolean);
    const sort = menus.find(({ name }) => name === 'sort')?.value();
    const ordered = sort === 'oldest' ? items.toReversed() : items;
    const shown = ordered.filter(
      ({ element, tags: own, text }) =>
        [...chosen].every((tag) => own.includes(tag)) &&
        wanted.every((word) => text.includes(word)) &&
        menus.every(
          ({ name, value }) => name === 'sort' || !value() || element.dataset[name] === value(),
        ),
    );
    list.append(...ordered.map(({ element }) => element));
    for (const item of items) {
      const { element } = item;
      element.hidden = !shown.includes(item);
      if (element.classList.contains('post')) {
        element.classList.toggle('latest', item === shown[0]);
      }
    }
    if (none) none.hidden = shown.length > 0;
    if (count) {
      const word = shown.length > 1 ? count.dataset['many'] : count.dataset['one'];
      count.textContent = `${shown.length} ${word}`;
    }
    for (const tag of list.querySelectorAll<HTMLElement>('[data-tag]')) {
      tag.classList.toggle('match', chosen.has(tag.dataset['tag'] ?? ''));
    }
    showActive();
    showSummary(shown.length);
  };

  const update = () => {
    const params = new URLSearchParams();
    if (search.value.trim()) params.set('q', search.value.trim());
    for (const tag of chosen) params.append(tagName, tag);
    for (const { name, value } of menus) if (value()) params.set(name, value());
    const query = params.toString();
    history.replaceState(history.state, '', location.pathname + (query ? `?${query}` : ''));
    show();
  };

  const reset = () => {
    chosen.clear();
    search.value = '';
    for (const menu of menus) menu.set('');
    update();
    search.focus({ preventScroll: true });
  };

  for (const button of tags) {
    button.addEventListener(
      'click',
      () => {
        if (!button.value) chosen.clear();
        else if (!chosen.delete(button.value)) chosen.add(button.value);
        update();
      },
      { signal },
    );
  }
  search.addEventListener('input', update, { signal });
  form.addEventListener('submit', (event) => event.preventDefault(), { signal });
  for (const button of document.querySelectorAll('[data-reset]')) {
    button.addEventListener('click', reset, { signal });
  }

  if (location.search) {
    const params = new URLSearchParams(location.search);
    search.value = params.get('q') ?? '';
    for (const tag of params.getAll(tagName)) {
      if (tags.some(({ value }) => value === tag)) chosen.add(tag);
    }
    for (const menu of menus) menu.set(params.get(menu.name) ?? '');
    show();
  }
};
