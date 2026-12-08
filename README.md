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
| `LMS_DEMO_PASSWORD` | Optional. Turns on the demo (below) and is the password of its people. Leave it unset in production. |
| `NEXT_PUBLIC_TIME_ZONE` | The zone dates are shown in. Defaults to `America/New_York`. Set at build time. |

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

Styling is stock shadcn on purpose. Screens use only theme tokens (`bg-muted`, `text-muted-foreground`, `bg-primary`, …) and the layout primitives in `src/components/shell/page.tsx`, so a new theme is a change to `globals.css` and a typeface change is `--font-heading`.

## Data

Courses live in Payload, in the collections under `src/collections/lms/`:

| Collection | Holds |
| --- | --- |
| `courses` | Title, summary, outcomes, and the outline: modules that list lessons, quizzes and assignments. |
| `lessons`, `quizzes`, `assignments` | The course items. An assignment carries its rubric. |
| `documents` | PDFs used in lessons, with a page count and a preview image. |
| `enrollments` | A learner (or an invited email) in a course, with progress: what they completed and where they stopped. |
| `course-team` | Who teaches a course, as instructor, editor or grader. |
| `submissions` | One per learner and assignment: the saved draft, every attempt with its review, and any extension. |
| `submission-files`, `quiz-attempts` | What learners hand in. |
| `announcements` | Messages to everyone enrolled in a course. |

Courses, lessons, quizzes, assignments and announcements have drafts. Saving keeps a draft and learners keep seeing the published version until someone publishes; each publish is a version in the item's history, and an assignment's rubric is versioned with it.

Two kinds of role apply. A person's role on their user (admin, instructor or learner) decides who can use the admin panel. Their place on a course team decides what they can do in that course in the app: editors can change content but not publish, graders review submissions.

How the app reads and changes data:

- `src/lms/queries.ts` is the only place screens read from. Reads come in two views: `authoring`, the latest saved version of everything, and `learning`, only what is published.
- `src/lms/viewer.ts` finds the signed-in person and their course roles. Pages and actions check access there, then read through `queries.ts` with Payload's access control bypassed.
- Changes go through the commands in `src/lms/commands/`, called from server actions next to the pages that use them.

## Demo

With `LMS_DEMO_PASSWORD` set, `pnpm seed` loads a demo: the *Photographic Eye* course with its team (Nora teaches, Jules edits, Theo grades) and learners Maya, Alex and Sam, and a second course still in draft. Their emails are `<first>.<last>@example.com`, all with that password. Running it again puts the demo back the way it started; nothing outside the demo courses and people is touched.

The demo follows Maya through the course, from her first lesson to a graded resubmission. `pnpm seed graded` (or any moment in `src/lms/demo/moments.ts`) starts it at a later point.

`/demo` moves the demo and signs you in as one of its people, so any screen can be opened in the state it shows:

```
/demo?moment=revision-requested&as=maya&to=/feedback
```

That is how the screen index links to each screen. The account menu also has "Demo: sign in as" to switch people on the page you are on. `src/lms/screens.ts` maps each atlas screen to its route, person and moment, and `tests/e2e/screens.e2e.spec.ts` opens every one.

## Deploying

lms-kit runs on AWS: ECS Fargate, Aurora PostgreSQL, S3, CloudFront, and MediaConvert for video, all defined with OpenTofu in [`infra/`](infra/README.md).

The same Docker image runs everywhere. Settings are read at runtime (`APP_URL`, not `NEXT_PUBLIC_*`), and `LMS_ROLE=worker` turns a container into the worker that applies migrations and runs jobs.

## Scripts

| Command | |
| --- | --- |
| `pnpm dev` | Start the app on port 3000 |
| `pnpm db:up` | Start Postgres in Docker |
| `pnpm seed [moment]` | Load the demo (needs `LMS_DEMO_PASSWORD`) |
| `pnpm generate:types` | Regenerate `src/payload-types.ts` |
| `pnpm test:int` | Integration tests (Vitest) |
| `pnpm test:e2e` | End-to-end tests (Playwright). Opens every screen through the demo, so run `pnpm seed` first. |
