function requireAdmin(req, res, next) {
  if (req.session && req.session.adminId) return next();
  return res.redirect("/admin/login");
}

function requireParticipant(req, res, next) {
  if (req.session && req.session.participantId) return next();
  return res.redirect("/login");
}

// Main admin always has access to everything. Regular admins are limited
// to whatever's in their `permissions` list (comma-separated section keys).
function requireSection(section) {
  return function (req, res, next) {
    if (req.session.adminIsMain) return next();
    const allowed = (req.session.adminPermissions || "").split(",");
    if (allowed.includes(section)) return next();
    return res.status(403).render("403", { title: "Access Restricted" });
  };
}

module.exports = { requireAdmin, requireParticipant, requireSection };
