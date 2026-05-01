# OUOU

> Réseau social/dating basé sur des questionnaires "ceci ou cela". Chaque utilisateur construit son profil numérique en répondant à des questions, puis un algorithme calcule un indice de compatibilité pour mettre les gens en contact.

## Stack & Architecture

```
┌─────────────────────┐         ┌─────────────────────┐
│  React Native App   │ ◄─────► │   Node.js Backend   │
│   (iOS + Android)   │  REST   │   Express + TS      │
│   Expo / Zustand    │  WS     │   Socket.io         │
└─────────────────────┘         └──────────┬──────────┘
                                           │
                            ┌──────────────┴──────────────┐
                            │                             │
                       ┌────▼─────┐                 ┌─────▼─────┐
                       │ Postgres │                 │   Redis   │
                       │ (Prisma) │                 │  (cache + │
                       │          │                 │  WS adapt)│
                       └──────────┘                 └───────────┘
```

- **Mobile**: React Native + Expo · iOS + Android · Zustand · Socket.io-client
- **Backend**: Node.js 20 + Express + TypeScript · Zod (validation) · Prisma ORM
- **DB**: PostgreSQL 16
- **Cache / sessions / WS adapter**: Redis 7
- **Real-time**: Socket.io (adapter Redis pour scaling multi-instance)
- **Auth**: JWT access (15 min) + refresh tokens (30 j, rotation à chaque refresh)
- **Sécurité**: bcrypt, helmet, CORS, rate-limit Redis, validation Zod
- **Deploy**: Docker / docker-compose

## Structure

```
OUOU/
├── backend/
│   ├── src/
│   │   ├── config/         (env, db, redis)
│   │   ├── controllers/    (auth, users, questionnaires, messages)
│   │   ├── services/       (logique métier + algo de compatibilité)
│   │   ├── routes/
│   │   ├── middleware/     (auth, rate-limit, error handler)
│   │   ├── sockets/        (Socket.io)
│   │   ├── utils/          (jwt, hash, errors)
│   │   ├── app.ts
│   │   └── server.ts
│   ├── prisma/
│   │   ├── schema.prisma   (10 modèles)
│   │   └── seed.ts         (10 questionnaires, ~65 questions)
│   ├── Dockerfile
│   ├── .env.example
│   └── package.json
├── mobile/
│   ├── src/
│   │   ├── api/            (client axios, types, endpoints)
│   │   ├── components/     (Button, Input, Avatar, ScreenContainer)
│   │   ├── screens/
│   │   │   ├── auth/       (Welcome, Login, Register)
│   │   │   └── main/       (Discover, Questionnaires, Questionnaire, Matches, Chat, Profile)
│   │   ├── navigation/     (Auth, App, Root)
│   │   ├── store/          (auth Zustand store)
│   │   ├── sockets/        (socket.io-client)
│   │   ├── storage/        (SecureStore wrapper)
│   │   ├── theme/          (colors, spacing, typography)
│   │   └── config/
│   ├── App.tsx
│   ├── app.json
│   └── package.json
├── docker-compose.yml      (postgres + redis + backend)
├── .gitignore
└── README.md
```

## Démarrage rapide

### 1. Backend en local (dev)

```bash
# Depuis la racine, lancer Postgres + Redis
docker compose up -d postgres redis

# Puis le backend
cd backend
cp .env.example .env       # adapte si besoin
npm install
npm run db:migrate         # crée le schéma
npm run db:seed            # insère les 10 questionnaires
npm run dev                # API sur http://localhost:4000
```

Test rapide : `curl http://localhost:4000/health` → `{"status":"ok",...}`

### 2. Mobile (Expo)

```bash
cd mobile
npm install
npm start
```

Puis dans le terminal Expo :
- `i` simulateur iOS (Mac requis)
- `a` émulateur Android
- ou scanne le QR code avec **Expo Go** sur ton téléphone

