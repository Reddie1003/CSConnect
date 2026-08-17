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

router.get("/", (req, res) => {
  const materials = db.prepare("SELECT * FROM materials ORDER BY created_at DESC").all();
  res.render("admin/materials", { title: "Resources", materials, services: config.SERVICES });
});

router.post("/", upload.single("file"), (req, res) => {
  const { title, description, service, type } = req.body;
  if (title && req.file) {
    db.prepare(
      `INSERT INTO materials (title, description, service, file_path, original_name, type)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(
      title.trim(),
      description || null,
      service || null,
      "/uploads/" + req.file.filename,
      req.file.originalname,
      type === "assignment" ? "assignment" : "resource"
    );
  }
  res.redirect("/admin/resources");
});

router.post("/:id/delete", (req, res) => {
  db.prepare("DELETE FROM materials WHERE id = ?").run(req.params.id);
  res.redirect("/admin/resources");
});

module.exports = router;
