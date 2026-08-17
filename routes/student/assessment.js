const express = require("express");
const db = require("../../db");

const router = express.Router();

router.get("/assessment", (req, res) => {
  const participant = db
    .prepare("SELECT * FROM participants WHERE id = ?")
    .get(req.session.participantId);
  const assessment = db
    .prepare("SELECT * FROM assessment_summaries WHERE participant_id = ?")
    .get(participant.id);

  let skills = [];
  if (assessment && assessment.skills_summary) {
    try {
      skills = JSON.parse(assessment.skills_summary);
    } catch (e) {
      skills = [];
    }
  }

  res.render("student/assessment", { title: "My Assessment", participant, assessment, skills });
});

module.exports = router;
