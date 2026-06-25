# Falshy — Site portfolio manga · Spec Phase 1 : Fondation + Portfolio

- **Date :** 2026-06-25
- **Statut :** Approuvé (design) — en attente de relecture du spec
- **Périmètre :** Phase 1 uniquement (Fondation + Portfolio). Les phases 2–4 sont décrites en survol pour le contexte mais ne sont pas conçues ici.

## 1. Contexte et objectif

Falshy est illustrateur (portfolio existant : https://falshy.myportfolio.com/work). On construit un site web professionnel et auto-géré, au **style visuel « planche de manga »**, avec base de données, authentification et back-office.

Le site comportera à terme 4 modules. On les livre par phases indépendantes, chacune avec son propre spec, plan et implémentation :

| Phase | Module | Auth requise |
|-------|--------|--------------|
| **1 (ce spec)** | Fondation + design system manga + Portfolio (galerie publique + back-office admin) | Admin seul |
| 2 | Commandes / Contact (formulaire → BDD → boîte de réception admin) | Admin |
| 3 | Blog communautaire (articles + comptes visiteurs + commentaires/likes + modération) | Visiteurs + admin |
| 4 | Page serveur Minecraft (« en construction » → infos serveur) | — |

**Objectif de la Phase 1 :** un site déployé en ligne où le public consulte une galerie d'œuvres au style manga, et où Falshy (admin) se connecte à un back-office pour ajouter, modifier, réordonner et supprimer ses œuvres, avec upload d'images.

## 2. Stack technique

- **Framework :** Next.js (App Router) en TypeScript. Front et back (API/route handlers, Server Components) dans un seul projet.
- **Style :** Tailwind CSS (v4). Design system manga sous forme de composants React réutilisables.
- **Backend managé :** Supabase
  - **Postgres** : base de données.
  - **Auth** : authentification email + mot de passe (compte admin unique en Phase 1).
  - **Storage** : bucket pour les images d'œuvres.
- **Déploiement :** Vercel (intégration Git, déploiement sur `push`).
- **Tests :** Vitest + React Testing Library pour les composants et helpers ; un test d'intégration du flux admin → galerie.

**Justification :** profil propriétaire débutant/intermédiaire voulant un minimum de maintenance. Supabase fournit auth, BDD et stockage managés (tier gratuit suffisant au démarrage) ; Next.js/Vercel offrent le déploiement le plus simple et la meilleure documentation.

## 3. Architecture et structure du projet

```
app/
  layout.tsx                  → layout global (header + footer manga, polices, métadonnées)
  page.tsx                    → accueil (hero manga + aperçu des dernières œuvres)
  work/
    page.tsx                  → galerie portfolio publique (œuvres published=true)
    [slug]/page.tsx           → détail d'une œuvre
  admin/
    login/page.tsx            → connexion admin
    page.tsx                  → tableau de bord : liste des œuvres + actions
    works/
      new/page.tsx            → formulaire de création (upload image)
      [id]/page.tsx           → édition / suppression d'une œuvre
  api/ (ou Server Actions)    → mutations create/update/delete (réservées admin)
components/
  manga/                      → design system : Panel, SpeechBubble, MotionLines, Button, Heading…
  portfolio/                  → WorkCard, WorkGrid, WorkDetail
  admin/                      → WorkForm, ImageUploader, ConfirmDelete
lib/
  supabase/
    client.ts                 → client Supabase navigateur
    server.ts                 → client Supabase serveur (cookies/session)
  works.ts                    → fonctions d'accès données (list, getBySlug, create, update, delete)
  slug.ts                     → génération/validation de slug
middleware.ts                 → protection des routes /admin/*
docs/superpowers/specs/       → ce spec et les suivants
```

**Principe d'isolation :** chaque composant manga a une responsabilité unique, des props typées explicites, et est testable seul. Les accès données passent tous par `lib/works.ts` (jamais d'appel Supabase dispersé dans les pages), pour une frontière claire entre UI et données.

## 4. Modèle de données

Table **`works`** :

| Colonne | Type | Notes |
|---------|------|-------|
| `id` | uuid | clé primaire, défaut `gen_random_uuid()` |
| `slug` | text | unique, non nul — utilisé dans l'URL `/work/[slug]` |
| `title` | text | non nul |
| `description` | text | nullable |
| `category` | text | nullable (ex. « illustration », « character design ») |
| `image_path` | text | non nul — chemin de l'objet dans le bucket Storage `works` |
| `published` | boolean | non nul, défaut `false` (brouillon par défaut) |
| `sort_order` | integer | non nul, défaut `0` — ordre d'affichage croissant |
| `created_at` | timestamptz | non nul, défaut `now()` |

Index : unique sur `slug` ; index sur `(published, sort_order)` pour la galerie.

**Stockage images :** bucket Supabase Storage nommé `works`. À l'upload, l'objet est stocké sous un chemin du type `works/<uuid>.<ext>` et `image_path` enregistre ce chemin. L'affichage utilise l'URL publique du bucket (lecture publique) ou une URL signée.

