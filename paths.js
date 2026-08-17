const path = require("path");
const fs = require("fs");

// UPLOADS_PATH lets two separate folders (e.g. an admin-only copy and a
// student-only copy) point at the exact same uploads folder, so a file
// uploaded from one is instantly visible from the other. Defaults to this
// folder's own uploads/ directory when not set.
const UPLOADS_DIR = process.env.UPLOADS_PATH
  ? path.resolve(process.env.UPLOADS_PATH)
  : path.join(__dirname, "uploads");

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

module.exports = { UPLOADS_DIR };
