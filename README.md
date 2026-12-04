# InternBoard

A private drag-and-drop job application tracker for students.

Students apply to dozens of internships through LinkedIn, Indeed, company portals and school job boards, and the status of each application ends up scattered across tabs, emails and spreadsheets. InternBoard puts every application on one board, sorted by stage, so you can see at a glance where you stand and what needs a follow-up.

Built for **SOEN 287 – Web Programming** (Fall 2026), Concordia University.

## Team

| Name | GitHub |
|------|--------|
| Chaymae Yartaoui | [@Chxayyy](https://github.com/Chxayyy) |

## Tech stack

| Layer | Technology |
|-------|------------|
| Front end | HTML5, CSS3 (responsive), vanilla JavaScript (DOM + HTML5 Drag and Drop API + Notification API) |
| Back end | Node.js, Express |
| Authentication | Session-based (`express-session`), passwords hashed with `bcryptjs` |
| Storage | JSON files (`data/users.json`, `data/applications.json`) |
| Config | Environment variables with `dotenv` |

## Features

- **Public landing page** that any visitor can see without logging in
- **Registration and login** with hashed passwords (never stored in plain text)
- **Protected dashboard**: only signed-in users can open it
- **Informations** on job applications (company, role, source, link, deadline, follow-up date, notes)
- **Drag-and-drop board** with five stages: Saved, Applied, Interview, Offer, Rejected (saved on the server, rolled back if the save fails)
- **Live search and filter** by company, role or source
- **Deadline badges**: Overdue, Due today, Due soon and Follow up
- **Stats panel**: total, applications sent, interviews, offers and interview rate
- **Deadline parser**: paste a job posting and the deadline is found and filled in for you to confirm
- **Reminders**: a banner when the board opens, plus optional browser notifications
- **Stage history**: each card shows when it moved from one stage to the next
- **Per-user data isolation**: every request checks that the logged-in user owns the record
- **Server-side validation** on every form, with clear error messages on the page

## Setup and run

**Requirements:** Node.js 18 or newer, and npm.

1. Clone the repository:
   ```bash
   git clone https://github.com/Chxayyy/InternBoard.git
   cd InternBoard
   ```
2. Install the dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file in the project root (you can copy `.env.example`):
   ```
   SESSION_SECRET=replace-with-a-long-random-string
   PORT=3000
   NODE_ENV=production
   ```
4. Start the server:
   ```bash
   npm start
   ```
5. Open http://localhost:3000 in your browser, create an account and log in.

The `data/` JSON files are created automatically on first use.

## Project structure

```
InternBoard/
├── server.js                # Express app: middleware, routes, error handler, startup
├── routes/
│   ├── auth.js              # register, login, logout, current user
│   └── applications.js      # CRUD, stage change and history (protected)
├── middleware/
│   └── requireAuth.js       # blocks requests from users who are not logged in
├── utils/
│   ├── storage.js           # read/write JSON files
│   └── validate.js          # server-side validation rules
├── views/
│   └── dashboard.html       # protected page, only served to logged-in users
├── public/                  # static files anyone can load
│   ├── index.html           # landing page
│   ├── login.html
│   ├── register.html
│   ├── css/style.css
│   └── js/
│       ├── auth.js              # login and register forms
│       ├── dashboard.js         # board, drag and drop, search, badges, stats, reminders, history
│       └── deadline-parser.js   # finds a deadline in a pasted job posting
├── data/                    # JSON storage (ignored by Git)
├── .env.example
└── .gitignore
```

## API

All `/api/applications` routes require a logged-in session.

| Method | Route | What it does |
|--------|-------|--------------|
| POST | `/api/register` | Create an account |
| POST | `/api/login` | Log in and start a session |
| POST | `/api/logout` | End the session |
| GET | `/api/me` | Current username |
| GET | `/api/applications` | List my applications |
| POST | `/api/applications` | Add an application |
| PUT | `/api/applications/:id` | Edit one of my applications |
| PATCH | `/api/applications/:id/stage` | Change the stage (drag and drop) |
| DELETE | `/api/applications/:id` | Delete one of my applications |

## Security measures

- Passwords are hashed with bcrypt before being saved.
- The session cookie is `httpOnly` and `sameSite`, and the session is regenerated on login.
- Every application route checks that the record belongs to the logged-in user (otherwise `404`).
- All input is validated on the server; invalid input returns `400` with a message and never crashes the app.
- User text is inserted into the page with `textContent`, never `innerHTML`, to prevent XSS. Links must start with `http://` or `https://`.
- Request bodies are limited to 20 kb, and the `X-Powered-By` header is turned off.
- Secrets come from environment variables, and `.env` is never committed.

## Limitations

- JSON files and in-memory sessions are fine for a class project but not for many users at once.
- Reminders only show while the site is open (no push notifications when it is closed).
- The deadline parser reads English dates only; the user always confirms the date before saving.
