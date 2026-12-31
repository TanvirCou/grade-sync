<div align="center">

<img src="src/app/icon.svg" alt="" width="72" height="72">

# GradeSync

**School management for admins, teachers, students and parents.**<br>
Timetables, attendance, exams and results in one place.

[![CI/CD](https://github.com/TanvirCou/grade-sync/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/TanvirCou/grade-sync/actions/workflows/ci-cd.yml)
![Next.js 15](https://img.shields.io/badge/Next.js-15-14264A)
![TypeScript 5](https://img.shields.io/badge/TypeScript-5-1E3A6E)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Prisma-1E3A6E)

[Live site](https://grade-sync-school.vercel.app/) · [Features](#features) · [Getting started](#getting-started) · [How it works](#how-it-works)

</div>

![Admin dashboard with today's attendance, the week's register and students who need attention](docs/screenshots/admin.png)

**Try it:** open the [live site](https://grade-sync-school.vercel.app/), pick Admin, Teacher, Student or Parent on the sign-in page, and press **Sign in**. No account needed.

## Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [How it works](#how-it-works)
- [Security](#security)
- [Scripts and tests](#scripts-and-tests)
- [Deployment](#deployment)
- [Project structure](#project-structure)
- [Roadmap](#roadmap)

## Features

**School records.** Teachers, students, parents, classes, subjects, lessons, exams, assignments, results, attendance, events and announcements, with search, filters and forms that check for mistakes such as a full class or attendance taken twice.

**A dashboard for each role.** Teachers and students see the current day and week on a timetable. Parents switch between their children.

**Needs attention.** Fixed rules find students who missed school or whose marks fell. Staff mark an alert as seen or wrong, and it comes back if things get worse.

**Ask.** Questions about absences, marks and upcoming work, in English or Bangla. The answer is always limited to what the signed-in person may see.

**Report comments.** AI drafts a comment from marks and attendance. The family sees it only after a teacher shares it.

**Parent emails.** An email when a child is marked absent or gets a result, with a log and repeat attempts.

The last three use optional services. An admin adds the AI and email keys in the app under **Settings**. Without an AI key, the attention list, the ready-made questions in Ask and hand-written report comments still work.

### Who can do what

| | Admin | Teacher | Student | Parent |
|---|:---:|:---:|:---:|:---:|
| People, classes, subjects and lessons | Manage | View, except subjects | | |
| Exams, assignments, attendance and results | Manage | Manage for own lessons | View own | View own children |
| Events and announcements | Manage | View | View | View |
| Needs attention and report comments | Yes | Own students | | |
| Ask | Whole school | Own classes | Own records | Own children |
| Settings and email log | Yes | | | |

## Screenshots

All names and records shown are made up.

| Teacher | Student |
|---|---|
| ![Teacher dashboard with today's lessons and the week](docs/screenshots/teacher.png) | ![Student dashboard with attendance, upcoming work and results](docs/screenshots/student.png) |
| **Parent** | **Needs attention** |
| ![Parent dashboard with a switch between children](docs/screenshots/parent.png) | ![List of students to follow up, each with its reasons](docs/screenshots/needs-attention.png) |
| **Ask** | **Sign in** |
| ![A ready-made question answered with a table of absent students](docs/screenshots/ask.png) | ![Sign-in page in front of a school timetable](docs/screenshots/sign-in.png) |

On a phone, tables turn into cards and the timetable into a list.

<p align="center">
  <img src="docs/screenshots/mobile-admin.png" alt="Admin dashboard on a phone" width="30%">
  <img src="docs/screenshots/mobile-timetable.png" alt="Student's lessons for the day on a phone" width="30%">
  <img src="docs/screenshots/mobile-list.png" alt="Student list shown as cards on a phone" width="30%">
</p>

## Tech stack

| Area | Tools |
|---|---|
| App | Next.js 15 (App Router, Server Actions), React 19, TypeScript |
| Interface | Tailwind CSS, GSAP, Lucide icons |
| Data | PostgreSQL, Prisma |
| Sign-in and roles | Clerk |
| Forms | React Hook Form, Zod |
| Photos | Cloudinary |
| Optional | Gemini, OpenAI or Claude for AI, Resend for email, Sentry for error reports |
| Quality | Vitest, ESLint, Prettier, Husky, commitlint, GitHub Actions |

## Getting started

You need [Node.js](https://nodejs.org/) 22.12 or newer, a PostgreSQL database (for example from [Neon](https://neon.tech)), and free [Clerk](https://clerk.com/) and [Cloudinary](https://cloudinary.com/) accounts.

### 1. Install

```bash
git clone https://github.com/TanvirCou/grade-sync.git
cd grade-sync
npm install --legacy-peer-deps
```

### 2. Add environment variables

Create a file named `.env` in the project folder. Git ignores it, so keep real keys only there.

| Variable | Required | Use |
|---|:---:|---|
| `POSTGRES_PRISMA_URL` | Yes | Database address, with connection pooling |
| `POSTGRES_URL_NON_POOLING` | Yes | Direct database address, for migrations |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Yes | Clerk |
| `CLERK_SECRET_KEY` | Yes | Clerk |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | Yes | Set to `/sign-in` |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | Yes | Photo uploads |
| `SETTINGS_SECRET` | No | Encrypts the keys saved in Settings. `CLERK_SECRET_KEY` is used when empty |
| `CRON_SECRET` | No | Lets the daily job send waiting emails again |
| `SCHOOL_TIME_ZONE` | No | The school's time zone, `Asia/Dhaka` when empty |
| `NEXT_PUBLIC_SENTRY_DSN` | No | Turns on error reports |

If the secret that encrypts the Settings keys changes, enter those keys again.

### 3. Set up Clerk

1. Turn on sign-in with **username** and **password**.
2. Add this to the session token, so the app can read each person's role:

   ```json
   { "metadata": "{{user.public_metadata}}" }
   ```

3. Create the first user and set their public metadata to `{ "role": "admin" }`.

That admin creates everyone else in the app, and each person gets their Clerk login and role automatically.

### 4. Set up Cloudinary

Create an unsigned upload preset named `grade-sync`. Allow only images and set a size limit.

### 5. Create the tables and start

```bash
npx prisma migrate dev
npm run dev
```

Open <http://localhost:3000>. To fill an empty database with sample records, run `npx prisma db seed`. The sample people have no login.

## How it works

```mermaid
flowchart LR
  B[Browser] --> M[Middleware<br>sends each role to its pages]
  M --> P[Pages<br>check the role, read data]
  M --> A[Server actions<br>check role, input and ownership]
  P --> D[(PostgreSQL)]
  A --> D
  A --> C[Clerk<br>logins and roles]
  A -.optional.-> AI[AI service]
  A -.optional.-> E[Resend<br>parent emails]
  J[Daily job] --> E
```

### Ask

AI only picks one of a few fixed functions. It never writes SQL and never receives school records.

```mermaid
sequenceDiagram
  actor U as Person
  participant G as GradeSync
  participant AI as AI service
  participant D as Database
  U->>G: Who missed 3 days in class 5A?
  G->>AI: The question and the list of functions
  AI-->>G: list_absences, class 5A, 3 days
  G->>G: Check the choice
  G->>D: Read only what this person may see
  D-->>G: Records
  G-->>U: A table
```

### Main records

```mermaid
erDiagram
  "Parent" ||--o{ "Student" : has
  "Grade" ||--o{ "Class" : contains
  "Class" ||--o{ "Student" : contains
  "Class" ||--o{ "Lesson" : attends
  "Teacher" ||--o{ "Lesson" : gives
  "Subject" ||--o{ "Lesson" : "is taught in"
  "Lesson" ||--o{ "Exam" : has
  "Lesson" ||--o{ "Assignment" : has
  "Lesson" ||--o{ "Attendance" : records
  "Student" ||--o{ "Attendance" : has
  "Student" ||--o{ "Result" : gets
  "Exam" |o--o{ "Result" : gives
  "Assignment" |o--o{ "Result" : gives
```

The full schema is in [`prisma/schema.prisma`](prisma/schema.prisma).

## Security

- Pages and server actions check the role themselves and do not rely on the middleware.
- Teachers can change records only for their own lessons.
- AI and email keys are encrypted with AES-256-GCM and never shown again.
- Report comments and explanations are written without sending the student's name to the AI service.
- Security headers stop other sites from showing the app in a frame.

## Scripts and tests

| Command | What it does |
|---|---|
| `npm run dev` | Starts the app for development |
| `npm run build` | Builds the app for production |
| `npm test` | Runs the tests. No keys or database needed |
| `npm run lint` | Checks the code with ESLint |
| `npm run typecheck` | Checks the types |
| `npm run format` | Formats the code |
| `npm run eval` | Checks how often a real AI model picks the right function in Ask |

`npm run eval` sends 40 small paid requests. Set `EVAL_PROVIDER` (`GEMINI`, `OPENAI` or `CLAUDE`), `EVAL_MODEL` and `EVAL_KEY` first.

Commit messages start with a capital letter, have at least 20 characters and end with a period.

## Deployment

Every push runs the checks in GitHub Actions. A push to `master` that passes them goes live on Vercel.

Before deploying a version with new migrations, run this against the live database:

```bash
npx prisma migrate deploy
```

Set `CRON_SECRET` in Vercel for the daily email job, which is scheduled in [`vercel.json`](vercel.json).

## Project structure

```text
prisma/             Database schema, migrations and sample data
src/
  app/              Pages and API routes
  components/       Interface, grouped by area
  lib/
    actions/        Server actions for every change
    ai/             AI services, limits and usage log
    ask/            The fixed functions behind Ask
    notifications.ts  Parent emails
    page-access.ts  Role check for pages
    risk.ts         Rules for the attention list
    settings.ts     Which role may open which page
tests/              Automated tests
evals/              Questions for checking an AI model
docs/screenshots/   Images in this file
```

## Roadmap

- Live alerts inside the app
- Charts of each student's progress over time
- An interface in more languages
- A phone app for students and parents

## License

Made for education and as a portfolio project.
