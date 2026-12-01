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
| Front end | HTML5, CSS3 (responsive), vanilla JavaScript (DOM + HTML5 Drag and Drop API) |
| Back end | Node.js, Express |
| Authentication | Session-based (`express-session`), passwords hashed with `bcryptjs` |
| Storage | JSON files (`data/users.json`, `data/applications.json`) |
| Config | Environment variables with `dotenv` |

## Features

- **Public landing page** that any visitor can see without logging in
- **Registration and login** with hashed passwords (never stored in plain text)
- **Protected dashboard**: only signed-in users can open it
- **Full CRUD** on job applications (company, role, source, link, deadline, follow-up date, notes)
- **Drag-and-drop board** with five stages: Saved, Applied, Interview, Offer, Rejected
- **Search and filter** by company, role or source
- **Deadline and follow-up highlights** for anything due soon or overdue
- **Stats panel** showing the number of applications per stage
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
5. Open http://localhost:3000 in your browser.

The `data/` JSON files are created automatically on first run.

## Project structure

```
InternBoard/
├── server.js              # Express app: middleware, routes, startup
├── routes/
│   ├── auth.js            # register, login, logout, current user
│   └── applications.js    # CRUD for job applications (protected)
├── middleware/
│   └── requireAuth.js     # blocks requests from users who are not logged in
├── utils/
│   ├── storage.js         # read/write JSON files
│   └── validate.js        # server-side validation rules
├── views/
│   └── dashboard.html     # protected page, only served to logged-in users
├── public/                # static files anyone can load
│   ├── index.html         # landing page
│   ├── login.html
│   ├── register.html
│   ├── css/style.css
│   └── js/                # auth.js, dashboard.js
├── data/                  # JSON storage (ignored by Git)
├── .env.example
└── .gitignore
```

## Security measures

- Passwords are hashed with bcrypt before being saved.
- The session cookie is `httpOnly` and `sameSite`, and the session is regenerated on login.
- Every application route checks that the record belongs to the logged-in user (otherwise `404`).
- All input is validated on the server; invalid input returns `400` with a message and never crashes the app.
- User text is inserted into the page with `textContent`, never `innerHTML`, to prevent XSS.
- Secrets come from environment variables, and `.env` is never committed.
