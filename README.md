# lms-kit

An open learning-management kit built on [Payload 4](https://payloadcms.com) and Next.js, with sign-in through [WorkOS AuthKit](https://workos.com/docs/authkit). The learner and instructor app uses [shadcn/ui](https://ui.shadcn.com) on the `ui-sdk` base (`@ui-sdk/react`) with Tailwind CSS 4. Payload's own admin panel keeps its own styling.

> Payload 4 is in beta. Versions are pinned exactly; expect changes between beta releases.

## Requirements

- Node `^24.22.3 || >=26.13.1`
- pnpm 10 or newer
- Docker, for the local Postgres database
- A WorkOS application

## Getting started

```bash
cp .env.example .env
pnpm install
pnpm db:up
pnpm dev
```

Fill in `.env`:

| Variable | Notes |
| --- | --- |
| `DATABASE_URL` | The default matches `docker-compose.yml` (Postgres on port 5433). |
| `PAYLOAD_SECRET` | `openssl rand -hex 32` |
| `WORKOS_CLIENT_ID`, `WORKOS_API_KEY` | From the WorkOS dashboard. |
| `WORKOS_COOKIE_PASSWORD` | At least 32 characters: `openssl rand -base64 32` |
| `APP_URL` | `http://localhost:3000`. Read at runtime; the WorkOS redirect URI is `APP_URL/auth/callback`. |

In the WorkOS dashboard, under **Redirects**, set:

- Redirect URI: `http://localhost:3000/auth/callback`
- Initiate login URI: `http://localhost:3000/sign-in`
- Sign-out redirect: `http://localhost:3000`

## How auth works

Payload's email/password login is turned off. WorkOS AuthKit owns sign-in, and Payload trusts its session:

- `src/proxy.ts` runs AuthKit on every request to keep the session fresh, and sends Payload's `/admin/login` and `/admin/logout` screens to `/sign-in` and `/sign-out`.
- `src/auth/strategy.ts` is a Payload auth strategy. It verifies the AuthKit session (`src/auth/session.ts`) and finds or creates the matching Payload user, so `payload.auth()`, access control and the admin panel all see the WorkOS user.
- The first person to sign in becomes an **admin**. Everyone after that starts as a **learner**. Admins can change roles in the admin panel. Admins and instructors can use the admin panel.

## UI

Add components with `npx shadcn@latest add <component>`. They land in `src/components/ui` and use the `ui-sdk` primitives configured in `components.json`. Tailwind is loaded only by the `(frontend)` layout, so it never reaches the Payload admin.

## Deploying

lms-kit runs on AWS: ECS Fargate, Aurora PostgreSQL, S3, CloudFront, and MediaConvert for video, all defined with OpenTofu in [`infra/`](infra/README.md).

The same Docker image runs everywhere. Settings are read at runtime (`APP_URL`, not `NEXT_PUBLIC_*`), and `LMS_ROLE=worker` turns a container into the worker that applies migrations and runs jobs.

## Scripts

| Command | |
| --- | --- |
| `pnpm dev` | Start the app on port 3000 |
| `pnpm db:up` | Start Postgres in Docker |
| `pnpm generate:types` | Regenerate `src/payload-types.ts` |
| `pnpm test:int` | Integration tests (Vitest) |
| `pnpm test:e2e` | End-to-end tests (Playwright) |
