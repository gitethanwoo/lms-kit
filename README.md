# lms-kit

An open learning-management kit built on [Payload 4](https://payloadcms.com) and Next.js, with sign-in through [Better Auth](https://better-auth.com), running in the app against the same Postgres database. The learner and instructor app uses [shadcn/ui](https://ui.shadcn.com) on the `ui-sdk` base (`@ui-sdk/react`) with Tailwind CSS 4. Payload's own admin panel keeps its own styling.

> Payload 4 is in beta. Versions are pinned exactly; expect changes between beta releases.

## Requirements

- Node `^24.22.3 || >=26.13.1`
- pnpm 10 or newer
- Docker, for the local Postgres database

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
| `BETTER_AUTH_SECRET` | At least 32 characters: `openssl rand -base64 32` |
| `APP_URL` | `http://localhost:3000`. Read at runtime. |

Open `http://localhost:3000/sign-up` and create an account; the first one becomes the admin. Locally, verification and password-reset emails are printed to the dev server's output instead of being sent.

## How auth works

Payload's own email/password login is turned off. Better Auth owns identity (accounts, passwords, sessions); Payload's `users` collection owns everything the app knows about a person, starting with their role.

- Better Auth's tables live in their own Postgres schema, `auth`, out of reach of Payload's schema push and migrations. They are created or extended when the dev server starts and when the worker starts on AWS (`src/auth/migrate.ts`, from `src/instrumentation.ts`).
- Its endpoints are mounted at `/api/auth/*` (`src/app/api/auth/[...all]/route.ts`). The sign-in, sign-up and password-reset pages are in `src/app/(frontend)`, built with shadcn.
- `src/auth/strategy.ts` is a Payload auth strategy. It reads the Better Auth session and finds or creates the matching Payload user, so `payload.auth()`, access control and the admin panel all see the signed-in person.
- `src/proxy.ts` sends Payload's `/admin/login` and `/admin/logout` screens to `/sign-in` and `/sign-out`.
- The first person to sign in becomes an **admin**. Everyone after that starts as a **learner**. Admins can change roles in the admin panel, and can create a user ahead of time to give someone a role before they sign up; the account is linked by email.
- With `AUTH_REQUIRE_EMAIL_VERIFICATION=true` (the default on AWS once a domain is set), people confirm their email before they can sign in, and an account is only linked to an existing user by email after that confirmation. Emails go out through SES when `SES_FROM_ADDRESS` is set.

## UI

Add components with `npx shadcn@latest add <component>`. They land in `src/components/ui` and use the `ui-sdk` primitives configured in `components.json`. Tailwind is loaded only by the `(frontend)` layout, so it never reaches the Payload admin.

### Screens

Open [/screens](http://localhost:3000/screens) for every screen from the flow atlas, grouped by journey. The instructor workspace lives under `/teach`; the learner workspace is `/discover`, `/learning`, `/assignments` and `/feedback`.

The screens run on demo data for now:

- `src/lms/queries.ts` is the only thing screens read from. It returns the demo course from `src/lms/demo/`; it becomes Payload queries once the collections exist, without touching the screens.
- The demo follows Maya through the course. Screens that depend on where she is accept `?moment=` (for example `?moment=revision-requested`); the list of moments is in `src/lms/demo/moments.ts`.
- `src/lms/screens.ts` maps each atlas screen to its route, and `tests/e2e/screens.e2e.spec.ts` loads every one.

Styling is stock shadcn on purpose. Screens use only theme tokens (`bg-muted`, `text-muted-foreground`, `bg-primary`, …) and the layout primitives in `src/components/shell/page.tsx`, so a new theme is a change to `globals.css` and a typeface change is `--font-heading`.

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
