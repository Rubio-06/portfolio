import type { Field, FieldErrors } from '../lib/contact';

interface Answer {
  ok: boolean;
  message: string;
  errors?: FieldErrors;
}

export const initContact = (signal: AbortSignal) => {
  const form = document.querySelector<HTMLFormElement>('[data-contact]');
  const sent = document.querySelector<HTMLElement>('[data-sent]');
  const status = form?.querySelector<HTMLElement>('.status');
  const button = form?.querySelector('button');
  const elapsed = form?.querySelector<HTMLInputElement>('[name="elapsed"]');
  if (!form || !sent || !status || !button || !elapsed) return;
  const lang = document.documentElement.lang === 'en' ? 'en' : 'fr';
  const openedAt = performance.now();
  const inputs = [
    ...form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[aria-describedby]'),
  ];
  const touched = new Set<string>();

  // The messages of the page replace those of the browser. Zod is only loaded when it is needed.
  form.noValidate = true;
  const rules = () => import('../lib/contact');
  form.addEventListener('focusin', () => void rules(), { once: true, signal });

  const say = (state: string, message = '') => {
    status.dataset['state'] = state;
    status.textContent = message;
  };
  const showError = (input: HTMLElement, message = '') => {
    const place = document.getElementById(input.getAttribute('aria-describedby') ?? '');
    if (place) place.textContent = message;
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  };
  /** Shows the errors of all the fields and goes to the first one. */
  const refuse = (errors: FieldErrors) => {
    for (const input of inputs) {
      touched.add(input.name);
      showError(input, errors[input.name as Field]);
    }
    inputs.find(({ name }) => errors[name as Field])?.focus();
  };

  for (const input of inputs) {
    const check = async () => {
      const { checkContact } = await rules();
      showError(input, checkContact(new FormData(form), lang).errors?.[input.name as Field]);
    };
    // Nothing is said about a field before it has been filled in and left.
    input.addEventListener(
      'change',
      () => {
        touched.add(input.name);
        void check();
      },
      { signal },
    );
    input.addEventListener('input', () => touched.has(input.name) && void check(), { signal });
  }

  form.addEventListener(
    'submit',
    async (event) => {
      event.preventDefault();
      if (button.disabled) return;
      button.disabled = true;
      say('');
      try {
        const body = new FormData(form);
        const { checkContact } = await rules();
        const { errors } = checkContact(body, lang);
        if (errors) return refuse(errors);
        say('pending', form.dataset['sending']);
        body.set('elapsed', String(Math.round(performance.now() - openedAt)));
        const response = await fetch(form.action, {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body,
        });
        const answer = (await response.json()) as Answer;
        if (!answer.ok) {
          say('error', answer.errors ? '' : answer.message);
          if (answer.errors) refuse(answer.errors);
          return;
        }
        // The confirmation takes the place of the form, at about the same size: the page does not jump.
        sent.style.minHeight = `${Math.min(form.offsetHeight, innerHeight * 0.7)}px`;
        form.reset();
        touched.clear();
        say('');
        form.hidden = true;
        sent.hidden = false;
        const title = sent.querySelector<HTMLElement>('h2');
        title?.focus({ preventScroll: true });
        sent.scrollIntoView({ block: 'nearest' });
      } catch {
        say('error', form.dataset['offline']);
      } finally {
        button.disabled = false;
      }
    },
    { signal },
  );

  sent.querySelector('[data-again]')?.addEventListener(
    'click',
    () => {
      sent.hidden = true;
      form.hidden = false;
      inputs[0]?.focus();
    },
    { signal },
  );
};