## 5. Sécurité (RLS et auth)

- **Row Level Security activée** sur `works`.
  - **Lecture publique :** `SELECT` autorisé pour tous **uniquement** sur les lignes `published = true`.
  - **Écriture admin :** `INSERT` / `UPDATE` / `DELETE` autorisés uniquement pour l'utilisateur authentifié (compte admin). Les brouillons (`published = false`) ne sont visibles que via les requêtes authentifiées de l'admin.
- **Storage :** lecture publique du bucket `works` ; upload/suppression réservés à l'utilisateur authentifié.
- **Auth admin :** Supabase Auth (email + mot de passe). Le compte admin de Falshy est créé manuellement dans le tableau de bord Supabase (pas d'inscription publique en Phase 1).
- **Protection des routes :** `middleware.ts` vérifie la session sur `/admin/*`. Sans session valide → redirection vers `/admin/login`. Les mutations (Server Actions/route handlers) revérifient la session côté serveur (défense en profondeur, on ne se repose pas sur le seul middleware).
- **Variables d'environnement :** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (client) ; la clé service role n'est **pas** exposée au client. Fichier `.env.local` non commité ; `.env.example` documenté.

## 6. Flux principaux

**Visiteur — consulter la galerie**
1. `/work` (Server Component) appelle `lib/works.ts → listPublished()`.
2. Rendu d'une `WorkGrid` de `WorkCard` (cases manga), images servies depuis Storage avec dimensions fixes (évite le CLS).
3. Clic sur une œuvre → `/work/[slug]` rend `WorkDetail`.

**Admin — ajouter une œuvre**
1. Connexion sur `/admin/login`.
2. `/admin/works/new` : `WorkForm` (titre, description, catégorie, image, publié ?).
3. Soumission : upload de l'image dans Storage, génération du `slug` à partir du titre (unicité vérifiée), insertion en BDD via Server Action authentifiée.
4. Redirection vers `/admin` ; si `published = true`, l'œuvre apparaît sur `/work`.

**Admin — éditer / supprimer / réordonner**
- `/admin/works/[id]` : modification des champs, remplacement d'image optionnel, bascule `published`, changement de `sort_order`, suppression (avec confirmation + suppression de l'objet Storage associé).

## 7. Design system manga

Le design manga est **reconçu de zéro** au moment de l'implémentation (le prototype statique initial a été écarté car son rendu ne convenait pas). On garde la *direction* « planche de manga » mais l'exécution visuelle (palette, typographie, composition) fait l'objet d'une vraie passe de design dédiée, pas d'un portage.

- **Direction :** planche de bande dessinée — cases bordées, composition asymétrique, bulles de dialogue, sensation de mouvement. Le détail de la palette, des typographies et du « signature element » est défini lors d'une étape de design dédiée en début d'implémentation (exploration de plusieurs pistes avant de figer).
- **Composants de base :** `Panel` (case bordée), `SpeechBubble`, `MotionLines`, `Button`, `Heading` — réutilisables et testables seuls.
- **Accessibilité (plancher qualité) :** focus clavier visible, `prefers-reduced-motion` respecté pour toute animation, `alt` sur les images, contraste suffisant, responsive jusqu'au mobile (préfixes `sm: md: lg:`).

> Note : un prototype statique (`index.html` + `config.json`) avait été produit puis **supprimé** — son design n'a pas été retenu. Aucune partie n'est reprise ; le design manga repart d'une page blanche.

## 8. Stratégie de tests

- **Composants :** rendu et props des composants manga (`Panel`, `SpeechBubble`, `Button`) et portfolio (`WorkCard`, `WorkGrid`).
- **Helpers :** `slug.ts` (génération, normalisation, unicité), validation du formulaire d'upload (type/poids d'image).
- **Intégration :** flux « admin crée une œuvre publiée → elle apparaît dans la liste publique » (avec Supabase mocké ou instance de test).
- **Garde-fou auth :** une requête non authentifiée sur une mutation admin est refusée.

## 9. Hors périmètre (Phase 1)

- Comptes visiteurs, commentaires, likes (Phase 3).
- Formulaire de commande/contact et boîte de réception (Phase 2).
- Page serveur Minecraft (Phase 4).
- Multi-admin, rôles, récupération de mot de passe en self-service (compte admin géré manuellement pour l'instant).
- Internationalisation (le site est en français).

## 10. Critères de succès (Phase 1)

1. Le site est déployé et accessible publiquement sur Vercel.
2. La galerie `/work` affiche les œuvres publiées au style manga, responsive, sans décalage de mise en page (CLS) à l'affichage des images.
3. Falshy peut se connecter à `/admin`, créer une œuvre avec upload d'image, l'éditer, la réordonner et la supprimer.
4. Une œuvre passée en `published` apparaît sur `/work` ; un brouillon n'est pas visible publiquement.
5. Les routes `/admin/*` sont inaccessibles sans connexion.
6. Les tests décrits en section 8 passent.
