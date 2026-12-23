import { getCollection, type CollectionEntry } from 'astro:content';
import { FAMILIES } from '../content.config';
import { LANGS, t, type Lang } from './i18n';

/** Entries live in a folder per language: "fr/kitsunit" becomes the slug "kitsunit". */
export const slug = (entry: { id: string }): string => entry.id.replace(/^(fr|en)\//, '');
const inLang = (lang: Lang) => (entry: { id: string }) => entry.id.startsWith(`${lang}/`);

export type Skill = CollectionEntry<'skills'>;
export type Project = CollectionEntry<'projects'>;
export type Article = CollectionEntry<'articles'>;

export const getSkills = async (): Promise<Skill[]> =>
  (await getCollection('skills')).sort(
    (a, b) =>
      FAMILIES.indexOf(a.data.family) - FAMILIES.indexOf(b.data.family) ||
      a.data.order - b.data.order,
  );

export const getProjects = async (lang: Lang): Promise<Project[]> => {
  const known = new Set((await getCollection('skills')).map(({ id }) => id));
  const projects = (await getCollection('projects', ({ data }) => !data.draft)).filter(
    inLang(lang),
  );
  for (const { id, data } of projects) {
    const unknown = data.skills.filter((skill) => !known.has(skill));
    if (unknown.length > 0) throw new Error(`${id}: unknown skills ${unknown.join(', ')}`);
  }
  return projects.sort((a, b) => a.data.order - b.data.order);
};

/** "Personnel, code public, 2026", with what is known of the project. */
export const projectFacts = ({ data }: Project, lang: Lang): string => {
  const ui = t(lang);
  return [ui.settings[data.setting], data.access && ui.access[data.access], data.year]
    .filter(Boolean)
    .join(', ');
};

/** A project without text has no page of its own. */
export const hasPage = (project: Project): boolean => Boolean(project.body?.trim());

export const getArticles = async (lang: Lang): Promise<Article[]> =>
  (await getCollection('articles', ({ data }) => !data.draft))
    .filter(inLang(lang))
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime());

export const getCareer = async () =>
  (await getCollection('career')).sort((a, b) => a.data.order - b.data.order);

export const getLegalPages = async (lang: Lang) =>
  (await getCollection('legal')).filter(inLang(lang));

export const readingMinutes = (body = ''): number =>
  Math.max(1, Math.round(body.split(/\s+/).length / 200));

export const skillName = ({ data }: Skill, lang: Lang): string =>
  lang === 'en' ? (data.nameEn ?? data.name) : data.name;

/** Shorter names used in the sentences. */
const SHORT_NAMES: Record<string, string> = { mcp: 'MCP' };
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Cuts a sentence around the names of other skills, so that each name can open its sheet. */
export const linkSkills = (
  text: string,
  skills: Skill[],
  lang: Lang,
): { text: string; skill?: string | undefined }[] => {
  const ids = new Map(
    skills.map((skill) => [SHORT_NAMES[skill.id] ?? skillName(skill, lang), skill.id]),
  );
  if (ids.size === 0) return [{ text }];
  // The longest names first: "Claude Code" before "Claude". Never inside a word: "Java" in "JavaScript".
  const names = [...ids.keys()].sort((a, b) => b.length - a.length).map(escape);
  const pattern = new RegExp(`(?<![\\p{L}\\d])(${names.join('|')})(?![\\p{L}\\d])`, 'u');
  return text
    .split(pattern)
    .filter(Boolean)
    .map((part) => ({ text: part, skill: ids.get(part) }));
};

/** Languages an entry exists in: the same file name in both folders. */
const langsOf = async <T extends { id: string }>(
  entry: T,
  load: (lang: Lang) => Promise<T[]>,
): Promise<Lang[]> => {
  const found: Lang[] = [];
  for (const lang of LANGS) {
    if ((await load(lang)).some((other) => slug(other) === slug(entry))) found.push(lang);
  }
  return found;
};

const getProjectPages = async (lang: Lang) => (await getProjects(lang)).filter(hasPage);

export const projectPaths = async (lang: Lang) =>
  Promise.all(
    (await getProjectPages(lang)).map(async (project) => ({
      params: { slug: slug(project) },
      props: { project, langs: await langsOf(project, getProjectPages) },
    })),
  );

export const articlePaths = async (lang: Lang) =>
  Promise.all(
    (await getArticles(lang)).map(async (article) => ({
      params: { slug: slug(article) },
      props: { article, langs: await langsOf(article, getArticles) },
    })),
  );
