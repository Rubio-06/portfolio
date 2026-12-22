import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { defineCollection } from 'astro:content';

// Files starting with "_" are templates and are never published.
const markdown = (folder: string) =>
  glob({ pattern: '**/[^_]*.md', base: `./src/content/${folder}` });

const link = z.object({ label: z.string(), url: z.url() });

const projects = defineCollection({
  loader: markdown('projects'),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    status: z.enum(['En cours', 'En ligne', 'Terminé', 'En projet']),
    stack: z.array(z.string()).default([]),
    links: z.array(link).default([]),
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
    links: z.array(link).default([]),
    draft: z.boolean().default(false),
  }),
});

const skills = defineCollection({
  loader: markdown('skills'),
  schema: z.object({ title: z.string(), items: z.array(z.string()).min(1), order: z.number() }),
});

const career = defineCollection({
  loader: markdown('career'),
  schema: z.object({
    title: z.string(),
    place: z.string(),
    period: z.string(),
    order: z.number(),
  }),
});

export const collections = { projects, articles, skills, career };
