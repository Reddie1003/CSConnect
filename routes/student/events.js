const express = require("express");
const db = require("../../db");

const router = express.Router();

function getParticipant(req) {
  return db.prepare("SELECT * FROM participants WHERE id = ?").get(req.session.participantId);
}

router.get("/my-events", (req, res) => {
  const participant = getParticipant(req);

  const sessions = db
    .prepare(
      "SELECT * FROM events WHERE type = 'session' AND participant_id = ? ORDER BY event_time DESC"
    )
    .all(participant.id);

  const removedSeminarIds = db
    .prepare("SELECT event_id FROM event_removed_participants WHERE participant_id = ?")
    .all(participant.id)
    .map((r) => r.event_id);
  const placeholders = removedSeminarIds.length ? removedSeminarIds.map(() => "?").join(",") : null;

  const seminars = db
    .prepare(
      `SELECT * FROM events WHERE type = 'seminar'
       ${placeholders ? `AND id NOT IN (${placeholders})` : ""}
       ORDER BY event_time DESC`
    )
    .all(...removedSeminarIds);

  const now = new Date().toISOString();
  const upcomingSessions = sessions.filter((s) => s.event_time >= now);
  const pastSessions = sessions.filter((s) => s.event_time < now);
  const upcomingSeminars = seminars.filter((s) => s.event_time >= now);
  const pastSeminars = seminars.filter((s) => s.event_time < now);

  res.render("student/events", {
    title: "My Sessions & Seminars",
    participant,
    upcomingSessions,
    pastSessions,
    upcomingSeminars,
    pastSeminars,
  });
});

router.post("/events/:id/opt-out", (req, res) => {
  const participant = getParticipant(req);
  db.prepare(
    "INSERT OR IGNORE INTO event_removed_participants (event_id, participant_id) VALUES (?, ?)"
  ).run(req.params.id, participant.id);
  res.redirect(req.get("Referer") || "/dashboard");
});

router.post("/events/:id/opt-in", (req, res) => {
  const participant = getParticipant(req);
  db.prepare(
    "DELETE FROM event_removed_participants WHERE event_id = ? AND participant_id = ?"
  ).run(req.params.id, participant.id);
  res.redirect(req.get("Referer") || "/dashboard");
});

module.exports = router;
