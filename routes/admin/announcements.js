const express = require("express");
const db = require("../../db");

const router = express.Router();

router.get("/", (req, res) => {
  const announcements = db
    .prepare("SELECT * FROM announcements ORDER BY created_at DESC")
    .all();
  res.render("admin/announcements", { title: "Announcements", announcements });
});

router.post("/", (req, res) => {
  const { title, message, publish_at } = req.body;
  if (title && message) {
    db.prepare(
      "INSERT INTO announcements (title, message, publish_at) VALUES (?, ?, ?)"
    ).run(title.trim(), message.trim(), publish_at ? publish_at : null);
  }
  res.redirect("/admin/announcements");
});

router.post("/:id/delete", (req, res) => {
  db.prepare("DELETE FROM announcements WHERE id = ?").run(req.params.id);
  res.redirect("/admin/announcements");
});

module.exports = router;
