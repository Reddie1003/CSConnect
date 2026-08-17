const express = require("express");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const db = require("../../db");
const { UPLOADS_DIR } = require("../../paths");

const router = express.Router();

function getParticipant(req) {
  return db.prepare("SELECT * FROM participants WHERE id = ?").get(req.session.participantId);
}

router.get("/materials", (req, res) => {
  const participant = getParticipant(req);
  const allMaterials = db
    .prepare(
      "SELECT * FROM materials WHERE service = ? OR service IS NULL OR service = '' ORDER BY created_at DESC"
    )
    .all(participant.service);

  const materials = allMaterials.filter((m) => m.type !== "assignment");
  const assignments = allMaterials.filter((m) => m.type === "assignment");

  const submissions = db
    .prepare("SELECT * FROM submissions WHERE participant_id = ?")
    .all(participant.id);
  const submissionByMaterial = {};
  submissions.forEach((s) => {
    if (s.material_id) submissionByMaterial[s.material_id] = s;
  });

  db.prepare("UPDATE participants SET last_seen_resources_at = datetime('now') WHERE id = ?").run(
    participant.id
  );

  res.render("student/materials", {
    title: "Resources",
    participant,
    materials,
    assignments,
    submissionByMaterial,
  });
});

const submissionStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const unique = Date.now() + "-" + crypto.randomBytes(4).toString("hex");
    cb(null, unique + path.extname(file.originalname));
  },
});
const uploadSubmission = multer({ storage: submissionStorage, limits: { fileSize: 20 * 1024 * 1024 } });

router.post("/submissions", uploadSubmission.single("file"), (req, res) => {
  const participant = getParticipant(req);
  const materialId = req.body.material_id;
  if (req.file && materialId) {
    const existing = db
      .prepare("SELECT * FROM submissions WHERE participant_id = ? AND material_id = ?")
      .get(participant.id, materialId);

    if (existing) {
      db.prepare(
        `UPDATE submissions SET file_path = ?, original_name = ?, submitted_at = datetime('now'),
         feedback = NULL, feedback_at = NULL WHERE id = ?`
      ).run("/uploads/" + req.file.filename, req.file.originalname, existing.id);
    } else {
      db.prepare(
        `INSERT INTO submissions (participant_id, material_id, file_path, original_name)
         VALUES (?, ?, ?, ?)`
      ).run(participant.id, materialId, "/uploads/" + req.file.filename, req.file.originalname);
    }
  }
  res.redirect("/materials");
});

module.exports = router;
