const express = require("express");
const db = require("../../db");

const router = express.Router();

router.get("/", (req, res) => {
  const submissions = db
    .prepare(
      `SELECT submissions.*, participants.name AS participant_name, materials.title AS material_title
       FROM submissions
       JOIN participants ON participants.id = submissions.participant_id
       LEFT JOIN materials ON materials.id = submissions.material_id
       ORDER BY submitted_at DESC`
    )
    .all();
  res.render("admin/submissions", { title: "Submissions", submissions });
});

router.post("/:id/feedback", (req, res) => {
  const feedback = (req.body.feedback || "").trim();
  db.prepare(
    "UPDATE submissions SET feedback = ?, feedback_at = datetime('now') WHERE id = ?"
  ).run(feedback, req.params.id);
  res.redirect("/admin/submissions");
});

module.exports = router;