⚠️ **Important** : si tu lances l'app sur un vrai téléphone, l'URL `localhost` ne marche pas — l'app détecte automatiquement l'IP de ta machine via Expo. Sinon, modifie `mobile/app.json` → `extra.apiUrl`.

### 3. Tout lancer en Docker (proche de la prod)

```bash
docker compose --profile full up --build
```

Backend + Postgres + Redis se lancent ensemble. Lance ensuite le seed :
```bash
docker compose exec backend npx tsx prisma/seed.ts
```

## API endpoints

Toutes les routes (sauf `/auth/*`) attendent `Authorization: Bearer <accessToken>`.

### Auth — `/api/auth`

| Méthode | Route       | Body                                      |
|---------|-------------|-------------------------------------------|
| POST    | `/register` | `email, password, displayName, birthDate, gender, interestedIn?, city?` |
| POST    | `/login`    | `email, password`                         |
| POST    | `/refresh`  | `refreshToken`                            |
| POST    | `/logout`   | `refreshToken`                            |

### Users — `/api/users`

| Méthode | Route             | Description                            |
|---------|-------------------|----------------------------------------|
| GET     | `/me`             | Profil complet                         |
| PATCH   | `/me`             | Mise à jour bio/ville/préférences      |
| GET     | `/discover`       | Feed de découverte trié par compat     |
| GET     | `/matches`        | Tous les matches mutuels               |
| GET     | `/:id`            | Profil public + compat avec moi        |
| POST    | `/:id/interact`   | `{ type: 'LIKE' \| 'PASS' }`           |

### Questionnaires — `/api/questionnaires`

| Méthode | Route           | Description                            |
|---------|-----------------|----------------------------------------|
| GET     | `/`             | Liste avec ma progression              |
| GET     | `/:idOrSlug`    | Détail + mes réponses précédentes      |
| POST    | `/answers`      | `{ answers: [{questionId, choice}] }`  |

### Conversations — `/api/conversations`

| Méthode | Route                | Description                            |
|---------|----------------------|----------------------------------------|
| GET     | `/`                  | Liste des conversations                |
| GET     | `/:id/messages`      | Pagination via `?before=ISO&limit=50`  |
| POST    | `/:id/messages`      | Envoyer un message (REST fallback)     |
| POST    | `/:id/read`          | Marquer comme lu                       |

### WebSocket events (Socket.io)

Connect via `ws://host:4000` avec `auth: { token: <accessToken> }`.

**Client → Serveur** :
- `conversation:join(conversationId)` / `conversation:leave(...)`
- `message:send({ conversationId, content }, ack)` — l'ack contient `{ ok, messageId }`
- `message:read({ conversationId })`
- `typing({ conversationId, typing })`

**Serveur → Client** :
- `message:new({ conversationId, message })`
- `message:read({ conversationId, readerId })`
- `typing({ conversationId, userId, typing })`
- `presence({ userId, online })`

## Algorithme de compatibilité

Pour deux utilisateurs A et B :

1. On JOIN les `Answer` des deux utilisateurs sur `questionId`.
2. Pour chaque question commune, on additionne le `weight` (1.0 par défaut, paramétrable).
3. Si même choix → on l'ajoute au `matchingWeight`.
4. **Score = `matchingWeight / totalWeight × 100`**.
5. Le détail par catégorie est calculé en parallèle (Nourriture, Sport, etc.).
6. Pas de score si moins de **3 réponses communes** (évite les faux positifs).

**Cache** : le résultat est stocké en Redis 1h sous `compat:<userA>:<userB>` (clé triée pour symétrie). Invalidé dès qu'un user soumet/modifie une réponse via `invalidateCompatibilityCache(userId)` (scan + del).

À l'échelle de millions d'utilisateurs, ce calcul O(N) au moment du feed devra être :
- **Précalculé en batch** (job nocturne) sur les top N candidats par cohorte.
- **Indexé** via un vector store (pgvector, Qdrant) avec embedding du profil de réponses.
- Voir `backend/src/services/users.service.ts` pour le `discover()` actuel — fonctionne pour des dizaines de milliers d'users.

