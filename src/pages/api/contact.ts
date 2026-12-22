import type { APIRoute } from 'astro';
import { CONTACT_FROM, CONTACT_TO, RESEND_API_KEY } from 'astro:env/server';
import { Resend } from 'resend';
import { z } from 'zod';
import { url, type Lang } from '../../lib/i18n';
import { isRateLimited } from '../../lib/rate-limit';

export const prerender = false;

const MAX_BODY_BYTES = 50_000;
const MIN_FILL_MS = 3_000;
const MAX_LINKS = 3;

const TEXTS = {
  fr: {
    name: 'Indiquez votre nom (100 caractères au maximum).',
    email: 'Indiquez une adresse e-mail valide.',
    message: 'Écrivez un message de 10 à 5 000 caractères.',
    tooLong: 'Le message est trop long.',
    unreadable: 'Le formulaire est illisible.',
    tooFast: 'Envoi trop rapide. Attendez quelques secondes, puis réessayez.',
    links: `Le message contient trop de liens (${MAX_LINKS} au maximum).`,
    tooMany: 'Trop de messages envoyés. Réessayez dans quelques minutes.',
    unavailable: `L'envoi ne fonctionne pas pour le moment. Écrivez-moi à ${CONTACT_TO}.`,
    back: 'Revenez à la page précédente pour réessayer.',
    sent: 'Message envoyé.',
    subject: 'Votre message a bien été reçu',
    confirmation: [
      'Bonjour,',
      'Votre message envoyé depuis www.rubio-abela.fr est bien arrivé. Je vous réponds dès que possible.',
      `Pour ajouter une précision, répondez à cet e-mail ou écrivez à ${CONTACT_TO}.`,
      "Si vous n'êtes pas à l'origine de ce message, ignorez cet e-mail.",
      'Rubio Abela\nhttps://www.rubio-abela.fr',
    ],
  },
  en: {
    name: 'Enter your name (100 characters at most).',
    email: 'Enter a valid email address.',
    message: 'Write a message of 10 to 5,000 characters.',
    tooLong: 'The message is too long.',
    unreadable: 'The form could not be read.',
    tooFast: 'Sent too quickly. Wait a few seconds, then try again.',
    links: `The message contains too many links (${MAX_LINKS} at most).`,
    tooMany: 'Too many messages sent. Try again in a few minutes.',
    unavailable: `Sending does not work at the moment. Write to me at ${CONTACT_TO}.`,
    back: 'Go back to the previous page to try again.',
    sent: 'Message sent.',
    subject: 'Your message has been received',
    confirmation: [
      'Hello,',
      'Your message sent from www.rubio-abela.fr has arrived. I will reply as soon as I can.',
      `To add something, reply to this email or write to ${CONTACT_TO}.`,
      'If you did not send this message, ignore this email.',
      'Rubio Abela\nhttps://www.rubio-abela.fr/en',
    ],
  },
} satisfies Record<Lang, unknown>;

const ContactInput = z.object({
  // The name ends up in a subject line: no line breaks.
  name: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^[^\r\n]*$/),
  email: z.email().max(200),
  message: z.string().trim().min(10).max(5000),
});

export const POST: APIRoute = async ({ request, clientAddress, redirect }) => {
  // Without JavaScript the browser posts the form itself and expects a page.
  const wantsJson = request.headers.get('accept')?.includes('application/json') ?? false;
  let lang: Lang = 'fr';
  const fail = (status: number, reason: Exclude<keyof typeof TEXTS.fr, 'confirmation'>) =>
    wantsJson
      ? Response.json({ ok: false, message: TEXTS[lang][reason] }, { status })
      : new Response(`${TEXTS[lang][reason]}\n\n${TEXTS[lang].back}`, {
          status,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
  const succeed = () => {
    const next = url('thanks', lang);
    return wantsJson
      ? Response.json({ ok: true, message: TEXTS[lang].sent, next })
      : redirect(next, 303);
  };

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
  if (form.get('website')) return succeed();

  // Nobody writes a message in under three seconds. Said out loud, so a real person can retry.
  const elapsed = form.get('elapsed');
  if (elapsed && Number(elapsed) < MIN_FILL_MS) {
    return fail(400, 'tooFast');
  }

  const parsed = ContactInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    return fail(400, field === 'name' || field === 'email' ? field : 'message');
  }

  const links = parsed.data.message.match(/https?:\/\//gi)?.length ?? 0;
  if (links > MAX_LINKS) {
    return fail(400, 'links');
  }

  if (isRateLimited(clientAddress)) {
    return fail(429, 'tooMany');
  }

  if (!RESEND_API_KEY) {
    console.error('[contact] RESEND_API_KEY is missing');
    return fail(503, 'unavailable');
  }

  const { name, email, message } = parsed.data;
  const resend = new Resend(RESEND_API_KEY);

  const notification = await resend.emails.send({
    from: CONTACT_FROM,
    to: CONTACT_TO,
    replyTo: email,
    subject: `Portfolio : message de ${name}`,
    text: `Nom : ${name}\nE-mail : ${email}\n\n${message}`,
  });
  if (notification.error) {
    console.error('[contact] notification failed:', notification.error.message);
    return fail(502, 'unavailable');
  }

  // No visitor-supplied text here, so the form cannot be used to send content to a third party.
  const confirmation = await resend.emails.send({
    from: CONTACT_FROM,
    to: email,
    replyTo: CONTACT_TO,
    subject: TEXTS[lang].subject,
    text: TEXTS[lang].confirmation.join('\n\n'),
  });
  // The message itself has arrived: a failed confirmation is only logged.
  if (confirmation.error) {
    console.error('[contact] confirmation failed:', confirmation.error.message);
  }

  return succeed();
};
