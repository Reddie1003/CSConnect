const express = require("express");
const db = require("../../db");
const { requireParticipant } = require("../../middleware/auth");

const router = express.Router();
router.use(requireParticipant);

// Notification badge counts, available on every student page via res.locals.
router.use((req, res, next) => {
  const participant = db
    .prepare("SELECT * FROM participants WHERE id = ?")
    .get(req.session.participantId);
  if (!participant) return next();

  const unreadMessages = db
    .prepare(
      "SELECT COUNT(*) AS c FROM direct_messages WHERE participant_id = ? AND sender = 'admin' AND read_by_participant = 0"
    )
    .get(participant.id).c;

  const newResources = db
    .prepare(
      `SELECT COUNT(*) AS c FROM materials
       WHERE (service = ? OR service IS NULL OR service = '')
       AND created_at > COALESCE(?, '1970-01-01')`
    )
    .get(participant.service, participant.last_seen_resources_at).c;

  const newAnnouncements = db
    .prepare(
      "SELECT COUNT(*) AS c FROM announcements WHERE created_at > COALESCE(?, '1970-01-01') AND (publish_at IS NULL OR datetime(publish_at) <= datetime('now'))"
    )
    .get(participant.last_seen_announcements_at).c;

  res.locals.navUnreadMessages = unreadMessages;
  res.locals.navNewResources = newResources;
  res.locals.navNewAnnouncements = newAnnouncements;
  next();
});

router.use("/", require("./dashboard"));
router.use("/", require("./profile"));
router.use("/", require("./materials"));
router.use("/", require("./assessment"));
router.use("/", require("./events"));
router.use("/", require("./submissions"));
router.use("/", require("./messages"));

module.exports = router;
