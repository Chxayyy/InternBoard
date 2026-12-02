// Routes for job applications. Every route here is protected by requireAuth
// (see server.js), so req.session.userId always exists.
const express = require("express");
const crypto = require("crypto");
const { readJson, writeJson } = require("../utils/storage");
const { validateApplication } = require("../utils/validate");

const router = express.Router();
const APPS_FILE = "applications.json";

// POST /api/applications : create a new application for the logged-in user
// GET /api/applications  -> only the applications of the logged-in user
router.get("/", (req, res, next) => {
  try {
    const apps = readJson(APPS_FILE);
    const myApps = apps.filter((app) => app.userId === req.session.userId);
    res.json(myApps);
  } catch (err) {
    next(err);
  }
});
router.post("/", (req, res, next) => {
  try {
    const { errors, values } = validateApplication(req.body || {});
    if (errors.length > 0) {
      return res.status(400).json({ errors });
    }

    const now = new Date().toISOString();
    const newApp = {
      id: crypto.randomUUID(),
      userId: req.session.userId, // owner = the logged-in user, never taken from the form
      ...values,
      createdAt: now,
      updatedAt: now,
    };

    const apps = readJson(APPS_FILE);
    apps.push(newApp);
    writeJson(APPS_FILE, apps);

    res.status(201).json(newApp);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
// DELETE /api/applications/:id  -> delete one of MY applications
router.delete("/:id", (req, res, next) => {
  try {
    const apps = readJson(APPS_FILE);

    // Same ownership check as PUT: id AND userId must match
    const index = apps.findIndex(
      (app) => app.id === req.params.id && app.userId === req.session.userId
    );
    if (index === -1) {
      return res.status(404).json({ errors: ["Application not found."] });
    }

    apps.splice(index, 1); // remove 1 item at this position
    writeJson(APPS_FILE, apps);

    res.json({ message: "Application deleted." });
  } catch (err) {
    next(err);
  }
});
// PUT /api/applications/:id: update one of applications
router.put("/:id", (req, res, next) => {
  try {
    const apps = readJson(APPS_FILE);

    // Look for an application with this id AND owned by the logged-in user.
    // If it belongs to someone else, we answer 404 as if it did not exist.
    const index = apps.findIndex(
      (app) => app.id === req.params.id && app.userId === req.session.userId
    );
    if (index === -1) {
      return res.status(404).json({ errors: ["Application not found."] });
    }

    const { errors, values } = validateApplication(req.body || {});
    if (errors.length > 0) {
      return res.status(400).json({ errors });
    }

    // Keep id, userId and createdAt; replace the editable fields
    apps[index] = {
      ...apps[index],
      ...values,
      updatedAt: new Date().toISOString(),
    };
    writeJson(APPS_FILE, apps);

    res.json(apps[index]);
  } catch (err) {
    next(err);
  }
});