# Career Spark Connect

A full participant-management website for **Career Spark Connect**, a
career counseling initiative — built for a small team (you, your dad,
and any staff you add) to register students by invitation code, run
their counseling journey, message them, and track their progress —
without any of it being visible or reachable by students unless you
give them a code.

Students never download anything — they just visit your link and log
in through their browser. Admin is a real page on the same site, just
never linked anywhere a student would see it.

---

## 1. Install Node.js (one-time, skip if already done)

1. Go to https://nodejs.org and download the **LTS** version for Windows.
2. Run the installer, clicking "Next" through the defaults.
3. Check it worked in Command Prompt:
   ```
   node --version
   ```

## 2. Set up the project

1. **Close any Command Prompt window** already running a previous copy of
   this site.
2. Unzip this folder somewhere, e.g. `Documents\career-spark`.
3. Open Command Prompt:
   ```
   cd Documents\career-spark
   npm install
   copy .env.example .env
   ```
4. Open `.env` in Notepad and fill in:
   - `SESSION_SECRET` — any random string of letters/numbers.
   - `ADMIN_EMAIL` / `ADMIN_PASSWORD` — becomes the first (main) admin login.
   - If a value contains `#`, `"`, spaces, or other special characters,
     wrap it in quotes: `ADMIN_PASSWORD="my#password"`. A bare `#`
     starts a comment in `.env` files and everything after it gets cut off.

## 3. Run it

```
npm start
```

You'll see:
```
Career Spark Connect is running at http://localhost:3000
```

Open that link. The first time it runs, it also prints the admin login
it just created from your `.env` — that's what you use at `/admin/login`.

## 4. Put it online (free)

1. Create a free account at https://render.com and https://github.com.
2. Push this folder to a new GitHub repository (GitHub's "upload files"
   button works fine — no command-line git required). **Don't upload**
   `node_modules/`, `.env`, or the `data/` folder — `.gitignore`
   already excludes them.
3. In Render: **New > Web Service**, connect your GitHub repo.
   - Build command: `npm install`
   - Start command: `npm start`
4. Under **Environment**, add the same variables from your `.env`
   (`SESSION_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`).
5. Click **Create Web Service**. You'll get a live link like
   `https://career-spark-connect.onrender.com`.

That link is what you share with students. The admin panel lives at
`/admin/login` on that same link — bookmark it privately, don't share it.
Render's free tier sleeps after inactivity, so the first visit after a
quiet period takes ~30 seconds to wake up. That's normal.

---

## 5. What's inside — Admin side

Reachable only at `/admin/login`, never linked from the student site.

- **Dashboard** — stats plus quick-glance cards for logins, new
  registrations, upcoming sessions, seminars, and submissions. Briefly
  hover a card for a quick icon reaction; hold the hover to see a
  read-only preview; click to open the full page.
- **Recent Logins** / **Recent Registrations** — full history feeds,
  each their own page.
- **Students** — search, view a full profile, add progress notes,
  revoke/restore access, jump to their assessment summary or sessions.
- **Assessment Summaries** — a structured version of a real career
  report: click-to-select pills for Personality (4 trait pairs),
  Interest, Motivator, Learning Style, and all 20 Career Clusters, plus
  Skills & Abilities with a percentage slider per skill (and room to
  type in custom skills), and a free-text Favorite Career Path. An
  optional full PDF can be attached too.
- **Events** — two tabs: **Sessions** (one-on-one, tied to a specific
  student) and **Seminars** (group, open to everyone by default — you
  can remove individual students from one).
- **Resources** — upload files as plain **Resources** (view-only) or
  **Assignments** (students submit work back against them), with a
  proper drag-and-drop-style file picker.
- **Announcements** — post instantly, or set a future publish date/time
  to schedule one — it stays hidden from students until then.
- **Codes** — generated from the student's first name + school (e.g.
  `FIDEL-CHRISLAND-9A2F`), always one-time use.
- **Messages** — Discord-style, real-time (updates without refreshing).
  Group chats (one per program, one General, one Admin-only, plus any
  custom groups the main admin creates for students or admins) and
  direct messages with any student.
- **Submissions** — review every worksheet a student's turned in, view
  the file, leave written feedback.
