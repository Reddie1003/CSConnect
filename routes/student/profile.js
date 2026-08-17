const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../../db");
const config = require("../../config");

const router = express.Router();

function getParticipant(req) {
  return db.prepare("SELECT * FROM participants WHERE id = ?").get(req.session.participantId);
}

router.get("/profile", (req, res) => {
  const participant = getParticipant(req);
  res.render("student/profile", { title: "My Profile", participant, services: config.SERVICES });
});

router.post("/profile", (req, res) => {
  const participant = getParticipant(req);
  const { name, email, school, service } = req.body;
  const cleanEmail = (email || "").trim().toLowerCase();

  const fail = (msg) =>
    res.status(400).render("student/profile", {
      title: "My Profile",
      participant: { ...participant, name, email, school, service },
      services: config.SERVICES,
      error: msg,
    });

  if (!name || !cleanEmail || !school || !service) {
    return fail("Please fill in every field.");
  }

  const existing = db
    .prepare("SELECT id FROM participants WHERE email = ? AND id != ?")
    .get(cleanEmail, participant.id);
  if (existing) {
    return fail("That email is already in use by another account.");
  }

  db.prepare(
    "UPDATE participants SET name = ?, email = ?, school = ?, service = ? WHERE id = ?"
  ).run(name.trim(), cleanEmail, school.trim(), service, participant.id);

  res.render("student/profile", {
    title: "My Profile",
    participant: getParticipant(req),
    services: config.SERVICES,
    success: "Profile updated.",
  });
});

router.post("/profile/password", (req, res) => {
  const participant = getParticipant(req);
  const { current_password, new_password, confirm_password } = req.body;

  const fail = (msg) =>
    res.status(400).render("student/profile", {
      title: "My Profile",
      participant,
      services: config.SERVICES,
      error: msg,
    });

  if (!bcrypt.compareSync(current_password || "", participant.password_hash)) {
    return fail("Your current password isn't right.");
  }
  if (!new_password || new_password.length < 6) {
    return fail("New password needs to be at least 6 characters.");
  }
  if (new_password !== confirm_password) {
    return fail("New passwords don't match.");
  }

  const hash = bcrypt.hashSync(new_password, 10);
  db.prepare("UPDATE participants SET password_hash = ? WHERE id = ?").run(hash, participant.id);

  res.render("student/profile", {
    title: "My Profile",
    participant,
    services: config.SERVICES,
    success: "Password updated.",
  });
});

module.exports = router;
