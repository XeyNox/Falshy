# Falshy — Portfolio

Site portfolio d'illustration en style planche de manga, construit avec **Next.js (App Router, TypeScript)**, **Tailwind CSS v4**, **Supabase (Postgres + Auth + Storage)**, déployé sur **Vercel**.

## Prérequis

- **Node.js** (version récente) et **npm**
- Un compte [Supabase](https://supabase.com)
- Un compte [Vercel](https://vercel.com)

## Installation

```bash
npm install
```

## Configuration

1. **Copier `.env.example` vers `.env.local`** et remplir les valeurs :
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`

2. **Créer et configurer votre projet Supabase** en suivant les étapes dans [`docs/supabase-setup.md`](./docs/supabase-setup.md) :
   - Créer un projet Supabase
   - Copier les clés API
   - Appliquer la migration `supabase/migrations/0001_init.sql`
   - Créer le compte admin

## Développement

```bash
npm run dev
```

Le serveur démarre sur `http://localhost:3000`.

**Routes principales :**
- `/` — Accueil
- `/work` — Galerie (liste des œuvres publiées)
- `/work/<slug>` — Détail d'une œuvre
- `/admin` — Back-office protégé (redirige vers `/admin/login` si non connecté)
- `/admin/login` — Connexion admin

## Tests

```bash
npm test
```

## Build

```bash
npm run build
```

Production : `npm start`

## Déploiement (Vercel)

1. Importer le dépôt GitHub dans [Vercel](https://vercel.com)
2. Dans **Project Settings → Environment Variables**, ajouter les trois variables :
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
3. Déployer

## Roadmap

**Phase 1 (actuellement)** : Fondation + portfolio public
- Galerie d'œuvres publiées/brouillons
- Admin CRUD avec upload d'images

**Phases suivantes prévues** :
- Commandes et contact client
- Blog communautaire
- Page serveur Minecraft

Voir `docs/superpowers/specs/` pour les détails des futures phases.
