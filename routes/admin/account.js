const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../../db");

const router = express.Router();

router.get("/", (req, res) => {
  const admin = db.prepare("SELECT * FROM admins WHERE id = ?").get(req.session.adminId);
  res.render("admin/manage/account", { title: "Manage Account", admin });
});

router.post("/password", (req, res) => {
  const { current_password, new_password, confirm_password } = req.body;
  const admin = db.prepare("SELECT * FROM admins WHERE id = ?").get(req.session.adminId);

  const fail = (msg) =>
    res.status(400).render("admin/manage/account", { title: "Manage Account", admin, error: msg });

  if (!bcrypt.compareSync(current_password || "", admin.password_hash)) {
    return fail("Your current password isn't right.");
  }
  if (!new_password || new_password.length < 6) {
    return fail("New password needs to be at least 6 characters.");
  }
  if (new_password !== confirm_password) {
    return fail("New passwords don't match.");
  }

  const hash = bcrypt.hashSync(new_password, 10);
  db.prepare("UPDATE admins SET password_hash = ? WHERE id = ?").run(hash, admin.id);

  res.render("admin/manage/account", { title: "Manage Account", admin, success: "Password updated." });
});

router.post("/delete", (req, res) => {
  const admin = db.prepare("SELECT * FROM admins WHERE id = ?").get(req.session.adminId);
  if (admin && !admin.is_main) {
    db.prepare("DELETE FROM admins WHERE id = ?").run(admin.id);
    return req.session.destroy(() => res.redirect("/admin/login"));
  }
  // The main admin account can't be self-deleted — it would lock everyone out.
  res.redirect("/admin/account");
});

module.exports = router;