## Scalabilité & déploiement prod

L'architecture est conçue pour scaler horizontalement :

| Composant      | Stratégie de scale                                                    |
|----------------|-----------------------------------------------------------------------|
| **Backend**    | Stateless → autant d'instances que nécessaire derrière un load balancer (ALB, Nginx). |
| **Socket.io**  | Adapter Redis (`@socket.io/redis-adapter`) — les WS fonctionnent en multi-instance. |
| **Postgres**   | Réplicas en lecture pour le feed `discover` (le plus coûteux).        |
| **Redis**      | Cluster mode pour > 1 nœud, ou ElastiCache / Memorystore.             |
| **Avatars**    | À déplacer vers S3 + CloudFront (champ `avatarUrl` déjà prêt).        |
| **Compatib.**  | Précalcul en batch + vector DB pour > 100k users.                     |

### Options de déploiement

**Option 1 — VPS simple** (Hetzner, OVH, DO) :
```bash
# Sur le serveur, après git clone
docker compose --profile full up -d --build
```
Avec Nginx en reverse proxy + Let's Encrypt pour le HTTPS.

**Option 2 — AWS** (recommandé pour scale) :
- API : **ECS Fargate** ou **App Runner** (l'image Docker est prête).
- DB : **RDS Postgres** (Multi-AZ pour HA).
- Cache : **ElastiCache Redis**.
- LB : **ALB** avec sticky sessions activées pour Socket.io (ou directement WS via target group).
- Storage : **S3** + **CloudFront** pour les avatars.
- Secrets : **AWS Secrets Manager** pour les JWT secrets.

**Option 3 — GCP** :
- Cloud Run + Cloud SQL + Memorystore Redis.

### Variables d'env critiques en prod

```bash
NODE_ENV=production
DATABASE_URL=postgresql://...
REDIS_URL=redis://...
JWT_ACCESS_SECRET=$(openssl rand -base64 64)
JWT_REFRESH_SECRET=$(openssl rand -base64 64)
CORS_ORIGIN=https://app.ouou.com   # restreindre en prod !
```

### Mobile — distribution

```bash
cd mobile
npm install -g eas-cli
eas login
eas build:configure
eas build --platform ios       # → TestFlight / App Store
eas build --platform android   # → Play Store
```

Documentation : https://docs.expo.dev/build/introduction/

## Modèle de données (Prisma)

10 tables principales :
- `User` — comptes (email, password hash, profil, géoloc, préférences)
- `RefreshToken` — tokens persistés pour révocation
- `Questionnaire` — méta (slug, catégorie, ordre, emoji)
- `Question` — prompt + 2 options (texte, emoji, image, weight)
- `Answer` — réponse user à une question (unique par couple user+question)
- `Interaction` — like/pass émis (unique par couple from+to)
- `Match` — match mutuel (compat figée au moment du match)
- `Conversation` — 1-1 lié à un Match
- `Message` — messages texte (read receipts)

Voir `backend/prisma/schema.prisma` pour les index et contraintes.

## Sécurité — checklist v1

- [x] Mots de passe hashés bcrypt (12 rounds)
- [x] Refresh tokens stockés avec rotation + révocation
- [x] Helmet + CORS configurable
- [x] Rate-limit auth strict (20 req / 15 min) + général (300 req / 15 min)
- [x] Validation stricte Zod en entrée
- [x] Vérification d'âge ≥ 18 ans
- [x] Vérification membership conversation à chaque action
- [ ] **À faire en prod** : HTTPS only, secrets dans un vault, monitoring (Sentry), audit trail

## Roadmap suggérée

- v1.1 : signalement / blocage utilisateur, photos multiples
- v1.2 : notifications push (Expo notifications)
- v1.3 : géoloc + filtre par distance
- v1.4 : voix / images dans le chat
- v2 : précalcul du feed, vector embeddings, ML pour pondérer les questions selon les corrélations observées

## Licence

À définir par le porteur du projet.
