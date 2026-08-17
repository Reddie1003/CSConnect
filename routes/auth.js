const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../db");
const config = require("../config");

const router = express.Router();

function logLogin(userType, userId, userName) {
  db.prepare(
    "INSERT INTO login_history (user_type, user_id, user_name) VALUES (?, ?, ?)"
  ).run(userType, userId, userName);
}

router.get("/", (req, res) => {
  res.render("home", { title: "Welcome" });
});

// ---------- Participant registration ----------

router.get("/register", (req, res) => {
  res.render("register", {
    title: "Sign Up",
    services: config.SERVICES,
    values: {},
  });
});

router.post("/register", (req, res) => {
  const { code, name, email, school, service, password, confirm_password } = req.body;
  const values = { code, name, email, school, service };

  const fail = (msg) =>
    res.status(400).render("register", {
      title: "Sign Up",
      services: config.SERVICES,
      error: msg,
      values,
    });

  if (!code || !name || !email || !school || !service || !password) {
    return fail("Please fill in every field.");
  }
  if (password.length < 6) {
    return fail("Your password needs to be at least 6 characters.");
  }
  if (password !== confirm_password) {
    return fail("Passwords don't match.");
  }

  const cleanEmail = email.trim().toLowerCase();
  const cleanCode = code.trim();

  const codeRow = db.prepare("SELECT * FROM codes WHERE code = ?").get(cleanCode);
  if (!codeRow) {
    return fail("That code isn't recognized. Double-check it and try again.");
  }
  if (codeRow.used) {
    return fail("That code has already been used. Contact us for a new one.");
  }

  const existing = db.prepare("SELECT id FROM participants WHERE email = ?").get(cleanEmail);
  if (existing) {
    return fail("An account already exists with that email. Try logging in instead.");
  }

  const hash = bcrypt.hashSync(password, 10);

  const insert = db.transaction(() => {
    const result = db
      .prepare(
        `INSERT INTO participants (name, email, password_hash, school, service, code_id)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(name.trim(), cleanEmail, hash, school.trim(), service, codeRow.id);

    db.prepare("UPDATE codes SET used = 1, used_by = ? WHERE id = ?").run(
      result.lastInsertRowid,
      codeRow.id
    );

    return result.lastInsertRowid;
  });

  const participantId = insert();

  req.session.participantId = participantId;
  logLogin("participant", participantId, name.trim());
  res.redirect("/dashboard");
});

// ---------- Participant login ----------

router.get("/login", (req, res) => {
  res.render("participant_login", { title: "Log In" });
});

router.post("/login", (req, res) => {
  const { email, password } = req.body;
  const cleanEmail = (email || "").trim().toLowerCase();

  const participant = db
    .prepare("SELECT * FROM participants WHERE email = ?")
    .get(cleanEmail);

  if (!participant || !bcrypt.compareSync(password || "", participant.password_hash)) {
    return res.status(400).render("participant_login", {
      title: "Log In",
      error: "That email or password isn't right.",
    });
  }

  if (!participant.active) {
    return res.status(403).render("participant_login", {
      title: "Log In",
      error: "This account has been deactivated. Please contact us.",
    });
  }

  req.session.participantId = participant.id;
  logLogin("participant", participant.id, participant.name);
  res.redirect("/dashboard");
});

router.get("/logout", (req, res) => {
  req.session.destroy(() => res.redirect("/"));
});

// ---------- Admin login ----------

router.get("/admin/login", (req, res) => {
  res.render("admin_login", { title: "Admin Log In" });
});

router.post("/admin/login", (req, res) => {
  const { email, password } = req.body;
  const cleanEmail = (email || "").trim().toLowerCase();

  const admin = db.prepare("SELECT * FROM admins WHERE email = ?").get(cleanEmail);

  if (!admin || !bcrypt.compareSync(password || "", admin.password_hash)) {
    return res.status(400).render("admin_login", {
      title: "Admin Log In",
      error: "That email or password isn't right.",
    });
  }

  req.session.adminId = admin.id;
  req.session.adminName = admin.name;
  req.session.adminIsMain = !!admin.is_main;
  req.session.adminPermissions = admin.permissions || "";
  req.session.adminRank = admin.rank_title || "";
  logLogin("admin", admin.id, admin.name);
  res.redirect("/admin");
});

router.get("/admin/logout", (req, res) => {
  req.session.destroy(() => res.redirect("/admin/login"));
});

module.exports = router;
