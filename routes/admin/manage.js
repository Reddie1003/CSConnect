const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../../db");
const config = require("../../config");

const router = express.Router();

function requireMainAdmin(req, res, next) {
  if (req.session.adminIsMain) return next();
  return res.status(403).render("403", { title: "Access Restricted" });
}

router.use(requireMainAdmin);

router.get("/", (req, res) => {
  const admins = db.prepare("SELECT * FROM admins ORDER BY is_main DESC, created_at ASC").all();
  res.render("admin/manage/index", { title: "Manage Administrator", admins, sections: db.ALL_SECTIONS });
});

router.get("/new", (req, res) => {
  res.render("admin/manage/form", { title: "Add Admin", admin: {}, sections: db.ALL_SECTIONS, ranks: config.ADMIN_RANKS });
});

router.post("/new", (req, res) => {
  const { name, email, password, rank_title } = req.body;
  const permissions = [].concat(req.body.permissions || []);

  if (!name || !email || !password) return res.redirect("/admin/manage");

  const cleanEmail = email.trim().toLowerCase();
  const existing = db.prepare("SELECT id FROM admins WHERE email = ?").get(cleanEmail);
  if (existing) {
    return res.status(400).render("admin/manage/form", {
      title: "Add Admin",
      admin: req.body,
      sections: db.ALL_SECTIONS,
      ranks: config.ADMIN_RANKS,
      error: "An admin with that email already exists.",
    });
  }

  const hash = bcrypt.hashSync(password, 10);
  db.prepare(
    `INSERT INTO admins (name, email, password_hash, is_main, rank_title, permissions)
     VALUES (?, ?, ?, 0, ?, ?)`
  ).run(name.trim(), cleanEmail, hash, rank_title || null, permissions.join(","));

  res.redirect("/admin/manage");
});

router.get("/:id/edit", (req, res) => {
  const admin = db.prepare("SELECT * FROM admins WHERE id = ?").get(req.params.id);
  if (!admin) return res.redirect("/admin/manage");
  res.render("admin/manage/form", { title: "Edit Admin", admin, sections: db.ALL_SECTIONS, ranks: config.ADMIN_RANKS });
});

router.post("/:id/edit", (req, res) => {
  const admin = db.prepare("SELECT * FROM admins WHERE id = ?").get(req.params.id);
  if (!admin) return res.redirect("/admin/manage");

  const { name, rank_title } = req.body;
  const permissions = admin.is_main ? db.ALL_SECTIONS : [].concat(req.body.permissions || []);

  db.prepare(
    "UPDATE admins SET name = ?, rank_title = ?, permissions = ? WHERE id = ?"
  ).run(name.trim(), rank_title || null, permissions.join(","), admin.id);

  res.redirect("/admin/manage");
});

router.post("/:id/remove", (req, res) => {
  const admin = db.prepare("SELECT * FROM admins WHERE id = ?").get(req.params.id);
  if (admin && !admin.is_main && admin.id !== req.session.adminId) {
    db.prepare("DELETE FROM admins WHERE id = ?").run(req.params.id);
  }
  res.redirect("/admin/manage");
});

router.post("/:id/make-main", (req, res) => {
  const admin = db.prepare("SELECT * FROM admins WHERE id = ?").get(req.params.id);
  if (admin && !admin.is_main) {
    db.prepare(
      "UPDATE admins SET is_main = 1, permissions = ? WHERE id = ?"
    ).run(db.ALL_SECTIONS.join(","), admin.id);
  }
  res.redirect("/admin/manage");
});

module.exports = router;
