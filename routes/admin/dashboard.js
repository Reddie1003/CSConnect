const express = require("express");
const db = require("../../db");

const router = express.Router();

router.get("/", (req, res) => {
  const totalParticipants = db.prepare("SELECT COUNT(*) AS c FROM participants").get().c;
  const activeParticipants = db
    .prepare("SELECT COUNT(*) AS c FROM participants WHERE active = 1")
    .get().c;
  const unusedCodes = db.prepare("SELECT COUNT(*) AS c FROM codes WHERE used = 0").get().c;
  const unreadDMs = db
    .prepare("SELECT COUNT(*) AS c FROM direct_messages WHERE sender = 'participant' AND read_by_admin = 0")
    .get().c;

  const recentLogins = db
    .prepare("SELECT * FROM login_history ORDER BY logged_in_at DESC LIMIT 6")
    .all();

  const upcomingSessions = db
    .prepare(
      `SELECT events.*, participants.name AS participant_name
       FROM events LEFT JOIN participants ON participants.id = events.participant_id
       WHERE events.type = 'session' AND datetime(event_time) >= datetime('now')
       ORDER BY event_time ASC LIMIT 5`
    )
    .all();

  const upcomingSeminars = db
    .prepare(
      `SELECT * FROM events WHERE type = 'seminar' AND datetime(event_time) >= datetime('now')
       ORDER BY event_time ASC LIMIT 5`
    )
    .all();

  const recentSubmissions = db
    .prepare(
      `SELECT submissions.*, participants.name AS participant_name
       FROM submissions JOIN participants ON participants.id = submissions.participant_id
       ORDER BY submitted_at DESC LIMIT 5`
    )
    .all();

  const recentStudents = db
    .prepare("SELECT * FROM participants ORDER BY created_at DESC LIMIT 5")
    .all();

  res.render("admin/dashboard", {
    title: "Dashboard",
    stats: { totalParticipants, activeParticipants, unusedCodes, unreadDMs },
    recentLogins,
    upcomingSessions,
    upcomingSeminars,
    recentSubmissions,
    recentStudents,
  });
});

module.exports = router;
