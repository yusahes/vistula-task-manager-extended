let SUPABASE_URL = "";
let SUPABASE_ANON_KEY = "";
let categories = [];

const taskForm = document.getElementById("task-form");
const taskTitleInput = document.getElementById("task-title");
const taskDescriptionInput = document.getElementById("task-description");
const taskCategorySelect = document.getElementById("task-category");

const categoryForm = document.getElementById("category-form");
const categoryNameInput = document.getElementById("category-name");
const categoriesListEl = document.getElementById("categories-list");

const filterCategorySelect = document.getElementById("filter-category");
const filterStatusSelect = document.getElementById("filter-status");
const tasksListEl = document.getElementById("tasks-list");

async function loadConfig() {
  const res = await fetch("./config.json");
  if (!res.ok) throw new Error("Failed to load config.json");
  const cfg = await res.json();
  SUPABASE_URL = cfg.supabaseUrl.replace(/\/+$/, "");
  SUPABASE_ANON_KEY = cfg.supabaseAnonKey;
}

function getHeaders(extra = {}) {
  return {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    "Content-Type": "application/json",
    ...extra
  };
}

async function apiRequest(path, options = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1${path}`, {
    ...options,
    headers: getHeaders(options.headers || {})
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`API Error ${res.status}: ${errText}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

// GET /categories?select=*
async function fetchCategories() {
  categories = await apiRequest("/categories?select=*&order=id.asc");
  renderCategories();
}

function renderCategories() {
  categoriesListEl.innerHTML = categories
    .map((c) => `<span class="tag">${escapeHtml(c.name)}</span>`)
    .join("");

  const currentTaskCat = taskCategorySelect.value;
  taskCategorySelect.innerHTML =
    `<option value="">Select category...</option>` +
    categories.map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join("");
  if (currentTaskCat) taskCategorySelect.value = currentTaskCat;

  const currentFilterCat = filterCategorySelect.value;
  filterCategorySelect.innerHTML =
    `<option value="all">All categories</option>` +
    categories.map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join("");
  if (currentFilterCat) filterCategorySelect.value = currentFilterCat;
}

// POST /categories
categoryForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = categoryNameInput.value.trim();
  if (!name) return;

  await apiRequest("/categories", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({ name })
  });

  categoryNameInput.value = "";
  await fetchCategories();
});

// GET /tasks?select=*,categories(name) + filters
async function fetchTasks() {
  const params = ["select=*,categories(name)", "order=id.desc"];

  const selectedCategory = filterCategorySelect.value;
  const selectedStatus = filterStatusSelect.value;

  if (selectedCategory !== "all") {
    params.push(`category_id=eq.${encodeURIComponent(selectedCategory)}`);
  }
  if (selectedStatus !== "all") {
    params.push(`completed=eq.${encodeURIComponent(selectedStatus)}`);
  }

  const tasks = await apiRequest(`/tasks?${params.join("&")}`);
  renderTasks(tasks);
}

function renderTasks(tasks) {
  if (!tasks.length) {
    tasksListEl.innerHTML = `<li class="task-item">No tasks match the selected filters.</li>`;
    return;
  }

  tasksListEl.innerHTML = tasks
    .map((task) => {
      const catName = task.categories ? task.categories.name : "Uncategorized";
      const categoryOptions = categories
        .map(
          (c) =>
            `<option value="${c.id}" ${Number(task.category_id) === Number(c.id) ? "selected" : ""}>${escapeHtml(c.name)}</option>`
        )
        .join("");

      return `
        <li class="task-item">
          <div class="task-main">
            <input
              type="checkbox"
              ${task.completed ? "checked" : ""}
              onchange="toggleTaskCompleted(${task.id}, this.checked)"
            />
            <div>
              <div class="task-title ${task.completed ? "completed" : ""}">${escapeHtml(task.title)}</div>
              ${task.description ? `<p class="task-desc">${escapeHtml(task.description)}</p>` : ""}
              <small class="task-desc">Category: <strong>${escapeHtml(catName)}</strong></small>
            </div>
          </div>

          <div class="task-meta">
            <select onchange="changeTaskCategory(${task.id}, this.value)">
              <option value="">No category</option>
              ${categoryOptions}
            </select>
            <button class="btn btn-secondary" onclick="editTaskTitle(${task.id}, '${escapeJs(task.title)}', '${escapeJs(task.description || "")}')">Edit</button>
            <button class="btn btn-danger" onclick="deleteTask(${task.id})">Delete</button>
          </div>
        </li>
      `;
    })
    .join("");
}

// POST /tasks
taskForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = taskTitleInput.value.trim();
  const description = taskDescriptionInput.value.trim() || null;
  const categoryId = taskCategorySelect.value ? Number(taskCategorySelect.value) : null;

  if (!title) return;

  await apiRequest("/tasks", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      title,
      description,
      completed: false,
      category_id: categoryId
    })
  });

  taskTitleInput.value = "";
  taskDescriptionInput.value = "";
  await fetchTasks();
});

// PATCH /tasks?id=<id> (completed)
async function toggleTaskCompleted(id, completed) {
  await apiRequest(`/tasks?id=eq.${id}`, {
    method: "PATCH",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({ completed })
  });
  await fetchTasks();
}

// PATCH /tasks?id=<id> (category_id)
async function changeTaskCategory(id, categoryValue) {
  const category_id = categoryValue ? Number(categoryValue) : null;
  await apiRequest(`/tasks?id=eq.${id}`, {
    method: "PATCH",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({ category_id })
  });
  await fetchTasks();
}

// PATCH /tasks?id=<id> (title & description)
async function editTaskTitle(id, oldTitle, oldDesc) {
  const newTitle = prompt("New task title:", oldTitle);
  if (newTitle === null || !newTitle.trim()) return;
  const newDesc = prompt("New description (optional):", oldDesc);

  await apiRequest(`/tasks?id=eq.${id}`, {
    method: "PATCH",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      title: newTitle.trim(),
      description: newDesc && newDesc.trim() ? newDesc.trim() : null
    })
  });
  await fetchTasks();
}

// DELETE /tasks?id=<id>
async function deleteTask(id) {
  await apiRequest(`/tasks?id=eq.${id}`, {
    method: "DELETE"
  });
  await fetchTasks();
}

filterCategorySelect.addEventListener("change", fetchTasks);
filterStatusSelect.addEventListener("change", fetchTasks);

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function escapeJs(str) {
  return String(str).replaceAll("\\", "\\\\").replaceAll("'", "\\'");
}

(async function init() {
  try {
    await loadConfig();
    await fetchCategories();
    await fetchTasks();
  } catch (err) {
    console.error(err);
    tasksListEl.innerHTML = `<li class="task-item">Error loading app: ${escapeHtml(err.message)}</li>`;
  }
})();
