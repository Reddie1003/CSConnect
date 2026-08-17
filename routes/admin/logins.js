const express = require("express");
const db = require("../../db");

const router = express.Router();

router.get("/", (req, res) => {
  const logins = db.prepare("SELECT * FROM login_history ORDER BY logged_in_at DESC LIMIT 200").all();
  res.render("admin/logins", { title: "Recent Logins", logins });
});

module.exports = router;
