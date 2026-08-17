document.addEventListener("DOMContentLoaded", function () {
  const thread = document.querySelector(".chat-thread[data-poll-url]");
  if (!thread) return;

  const pollUrl = thread.getAttribute("data-poll-url");
  const mineKey = thread.getAttribute("data-mine-key"); // e.g. "admin" or "participant"
  const form = document.querySelector(".chat-input-bar");
  const textarea = form ? form.querySelector("textarea") : null;

  function lastId() {
    const bubbles = thread.querySelectorAll(".bubble[data-id]");
    if (bubbles.length === 0) return 0;
    return bubbles[bubbles.length - 1].getAttribute("data-id");
  }

  function scrollToBottom() {
    thread.scrollTop = thread.scrollHeight;
  }

  function renderMessage(m) {
    const div = document.createElement("div");
    const mine = m.sender_key === mineKey;
    div.className = "bubble " + (mine ? "bubble-mine" : "bubble-theirs");
    div.setAttribute("data-id", m.id);

    const nameLine = m.show_name
      ? '<span class="bubble-name">' + escapeHtml(m.sender_name) + "</span>"
      : "";
    const metaText = m.show_name ? m.created_at : m.meta_label + " · " + m.created_at;

    div.innerHTML =
      nameLine +
      escapeHtml(m.body) +
      ' <span class="meta">' +
      metaText +
      "</span>";
    thread.appendChild(div);
  }

  function escapeHtml(str) {
    const d = document.createElement("div");
    d.textContent = str;
    return d.innerHTML;
  }

  function poll() {
    fetch(pollUrl + "?after=" + lastId(), { headers: { Accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : { messages: [] }))
      .then((data) => {
        if (data.messages && data.messages.length > 0) {
          const wasAtBottom = thread.scrollTop + thread.clientHeight >= thread.scrollHeight - 40;
          data.messages.forEach(renderMessage);
          if (wasAtBottom) scrollToBottom();
        }
      })
      .catch(() => {});
  }

  scrollToBottom();
  setInterval(poll, 2500);

  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      const body = textarea.value.trim();
      if (!body) return;

      fetch(form.action, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
        body: "body=" + encodeURIComponent(body),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data && data.message) {
            renderMessage(data.message);
            scrollToBottom();
          }
        })
        .catch(() => {});

      textarea.value = "";
      textarea.focus();
    });

    textarea.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        form.requestSubmit();
      }
    });
  }
});
