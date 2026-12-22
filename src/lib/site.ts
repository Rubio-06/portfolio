export const SITE = {
  name: 'Rubio Abela',
  role: 'Développeur web et applications',
  description:
    'Rubio Abela, développeur web et applications en France, fondateur de KitsunIT : compétences, projets et contact.',
  email: 'contact@rubio-abela.fr',
  /** Shown on the home page. Set to '' once a job is found. */
  openToWork:
    'Je cherche un poste de développeur web junior à Lyon ou Annecy, disponible immédiatement.',
  linkedin: 'https://www.linkedin.com/in/rubio-abela',
  github: 'https://github.com/Rubio-06',
} as const;

export const KITSUNIT = {
  name: 'KitsunIT',
  url: 'https://www.kitsunit.com',
} as const;

export const NAV = [
  { href: '/#competences', label: 'Compétences' },
  { href: '/#parcours', label: 'Parcours' },
  { href: '/projets', label: 'Projets' },
  { href: '/articles', label: 'Articles' },
  { href: '/contact', label: 'Contact' },
] as const;

export const formatDate = (date: Date): string =>
  new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'UTC' }).format(date);
