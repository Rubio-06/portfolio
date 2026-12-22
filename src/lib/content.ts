import { getCollection } from 'astro:content';

export const getProjects = async () =>
  (await getCollection('projects', ({ data }) => !data.draft)).sort(
    (a, b) => a.data.order - b.data.order,
  );

export const getArticles = async () =>
  (await getCollection('articles', ({ data }) => !data.draft)).sort(
    (a, b) => b.data.date.getTime() - a.data.date.getTime(),
  );

export const getSkills = async () =>
  (await getCollection('skills')).sort((a, b) => a.data.order - b.data.order);

export const getCareer = async () =>
  (await getCollection('career')).sort((a, b) => a.data.order - b.data.order);
