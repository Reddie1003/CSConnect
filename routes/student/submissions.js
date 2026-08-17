const express = require("express");
const db = require("../../db");

const router = express.Router();

router.get("/my-submissions", (req, res) => {
  const participant = db
    .prepare("SELECT * FROM participants WHERE id = ?")
    .get(req.session.participantId);

  const submissions = db
    .prepare(
      `SELECT submissions.*, materials.title AS material_title
       FROM submissions LEFT JOIN materials ON materials.id = submissions.material_id
       WHERE submissions.participant_id = ?
       ORDER BY submissions.submitted_at DESC`
    )
    .all(participant.id);

  res.render("student/submissions", { title: "My Submissions", participant, submissions });
});

module.exports = router;
