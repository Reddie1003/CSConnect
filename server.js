require("dotenv").config();
const express = require("express");
const session = require("express-session");
const path = require("path");

require("./db"); // initializes the database and seeds the first admin

const config = require("./config");
const authRoutes = require("./routes/auth");
const studentRoutes = require("./routes/student/index");
const adminRoutes = require("./routes/admin/index");

const app = express();

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
const { UPLOADS_DIR } = require("./paths");
app.use("/uploads", express.static(UPLOADS_DIR));
app.use(express.static(path.join(__dirname, "public")));

app.use(
  session({
    secret: process.env.SESSION_SECRET || "dev-only-secret-change-me",
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 24 * 7 }, // 7 days
  })
);

// Make the site name + logged-in state available in every view automatically.
// The admin panel is never linked from any participant-facing page — it's
// only reachable by visiting /admin/login directly.
app.use((req, res, next) => {
  res.locals.SITE_NAME = config.SITE_NAME;
  res.locals.isParticipant = !!req.session.participantId;
  res.locals.isAdmin = !!req.session.adminId;
  res.locals.adminId = req.session.adminId;
  res.locals.adminIsMain = !!req.session.adminIsMain;
  res.locals.adminName = req.session.adminName;
  res.locals.adminRank = req.session.adminRank;
  res.locals.adminPermissions = req.session.adminPermissions || "";

  // Shared date/time formatter for styled event-time badges across the site.
  res.locals.formatEventTime = function (iso) {
    if (!iso) return "";
    const d = new Date(iso.replace(" ", "T"));
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };
  next();
});

app.use("/", authRoutes);
app.use("/", studentRoutes);
app.use("/admin", adminRoutes);

app.use((req, res) => {
  res.status(404).render("404", { title: "Page Not Found" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`${config.SITE_NAME} is running at http://localhost:${PORT}`);
});
