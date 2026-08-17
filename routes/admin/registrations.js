const express = require("express");
const db = require("../../db");

const router = express.Router();

router.get("/", (req, res) => {
  const registrations = db
    .prepare(
      `SELECT participants.*, codes.code AS code_used
       FROM participants LEFT JOIN codes ON codes.id = participants.code_id
       ORDER BY participants.created_at DESC LIMIT 200`
    )
    .all();
  res.render("admin/registrations", { title: "Recent Registrations", registrations });
});

module.exports = router;
