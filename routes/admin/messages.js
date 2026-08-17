const express = require("express");
const db = require("../../db");

const router = express.Router();

function wantsJson(req) {
  return req.get("Accept") === "application/json" || req.xhr;
}

function getSidebar(adminId) {
  const groupChats = db.prepare("SELECT * FROM group_chats ORDER BY type ASC, name ASC").all();
  const dmThreads = db
    .prepare(
      `SELECT participants.id AS participant_id, participants.name,
              MAX(direct_messages.created_at) AS last_message_at,
              SUM(CASE WHEN direct_messages.sender = 'participant' AND direct_messages.read_by_admin = 0 THEN 1 ELSE 0 END) AS unread
       FROM direct_messages
       JOIN participants ON participants.id = direct_messages.participant_id
       WHERE direct_messages.admin_id = ?
       GROUP BY participants.id
       ORDER BY last_message_at DESC`
    )
    .all(adminId);
  return { groupChats, dmThreads };
}

router.get("/", (req, res) => {
  const { groupChats, dmThreads } = getSidebar(req.session.adminId);
  res.render("admin/messages/index", { title: "Messages", groupChats, dmThreads });
});

// ---------- Custom group creation (main admin only) ----------

router.get("/groups/new", (req, res) => {
  if (!req.session.adminIsMain) return res.status(403).render("403", { title: "Access Restricted" });
  res.render("admin/messages/new_group", { title: "New Group Chat" });
});

router.post("/groups", (req, res) => {
  if (!req.session.adminIsMain) return res.status(403).render("403", { title: "Access Restricted" });
  const { name, audience } = req.body;
  if (name && (audience === "admin" || audience === "students")) {
    const type = audience === "admin" ? "custom_admin" : "custom_students";
    db.prepare("INSERT INTO group_chats (type, name, created_by) VALUES (?, ?, ?)").run(
      type,
      name.trim(),
      req.session.adminId
    );
  }
  res.redirect("/admin/messages");
});

// ---------- Group chat thread ----------

router.get("/group/:chatId", (req, res) => {
  const chat = db.prepare("SELECT * FROM group_chats WHERE id = ?").get(req.params.chatId);
  if (!chat) return res.redirect("/admin/messages");

  const rows = db
    .prepare("SELECT * FROM group_messages WHERE chat_id = ? ORDER BY created_at ASC")
    .all(chat.id);

  const { groupChats, dmThreads } = getSidebar(req.session.adminId);
  res.render("admin/messages/group_thread", {
    title: chat.name,
    chat,
    messages: rows,
    groupChats,
    dmThreads,
  });
});

router.post("/group/:chatId", (req, res) => {
  const body = (req.body.body || "").trim();
  if (!body) return wantsJson(req) ? res.status(400).json({ error: "empty" }) : res.redirect(req.get("Referer") || "/admin/messages");

  const result = db
    .prepare(
      `INSERT INTO group_messages (chat_id, sender_type, sender_id, sender_name, body)
       VALUES (?, 'admin', ?, ?, ?)`
    )
    .run(req.params.chatId, req.session.adminId, req.session.adminName, body);

  const row = db.prepare("SELECT * FROM group_messages WHERE id = ?").get(result.lastInsertRowid);

  if (wantsJson(req)) {
    return res.json({
      message: {
        id: row.id,
        sender_key: "admin:" + row.sender_id,
        sender_name: row.sender_name,
        show_name: true,
        meta_label: row.sender_name,
        body: row.body,
        created_at: row.created_at,
      },
    });
  }
  res.redirect("/admin/messages/group/" + req.params.chatId);
});

router.get("/api/group/:chatId/poll", (req, res) => {
  const after = parseInt(req.query.after, 10) || 0;
  const rows = db
    .prepare("SELECT * FROM group_messages WHERE chat_id = ? AND id > ? ORDER BY created_at ASC")
    .all(req.params.chatId, after);
  res.json({
    messages: rows.map((row) => ({
      id: row.id,
      sender_key: row.sender_type + ":" + row.sender_id,
      sender_name: row.sender_name,
      show_name: true,
      meta_label: row.sender_name,
      body: row.body,
      created_at: row.created_at,
    })),
  });
});

// ---------- Direct messages ----------

router.get("/dm/:participantId", (req, res) => {
  const participant = db
    .prepare("SELECT * FROM participants WHERE id = ?")
    .get(req.params.participantId);
  if (!participant) return res.redirect("/admin/messages");

  const rows = db
    .prepare(
      "SELECT * FROM direct_messages WHERE participant_id = ? AND admin_id = ? ORDER BY created_at ASC"
    )
    .all(participant.id, req.session.adminId);

  db.prepare(
    "UPDATE direct_messages SET read_by_admin = 1 WHERE participant_id = ? AND admin_id = ? AND sender = 'participant'"
  ).run(participant.id, req.session.adminId);

  const { groupChats, dmThreads } = getSidebar(req.session.adminId);
  res.render("admin/messages/dm_thread", {
    title: participant.name,
    participant,
    messages: rows,
    groupChats,
    dmThreads,
  });
});

router.post("/dm/:participantId", (req, res) => {
  const body = (req.body.body || "").trim();
  if (!body) return wantsJson(req) ? res.status(400).json({ error: "empty" }) : res.redirect(req.get("Referer") || "/admin/messages");

  const result = db
    .prepare(
      `INSERT INTO direct_messages (participant_id, admin_id, sender, body)
       VALUES (?, ?, 'admin', ?)`
    )
    .run(req.params.participantId, req.session.adminId, body);

  const row = db.prepare("SELECT * FROM direct_messages WHERE id = ?").get(result.lastInsertRowid);

  if (wantsJson(req)) {
    return res.json({
      message: {
        id: row.id,
        sender_key: "admin",
        sender_name: req.session.adminName,
        show_name: false,
        meta_label: "You",
        body: row.body,
        created_at: row.created_at,
      },
    });
  }
  res.redirect("/admin/messages/dm/" + req.params.participantId);
});

router.get("/api/dm/:participantId/poll", (req, res) => {
  const after = parseInt(req.query.after, 10) || 0;
  const rows = db
    .prepare(
      "SELECT * FROM direct_messages WHERE participant_id = ? AND admin_id = ? AND id > ? ORDER BY created_at ASC"
    )
    .all(req.params.participantId, req.session.adminId, after);
  res.json({
    messages: rows.map((row) => ({
      id: row.id,
      sender_key: row.sender,
      sender_name: row.sender === "admin" ? req.session.adminName : "",
      show_name: false,
      meta_label: row.sender === "admin" ? "You" : "",
      body: row.body,
      created_at: row.created_at,
    })),
  });
});

module.exports = router;
