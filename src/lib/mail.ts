import { PUBLIC_ASSETS_URL } from 'astro:env/client';
import type { ContactMessage } from './contact';
import { url, type Lang } from './i18n';
import TITLES from './mail-titles.json';
import { SITE } from './site';

/**
 * The two e-mails of the contact form, in the style of the site.
 * Mail apps only know old HTML: tables, styles on each element, and PNG pictures (see scripts/draw.mjs).
 */
interface Mail {
  subject: string;
  html: string;
  text: string;
}

const HOME = 'https://www.rubio-abela.fr';
/** To change when a picture changes: mail apps keep them for a long time. */
const VERSION = 1;
const file = (name: string) =>
  `${PUBLIC_ASSETS_URL.replace(/\/+$/, '') || HOME}/assets/mail/${name}?v=${VERSION}`;

// Light theme of src/styles/tokens.css: CSS variables do not work in e-mails.
const COLOR = {
  bg: '#f7efe5',
  soft: '#efe2d2',
  card: '#fcf7f0',
  ink: '#3a281d',
  muted: '#6b5444',
  stroke: '#8a6e59',
  accent: '#80502f',
  onAccent: '#fff9f1',
  line: '#4a3324',
  foot: '#5b3d2a',
  footText: '#fbf1e5',
  footMuted: '#e3cdb7',
};
const BODY = "'Albert Sans','Segoe UI',Helvetica,Arial,sans-serif";
const HAND = "'Trebuchet MS','Segoe UI',sans-serif";

const ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};
/** What a visitor typed is shown as text, never read as HTML. */
const safe = (text: string) => text.replace(/[&<>"']/g, (character) => ENTITIES[character] ?? '');
const lines = (text: string) => safe(text).replace(/\r?\n/g, '<br>');

const paragraph = (html: string, color = COLOR.ink, size = 17) =>
  `<p style="margin:0 0 16px;font-family:${BODY};font-size:${size}px;line-height:1.6;color:${color}">${html}</p>`;
/** The @ stays readable: some mail apps do not decode it. */
const mailto = (email: string) => `mailto:${encodeURIComponent(email).replace('%40', '@')}`;
const link = (href: string, text: string, color = COLOR.accent) =>
  `<a href="${safe(href)}" style="color:${color};text-decoration:underline">${safe(text)}</a>`;
const button = (href: string, text: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:26px auto 6px"><tr><td bgcolor="${COLOR.accent}" style="border:2px solid ${COLOR.line};border-radius:4px 9px 3px 8px"><a href="${safe(href)}" style="display:inline-block;padding:13px 26px;font-family:${BODY};font-size:17px;font-weight:700;color:${COLOR.onAccent};text-decoration:none">${safe(text)}</a></td></tr></table>`;

/** A title drawn with the font of the site. Without pictures, its text takes its place. */
const drawn = (
  name: keyof typeof TITLES,
  text: string,
  color: string,
  size: number,
  align = '',
) => {
  const [width, height] = TITLES[name];
  return `<img src="${file(`${name}.png`)}" width="${width}" height="${height}" alt="${safe(text)}" style="display:block;width:${width}px;max-width:100%;height:auto;border:0;${align}font-family:${HAND};font-size:${size}px;line-height:1.2;font-weight:700;color:${color}">`;
};

interface Page {
  lang: Lang;
  title: string;
  heading: keyof typeof TITLES;
  /** Shown next to the subject in the list of messages. */
  preview: string;
  picture: 'sent' | 'letter';
  content: string;
  role: string;
}

const page = ({ lang, title, heading, preview, picture, content, role }: Page) => `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${safe(title)}</title>
<style>
:root{color-scheme:light}
@media (max-width:480px){.card{padding:26px 20px 24px!important}}
</style>
</head>
<body style="margin:0;padding:0;background:${COLOR.bg}">
<div style="display:none;max-height:0;overflow:hidden;color:${COLOR.bg}">${safe(preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${COLOR.bg}">
<tr><td align="center" style="padding:32px 14px 0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px">
<tr><td style="padding:0 4px 18px"><a href="${HOME}${url('home', lang)}" style="text-decoration:none">${drawn('brand', SITE.name, COLOR.ink, 23)}</a></td></tr>
<tr><td class="card" bgcolor="${COLOR.card}" style="padding:32px 40px 34px;border:2px solid ${COLOR.stroke};border-radius:5px 11px 4px 9px">
<img src="${file(`${picture}.png`)}" width="300" alt="" style="display:block;width:300px;max-width:100%;height:auto;margin:0 auto 14px;border:0">
<h1 style="margin:0 0 24px;font-size:32px;line-height:1.2;text-align:center">${drawn(heading, title, COLOR.ink, 30, 'margin:0 auto;')}</h1>
${content}
</td></tr>
</table>
</td></tr>
<tr><td align="center" style="padding:30px 0 0;font-size:0;line-height:0"><img src="${file('crest.png')}" width="1200" alt="" style="display:block;width:100%;height:auto;border:0"></td></tr>
<tr><td align="center" bgcolor="${COLOR.foot}" style="padding:16px 20px 34px">
${drawn('brand-foot', SITE.name, COLOR.footText, 20, 'margin:0 auto 8px;')}
<p style="margin:0 0 14px;font-family:${BODY};font-size:15px;line-height:1.5;color:${COLOR.footMuted}">${safe(role)}</p>
<p style="margin:0;font-family:${BODY};font-size:15px;line-height:1.8">${[
  link(`${HOME}${url('home', lang)}`, 'rubio-abela.fr', COLOR.footText),
  link(SITE.linkedin, 'LinkedIn', COLOR.footText),
  link(SITE.github, 'GitHub', COLOR.footText),
].join('&nbsp;&nbsp;&nbsp; ')}</p>
</td></tr>
</table>
</body>
</html>`;

const ROLE = {
  fr: 'Développeur web junior, entre Lyon et Annecy',
  en: 'Junior web developer, between Lyon and Annecy',
};

/** Sent to Rubio: the message of the visitor. */
export const notificationMail = ({ name, email, message }: ContactMessage, lang: Lang): Mail => {
  const answer = `${mailto(email)}?subject=${encodeURIComponent(
    lang === 'fr' ? 'Re : votre message sur rubio-abela.fr' : 'Re: your message on rubio-abela.fr',
  )}`;
  const label = (text: string) =>
    `<p style="margin:0 0 2px;font-family:${BODY};font-size:14px;color:${COLOR.muted}">${text}</p>`;
  return {
    subject: `Portfolio : message de ${name}`,
    text: `Nom : ${name}\nE-mail : ${email}\nLangue du site : ${lang === 'fr' ? 'français' : 'anglais'}\n\n${message}`,
    html: page({
      lang: 'fr',
      title: 'Nouveau message',
      heading: 'title-new',
      preview: message.slice(0, 120),
      picture: 'letter',
      role: 'Message envoyé depuis le formulaire de contact',
      content: `${label('Nom')}${paragraph(`<b>${safe(name)}</b>`)}
${label('E-mail')}${paragraph(link(mailto(email), email))}
${label('Langue du site')}${paragraph(lang === 'fr' ? 'Français' : 'Anglais')}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="${COLOR.soft}" style="padding:20px 22px;border-radius:4px 9px 3px 8px;font-family:${BODY};font-size:17px;line-height:1.6;color:${COLOR.ink};word-break:break-word">${lines(message)}</td></tr></table>
${button(answer, 'Répondre')}`,
    }),
  };
};

const CONFIRMATION = {
  fr: {
    subject: 'Votre message a bien été reçu',
    title: 'Message bien reçu',
    hello: 'Bonjour,',
    text: 'Merci pour votre message, il est bien arrivé. Je vous réponds dès que possible.',
    more: ['Pour ajouter une précision, répondez à cet e-mail ou écrivez à ', '.'],
    button: 'Voir mes projets',
    ignore:
      "Vous recevez cet e-mail car cette adresse a été saisie dans le formulaire de www.rubio-abela.fr. Si ce n'était pas vous, ignorez-le.",
  },
  en: {
    subject: 'Your message has been received',
    title: 'Message received',
    hello: 'Hello,',
    text: 'Thank you for your message, it has arrived. I will reply as soon as I can.',
    more: ['To add something, reply to this email or write to ', '.'],
    button: 'See my projects',
    ignore:
      'You received this email because this address was entered in the form of www.rubio-abela.fr. If it was not you, ignore it.',
  },
};

/** Sent to the visitor. Nothing they typed is in it: the form cannot send content to a third party. */
export const confirmationMail = (lang: Lang, contact: string): Mail => {
  const { subject, title, hello, text, more, button: label, ignore } = CONFIRMATION[lang];
  const projects = `${HOME}${url('projects', lang)}`;
  return {
    subject,
    text: [
      hello,
      text,
      more.join(contact),
      `${label} : ${projects}`,
      `${SITE.name}\n${HOME}${url('home', lang)}`,
      ignore,
    ].join('\n\n'),
    html: page({
      lang,
      title,
      heading: `title-${lang}`,
      preview: text,
      picture: 'sent',
      role: ROLE[lang],
      content: `${paragraph(hello)}
${paragraph(text)}
${paragraph(more.map(safe).join(link(mailto(contact), contact)))}
${paragraph(SITE.name)}
${button(projects, label)}
<p style="margin:26px 0 0;font-family:${BODY};font-size:14px;line-height:1.5;text-align:center;color:${COLOR.muted}">${safe(ignore)}</p>`,
    }),
  };
};
