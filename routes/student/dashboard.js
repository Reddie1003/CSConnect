const express = require("express");
const db = require("../../db");

const router = express.Router();

function getParticipant(req) {
  return db.prepare("SELECT * FROM participants WHERE id = ?").get(req.session.participantId);
}

router.get("/dashboard", (req, res) => {
  const participant = getParticipant(req);
  const announcements = db
    .prepare(
      `SELECT * FROM announcements
       WHERE publish_at IS NULL OR datetime(publish_at) <= datetime('now')
       ORDER BY created_at DESC LIMIT 5`
    )
    .all();
  const progressNotes = db
    .prepare("SELECT * FROM progress_notes WHERE participant_id = ? ORDER BY created_at DESC")
    .all(participant.id);

  const upcomingSessions = db
    .prepare(
      `SELECT * FROM events WHERE type = 'session' AND participant_id = ?
       AND datetime(event_time) >= datetime('now') ORDER BY event_time ASC`
    )
    .all(participant.id);

  const removedSeminarIds = db
    .prepare(`SELECT event_id FROM event_removed_participants WHERE participant_id = ?`)
    .all(participant.id)
    .map((r) => r.event_id);

  const placeholders = removedSeminarIds.length ? removedSeminarIds.map(() => "?").join(",") : null;
  const upcomingSeminars = db
    .prepare(
      `SELECT * FROM events WHERE type = 'seminar'
       AND datetime(event_time) >= datetime('now')
       ${placeholders ? `AND id NOT IN (${placeholders})` : ""}
       ORDER BY event_time ASC`
    )
    .all(...removedSeminarIds);

  const optedOutSeminars = placeholders
    ? db
        .prepare(
          `SELECT * FROM events WHERE type = 'seminar'
           AND datetime(event_time) >= datetime('now')
           AND id IN (${placeholders})
           ORDER BY event_time ASC`
        )
        .all(...removedSeminarIds)
    : [];

  const assessment = db
    .prepare("SELECT * FROM assessment_summaries WHERE participant_id = ?")
    .get(participant.id);

  const hasSession = db
    .prepare("SELECT COUNT(*) AS c FROM events WHERE type = 'session' AND participant_id = ?")
    .get(participant.id).c > 0;
  const hasReviewedSubmission = db
    .prepare(
      "SELECT COUNT(*) AS c FROM submissions WHERE participant_id = ? AND feedback_at IS NOT NULL"
    )
    .get(participant.id).c > 0;

  const journey = [
    { key: "register", label: "Register", done: true },
    { key: "assess", label: "Assess", done: !!assessment },
    { key: "coach", label: "Coach", done: hasSession },
    { key: "grow", label: "Grow", done: hasReviewedSubmission },
  ];

  const submissionCount = db
    .prepare("SELECT COUNT(*) AS c FROM submissions WHERE participant_id = ?")
    .get(participant.id).c;
  const latestSubmission = db
    .prepare("SELECT * FROM submissions WHERE participant_id = ? ORDER BY submitted_at DESC LIMIT 1")
    .get(participant.id);

  db.prepare("UPDATE participants SET last_seen_announcements_at = datetime('now') WHERE id = ?").run(
    participant.id
  );

  res.render("student/dashboard", {
    title: "My Dashboard",
    participant,
    announcements,
    progressNotes,
    upcomingSessions,
    upcomingSeminars,
    optedOutSeminars,
    assessment,
    journey,
    submissionCount,
    latestSubmission,
  });
});

module.exports = router;
