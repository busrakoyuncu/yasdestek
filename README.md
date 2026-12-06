# Yasdestek

An online grief-support platform that digitalizes a thesis-validated grief intervention program. Bereaved users work through structured, narrative-based modules - writing, recording audio, and sharing media - in small groups guided by a psychologist, witnessing and supporting each other in module forums.

The intervention behind the platform was tested in a randomized controlled study and showed significant reductions in PTSD and depression symptoms and increased meaning reconstruction. Its core mechanism - **social witnessing** - shapes the product: forums and commenting are the heart of the platform, not extras.

![A participant signs in, finishes a letter, shares it with the group, comments on a group mate's letter and writes to the counselor](docs/media/demo.gif)

The people and texts in the demo and the screenshots are made up.

## How it works

- **Three roles, provisioned top-down:** admins create and activate psychologists; psychologists create and activate their users, organize them into small groups (~5-6), and guide them through modules. No self-registration, no emails stored.
- **Modules:** six base modules from the thesis ship seeded (loss narrative, ambivalent feelings, letter writing, coping, continuing bonds, future orientation). Admins can add global modules; psychologists can add modules for their own users. Every module has a title, description, rules, and guided questions.
- **Responses & forums:** each user writes one response per module (text, voice recording, images), published to their group's forum where group-mates comment. Psychologists moderate; deleted comments leave a visible placeholder.
- **Messaging:** users can privately message their psychologist ("danışman"), who replies from an inbox.
- **Languages:** Turkish, English, and German. Installable to the phone home screen.

## Screenshots

| Writing a response | The group forum |
|---|---|
| ![A module page with its rules, guided questions and a letter saved as a draft](docs/media/module.jpg) | ![A response in the module forum with comments from group mates and the counselor](docs/media/forum.jpg) |

| The counselor's participants | Analytics for the admin |
|---|---|
| ![Participants by group, each with their latest step](docs/media/participants.jpg) | ![One table per group showing where every participant is in each module](docs/media/analytics.jpg) |

| The counselor's inbox, light theme | On a phone |
|---|---|
| ![A message thread between a counselor and a participant](docs/media/messages-light.jpg) | ![The modules, a forum and the messages on a phone](docs/media/phone.jpg) |

## Stack

| Layer | Choices |
|---|---|
| Frontend | Vite · React · TypeScript · React Router · TanStack Query · Tailwind + shadcn/ui · react-hook-form + zod · react-i18next |
| Backend | NestJS · PostgreSQL · Prisma · cookie sessions · argon2 |
| Media | Garage (S3-compatible object storage), files served only through the permission-checked API |
| Infra | Monorepo (pnpm workspaces) · Docker Compose · Caddy (auto-HTTPS) · DigitalOcean droplet |

## Documentation

Every architectural decision is documented in a *what* file, with the reasoning and rejected alternatives in a companion *essentials* file:

| Area | What | Why |
|---|---|---|
| Product | [PRD.md](docs/PRD.md) | - |
| Frontend | [FRONTEND_ARCHITECTURE.md](docs/FRONTEND_ARCHITECTURE.md) | [essentials](docs/FRONTEND_ARCHITECTURE_ESSENTIALS.md) |
| Backend | [BACKEND_ARCHITECTURE.md](docs/BACKEND_ARCHITECTURE.md) | [essentials](docs/BACKEND_ARCHITECTURE_ESSENTIALS.md) |
| Design | [DESIGN_ARCHITECTURE.md](docs/DESIGN_ARCHITECTURE.md) | [essentials](docs/DESIGN_ARCHITECTURE_ESSENTIALS.md) |
| System | [SYSTEM_ARCHITECTURE.md](docs/SYSTEM_ARCHITECTURE.md) | [essentials](docs/SYSTEM_ARCHITECTURE_ESSENTIALS.md) |

## Development

Prerequisites: [Docker Desktop](https://www.docker.com/products/docker-desktop/), Node 22+, [pnpm](https://pnpm.io) (both pinned via Volta in `package.json`).

```sh
pnpm install          # install workspace dependencies
docker compose up -d  # start local infrastructure (Postgres + Garage)
docker compose ps     # check that both containers are up
docker compose down   # stop them (data survives in volumes)
```

Everyday commands, all from the repo root:

```sh
pnpm dev              # web on http://localhost:5173, api on :3000, shared package in watch mode
pnpm test             # api unit tests
pnpm test:e2e         # api end-to-end tests (needs the containers; uses a throwaway <db>_test database)
pnpm lint             # eslint
pnpm typecheck        # tsc for every package
pnpm build            # shared package, then api
```

Local services:

| Service | Address | Credentials (dev only) |
|---|---|---|
| PostgreSQL | `localhost:5432` | `yasdestek` / `yasdestek-dev`, db `yasdestek` |
| Garage S3 API | `localhost:3900` | key `yasdestek` / secret `yasdestek-dev-secret`, bucket `media` |
| Garage health | http://localhost:3903/health | - |

## Status

Backend complete: `apps/api` serves auth, users, groups, modules, pages, responses, files, forum, messaging, and analytics, with unit and e2e tests and CI. `packages/shared` holds the zod schemas. `apps/web` has the welcome, login, and password change pages, the signed-in shell for the three roles with theme and language, and the general rules page; the role screens are next.
