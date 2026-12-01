// Server-side validation rules. The server never trusts what the browser sends.

// Turns any value into a trimmed string ("" if it is not a string).
function cleanString(value) {
  return typeof value === "string" ? value.trim() : "";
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

module.exports = { cleanString, validateRegistration };