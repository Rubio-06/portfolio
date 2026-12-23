# Portfolio de Rubio Abela

Site personnel : https://www.rubio-abela.fr. Astro, TypeScript, GSAP, Resend. En français et en anglais (`/en`). Les pages sont statiques ; seul `src/pages/api/` tourne côté serveur (Node).

## Lancer

```bash
pnpm install
cp .env.example .env   # puis renseigner RESEND_API_KEY
pnpm dev               # http://localhost:4321
pnpm format && pnpm lint && pnpm check && pnpm build
```

## Modifier le contenu

| Contenu                                | Emplacement                                             |
| -------------------------------------- | ------------------------------------------------------- |
| Compétences (niveau, depuis, contexte) | `src/content/skills/*.md`                               |
| Parcours                               | `src/content/career.yaml`                               |
| Projets                                | `src/content/projects/fr/*.md` et `en/*.md`             |
| Articles                               | `src/content/articles/fr/*.md` et `en/*.md`             |
| Pages légales                          | `src/content/legal/fr/*.md` et `en/*.md`                |
| Tous les autres textes, FR et EN       | `src/lib/i18n.ts`                                       |
| E-mail, LinkedIn, GitHub, CV           | `src/lib/site.ts`, fichiers PDF dans `public/cv`        |
| Couleurs                               | `src/styles/tokens.css`                                 |
| Icônes                                 | `public/assets/icons/*.svg`                             |
| Paysage, croquis et contours           | `scripts/draw.mjs`, puis `pnpm draw` pour les régénérer |

Pour un projet, un article ou une compétence, copier `_modele.md` sous un autre nom : le nom du fichier devient l'adresse de la page. Les fichiers qui commencent par `_` et ceux marqués `draft: true` ne sont pas publiés. Le même nom de fichier dans `fr/` et `en/` relie les deux langues. La fiche d'une compétence liste toute seule les projets qui la citent dans `skills`. La page Veille est ignorée des moteurs de recherche jusqu'au premier article.

## Code

- `src/views/` : une page par fichier, commune aux deux langues. `src/pages/` ne contient que les adresses.
- `src/scripts/` : interactions et animations GSAP, lancées à chaque changement de page et annulées au départ. Elles respectent le réglage « réduire les animations ».
- `cdn/` : petit serveur de fichiers pour les icônes et les dessins.

## Branches

- `dev` : travail en cours.
- `main` : version en ligne. On y fusionne `dev` pour publier.

Le détail de l'hébergement n'est volontairement pas décrit dans ce dépôt public. La version affichée en bas du site est celle de `package.json`.

## Droits

© 2026 Rubio Abela. Tous droits réservés.

Le code est public pour être lu, pas pour être repris : aucune licence de réutilisation n'est accordée. Pour toute demande, écrire à contact@rubio-abela.fr.