- **Manage Administrator** *(main admins only)* — add other admins,
  give them a rank from a fixed list of counseling-clinic titles,
  choose exactly which sections they can access (or one-click "give
  full access"), and promote any admin to main admin.
- **Manage Account** *(all admins)* — change your own password, or
  delete your own account.

## 6. What's inside — Student side

- **Dashboard** — card-based, same style as admin: Resources &
  Assignments, My Assessment, Sessions & Seminars, My Submissions,
  Messages, and My Profile, each with a quick-glance hover preview.
  Also shows a visual **journey tracker** (Register → Assess → Coach →
  Grow) that lights up as real milestones are hit, announcements,
  upcoming sessions/seminars (with the option to opt out of a seminar),
  and progress notes from their counselor.
- **My Assessment** — read-only version of the same pill/skill-bar
  layout admin uses to build it.
- **Sessions & Seminars** — full upcoming *and* past history, not just
  what's on the dashboard.
- **Resources & Assignments** — download plain resources, and for
  assignments, upload a submission right there (or resubmit any time —
  resubmitting clears old feedback so it's clear it needs another look).
- **My Submissions** — every assignment they've turned in, status, and
  feedback, in one place.
- **Messages** — same Discord-style, real-time layout as admin: their
  program's group chat, General, any custom student groups, plus DMs
  with any counselor.
- **My Profile** — edit name/email/school/program, change password.

Notification badges (small red counts) show up next to Dashboard,
Resources, and Messages in the nav whenever there's something new since
their last visit.

---

## 7. How it works under the hood

- **One website, one database.** Admin and student pages are organized
  into separate folders (`routes/admin/`, `routes/student/`) for
  clarity, but it's all one running app sharing one SQLite database —
  nothing needs to sync.
- **Real-time messages** work by the page quietly checking for new
  messages every ~2.5 seconds and dropping them in — no page refresh
  needed. Sending a message also happens instantly in the background.
- **The database** is one file: `data/careerspark.db`. Back it up by
  copying that file (and the `uploads/` folder) somewhere safe now and
  then. It updates its own structure automatically if you pull a newer
  version of the code — no manual migration steps.

## 8. Customizing without touching code

Open **`config.js`** to edit, without needing to understand the rest of
the codebase:
- `SITE_NAME`, `ORG_NAME` — branding text.
- `SERVICES` — the list of counseling programs.
- `ADMIN_RANKS` — the dropdown list of admin titles.
- `ASSESSMENT` — the personality/interest/motivator/learning-style/
  cluster/skill option lists used in Assessment Summaries.

---

## 9. Full file manifest

Every file in the project and what it's responsible for.

### Root

| File | Purpose |
|---|---|
| `server.js` | Starts the Express app, wires up sessions, mounts every route group, exposes shared template variables (site name, login state, `formatEventTime`). |
| `db.js` | Creates the SQLite database and every table, runs safe migrations for anything added after the first release, and seeds the first (main) admin account from `.env`. |
| `config.js` | Everything editable without touching code: branding, the program list, admin rank options, and all Assessment Summary option lists. |
| `package.json` | Lists the project's dependencies (Express, EJS, better-sqlite3, bcryptjs, multer, express-session, dotenv) and the `npm start` command. |
| `.env.example` | Template for your local settings file — copy to `.env` and fill in. |
| `.gitignore` | Keeps `node_modules/`, `.env`, and the database out of GitHub. |
| `README.md` | This file. |

### `middleware/`

| File | Purpose |
|---|---|
| `auth.js` | Three guards: `requireAdmin` (must be logged in as any admin), `requireParticipant` (must be logged in as a student), `requireSection` (checks a regular admin's permission list before letting them into a given admin section). |

### `routes/` (top-level)

| File | Purpose |
|---|---|
| `auth.js` | Public routes: homepage, student registration (code entry), student login/logout, admin login/logout. Also logs every login into the `login_history` table. |

### `routes/admin/`

| File | Purpose |
|---|---|
| `index.js` | Mounts every admin sub-route behind `requireAdmin`, tags the current section (for sidebar highlighting), and applies `requireSection` permission checks per area. |
| `dashboard.js` | Builds the stats and the five preview-card datasets (logins, registrations, sessions, seminars, submissions). |
| `logins.js` | Full login history page. |
| `registrations.js` | Full chronological student sign-up feed. |
| `students.js` | Search/list students, student detail page (progress notes, revoke/restore, linked assessment & sessions), CSV export. |
| `assessments.js` | Add/edit/view a student's Assessment Summary — handles the pill selections and skill sliders, stores them, and serves the PDF upload. |
| `events.js` | Create/delete Sessions and Seminars, manage seminar attendee removal/restoration. |
| `resources.js` | Upload/delete Resources and Assignments. |
| `submissions.js` | Review submitted assignment files and save written feedback. |
| `announcements.js` | Post/delete announcements, including scheduled future publish dates. |
| `codes.js` | Generate one-time invitation codes from a student's first name + school, list/delete codes. |
| `messages.js` | The full Discord-style messaging backend for admin: group chat + DM pages, custom group creation (main admin only), and the real-time JSON polling/send API endpoints. |
| `manage.js` | Manage Administrator: list/add/edit/remove admins, set rank and permissions, promote an admin to main admin. Restricted to main admins only. |
| `account.js` | Manage Account: any admin's own password change / self-delete. |

### `routes/student/`

| File | Purpose |
|---|---|
| `index.js` | Mounts every student sub-route behind `requireParticipant`, and computes the notification-badge counts (unread messages, new resources, new announcements) available on every student page. |
| `dashboard.js` | Builds the dashboard: journey milestones, upcoming sessions/seminars (minus any opted-out), assessment preview, announcements, progress notes. |
| `profile.js` | View/edit own profile info, change password. |
| `materials.js` | Resources & Assignments list, plus the assignment-submission upload endpoint. |
| `assessment.js` | The student's own read-only Assessment Summary page. |
| `events.js` | Full sessions/seminars history (upcoming + past), and the seminar opt-out/opt-in endpoints. |
| `submissions.js` | The "My Submissions" history page. |
| `messages.js` | The full Discord-style messaging backend for students: group chat + DM pages and the real-time JSON polling/send API endpoints. |

### `views/` (root)

| File | Purpose |
|---|---|
| `home.ejs` | Public landing page. |
| `register.ejs` | Student sign-up form (code + details), with the Log In/Sign Up tab bar. |
| `participant_login.ejs` | Student login form, same tab bar. |
| `admin_login.ejs` | Admin landing/login page ("Manage your Career Spark Connect participants"). |
| `403.ejs` | Shown when a regular admin tries to open a section they don't have permission for. |
| `404.ejs` | Generic not-found page. |

### `views/partials/`

| File | Purpose |
|---|---|
| `header.ejs` / `footer.ejs` | Shared layout for every public + student page — includes the favicon links, logo, and the student nav (with notification badges). |
| `admin_header.ejs` / `admin_footer.ejs` | Shared layout for every admin page — top bar with logo + profile popup, and the permission-aware sidebar. |
| `admin_chat_sidebar.ejs` | The channel/DM list shown on every admin messaging page. |
| `student_chat_sidebar.ejs` | The channel/counselor list shown on every student messaging page. |

### `views/admin/`

| File | Purpose |
|---|---|
| `dashboard.ejs` | The card-grid dashboard with hover-preview behavior. |
| `logins.ejs` | Full login history table. |
| `registrations.ejs` | Full registration feed table. |
| `participants.ejs` | Students search/list page. |
| `participant_detail.ejs` | One student's full profile, progress notes, sessions, assessment link. |
| `codes.ejs` | Generate/list invitation codes. |
| `materials.ejs` | Upload/list Resources & Assignments. |
| `submissions.ejs` | Review submitted assignments and leave feedback. |
| `announcements.ejs` | Post/schedule/list announcements. |
| `assessments/index.ejs` | List of every student with an Assessment Summary. |
| `assessments/form.ejs` | The pill + skill-slider add/edit form. |
| `assessments/view.ejs` | Read-only pill/skill-bar display of one student's summary. |
| `events/index.ejs` | Sessions/Seminars tabs, create forms, and lists. |
| `events/attendees.ejs` | Per-seminar attendee list with remove/restore. |
| `messages/index.ejs` | Messaging landing page (empty state + sidebar). |
| `messages/new_group.ejs` | Create a custom group chat (main admin only). |
| `messages/group_thread.ejs` | One group chat's live conversation. |
| `messages/dm_thread.ejs` | One direct-message conversation with a student. |
| `manage/index.ejs` | List of all admins, with promote/edit/remove actions. |
| `manage/form.ejs` | Add/edit an admin: rank dropdown, one-click "full access", pill-style permission toggles. |
| `manage/account.ejs` | An admin's own account settings page. |

### `views/student/`

| File | Purpose |
|---|---|
| `dashboard.ejs` | Card-grid dashboard with the journey tracker, upcoming events, announcements, progress notes. |
| `profile.ejs` | Edit info / change password. |
| `materials.ejs` | Resources list + Assignments with inline submission upload. |
| `assessment.ejs` | Read-only pill/skill-bar Assessment Summary. |
| `events.ejs` | Full sessions/seminars history (upcoming + past). |
| `submissions.ejs` | Full submission history with feedback. |
| `messages/index.ejs` | Messaging landing page (empty state + sidebar). |
| `messages/group_thread.ejs` | One group chat's live conversation. |
| `messages/dm_thread.ejs` | One direct-message conversation with a counselor. |

### `public/`

| File | Purpose |
|---|---|
| `css/style.css` | The entire visual design: color palette (matching the logo), layout, cards, forms, pills, skill bars, chat shell, everything. |
| `js/app.js` | Small site-wide behaviors: the profile popup open/close, and the styled file-picker filename display. |
| `js/chat.js` | Powers every messaging page: polls for new messages every ~2.5s and sends messages via the background API instead of a full page reload. |
| `img/logo.png` | Full Career Spark Connect logo, used in the header. |
| `img/icon-mark.png` | Just the icon mark from the logo (no wordmark). |
| `favicon.ico`, `img/favicon-16.png`, `img/favicon-32.png`, `img/apple-touch-icon.png` | Browser tab icon, in every size browsers ask for. |

### `data/` and `uploads/`

Created automatically. `data/careerspark.db` is the entire database.
`uploads/` holds every file anyone's uploaded — resources, assignment
files, submissions, assessment PDFs, and profile-related uploads.
