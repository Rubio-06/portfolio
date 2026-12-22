# Portfolio de Rubio Abela

Site personnel : https://www.rubio-abela.fr. Astro, TypeScript, Resend. Les pages sont statiques ; seul `src/pages/api/` tourne côté serveur (Node).

## Lancer

```bash
pnpm install
cp .env.example .env   # puis renseigner RESEND_API_KEY
pnpm dev               # http://localhost:4321
pnpm format && pnpm lint && pnpm check && pnpm build
```

## Modifier le contenu

| Contenu                                        | Emplacement                 |
| ---------------------------------------------- | --------------------------- |
| Compétences                                    | `src/content/skills/*.md`   |
| Parcours                                       | `src/content/career/*.md`   |
| Projets                                        | `src/content/projects/*.md` |
| Articles                                       | `src/content/articles/*.md` |
| Nom, métier, recherche de poste, lien KitsunIT | `src/lib/site.ts`           |
| Texte de présentation                          | `src/pages/index.astro`     |
| Couleurs et styles                             | `src/styles/global.css`     |

Pour un projet ou un article, copier `_modele.md` sous un autre nom : le nom du fichier devient l'adresse de la page. Les fichiers qui commencent par `_` et ceux marqués `draft: true` ne sont pas publiés. Le champ `links` accepte des liens externes. La page Articles entre dans le sitemap dès le premier article publié.

## Branches

- `dev` : travail en cours.
- `main` : version en ligne. On y fusionne `dev` pour publier.

Voir [docs/deploiement.md](docs/deploiement.md) pour Coolify, Resend et le DNS.

## Droits

© 2026 Rubio Abela. Tous droits réservés.

Le code est public pour être lu, pas pour être repris : aucune licence de réutilisation n'est accordée. Pour toute demande, écrire à contact@rubio-abela.fr.
