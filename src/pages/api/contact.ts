import type { APIRoute } from 'astro';
import { CONTACT_FROM, CONTACT_TO, RESEND_API_KEY } from 'astro:env/server';
import { Resend } from 'resend';
import { checkContact, type FieldErrors } from '../../lib/contact';
import { url, type Lang } from '../../lib/i18n';
import { confirmationMail, notificationMail } from '../../lib/mail';
import { isRateLimited } from '../../lib/rate-limit';

export const prerender = false;

const MAX_BODY_BYTES = 50_000;
const MIN_FILL_MS = 3_000;

const TEXTS = {
  fr: {
    tooLong: 'Le message est trop long.',
    unreadable: 'Le formulaire est illisible.',
    tooFast: 'Envoi trop rapide. Attendez quelques secondes, puis réessayez.',
    tooMany: 'Trop de messages envoyés. Réessayez dans quelques minutes.',
    unavailable: `L'envoi ne fonctionne pas pour le moment. Écrivez-moi à ${CONTACT_TO}.`,
    back: 'Revenez à la page précédente pour réessayer.',
    sent: 'Message envoyé.',
  },
  en: {
    tooLong: 'The message is too long.',
    unreadable: 'The form could not be read.',
    tooFast: 'Sent too quickly. Wait a few seconds, then try again.',
    tooMany: 'Too many messages sent. Try again in a few minutes.',
    unavailable: `Sending does not work at the moment. Write to me at ${CONTACT_TO}.`,
    back: 'Go back to the previous page to try again.',
    sent: 'Message sent.',
  },
} satisfies Record<Lang, unknown>;

export const POST: APIRoute = async ({ request, clientAddress, redirect }) => {
  // Without JavaScript the browser posts the form itself and expects a page.
  const wantsJson = request.headers.get('accept')?.includes('application/json') ?? false;
  let lang: Lang = 'fr';
  const refuse = (status: number, message: string, errors?: FieldErrors) =>
    wantsJson
      ? Response.json({ ok: false, message, errors }, { status })
      : new Response(`${message}\n\n${TEXTS[lang].back}`, {
          status,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
  const fail = (status: number, reason: keyof typeof TEXTS.fr) =>
    refuse(status, TEXTS[lang][reason]);
  const succeed = () =>
    wantsJson
      ? Response.json({ ok: true, message: TEXTS[lang].sent })
      : redirect(url('thanks', lang), 303);

  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) {
    return fail(413, 'tooLong');
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail(400, 'unreadable');
  }

  if (form.get('lang') === 'en') lang = 'en';

  // Honeypot filled in: answer as if it worked, send nothing.
  if (form.get('trap')) {
    console.warn('[contact] ignored: the hidden field was filled in');
    return succeed();
  }

  // Nobody writes a message in under three seconds. Said out loud, so a real person can retry.
  const elapsed = form.get('elapsed');
  if (elapsed && Number(elapsed) < MIN_FILL_MS) {
    return fail(400, 'tooFast');
  }

  const { data, errors } = checkContact(form, lang);
  if (errors) return refuse(400, Object.values(errors).join('\n'), errors);

  if (isRateLimited(clientAddress)) {
    return fail(429, 'tooMany');
  }

  if (!RESEND_API_KEY) {
    console.error('[contact] RESEND_API_KEY is missing');
    return fail(503, 'unavailable');
  }

  const resend = new Resend(RESEND_API_KEY);

  const notification = await resend.emails.send({
    from: CONTACT_FROM,
    to: CONTACT_TO,
    replyTo: data.email,
    ...notificationMail(data, lang),
  });
  if (notification.error) {
    console.error('[contact] notification failed:', notification.error.message);
    return fail(502, 'unavailable');
  }

  // The identifier finds the e-mail in the Resend dashboard. Nothing personal in the logs.
  console.info('[contact] message accepted by Resend:', notification.data.id);

  const confirmation = await resend.emails.send({
    from: CONTACT_FROM,
    to: data.email,
    replyTo: CONTACT_TO,
    ...confirmationMail(lang, CONTACT_TO),
  });
  // The message itself has arrived: a failed confirmation is only logged.
  if (confirmation.error) {
    console.error('[contact] confirmation failed:', confirmation.error.message);
  }

  return succeed();
};
