// Server-side validation rules. The server never trusts what the browser sends.

const STAGES = ["Saved", "Applied", "Interview", "Offer", "Rejected"];
const SOURCES = ["LinkedIn", "Indeed", "Company website", "School job board", "Referral", "Other"];

// Turns any value into a trimmed string ("" if it is not a string).
function cleanString(value) {
  return typeof value === "string" ? value.trim() : "";
}

// true if text is a real date in the format YYYY-MM-DD
function isValidDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(text + "T00:00:00Z");
  return !isNaN(date) && date.toISOString().slice(0, 10) === text;
}

// true only for http:// or https:// links (blocks "javascript:" links)
function isValidUrl(text) {
  try {
    const url = new URL(text);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch (e) {
    return false;
  }
}

function validateRegistration(body) {
  const errors = [];
  const username = cleanString(body.username);
  const password = typeof body.password === "string" ? body.password : "";
  const confirmPassword = typeof body.confirmPassword === "string" ? body.confirmPassword : "";

  if (!/^[A-Za-z0-9_]{3,30}$/.test(username)) {
    errors.push("Username must be 3 to 30 characters: letters, numbers or underscore.");
  }
  if (password.length < 8 || password.length > 72) {
    errors.push("Password must be between 8 and 72 characters.");
  }
  if (password !== confirmPassword) {
    errors.push("Passwords do not match.");
  }

  return { errors, username, password };
}

// Checks every field of a job application. Returns the errors and the clean values.
function validateApplication(body) {
  const errors = [];
  const values = {
    company: cleanString(body.company),
    role: cleanString(body.role),
    stage: cleanString(body.stage),
    source: cleanString(body.source),
    link: cleanString(body.link),
    deadline: cleanString(body.deadline),
    followUp: cleanString(body.followUp),
    notes: cleanString(body.notes),
  };

  if (values.company === "" || values.company.length > 100) {
    errors.push("Company is required (max 100 characters).");
  }
  if (values.role === "" || values.role.length > 100) {
    errors.push("Role is required (max 100 characters).");
  }
  if (!STAGES.includes(values.stage)) {
    errors.push("Stage must be one of: " + STAGES.join(", ") + ".");
  }
  if (values.source !== "" && !SOURCES.includes(values.source)) {
    errors.push("Source must be one of: " + SOURCES.join(", ") + ".");
  }
  if (values.link !== "" && (values.link.length > 500 || !isValidUrl(values.link))) {
    errors.push("Link must be a valid http:// or https:// address.");
  }
  if (values.deadline !== "" && !isValidDate(values.deadline)) {
    errors.push("Deadline must be a valid date.");
  }
  if (values.followUp !== "" && !isValidDate(values.followUp)) {
    errors.push("Follow-up date must be a valid date.");
  }
  if (values.notes.length > 1000) {
    errors.push("Notes must be 1000 characters or less.");
  }

  return { errors, values };
}

module.exports = { STAGES, SOURCES, cleanString, validateRegistration, validateApplication };