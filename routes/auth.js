// Routes for accounts: register, login, logout, and "who am I".
const express = require("express");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const { readJson, writeJson } = require("../utils/storage");
const { validateRegistration } = require("../utils/validate");

const router = express.Router();
const USERS_FILE = "users.json";

// POST /api/register: create a new account
router.post("/register", async (req, res, next) => {
  try {
    const { errors, username, password } = validateRegistration(req.body || {});
    if (errors.length > 0) {
      return res.status(400).json({ errors });
    }

    // Hash the password first (bcrypt adds a random salt, 10 = cost factor)
    const passwordHash = await bcrypt.hash(password, 10);

    const users = readJson(USERS_FILE);
    const taken = users.some((u) => u.username.toLowerCase() === username.toLowerCase());
    if (taken) {
      return res.status(409).json({ errors: ["This username is already taken."] });
    }

    users.push({
      id: crypto.randomUUID(),
      username: username,
      passwordHash: passwordHash,
      createdAt: new Date().toISOString(),
    });
    writeJson(USERS_FILE, users);

    res.status(201).json({ message: "Account created. You can now log in." });
  } catch (err) {
    next(err);
  }
});

// POST /api/login: check the password and start a session
router.post("/login", async (req, res, next) => {
  try {
    const body = req.body || {};
    const username = typeof body.username === "string" ? body.username.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!username || !password) {
      return res.status(400).json({ errors: ["Please enter your username and password."] });
    }

    const users = readJson(USERS_FILE);
    const user = users.find((u) => u.username.toLowerCase() === username.toLowerCase());

    // Compare with the hash. Same message for "no user" and "wrong password",
    // so an attacker cannot find out which usernames exist.
    const passwordOk = user ? await bcrypt.compare(password, user.passwordHash) : false;
    if (!passwordOk) {
      return res.status(401).json({ errors: ["Wrong username or password."] });
    }

    // New session id after login (protects against session fixation)
    req.session.regenerate((err) => {
      if (err) return next(err);
      req.session.userId = user.id;
      req.session.username = user.username;
      res.json({ message: "Logged in.", username: user.username });
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/logout: destroy the session
router.post("/logout", (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie("internboard.sid");
    res.json({ message: "Logged out." });
  });
});

// GET /api/me:  who is logged in?
router.get("/me", (req, res) => {
  if (!req.session.userId) {
    return res.status(401).json({ errors: ["You are not logged in."] });
  }
  res.json({ username: req.session.username });
});

module.exports = router;