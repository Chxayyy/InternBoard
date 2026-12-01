// Routes for accounts: register, login, logout, and "who am I".
const express = require("express");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const { readJson, writeJson } = require("../utils/storage");
const { validateRegistration } = require("../utils/validate");

const router = express.Router();
const USERS_FILE = "users.json";

// POST /api/register  -> create a new account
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

module.exports = router;