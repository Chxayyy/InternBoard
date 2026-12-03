// Load variables from the .env file into process.env
require("dotenv").config({ quiet: true });

const express = require("express");
const session = require("express-session");
const path = require("path");
const authRoutes = require("./routes/auth");
const requireAuth = require("./middleware/requireAuth");
const applicationRoutes = require("./routes/applications");

// Stop right away if the secret is missing (never hard-code it)
if (!process.env.SESSION_SECRET) {
  console.error("Missing SESSION_SECRET. Create a .env file (see .env.example).");
  process.exit(1);
}

const app = express();
app.disable("x-powered-by"); // don't tell attackers which framework we use
const PORT = process.env.PORT || 3000;

// Read JSON bodies sent by fetch() (limit size so huge requests are refused)
app.use(express.json({ limit: "20kb" }));

// Sessions: the browser only gets a random session id in a cookie
app.use(
  session({
    name: "internboard.sid",
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true, // JavaScript in the page cannot read the cookie
      sameSite: "lax", // cookie is not sent with requests from other sites
      maxAge: 1000 * 60 * 60 * 2, // 2 hours
    },
  })
);

// Serve the public files (HTML, CSS, JS) to everyone
app.use(express.static(path.join(__dirname, "public")));

// Protected dashboard page (only for logged-in users)
app.get("/dashboard", requireAuth, (req, res) => {
  res.set("Cache-Control", "no-store"); // don't show it from cache after logout
  res.sendFile(path.join(__dirname, "views", "dashboard.html"));
});

// API routes
app.use("/api", authRoutes);
app.use("/api/applications", requireAuth, applicationRoutes);

// Unknown API route -> 404 in JSON
app.use("/api", (req, res) => {
  res.status(404).json({ errors: ["Not found."] });
});

// Error handler: the app answers with a clean message instead of crashing
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ errors: ["The request is not valid JSON."] });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ errors: ["The request is too large."] });
  }
  console.error(err);
  res.status(500).json({ errors: ["Something went wrong on the server. Please try again."] });
});

app.listen(PORT, () => {
  console.log(`InternBoard running on http://localhost:${PORT}`);
});