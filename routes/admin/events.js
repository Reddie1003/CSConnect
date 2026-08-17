const express = require("express");
const db = require("../../db");

const router = express.Router();

router.get("/", (req, res) => {
  const tab = req.query.tab === "seminars" ? "seminars" : "sessions";

  const sessions = db
    .prepare(
      `SELECT events.*, participants.name AS participant_name
       FROM events LEFT JOIN participants ON participants.id = events.participant_id
       WHERE type = 'session'
       ORDER BY event_time DESC`
    )
    .all();

  const seminars = db.prepare("SELECT * FROM events WHERE type = 'seminar' ORDER BY event_time DESC").all();

  const participants = db
    .prepare("SELECT id, name, service FROM participants WHERE active = 1 ORDER BY name ASC")
    .all();

  res.render("admin/events/index", {
    title: "Events",
    tab,
    sessions,
    seminars,
    participants,
  });
});

router.post("/sessions", (req, res) => {
  const { title, participant_id, event_time, notes, location } = req.body;
  if (title && participant_id && event_time) {
    db.prepare(
      `INSERT INTO events (type, title, participant_id, event_time, notes, location)
       VALUES ('session', ?, ?, ?, ?, ?)`
    ).run(title.trim(), participant_id, event_time, notes || null, location || null);
  }
  res.redirect("/admin/events?tab=sessions");
});

router.post("/seminars", (req, res) => {
  const { title, event_time, notes, location } = req.body;
  if (title && event_time) {
    db.prepare(
      `INSERT INTO events (type, title, event_time, notes, location)
       VALUES ('seminar', ?, ?, ?, ?)`
    ).run(title.trim(), event_time, notes || null, location || null);
  }
  res.redirect("/admin/events?tab=seminars");
});

router.post("/:id/delete", (req, res) => {
  const event = db.prepare("SELECT * FROM events WHERE id = ?").get(req.params.id);
  db.prepare("DELETE FROM events WHERE id = ?").run(req.params.id);
  db.prepare("DELETE FROM event_removed_participants WHERE event_id = ?").run(req.params.id);
  res.redirect("/admin/events?tab=" + (event && event.type === "seminar" ? "seminars" : "sessions"));
});

// Seminar attendee management — open to everyone by default, admin can remove specific people
router.get("/seminars/:id/attendees", (req, res) => {
  const seminar = db.prepare("SELECT * FROM events WHERE id = ? AND type = 'seminar'").get(req.params.id);
  if (!seminar) return res.redirect("/admin/events?tab=seminars");

  const removedIds = db
    .prepare("SELECT participant_id FROM event_removed_participants WHERE event_id = ?")
    .all(seminar.id)
    .map((r) => r.participant_id);

  const allParticipants = db
    .prepare("SELECT * FROM participants WHERE active = 1 ORDER BY name ASC")
    .all();

  res.render("admin/events/attendees", {
    title: seminar.title,
    seminar,
    allParticipants,
    removedIds,
  });
});

router.post("/seminars/:id/remove-participant", (req, res) => {
  const { participant_id } = req.body;
  db.prepare(
    "INSERT OR IGNORE INTO event_removed_participants (event_id, participant_id) VALUES (?, ?)"
  ).run(req.params.id, participant_id);
  res.redirect(`/admin/events/seminars/${req.params.id}/attendees`);
});

router.post("/seminars/:id/restore-participant", (req, res) => {
  const { participant_id } = req.body;
  db.prepare(
    "DELETE FROM event_removed_participants WHERE event_id = ? AND participant_id = ?"
  ).run(req.params.id, participant_id);
  res.redirect(`/admin/events/seminars/${req.params.id}/attendees`);
});

module.exports = router;
