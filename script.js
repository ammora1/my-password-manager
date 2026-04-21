const STORAGE_KEY = "vaultkey_entries_v3";
const THEME_KEY = "vaultkey_theme";
const TIPS_SEEN_KEY = "vaultkey_tips_seen";

const passwordForm = document.getElementById("passwordForm");
const entryIdInput = document.getElementById("entryId");
const siteInput = document.getElementById("site");
const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const notesInput = document.getElementById("notes");
const entriesBody = document.getElementById("entriesBody");
const searchInput = document.getElementById("searchInput");
const clearBtn = document.getElementById("clearBtn");
const togglePasswordBtn = document.getElementById("togglePassword");
const generatePasswordBtn = document.getElementById("generatePassword");
const formMessage = document.getElementById("formMessage");
const strengthBar = document.getElementById("strengthBar");
const strengthText = document.getElementById("strengthText");
const themeToggle = document.getElementById("themeToggle");
const openTipsBtn = document.getElementById("openTips");
const closeTipsBtn = document.getElementById("closeTips");
const tipsModal = document.getElementById("tipsModal");
const statValues = document.querySelectorAll(".stat-value");

let entries = loadEntries();

function loadEntries() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function persistEntries() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

function showMessage(text, type) {
  formMessage.textContent = text;
  formMessage.className = `message ${type}`;
}

function clearMessage() {
  formMessage.textContent = "";
  formMessage.className = "message";
}

function maskPassword(password) {
  return "*".repeat(Math.max(8, password.length));
}

function estimateStrength(value) {
  if (!value) {
    return { percent: 0, label: "None", color: "#9ba7c5" };
  }

  let score = 0;
  if (value.length >= 8) score += 25;
  if (/[A-Z]/.test(value)) score += 20;
  if (/[a-z]/.test(value)) score += 20;
  if (/\d/.test(value)) score += 20;
  if (/[^A-Za-z0-9]/.test(value)) score += 15;

  if (score < 40) return { percent: score, label: "Weak", color: "#d94a4a" };
  if (score < 75) return { percent: score, label: "Medium", color: "#f3a530" };
  return { percent: score, label: "Strong", color: "#1e9f66" };
}

function updateStrengthMeter() {
  const strength = estimateStrength(passwordInput.value.trim());
  strengthBar.style.width = `${strength.percent}%`;
  strengthBar.style.background = strength.color;
  strengthText.textContent = `Strength: ${strength.label}`;
}

function generatePassword(length = 14) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*()_+";
  let value = "";
  for (let i = 0; i < length; i += 1) {
    value += chars[Math.floor(Math.random() * chars.length)];
  }
  return value;
}

function resetForm() {
  passwordForm.reset();
  entryIdInput.value = "";
  document.getElementById("saveBtn").textContent = "Save Password";
  passwordInput.type = "password";
  togglePasswordBtn.textContent = "Show";
  updateStrengthMeter();
  clearMessage();
}

