import * as z from 'zod/mini';
import type { Lang } from './i18n';

/** Rules of the contact form, shared by the page and by the server: same checks, same messages. */
const MAX_LINKS = 3;

const ERRORS = {
  fr: {
    name: 'Indiquez votre nom.',
    nameLong: 'Le nom est trop long (100 caractères au maximum).',
    email: 'Indiquez votre adresse e-mail.',
    emailInvalid: "Cette adresse e-mail n'est pas valide. Exemple : nom@exemple.fr",
    message: 'Écrivez votre message.',
    messageShort: 'Le message est trop court (10 caractères au minimum).',
    messageLong: 'Le message est trop long (5 000 caractères au maximum).',
    links: `Le message contient trop de liens (${MAX_LINKS} au maximum).`,
  },
  en: {
    name: 'Enter your name.',
    nameLong: 'The name is too long (100 characters at most).',
    email: 'Enter your email address.',
    emailInvalid: 'This email address is not valid. Example: name@example.com',
    message: 'Write your message.',
    messageShort: 'The message is too short (10 characters at least).',
    messageLong: 'The message is too long (5,000 characters at most).',
    links: `The message contains too many links (${MAX_LINKS} at most).`,
  },
} satisfies Record<Lang, unknown>;

export const FIELDS = ['name', 'email', 'message'] as const;
export type Field = (typeof FIELDS)[number];
export type FieldErrors = Partial<Record<Field, string>>;

const schema = (lang: Lang) => {
  const errors = ERRORS[lang];
  // "abort" stops at the first problem of a field: one message at a time.
  const filled = (error: string) => z.minLength(1, { error, abort: true });
  return z.object({
    name: z.string(errors.name).check(
      z.trim(),
      // The name ends up in a subject line: no line breaks.
      z.overwrite((name) => name.replace(/\s+/g, ' ')),
      filled(errors.name),
      z.maxLength(100, errors.nameLong),
    ),
    email: z
      .string(errors.email)
      .check(
        z.trim(),
        filled(errors.email),
        z.maxLength(200, { error: errors.emailInvalid, abort: true }),
        z.regex(z.regexes.email, errors.emailInvalid),
      ),
    message: z.string(errors.message).check(
      z.trim(),
      filled(errors.message),
      z.minLength(10, { error: errors.messageShort, abort: true }),
      z.maxLength(5000, { error: errors.messageLong, abort: true }),
      z.refine((text) => (text.match(/https?:\/\//gi)?.length ?? 0) <= MAX_LINKS, errors.links),
    ),
  });
};

export type ContactMessage = Record<Field, string>;

export const checkContact = (
  form: FormData,
  lang: Lang,
): { data: ContactMessage; errors?: never } | { data?: never; errors: FieldErrors } => {
  const result = schema(lang).safeParse(Object.fromEntries(form));
  if (result.success) return { data: result.data };
  const errors: FieldErrors = {};
  for (const { path, message } of result.error.issues) {
    const field = FIELDS.find((name) => name === path[0]);
    if (field) errors[field] ??= message;
  }
  return { errors };
};
