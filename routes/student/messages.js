const express = require("express");
const db = require("../../db");

const router = express.Router();

function wantsJson(req) {
  return req.get("Accept") === "application/json" || req.xhr;
}

function getParticipant(req) {
  return db.prepare("SELECT * FROM participants WHERE id = ?").get(req.session.participantId);
}

function getSidebar(participant) {
  const groupChats = db
    .prepare(
      `SELECT * FROM group_chats
       WHERE type = 'general'
       OR type = 'custom_students'
       OR (type = 'service' AND service = ?)
       ORDER BY type DESC, name ASC`
    )
    .all(participant.service);

  const admins = db
    .prepare("SELECT id, name, rank_title FROM admins ORDER BY is_main DESC, name ASC")
    .all();

  const dmThreads = db
    .prepare(
      `SELECT admins.id AS admin_id, admins.name, admins.rank_title,
              MAX(direct_messages.created_at) AS last_message_at,
              SUM(CASE WHEN direct_messages.sender = 'admin' AND direct_messages.read_by_participant = 0 THEN 1 ELSE 0 END) AS unread
       FROM direct_messages
       JOIN admins ON admins.id = direct_messages.admin_id
       WHERE direct_messages.participant_id = ?
       GROUP BY admins.id
       ORDER BY last_message_at DESC`
    )
    .all(participant.id);

  return { groupChats, admins, dmThreads };
}

router.get("/messages", (req, res) => {
  const participant = getParticipant(req);
  const { groupChats, admins, dmThreads } = getSidebar(participant);

  res.render("student/messages/index", {
    title: "Messages",
    participant,
    groupChats,
    admins,
    dmThreads,
  });
});

// ---------- Group chat thread ----------

router.get("/messages/group/:chatId", (req, res) => {
  const participant = getParticipant(req);
  const chat = db.prepare("SELECT * FROM group_chats WHERE id = ?").get(req.params.chatId);
  if (!chat) return res.redirect("/messages");
  if (chat.type === "service" && chat.service !== participant.service) return res.redirect("/messages");
  if (chat.type === "admin" || chat.type === "custom_admin") return res.redirect("/messages");

  const rows = db
    .prepare("SELECT * FROM group_messages WHERE chat_id = ? ORDER BY created_at ASC")
    .all(chat.id);

  const { groupChats, admins, dmThreads } = getSidebar(participant);
  res.render("student/messages/group_thread", {
    title: chat.name,
    chat,
    messages: rows,
    participant,
    groupChats,
    admins,
    dmThreads,
  });
});

router.post("/messages/group/:chatId", (req, res) => {
  const participant = getParticipant(req);
  const body = (req.body.body || "").trim();
  if (!body) return wantsJson(req) ? res.status(400).json({ error: "empty" }) : res.redirect(req.get("Referer") || "/messages");

  const result = db
    .prepare(
      `INSERT INTO group_messages (chat_id, sender_type, sender_id, sender_name, body)
       VALUES (?, 'participant', ?, ?, ?)`
    )
    .run(req.params.chatId, participant.id, participant.name, body);

  const row = db.prepare("SELECT * FROM group_messages WHERE id = ?").get(result.lastInsertRowid);

  if (wantsJson(req)) {
    return res.json({
      message: {
        id: row.id,
        sender_key: "participant:" + row.sender_id,
        sender_name: row.sender_name,
        show_name: true,
        meta_label: row.sender_name,
        body: row.body,
        created_at: row.created_at,
      },
    });
  }
  res.redirect("/messages/group/" + req.params.chatId);
});

router.get("/messages/api/group/:chatId/poll", (req, res) => {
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

router.get("/messages/dm/:adminId", (req, res) => {
  const participant = getParticipant(req);
  const admin = db.prepare("SELECT * FROM admins WHERE id = ?").get(req.params.adminId);
  if (!admin) return res.redirect("/messages");

  const rows = db
    .prepare(
      "SELECT * FROM direct_messages WHERE participant_id = ? AND admin_id = ? ORDER BY created_at ASC"
    )
    .all(participant.id, admin.id);

  db.prepare(
    "UPDATE direct_messages SET read_by_participant = 1 WHERE participant_id = ? AND admin_id = ? AND sender = 'admin'"
  ).run(participant.id, admin.id);

  const { groupChats, admins, dmThreads } = getSidebar(participant);
  res.render("student/messages/dm_thread", {
    title: admin.name,
    admin,
    messages: rows,
    participant,
    groupChats,
    admins,
    dmThreads,
  });
});

router.post("/messages/dm/:adminId", (req, res) => {
  const participant = getParticipant(req);
  const body = (req.body.body || "").trim();
  if (!body) return wantsJson(req) ? res.status(400).json({ error: "empty" }) : res.redirect(req.get("Referer") || "/messages");

  const result = db
    .prepare(
      `INSERT INTO direct_messages (participant_id, admin_id, sender, body)
       VALUES (?, ?, 'participant', ?)`
    )
    .run(participant.id, req.params.adminId, body);

  const row = db.prepare("SELECT * FROM direct_messages WHERE id = ?").get(result.lastInsertRowid);

  if (wantsJson(req)) {
    return res.json({
      message: {
        id: row.id,
        sender_key: "participant",
        sender_name: participant.name,
        show_name: false,
        meta_label: "You",
        body: row.body,
        created_at: row.created_at,
      },
    });
  }
  res.redirect("/messages/dm/" + req.params.adminId);
});

router.get("/messages/api/dm/:adminId/poll", (req, res) => {
  const participant = getParticipant(req);
  const after = parseInt(req.query.after, 10) || 0;
  const rows = db
    .prepare(
      "SELECT * FROM direct_messages WHERE participant_id = ? AND admin_id = ? AND id > ? ORDER BY created_at ASC"
    )
    .all(participant.id, req.params.adminId, after);
  res.json({
    messages: rows.map((row) => ({
      id: row.id,
      sender_key: row.sender,
      sender_name: row.sender === "participant" ? participant.name : "",
      show_name: false,
      meta_label: row.sender === "participant" ? "You" : "",
      body: row.body,
      created_at: row.created_at,
    })),
  });
});

module.exports = router;
