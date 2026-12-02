// Blocks anyone who is not logged in.
// - API requests get a 401 JSON error
// - Page requests are redirected to the login page
function requireAuth(req, res, next) {
  if (req.session && req.session.userId) {
    return next(); // logged in -> continue to the route
  }
  if (req.originalUrl.startsWith("/api/")) {
    return res.status(401).json({ errors: ["You must be logged in."] });
  }
  res.redirect("/login.html");
}

module.exports = requireAuth;