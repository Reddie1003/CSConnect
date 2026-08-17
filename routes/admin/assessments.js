const express = require("express");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const db = require("../../db");
const { UPLOADS_DIR } = require("../../paths");
const config = require("../../config");

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const unique = Date.now() + "-" + crypto.randomBytes(4).toString("hex");
    cb(null, unique + path.extname(file.originalname));
  },
});
const upload = multer({ storage, limits: { fileSize: 20 * 1024 * 1024 } });

function toArray(v) {
  if (v === undefined || v === null || v === "") return [];
  return Array.isArray(v) ? v : [v];
}

// Turn a stored comma-list back into an array, for pre-checking pills when editing.
function fromCsv(str) {
  return (str || "").split(",").map((s) => s.trim()).filter(Boolean);
}

router.get("/", (req, res) => {
  const rows = db
    .prepare(
      `SELECT assessment_summaries.*, participants.name AS participant_name
       FROM assessment_summaries
       JOIN participants ON participants.id = assessment_summaries.participant_id
       ORDER BY updated_at DESC`
    )
    .all();
  res.render("admin/assessments/index", { title: "Assessment Summaries", rows });
});

router.get("/new", (req, res) => {
  const participants = db.prepare("SELECT id, name FROM participants ORDER BY name ASC").all();
  res.render("admin/assessments/form", {
    title: "Add Assessment Summary",
    participants,
    options: config.ASSESSMENT,
    summary: {},
    selected: { personality: [], interest: [], motivator: [], learning_style: [], clusters: [] },
    skills: [],
    selectedParticipantId: req.query.participant_id || "",
  });
});

router.get("/:participantId", (req, res) => {
  const participant = db
    .prepare("SELECT * FROM participants WHERE id = ?")
    .get(req.params.participantId);
  if (!participant) return res.redirect("/admin/assessments");

  const summary = db
    .prepare("SELECT * FROM assessment_summaries WHERE participant_id = ?")
    .get(participant.id);

  if (!summary) return res.redirect("/admin/assessments/new?participant_id=" + participant.id);

  let skills = [];
  try {
    skills = JSON.parse(summary.skills_summary || "[]");
  } catch (e) {
    skills = [];
  }

  res.render("admin/assessments/view", {
    title: participant.name,
    participant,
    summary,
    skills,
    options: config.ASSESSMENT,
  });
});

router.get("/:participantId/edit", (req, res) => {
  const participant = db
    .prepare("SELECT * FROM participants WHERE id = ?")
    .get(req.params.participantId);
  if (!participant) return res.redirect("/admin/assessments");

  const summary =
    db.prepare("SELECT * FROM assessment_summaries WHERE participant_id = ?").get(participant.id) ||
    {};

  const participants = db.prepare("SELECT id, name FROM participants ORDER BY name ASC").all();

  let skills = [];
  try {
    skills = JSON.parse(summary.skills_summary || "[]");
  } catch (e) {
    skills = [];
  }

  res.render("admin/assessments/form", {
    title: "Edit Assessment Summary",
    participants,
    options: config.ASSESSMENT,
    summary,
    selected: {
      personality: fromCsv(summary.personality),
      interest: fromCsv(summary.interest),
      motivator: fromCsv(summary.motivator),
      learning_style: fromCsv(summary.learning_style),
      clusters: fromCsv(summary.clusters),
    },
    skills,
    selectedParticipantId: participant.id,
  });
});

router.post("/", upload.single("report_file"), (req, res) => {
  const { participant_id, favorite_path, notes } = req.body;
  if (!participant_id) return res.redirect("/admin/assessments");

  // One selected option per personality dimension, joined into one string.
  const personality = config.ASSESSMENT.PERSONALITY_DIMENSIONS.map(
    (dim) => req.body["personality_" + dim.key]
  )
    .filter(Boolean)
    .join(", ");

  const interest = toArray(req.body.interest).join(", ");
  const motivator = toArray(req.body.motivator).join(", ");
  const learning_style = toArray(req.body.learning_style).join(", ");
  const clusters = toArray(req.body.clusters).join(", ");

  // Default skills: included ones with their slider percentage.
  const skills = [];
  config.ASSESSMENT.DEFAULT_SKILLS.forEach((name, i) => {
    if (req.body["skill_" + i + "_included"]) {
      const percent = parseInt(req.body["skill_" + i + "_percent"], 10) || 0;
      skills.push({ name, percent });
    }
  });
  // Custom, admin-typed skills.
  const customNames = toArray(req.body.custom_skill_name);
  const customPercents = toArray(req.body.custom_skill_percent);
  customNames.forEach((name, i) => {
    if (name && name.trim()) {
      skills.push({ name: name.trim(), percent: parseInt(customPercents[i], 10) || 0 });
    }
  });
  const skills_summary = JSON.stringify(skills);

  const existing = db
    .prepare("SELECT * FROM assessment_summaries WHERE participant_id = ?")
    .get(participant_id);

  const reportFile = req.file
    ? "/uploads/" + req.file.filename
    : existing
    ? existing.report_file
    : null;

  if (existing) {
    db.prepare(
      `UPDATE assessment_summaries SET
         personality = ?, interest = ?, motivator = ?, learning_style = ?,
         skills_summary = ?, clusters = ?, favorite_path = ?, notes = ?,
         report_file = ?, updated_at = datetime('now')
       WHERE participant_id = ?`
    ).run(
      personality,
      interest,
      motivator,
      learning_style,
      skills_summary,
      clusters,
      favorite_path,
      notes,
      reportFile,
      participant_id
    );
  } else {
    db.prepare(
      `INSERT INTO assessment_summaries
         (participant_id, personality, interest, motivator, learning_style,
          skills_summary, clusters, favorite_path, notes, report_file)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      participant_id,
      personality,
      interest,
      motivator,
      learning_style,
      skills_summary,
      clusters,
      favorite_path,
      notes,
      reportFile
    );
  }

  res.redirect("/admin/assessments/" + participant_id);
});

module.exports = router;
