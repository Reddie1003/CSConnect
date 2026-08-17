const express = require("express");
const { requireAdmin, requireSection } = require("../../middleware/auth");

const router = express.Router();
router.use(requireAdmin);

function tag(name) {
  return (req, res, next) => {
    res.locals.currentAdminPath = name;
    next();
  };
}

router.use("/", tag("dashboard"), require("./dashboard"));
router.use("/students", tag("students"), requireSection("students"), require("./students"));
router.use("/logins", tag("logins"), requireSection("students"), require("./logins"));
router.use("/registrations", tag("registrations"), requireSection("students"), require("./registrations"));
router.use("/codes", tag("codes"), requireSection("codes"), require("./codes"));
router.use("/resources", tag("resources"), requireSection("resources"), require("./resources"));
router.use("/announcements", tag("announcements"), requireSection("announcements"), require("./announcements"));
router.use("/events", tag("events"), requireSection("events"), require("./events"));
router.use("/assessments", tag("assessments"), requireSection("assessments"), require("./assessments"));
router.use("/submissions", tag("submissions"), requireSection("submissions"), require("./submissions"));
router.use("/messages", tag("messages"), requireSection("messages"), require("./messages"));
router.use("/manage", tag("manage"), require("./manage"));
router.use("/account", tag("account"), require("./account"));

module.exports = router;
