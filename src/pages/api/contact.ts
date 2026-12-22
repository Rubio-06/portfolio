import type { APIRoute } from 'astro';
import { CONTACT_FROM, CONTACT_TO, RESEND_API_KEY } from 'astro:env/server';
import { Resend } from 'resend';
import { z } from 'zod';
import { isRateLimited } from '../../lib/rate-limit';

export const prerender = false;

const MAX_BODY_BYTES = 50_000;
const MIN_FILL_MS = 3_000;
const MAX_LINKS = 3;

const ContactInput = z.object({
  // The name ends up in a subject line: no line breaks.
  name: z
    .string()
    .trim()
    .min(1, 'Indiquez votre nom.')
    .max(100, 'Le nom est trop long.')
    .regex(/^[^\r\n]*$/, 'Le nom contient des caractères non autorisés.'),
  email: z.email('Indiquez une adresse e-mail valide.').max(200, "L'adresse est trop longue."),
  message: z
    .string()
    .trim()
    .min(10, 'Écrivez un message de 10 caractères au minimum.')
    .max(5000, 'Le message est trop long (5 000 caractères au maximum).'),
});

export const POST: APIRoute = async ({ request, clientAddress, redirect }) => {
  // Without JavaScript the browser posts the form itself and expects a page.
  const wantsJson = request.headers.get('accept')?.includes('application/json') ?? false;
  const fail = (status: number, message: string) =>
    wantsJson
      ? Response.json({ ok: false, message }, { status })
      : new Response(`${message}\n\nRevenez à la page précédente pour réessayer.`, {
          status,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
  const succeed = () =>
    wantsJson
      ? Response.json({ ok: true, message: 'Message envoyé. Je vous réponds dès que possible.' })
      : redirect('/merci', 303);

  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) {
    return fail(413, 'Le message est trop long.');
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail(400, 'Le formulaire est illisible.');
  }

  // Honeypot filled in: answer as if it worked, send nothing.
  if (form.get('website')) return succeed();

  // Nobody writes a message in under three seconds. Said out loud, so a real person can retry.
  const elapsed = form.get('elapsed');
  if (elapsed && Number(elapsed) < MIN_FILL_MS) {
    return fail(400, 'Envoi trop rapide. Attendez quelques secondes, puis réessayez.');
  }

  const parsed = ContactInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    return fail(400, parsed.error.issues[0]?.message ?? 'Le formulaire est incomplet.');
  }

  const links = parsed.data.message.match(/https?:\/\//gi)?.length ?? 0;
  if (links > MAX_LINKS) {
    return fail(400, `Le message contient trop de liens (${MAX_LINKS} au maximum).`);
  }

  if (isRateLimited(clientAddress)) {
    return fail(429, 'Trop de messages envoyés. Réessayez dans quelques minutes.');
  }

  const unavailable = `L'envoi ne fonctionne pas pour le moment. Écrivez-moi à ${CONTACT_TO}.`;
  if (!RESEND_API_KEY) {
    console.error('[contact] RESEND_API_KEY is missing');
    return fail(503, unavailable);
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
    return fail(502, unavailable);
  }

  // No visitor-supplied text here, so the form cannot be used to send content to a third party.
  const confirmation = await resend.emails.send({
    from: CONTACT_FROM,
    to: email,
    replyTo: CONTACT_TO,
    subject: 'Votre message a bien été reçu',
    text: [
      'Bonjour,',
      'Votre message envoyé depuis www.rubio-abela.fr est bien arrivé. Je vous réponds dès que possible.',
      `Pour ajouter une précision, répondez à cet e-mail ou écrivez à ${CONTACT_TO}.`,
      "Si vous n'êtes pas à l'origine de ce message, ignorez cet e-mail.",
      'Rubio Abela\nhttps://www.rubio-abela.fr',
    ].join('\n\n'),
  });
  // The message itself has arrived: a failed confirmation is only logged.
  if (confirmation.error) {
    console.error('[contact] confirmation failed:', confirmation.error.message);
  }

  return succeed();
};
