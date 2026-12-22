interface Answer {
  ok: boolean;
  message: string;
  next?: string;
}

export const initContact = (signal: AbortSignal, navigate: (href: string) => unknown) => {
  const form = document.querySelector<HTMLFormElement>('[data-contact]');
  const status = form?.querySelector<HTMLElement>('.status');
  const button = form?.querySelector('button');
  const elapsed = form?.querySelector<HTMLInputElement>('[name="elapsed"]');
  if (!form || !status || !button || !elapsed) return;
  const openedAt = performance.now();
  const say = (state: string, message = '') => {
    status.dataset['state'] = state;
    status.textContent = message;
  };

  form.addEventListener(
    'submit',
    async (event) => {
      event.preventDefault();
      elapsed.value = String(Math.round(performance.now() - openedAt));
      button.disabled = true;
      say('pending', form.dataset['sending']);
      try {
        const response = await fetch(form.action, {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: new FormData(form),
        });
        const answer = (await response.json()) as Answer;
        if (answer.ok && answer.next) navigate(answer.next);
        else say('error', answer.message);
      } catch {
        say('error', form.dataset['offline']);
      } finally {
        button.disabled = false;
      }
    },
    { signal },
  );
};
