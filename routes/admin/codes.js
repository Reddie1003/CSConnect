const express = require("express");
const crypto = require("crypto");
const db = require("../../db");
const config = require("../../config");

const router = express.Router();

function slugify(str, maxLen) {
  return (str || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, maxLen) || "X";
}

function generateCode(firstName, school) {
  const namePart = slugify(firstName, 8);
  const schoolPart = slugify(school, 8);
  const suffix = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `${namePart}-${schoolPart}-${suffix}`;
}

router.get("/", (req, res) => {
  const codes = db
    .prepare(
      `SELECT codes.*, participants.name AS used_by_name
       FROM codes LEFT JOIN participants ON codes.used_by = participants.id
       ORDER BY codes.created_at DESC`
    )
    .all();
  res.render("admin/codes", { title: "Invitation Codes", codes, services: config.SERVICES });
});

router.post("/generate", (req, res) => {
  const { first_name, school, service, note } = req.body;
  if (!first_name || !school) return res.redirect("/admin/codes");

  let code;
  do {
    code = generateCode(first_name, school);
  } while (db.prepare("SELECT 1 FROM codes WHERE code = ?").get(code));

  db.prepare("INSERT INTO codes (code, service, note) VALUES (?, ?, ?)").run(
    code,
    service || null,
    note || `For ${first_name.trim()} — ${school.trim()}`
  );

  res.redirect("/admin/codes");
});

router.post("/:id/delete", (req, res) => {
  const code = db.prepare("SELECT * FROM codes WHERE id = ?").get(req.params.id);
  if (code && !code.used) {
    db.prepare("DELETE FROM codes WHERE id = ?").run(req.params.id);
  }
  res.redirect("/admin/codes");
});

module.exports = router;
