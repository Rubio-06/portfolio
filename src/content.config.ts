import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { defineCollection } from 'astro:content';

// Files starting with "_" are templates and are never published.
const markdown = (folder: string) =>
  glob({ pattern: '**/[^_]*.md', base: `./src/content/${folder}` });

/** A short text in both languages. */
const text = z.object({ fr: z.string(), en: z.string() });
const setting = z.enum(['business', 'personal', 'studies', 'apprenticeship']);

export const FAMILIES = [
  'languages',
  'interfaces',
  'server',
  'hosting',
  'tools',
  'editors',
  'ai',
  'games',
  'electronics',
] as const;
/** Drawings made by scripts/draw.mjs. */
export const SKETCHES = [
  'dashboard',
  'analytics',
  'portfolio',
  'showcase',
  'shop',
  'cms',
  'shiro',
  'article',
] as const;
export const LEVELS = ['notions', 'basics', 'regular', 'confident'] as const;

const skills = defineCollection({
  loader: markdown('skills'),
  schema: z.object({
    name: z.string(),
    nameEn: z.string().optional(),
    family: z.enum(FAMILIES),
    icon: z.string(),
    order: z.number(),
    site: z.url(),
    /** A standard without a website of its own: the link leads to its documentation. */
    reference: z.boolean().default(false),
    level: z.enum(LEVELS).optional(),
    since: text.optional(),
    context: text.optional(),
    /** Icon shown while the family is folded. */
    preview: z.boolean().default(false),
  }),
});

const projects = defineCollection({
  loader: markdown('projects'),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    intro: z.string().optional(),
    sketch: z.enum(SKETCHES),
    skills: z.array(z.string()).min(1),
    setting,
    /** Left out when the project has no code. */
    access: z.enum(['public', 'private']).optional(),
    status: z.enum(['soon', 'progress', 'online']),
    year: z.number().optional(),
    site: z.url().optional(),
    repo: z.url().optional(),
    /** Some tools are left out for security reasons: the page of the project says so. */
    partial: z.boolean().default(false),
    /** Pinned at the top of the projects, with these few words on the label. */
    pinned: z.string().optional(),
    /** Real picture shown on the page of the project, a file of public/assets/pictures. */
    picture: z
      .object({ file: z.string(), alt: z.string(), width: z.number(), height: z.number() })
      .optional(),
    /** Shows the KitsunIT logo in place of the title. */
    logo: z.boolean().default(false),
    order: z.number().default(100),
    draft: z.boolean().default(false),
  }),
});

const articles = defineCollection({
  loader: markdown('articles'),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    setting: setting.optional(),
    sources: z.array(z.object({ label: z.string(), url: z.url() })).default([]),
    draft: z.boolean().default(false),
  }),
});

const career = defineCollection({
  loader: file('src/content/career.yaml'),
  schema: z.object({
    order: z.number(),
    period: text,
    title: text,
    text,
    link: text.extend({ url: z.url() }),
    diploma: z.boolean().default(false),
    current: z.boolean().default(false),
  }),
});

const legal = defineCollection({
  loader: markdown('legal'),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    updated: z.coerce.date(),
    page: z.enum(['notice', 'privacy', 'cookies']),
  }),
});

export const collections = { skills, projects, articles, career, legal };
