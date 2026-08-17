const express = require("express");
const db = require("../../db");
const config = require("../../config");

const router = express.Router();

router.get("/", (req, res) => {
  const q = (req.query.q || "").trim();
  const service = req.query.service || "";

  let sql = "SELECT * FROM participants WHERE 1=1";
  const params = [];
  if (q) {
    sql += " AND (name LIKE ? OR email LIKE ? OR school LIKE ?)";
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  if (service) {
    sql += " AND service = ?";
    params.push(service);
  }
  sql += " ORDER BY created_at DESC";

  const students = db.prepare(sql).all(...params);

  res.render("admin/participants", {
    title: "Students",
    participants: students,
    services: config.SERVICES,
    q,
    selectedService: service,
  });
});

router.get("/export", (req, res) => {
  const students = db.prepare("SELECT * FROM participants ORDER BY created_at DESC").all();
  const header = ["Name", "Email", "School", "Service", "Active", "Registered"];
  const escape = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = students.map((p) =>
    [p.name, p.email, p.school, p.service, p.active ? "Yes" : "No", p.created_at]
      .map(escape)
      .join(",")
  );
  const csv = [header.map(escape).join(","), ...rows].join("\n");

  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", "attachment; filename=students.csv");
  res.send(csv);
});

router.get("/:id", (req, res) => {
  const student = db.prepare("SELECT * FROM participants WHERE id = ?").get(req.params.id);
  if (!student) return res.redirect("/admin/students");

  const progressNotes = db
    .prepare("SELECT * FROM progress_notes WHERE participant_id = ? ORDER BY created_at DESC")
    .all(student.id);
  const code = student.code_id
    ? db.prepare("SELECT * FROM codes WHERE id = ?").get(student.code_id)
    : null;
  const assessment = db
    .prepare("SELECT * FROM assessment_summaries WHERE participant_id = ?")
    .get(student.id);
  const sessions = db
    .prepare(
      "SELECT * FROM events WHERE type = 'session' AND participant_id = ? ORDER BY event_time DESC"
    )
    .all(student.id);

  res.render("admin/participant_detail", {
    title: student.name,
    participant: student,
    progressNotes,
    code,
    assessment,
    sessions,
  });
});

router.post("/:id/toggle-active", (req, res) => {
  const student = db.prepare("SELECT * FROM participants WHERE id = ?").get(req.params.id);
  if (student) {
    db.prepare("UPDATE participants SET active = ? WHERE id = ?").run(
      student.active ? 0 : 1,
      student.id
    );
  }
  res.redirect("/admin/students/" + req.params.id);
});

router.post("/:id/progress", (req, res) => {
  const note = (req.body.note || "").trim();
  if (note) {
    db.prepare("INSERT INTO progress_notes (participant_id, note) VALUES (?, ?)").run(
      req.params.id,
      note
    );
  }
  res.redirect("/admin/students/" + req.params.id);
});

module.exports = router;
