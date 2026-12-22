# Déploiement

## 1. Resend

1. Ajouter le domaine `rubio-abela.fr` dans Resend et créer chez le registrar les enregistrements DNS affichés. Ne pas remplacer les enregistrements MX existants du domaine : ils servent à recevoir `contact@`.
2. Une fois le domaine vérifié, créer une clé API limitée à l'envoi.

`no-reply@rubio-abela.fr` n'a pas besoin d'être une vraie boîte pour envoyer.

## 2. DNS du site

| Type | Nom   | Valeur                        |
| ---- | ----- | ----------------------------- |
| A    | `@`   | adresse IP du serveur Coolify |
| A    | `www` | adresse IP du serveur Coolify |
| A    | `dev` | adresse IP du serveur Coolify |
| A    | `cdn` | adresse IP du serveur Coolify |

Supprimer un éventuel ancien enregistrement A, AAAA ou CNAME sur ces quatre noms.

## 3. Coolify

Créer deux applications à partir du même dépôt, plus le serveur de fichiers décrit plus bas :

| Réglage      | Production                                               | Dev                          |
| ------------ | -------------------------------------------------------- | ---------------------------- |
| Branche      | `main`                                                   | `dev`                        |
| Build pack   | Dockerfile                                               | Dockerfile                   |
| Port exposé  | `4321`                                                   | `4321`                       |
| Domaines     | `https://www.rubio-abela.fr` et `https://rubio-abela.fr` | `https://dev.rubio-abela.fr` |
| www redirect | Redirect to www                                          | No redirect                  |

Variables d'environnement :

| Variable            | Production                   | Dev                          | Portée            |
| ------------------- | ---------------------------- | ---------------------------- | ----------------- |
| `RESEND_API_KEY`    | clé Resend                   | clé Resend                   | Runtime seulement |
| `PUBLIC_NOINDEX`    | `false`                      | `true`                       | Build             |
| `PUBLIC_ASSETS_URL` | `https://cdn.rubio-abela.fr` | `https://cdn.rubio-abela.fr` | Build             |

`CONTACT_TO` et `CONTACT_FROM` ont déjà les bonnes valeurs par défaut. Activer le déploiement automatique sur les deux applications. Le contrôle de santé est défini dans le `Dockerfile` (`/api/health`).

### Serveur de fichiers

Une troisième application sert les icônes et les dessins : même dépôt, branche `main`, build pack Dockerfile, emplacement `/cdn/Dockerfile`, dossier de base `/`, port `8080`, domaine `https://cdn.rubio-abela.fr`. Sans `PUBLIC_ASSETS_URL`, le site sert lui-même ces fichiers : ne renseigner la variable qu'une fois le domaine `cdn` en place. Pour essayer sur `dev` une icône absente de `main`, laisser la variable vide sur l'application de dev.

## 4. Vérifier après la mise en ligne

- `https://rubio-abela.fr` redirige vers `https://www.rubio-abela.fr`.
- Un envoi depuis `/contact` arrive sur `contact@rubio-abela.fr`, et la confirmation arrive chez l'expéditeur.
- Déclarer `https://www.rubio-abela.fr/sitemap-index.xml` dans Google Search Console.

Si le formulaire répond « Cross-site POST form submissions are forbidden », le domaine utilisé manque dans `security.allowedDomains` (`astro.config.mjs`).
