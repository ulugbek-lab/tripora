# Tripora — Backend

Tripora is a full-stack travel-oriented portfolio application with listing discovery, member accounts, community features and real-time messaging. This repository contains the NestJS backend.

[Frontend repository](https://github.com/ulugbek-lab/tripora-next) · [Developer portfolio](https://chris-portfolio-iota.vercel.app)

## Engineering overview

- GraphQL API using NestJS and Apollo, with DTO validation and centralized error formatting.
- MongoDB persistence through Mongoose.
- JWT authentication, bcrypt password hashing and role-based GraphQL guards.
- Listing queries, favorites, recently visited listings and agent/admin operations.
- Community modules for articles, comments, likes, views and follows.
- Native WebSocket gateway for live messages and connection updates.
- Separate API and batch application configuration in a NestJS monorepo.

## Stack

| Layer | Technology |
| --- | --- |
| API | NestJS 10, TypeScript, Apollo GraphQL |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcryptjs, NestJS guards |
| Real-time | NestJS WebSockets, ws |
| Testing tooling | Jest, Supertest |
| Client | Next.js, React, Apollo Client |

## Architecture

```mermaid
flowchart TD
    UI["Next.js frontend"] -->|GraphQL| API["NestJS API / Apollo"]
    UI <-->|WebSocket| WS["WebSocket gateway"]
    API --> G["Resolvers, guards and services"]
    G --> D["Eight domain modules"]
    D --> DB[("MongoDB / Mongoose")]
    WS --> A["JWT authentication service"]
```

## Domain modules

The [components module](apps/nestar-api/src/components/components.module.ts) imports eight modules:

| Module | Responsibility |
| --- | --- |
| Member | Member accounts |
| Auth | Token creation, verification and password hashing |
| Property | Listing discovery and management |
| BoardArticle | Community articles |
| Comment | Article and listing interaction |
| Like | Like interactions |
| View | View tracking |
| Follow | Member following |

See the [property resolver](apps/nestar-api/src/components/property/property.resolver.ts), [authentication service](apps/nestar-api/src/components/auth/auth.service.ts) and [WebSocket gateway](apps/nestar-api/src/socket/socket.gateway.ts) for implementation details.

## Getting started

Install a compatible Node.js environment and make a MongoDB instance available.

```bash
git clone https://github.com/ulugbek-lab/tripora.git
cd tripora
git checkout develop
npm install
```

Create a local `.env` file (never commit credentials):

```dotenv
PORT_API=3000
MONGO_DEV=mongodb://127.0.0.1:27017/tripora
MONGO_PROD=
SECRET_TOKEN=replace-with-a-unique-random-secret-of-at-least-32-characters
CORS_ORIGINS=http://localhost:3001,http://localhost:3000
```

`MONGO_DEV` is selected in development; production requires its own `MONGO_PROD` value. Copy `.env.example` to `.env` and replace the placeholder with a unique random secret of at least 32 characters. Set `CORS_ORIGINS` to the comma-separated exact frontend origins for your deployment. WebSocket chat now requires a valid JWT; anonymous chat is not supported. The existing frontend must be tested against this behavior.

```bash
npm run start:dev
```

The API defaults to port 3000. The GraphQL endpoint is `http://localhost:3000/graphql`. See the frontend repository for connecting the client.

## Build and verification

```bash
npm run build
npm test
npm run test:cov
npm run test:e2e
```

These are repository-defined commands, not a claim that the current checkout passes them. A fresh build and test run is required to establish results.

## Project scope and limitations

The current repository retains legacy Nestar internal names (including `apps/nestar-api` and `apps/nestar-batch`). They are documented here because changing them requires coordinated build and deployment updates. This project does not claim to include Redis or BullMQ.

The WebSocket gateway currently stores recent messages in process memory. Production deployment still requires reviewing token transport (the existing WebSocket protocol uses a query parameter), WebSocket origin restrictions, upload validation, GraphQL exposure, rate limits and operational configuration. GraphQL Playground is disabled in production. No production scale or performance benchmark is claimed here.