function renderEntries() {
  const query = searchInput.value.trim().toLowerCase();
  const filtered = entries.filter((entry) => {
    return entry.site.toLowerCase().includes(query) || entry.username.toLowerCase().includes(query);
  });

  if (filtered.length === 0) {
    entriesBody.innerHTML = '<tr><td colspan="4" class="empty">No saved passwords found.</td></tr>';
    return;
  }

  entriesBody.innerHTML = filtered.map((entry) => {
    return `
      <tr>
        <td>${entry.site}</td>
        <td>${entry.username}</td>
        <td><span class="password-chip">${maskPassword(entry.password)}</span></td>
        <td>
          <div class="table-actions">
            <button type="button" class="action-edit" data-action="edit" data-id="${entry.id}">Edit</button>
            <button type="button" class="action-copy" data-action="copy" data-id="${entry.id}">Copy</button>
            <button type="button" class="action-delete" data-action="delete" data-id="${entry.id}">Delete</button>
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

function saveEntry(event) {
  event.preventDefault();
  const id = entryIdInput.value;
  const site = siteInput.value.trim();
  const username = usernameInput.value.trim();
  const password = passwordInput.value.trim();
  const notes = notesInput.value.trim();

  if (!site || !username || !password) {
    showMessage("Please fill in site, username, and password.", "error");
    return;
  }

  if (id) {
    entries = entries.map((entry) => {
      if (entry.id === id) {
        return { ...entry, site, username, password, notes };
      }
      return entry;
    });
    showMessage("Password updated.", "success");
  } else {
    entries.unshift({
      id: crypto.randomUUID(),
      site,
      username,
      password,
      notes,
      createdAt: Date.now()
    });
    showMessage("Password saved.", "success");
  }

  persistEntries();
  renderEntries();
  resetForm();
}

function handleTableAction(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const action = button.dataset.action;
  const id = button.dataset.id;
  const entry = entries.find((item) => item.id === id);
  if (!entry) return;

  if (action === "edit") {
    entryIdInput.value = entry.id;
    siteInput.value = entry.site;
    usernameInput.value = entry.username;
    passwordInput.value = entry.password;
    notesInput.value = entry.notes || "";
    document.getElementById("saveBtn").textContent = "Update Password";
    updateStrengthMeter();
    window.scrollTo({ top: 0, behavior: "smooth" });
    showMessage("Editing selected password.", "success");
    return;
  }

  if (action === "copy") {
    navigator.clipboard.writeText(entry.password)
      .then(() => showMessage("Password copied to clipboard.", "success"))
      .catch(() => showMessage("Could not copy password.", "error"));
    return;
  }

  if (action === "delete") {
    if (!window.confirm("Delete this password entry?")) {
      return;
    }
    entries = entries.filter((item) => item.id !== id);
    persistEntries();
    renderEntries();
    showMessage("Password deleted.", "success");
  }
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  themeToggle.textContent = theme === "dark" ? "Light Mode" : "Dark Mode";
}

function initializeTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  applyTheme(saved === "dark" ? "dark" : "light");
}

function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme") || "light";
  const next = current === "light" ? "dark" : "light";
  localStorage.setItem(THEME_KEY, next);
  applyTheme(next);
}

function openTips() {
  tipsModal.hidden = false;
}

function closeTips() {
  tipsModal.hidden = true;
}

function maybeShowTipsOnFirstVisit() {
  if (!localStorage.getItem(TIPS_SEEN_KEY)) {
    openTips();
    localStorage.setItem(TIPS_SEEN_KEY, "1");
  }
}

function animateCounters() {
  statValues.forEach((counter) => {
    const target = Number(counter.dataset.count);
    const duration = 1300;
    const start = performance.now();

    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      const current = Math.floor(progress * target);
      counter.textContent = `${current}+`;
      if (progress < 1) {
        requestAnimationFrame(tick);
      }
    }

    requestAnimationFrame(tick);
  });
}

passwordForm.addEventListener("submit", saveEntry);
entriesBody.addEventListener("click", handleTableAction);
searchInput.addEventListener("input", renderEntries);
clearBtn.addEventListener("click", resetForm);
passwordInput.addEventListener("input", updateStrengthMeter);
themeToggle.addEventListener("click", toggleTheme);
openTipsBtn.addEventListener("click", openTips);
closeTipsBtn.addEventListener("click", closeTips);
tipsModal.addEventListener("click", (event) => {
  if (event.target === tipsModal) {
    closeTips();
  }
});

togglePasswordBtn.addEventListener("click", () => {
  const isHidden = passwordInput.type === "password";
  passwordInput.type = isHidden ? "text" : "password";
  togglePasswordBtn.textContent = isHidden ? "Hide" : "Show";
});

generatePasswordBtn.addEventListener("click", () => {
  passwordInput.value = generatePassword();
  updateStrengthMeter();
});

renderEntries();
updateStrengthMeter();
initializeTheme();
animateCounters();
maybeShowTipsOnFirstVisit();
