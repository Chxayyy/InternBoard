// Routes for job applications. Every route here is protected by requireAuth
// (see server.js), so req.session.userId always exists.
const express = require("express");
const crypto = require("crypto");
const { readJson, writeJson } = require("../utils/storage");
const { validateApplication, STAGES } = require("../utils/validate");

const router = express.Router();
const APPS_FILE = "applications.json";

// Adds one entry to an application's stage history (old records may not have one yet)
function addHistory(app, stage) {
  if (!Array.isArray(app.history)) {
    app.history = [];
  }
  app.history.push({ stage: stage, date: new Date().toISOString() });
}

// GET /api/applications: only the applications of the logged-in user
router.get("/", (req, res, next) => {
  try {
    const apps = readJson(APPS_FILE);
    const myApps = apps.filter((app) => app.userId === req.session.userId);
    res.json(myApps);
  } catch (err) {
    next(err);
  }
});

// POST /api/applications: create a new application for the logged-in user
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
      history: [{ stage: values.stage, date: now }], // first entry = starting stage
    };

    const apps = readJson(APPS_FILE);
    apps.push(newApp);
    writeJson(APPS_FILE, apps);

    res.status(201).json(newApp);
  } catch (err) {
    next(err);
  }
});

// PUT /api/applications/:id: update one of MY applications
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

    // If the stage changed in the form, remember it in the history
    if (values.stage !== apps[index].stage) {
      addHistory(apps[index], values.stage);
    }

    // Keep id, userId, createdAt and history; replace the editable fields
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

// PATCH /api/applications/:id/stage: only change the stage (used by drag and drop)
router.patch("/:id/stage", (req, res, next) => {
  try {
    const body = req.body || {};
    const stage = typeof body.stage === "string" ? body.stage : "";
    if (!STAGES.includes(stage)) {
      return res.status(400).json({ errors: ["Stage must be one of: " + STAGES.join(", ") + "."] });
    }

    const apps = readJson(APPS_FILE);
    const index = apps.findIndex(
      (app) => app.id === req.params.id && app.userId === req.session.userId
    );
    if (index === -1) {
      return res.status(404).json({ errors: ["Application not found."] });
    }

    if (stage !== apps[index].stage) {
      addHistory(apps[index], stage);
    }
    apps[index].stage = stage;
    apps[index].updatedAt = new Date().toISOString();
    writeJson(APPS_FILE, apps);

    res.json(apps[index]);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/applications/:id: delete one of MY applications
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

module.exports = router;