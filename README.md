# Tripora — Travel Platform Backend

Tripora is a travel-oriented full-stack portfolio project with travel-package discovery and management, community interactions, private messaging and AI-assisted itinerary generation.

[Frontend](https://github.com/ulugbek-lab/tripora-next/tree/modification) · [Portfolio](https://chris-portfolio-iota.vercel.app)

**Current implementation:** `modification`. The older `develop` branch retains the earlier Nestar-based foundation; use this branch for Tripora.

## Architecture

```mermaid
flowchart TD
  UI["Next.js client"] -->|GraphQL| API["NestJS / Apollo"]
  UI <-->|WebSocket| WS["Messaging gateway"]
  API --> D["Domain services and guards"]
  D --> DB[("MongoDB / Mongoose")]
  D --> AI["OpenAI itinerary generation"]
  D --> IMG["Cloudinary image uploads"]
  D --> WS
```

## Engineering features

- Ten component modules: Member, Auth, TravelPackage, BoardArticle, Comment, Like, View, Follow, Messaging and TravelAi.
- Travel package management with role-protected mutations and ownership checks for image updates.
- JWT access tokens, separate refresh-token secret, HTTP-only refresh cookie and active-member verification against MongoDB.
- Persisted conversation and message models, targeted WebSocket message and read events.
- AI itinerary generation with provider response validation and rate-limiting guards.
- Cloudinary package image uploads and server-side image validation.
- NestJS monorepo with API and batch applications.

## Source guide

| Component | Implementation |
| --- | --- |
| Module wiring | [Components](apps/tripora-api/src/components/components.module.ts) |
| Travel packages | [Resolver](apps/tripora-api/src/components/travel-package/travel-package.resolver.ts) |
| Authentication | [Auth service](apps/tripora-api/src/components/auth/auth.service.ts) |
| Messaging | [Module](apps/tripora-api/src/components/messaging/messaging.module.ts) |
| Live events | [WebSocket gateway](apps/tripora-api/src/socket/socket.gateway.ts) |
| AI itineraries | [Travel AI service](apps/tripora-api/src/components/travel-ai/travel-ai.service.ts) |

## Local development

```bash
git clone --branch modification https://github.com/ulugbek-lab/tripora.git
cd tripora
npm install
```

Configure a local `.env` (do not commit credentials):

```dotenv
PORT_API=3009
MONGO_DEV=mongodb://127.0.0.1:27017/tripora
MONGO_PROD=
SECRET_TOKEN=
JWT_REFRESH_SECRET=
OPENAI_API_KEY=
TRAVEL_AI_MODEL=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

Supply separate strong JWT secrets, a reachable MongoDB instance, and provider configuration for the AI and image-upload features. The production database is selected through `MONGO_PROD`.

```bash
npm run start:dev
```

The API defaults to port 3009; GraphQL is available at `/graphql`. Configure the frontend to use the matching API and WebSocket URLs.

## Build and tests

```bash
npm run build
npm test
npm run test:cov
npm run test:e2e
```

These commands are defined in the repository; this documentation update does not assert that they pass.

## Scope and limitations

Tripora evolved from the Nestar architecture into a travel-specific domain. Public chat retains recent messages in process memory, while private messaging has persisted models. WebSocket token transport, public chat privacy, CORS, production GraphQL settings and dependency security require further review. No Redis or BullMQ implementation or production performance benchmark is claimed.
