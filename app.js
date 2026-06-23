const API = window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost"
  ? "http://127.0.0.1:8000"
  : "https://task-manager-api-8yp3.onrender.com"; // 👈 replace with your Render URL

let allTasks = [];
let currentFilter = "all";

// ─── Fetch & Render ───────────────────────────────────────────────────────────

async function loadTasks() {
  try {
    const res = await fetch(`${API}/tasks`);
    allTasks = await res.json();
    renderTasks();
    loadStats();
  } catch {
    document.getElementById("task-list").innerHTML =
      `<div class="empty"><div class="empty-icon">⚠️</div>Cannot reach API. Make sure the backend is running on port 8000.</div>`;
  }
}

async function loadStats() {
  try {
    const res = await fetch(`${API}/tasks/stats`);
    const s = await res.json();
    document.getElementById("stat-total").textContent = s.total;
    document.getElementById("stat-done").textContent = s.completed;
    document.getElementById("stat-pending").textContent = s.pending;
  } catch {}
}

function renderTasks() {
  const list = document.getElementById("task-list");
  document.getElementById("loading")?.remove();

  let tasks = [...allTasks];

  if (currentFilter === "pending")   tasks = tasks.filter(t => !t.completed);
  if (currentFilter === "completed") tasks = tasks.filter(t => t.completed);
  if (currentFilter === "high")      tasks = tasks.filter(t => t.priority === "high");

  if (tasks.length === 0) {
    list.innerHTML = `<div class="empty"><div class="empty-icon">✅</div>No tasks here.</div>`;
    return;
  }

  list.innerHTML = tasks.map(taskHTML).join("");
}

function taskHTML(t) {
  const date = new Date(t.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return `
    <div class="task-item priority-${t.priority} ${t.completed ? "done" : ""}" id="task-${t.id}">
      <div class="task-checkbox" onclick="toggleTask(${t.id}, ${t.completed})" title="Toggle complete">
        ${t.completed ? "✓" : ""}
      </div>
      <div class="task-body">
        <div class="task-title">${escHtml(t.title)}</div>
        ${t.description ? `<div class="task-desc">${escHtml(t.description)}</div>` : ""}
        <div class="task-meta">
          <span class="badge badge-${t.priority}">${t.priority}</span>
          <span class="task-date">${date}</span>
        </div>
      </div>
      <div class="task-actions">
        <button class="btn-icon" onclick="openEdit(${t.id})" title="Edit">✏️</button>
        <button class="btn-icon" onclick="deleteTask(${t.id})" title="Delete">🗑️</button>
      </div>
    </div>`;
}

// ─── Create ───────────────────────────────────────────────────────────────────

document.getElementById("task-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = document.getElementById("title").value.trim();
  const description = document.getElementById("description").value.trim();
  const priority = document.getElementById("priority").value;

  if (!title) return;

  const res = await fetch(`${API}/tasks`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, description, priority }),
  });

  if (res.ok) {
    e.target.reset();
    document.getElementById("priority").value = "medium";
    await loadTasks();
    toast("Task added!");
  }
});

// ─── Toggle Complete ──────────────────────────────────────────────────────────

async function toggleTask(id, currentlyDone) {
  await fetch(`${API}/tasks/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ completed: !currentlyDone }),
  });
  await loadTasks();
}

// ─── Delete ───────────────────────────────────────────────────────────────────

async function deleteTask(id) {
  if (!confirm("Delete this task?")) return;
  await fetch(`${API}/tasks/${id}`, { method: "DELETE" });
  await loadTasks();
  toast("Task deleted.");
}

// ─── Edit Modal ───────────────────────────────────────────────────────────────

function openEdit(id) {
  const task = allTasks.find(t => t.id === id);
  if (!task) return;
  document.getElementById("edit-id").value = task.id;
  document.getElementById("edit-title").value = task.title;
  document.getElementById("edit-description").value = task.description;
  document.getElementById("edit-priority").value = task.priority;
  document.getElementById("modal").style.display = "flex";
}

function closeModal() {
  document.getElementById("modal").style.display = "none";
}

document.getElementById("edit-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = document.getElementById("edit-id").value;
  const body = {
    title: document.getElementById("edit-title").value.trim(),
    description: document.getElementById("edit-description").value.trim(),
    priority: document.getElementById("edit-priority").value,
  };

  const res = await fetch(`${API}/tasks/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (res.ok) {
    closeModal();
    await loadTasks();
    toast("Task updated!");
  }
});

// Close modal on overlay click
document.getElementById("modal").addEventListener("click", (e) => {
  if (e.target === e.currentTarget) closeModal();
});

// ─── Filter ───────────────────────────────────────────────────────────────────

document.querySelectorAll(".filter-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    currentFilter = btn.dataset.filter;
    renderTasks();
  });
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

function escHtml(str) {
  return str.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
}

let toastTimer;
function toast(msg) {
  let el = document.querySelector(".toast");
  if (!el) {
    el = document.createElement("div");
    el.className = "toast";
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2500);
}

// ─── Init ─────────────────────────────────────────────────────────────────────
loadTasks();
