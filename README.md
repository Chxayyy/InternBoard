#InternBoard

A private drag-and-drop job application tracker for students.

Students apply to dozens of internships through LinkedIn, Indeed, company portals and school job boards, and the status of each application ends up scattered across tabs, emails and spreadsheets. InternBoard puts every application on one board, sorted by stage, so you can see at a glance where you stand and what needs a follow-up.

Built for SOEN 287 – Web Programming (Fall 2026), Concordia University.

#Team
Name	GitHub
Chay	@your-github-username
#Tech stack
Layer	Technology
Front end	HTML5, CSS3 (responsive), vanilla JavaScript (DOM + HTML5 Drag and Drop API)
Back end	Node.js, Express
Authentication	Session-based (express-session), passwords hashed with bcryptjs
Storage	JSON files (data/users.json, data/applications.json)
Config	Environment variables with dotenv

#Features
Public landing page that any visitor can see without logging in
Registration and login with hashed passwords (never stored in plain text)
Protected dashboard: only signed-in users can open it
Full CRUD on job applications (company, role, source, link, deadline, follow-up date, notes)
Drag-and-drop board with five stages: Saved, Applied, Interview, Offer, Rejected
Search and filter by company, role or source
Deadline and follow-up highlights for anything due soon or overdue
Stats panel showing the number of applications per stage
Per-user data isolation: every request checks that the logged-in user owns the record
Server-side validation on every form, with clear error messages on the page
