const API_BASE = "https://original-ai.taisei-study928.workers.dev";

const sessionList = document.getElementById("sessionList");
const messagesEl = document.getElementById("messages");
const chatForm = document.getElementById("chatForm");
const messageInput = document.getElementById("messageInput");
const newChatBtn = document.getElementById("newChatBtn");

let currentSessionId = null;

async function api(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || "API error");
  }

  return data;
}

async function loadSessions() {
  const data = await api("/sessions");
  sessionList.innerHTML = "";

  data.sessions.forEach((session) => {
    const div = document.createElement("div");
    div.className = "session-item";
    if (session.id === currentSessionId) div.classList.add("active");

    div.textContent = session.title || "新しいチャット";
    div.onclick = async () => {
      currentSessionId = session.id;
      await loadSessions();
      await loadMessages(session.id);
    };

    sessionList.appendChild(div);
  });

  if (!currentSessionId && data.sessions.length > 0) {
    currentSessionId = data.sessions[0].id;
    await loadSessions();
    await loadMessages(currentSessionId);
  }
}

async function createNewChat() {
  const data = await api("/sessions", {
    method: "POST",
  });

  currentSessionId = data.session.id;
  messagesEl.innerHTML = "";
  await loadSessions();
}

async function loadMessages(sessionId) {
  const data = await api(`/messages?session_id=${sessionId}`);
  messagesEl.innerHTML = "";

  data.messages.forEach((msg) => {
    addMessage(msg.role, msg.content);
  });

  scrollToBottom();
}

function addMessage(role, content) {
  const div = document.createElement("div");
  div.className = `message ${role}`;
  div.textContent = content;
  messagesEl.appendChild(div);
}

function scrollToBottom() {
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

chatForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const message = messageInput.value.trim();
  if (!message) return;

  if (!currentSessionId) {
    await createNewChat();
  }

  addMessage("user", message);
  messageInput.value = "";
  scrollToBottom();

  const loading = document.createElement("div");
  loading.className = "message assistant";
  loading.textContent = "考え中...";
  messagesEl.appendChild(loading);
  scrollToBottom();

  try {
    const data = await api("/chat", {
      method: "POST",
      body: JSON.stringify({
        session_id: currentSessionId,
        message,
      }),
    });

    loading.textContent = data.reply;
    await loadSessions();
  } catch (error) {
    loading.textContent = `エラー: ${error.message}`;
  }

  scrollToBottom();
});

newChatBtn.addEventListener("click", createNewChat);

loadSessions();
