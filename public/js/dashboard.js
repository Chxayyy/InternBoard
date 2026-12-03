let applications = []; // the user's applications, kept in memory
let editingId = null; // id of the application being edited (null = adding a new one)

// Calls the API and returns { ok, data }. If the session expired, go back to login.
async function api(url, options = {}) {
    const response = await fetch(url, {
        headers: { "Content-Type": "application/json" },
        ...options,
    });
    if (response.status === 401) {
        window.location.href = "/login.html";
        return { ok: false, data: {} };
    }
    let data = {};
    try {
        data = await response.json();
    } catch (e) {
        // no JSON in the answer
    }
    return { ok: response.ok, data };
}

// Shows a list of messages inside a message box (safe: textContent only)
function showMessages(box, messages) {
    box.textContent = "";
    const list = document.createElement("ul");
    messages.forEach((msg) => {
        const item = document.createElement("li");
        item.textContent = msg;
        list.appendChild(item);
    });
    box.appendChild(list);
    box.hidden = false;
}

function formatDate(text) {
    const date = new Date(text + "T00:00:00");
    return date.toLocaleDateString("en-CA", { month: "short", day: "numeric", year: "numeric" });
}

//  Board 
// Number of days from today to a "YYYY-MM-DD" date (negative = in the past)
function daysUntil(text) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(text + "T00:00:00");
    return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

// Returns the badges to show on a card, for example [{ text: "Overdue", type: "danger" }]
function getBadges(app) {
    const badges = [];

    // No reminders for finished applications
    if (app.stage === "Offer" || app.stage === "Rejected") {
        return badges;
    }

    if (app.deadline) {
        const days = daysUntil(app.deadline);
        if (days < 0) {
            badges.push({ text: "Overdue", type: "danger" });
        } else if (days === 0) {
            badges.push({ text: "Due today", type: "danger" });
        } else if (days <= 3) {
            badges.push({ text: "Due soon", type: "warning" });
        }
    }

    if (app.followUp && daysUntil(app.followUp) <= 0) {
        badges.push({ text: "Follow up", type: "info" });
    }

    return badges;
}

// Builds the HTML element for one card (all user text goes through textContent)
function createCard(app) {
    const card = document.createElement("article");
    card.className = "card";
    card.dataset.id = app.id;
    card.draggable = true; // HTML5 drag and drop

    // When the drag starts, remember which card is moving
    card.addEventListener("dragstart", (event) => {
        event.dataTransfer.setData("text/plain", app.id);
        event.dataTransfer.effectAllowed = "move";
        card.classList.add("dragging");
    });

    card.addEventListener("dragend", () => {
        card.classList.remove("dragging");
    });

    const title = document.createElement("h3");
    title.textContent = app.company;
    card.appendChild(title);

    const role = document.createElement("p");
    role.className = "card-role";
    role.textContent = app.role;
    card.appendChild(role);

    // Badges (text, not only color, so screen readers can read them)
    const badges = getBadges(app);
    if (badges.length > 0) {
        const badgeRow = document.createElement("div");
        badgeRow.className = "badges";
        badges.forEach((badge) => {
            const span = document.createElement("span");
            span.className = "badge badge-" + badge.type;
            span.textContent = badge.text;
            badgeRow.appendChild(span);
        });
        card.appendChild(badgeRow);
    }

    if (app.source) {
        const source = document.createElement("p");
        source.className = "card-meta";
        source.textContent = "Source: " + app.source;
        card.appendChild(source);
    }

    if (app.deadline) {
        const deadline = document.createElement("p");
        deadline.className = "card-meta";
        deadline.textContent = "Deadline: " + formatDate(app.deadline);
        card.appendChild(deadline);
    }

    if (app.followUp) {
        const followUp = document.createElement("p");
        followUp.className = "card-meta";
        followUp.textContent = "Follow-up: " + formatDate(app.followUp);
        card.appendChild(followUp);
    }

    if (app.link) {
        const link = document.createElement("a");
        link.href = app.link;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.className = "card-link";
        link.textContent = "View posting ↗";
        card.appendChild(link);
    }
    // Stage history (only if the card has moved at least once)
    if (Array.isArray(app.history) && app.history.length > 1) {
        const details = document.createElement("details");
        details.className = "history";

        const summary = document.createElement("summary");
        summary.textContent = "History (" + app.history.length + ")";
        details.appendChild(summary);

        const list = document.createElement("ol");
        app.history.forEach((entry) => {
            const item = document.createElement("li");
            const when = new Date(entry.date).toLocaleDateString("en-CA", { month: "short", day: "numeric" });
            item.textContent = entry.stage + " · " + when;
            list.appendChild(item);
        });
        details.appendChild(list);

        card.appendChild(details);
    }
    // Buttons at the bottom of the card
    const actions = document.createElement("div");
    actions.className = "card-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn-small";
    editBtn.textContent = "Edit";
    editBtn.setAttribute("aria-label", "Edit " + app.company);
    editBtn.addEventListener("click", () => openForm(app));
    actions.appendChild(editBtn);

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn-small btn-danger";
    deleteBtn.textContent = "Delete";
    deleteBtn.setAttribute("aria-label", "Delete " + app.company);
    deleteBtn.addEventListener("click", () => deleteApplication(app));
    actions.appendChild(deleteBtn);

    card.appendChild(actions);

    return card;
}

// Empties every column, then puts each application in the column of its stage
// ---------- Search and filter ----------

const searchInput = document.getElementById("search");
const sourceFilter = document.getElementById("source-filter");

// Returns only the applications that match the search box and the source filter
function getVisibleApplications() {
    const text = searchInput.value.trim().toLowerCase();
    const source = sourceFilter.value;

    return applications.filter((app) => {
        const matchesText =
            text === "" ||
            app.company.toLowerCase().includes(text) ||
            app.role.toLowerCase().includes(text) ||
            app.source.toLowerCase().includes(text);
        const matchesSource = source === "" || app.source === source;
        return matchesText && matchesSource;
    });
}

// Re-draw the board every time the user types or changes the filter (no page reload)
searchInput.addEventListener("input", renderBoard);
sourceFilter.addEventListener("change", renderBoard);

// Empties every column, then puts each visible application in the column of its stage
function renderBoard() {
    document.querySelectorAll(".column").forEach((column) => {
        column.querySelector(".card-list").textContent = "";
    });

    const visible = getVisibleApplications();

    // "No results" message: only when the user has applications but none match
    document.getElementById("no-results").hidden = !(applications.length > 0 && visible.length === 0);

    visible.forEach((app) => {
        const column = document.querySelector(`.column[data-stage="${app.stage}"]`);
        if (column) {
            column.querySelector(".card-list").appendChild(createCard(app));
        }
    });

    // Update the number shown next to each column title
    document.querySelectorAll(".column").forEach((column) => {
        const total = column.querySelectorAll(".card").length;
        column.querySelector(".count").textContent = total;
    });

    updateStats();
}

// Gets the user's applications from the server and shows them
// Reminders
// Lists the applications that need attention, for example "Shopify (due today)"
function getReminderLines() {
    const lines = [];
    applications.forEach((app) => {
        const badges = getBadges(app);
        if (badges.length > 0) {
            const labels = badges.map((b) => b.text.toLowerCase()).join(", ");
            lines.push(app.company + " (" + labels + ")");
        }
    });
    return lines;
}

// Shows the reminders on the page, and as a browser notification if allowed
function showReminders() {
    const lines = getReminderLines();
    const box = document.getElementById("reminders");

    if (lines.length === 0) {
        box.hidden = true;
        return;
    }

    box.textContent = "Reminders: " + lines.join(" · ");
    box.hidden = false;

    // Browser notification (only if the user clicked "Enable reminders" and said yes)
    if ("Notification" in window && Notification.permission === "granted") {
        new Notification("InternBoard reminders", {
            body: lines.length + " application(s) need attention: " + lines.join(", "),
        });
    }
}

// Updates the reminders button depending on the browser permission
function updateNotifyButton() {
    const button = document.getElementById("notify-btn");
    if (!("Notification" in window)) {
        button.hidden = true; // this browser does not support notifications
    } else if (Notification.permission === "granted") {
        button.textContent = "🔔 Reminders on";
        button.disabled = true;
    } else if (Notification.permission === "denied") {
        button.textContent = "🔕 Reminders blocked";
        button.disabled = true;
    }
}

// The browser only allows asking for permission after a click
document.getElementById("notify-btn").addEventListener("click", async () => {
    const permission = await Notification.requestPermission();
    updateNotifyButton();
    if (permission === "granted") {
        showReminders();
    }
});

//  Stats 
// Updates the stats panel (always uses ALL applications, not only the filtered ones)
function updateStats() {
    const countStage = (stage) => applications.filter((app) => app.stage === stage).length;

    const total = applications.length;
    const sent = total - countStage("Saved"); // everything except Saved was actually sent
    const interviews = countStage("Interview") + countStage("Offer"); // an offer means you had an interview
    const offers = countStage("Offer");
    const rate = sent === 0 ? 0 : Math.round((interviews / sent) * 100);

    document.getElementById("stat-total").textContent = total;
    document.getElementById("stat-sent").textContent = sent;
    document.getElementById("stat-interviews").textContent = interviews;
    document.getElementById("stat-offers").textContent = offers;
    document.getElementById("stat-rate").textContent = rate + "%";
}
async function loadApplications() {
    const boardError = document.getElementById("board-error");
    try {
        const result = await api("/api/applications");
        if (result.ok) {
            applications = result.data;
            boardError.hidden = true;
            renderBoard();
            showReminders(); // once, when the dashboard opens
        } else {
            showMessages(boardError, result.data.errors || ["Could not load your applications."]);
        }
    } catch (err) {
        showMessages(boardError, ["Could not reach the server. Try reloading the page."]);
    }
}

//  Add / edit form 
// Asks for confirmation, then deletes the application on the server
// Drag and drop
// Each column accepts dropped cards
function setupDropZones() {
    document.querySelectorAll(".column").forEach((column) => {
        // dragover must call preventDefault, otherwise the browser refuses the drop
        column.addEventListener("dragover", (event) => {
            event.preventDefault();
            event.dataTransfer.dropEffect = "move";
            column.classList.add("drag-over");
        });

        // remove the highlight only when the mouse really leaves the column
        column.addEventListener("dragleave", (event) => {
            if (!column.contains(event.relatedTarget)) {
                column.classList.remove("drag-over");
            }
        });

        column.addEventListener("drop", (event) => {
            event.preventDefault();
            column.classList.remove("drag-over");
            const id = event.dataTransfer.getData("text/plain");
            moveApplication(id, column.dataset.stage);
        });
    });
}

// Moves a card to a new stage: update the screen right away,
// then save on the server. If the server says no, put the card back.
async function moveApplication(id, newStage) {
    const app = applications.find((a) => a.id === id);
    if (!app || app.stage === newStage) return;

    const oldStage = app.stage;
    app.stage = newStage;
    renderBoard();

    const boardError = document.getElementById("board-error");
    try {
        const result = await api("/api/applications/" + id + "/stage", {
            method: "PATCH",
            body: JSON.stringify({ stage: newStage }),
        });
        if (result.ok) {
            // use the server's version (it has the new history entry)
            applications = applications.map((a) => (a.id === id ? result.data : a));
            renderBoard();
            boardError.hidden = true;
        } else {
            app.stage = oldStage; // undo
            renderBoard();
            showMessages(boardError, result.data.errors || ["Could not move the application."]);
        }
    } catch (err) {
        app.stage = oldStage; // undo
        renderBoard();
        showMessages(boardError, ["Could not reach the server. The card was moved back."]);
    }
}
async function deleteApplication(app) {
    const sure = confirm(`Delete your application to ${app.company}? This cannot be undone.`);
    if (!sure) return;

    const boardError = document.getElementById("board-error");
    try {
        const result = await api("/api/applications/" + app.id, { method: "DELETE" });
        if (result.ok) {
            applications = applications.filter((a) => a.id !== app.id);
            boardError.hidden = true;
            renderBoard();
        } else {
            showMessages(boardError, result.data.errors || ["Could not delete the application."]);
        }
    } catch (err) {
        showMessages(boardError, ["Could not reach the server. Try again."]);
    }
}

const dialog = document.getElementById("app-dialog");
const form = document.getElementById("app-form");
const formErrors = document.getElementById("form-errors");
const dialogTitle = document.getElementById("dialog-title");

// Opens the form. With an application = edit mode, without = add mode.
function openForm(app) {
    form.reset();
    formErrors.hidden = true;
    document.getElementById("parse-status").textContent = "";
    document.querySelector(".parser").open = false;

    if (app) {
        editingId = app.id;
        dialogTitle.textContent = "Edit application";
        form.company.value = app.company;
        form.role.value = app.role;
        form.stage.value = app.stage;
        form.source.value = app.source;
        form.link.value = app.link;
        form.deadline.value = app.deadline;
        form.followUp.value = app.followUp;
        form.notes.value = app.notes;
    } else {
        editingId = null;
        dialogTitle.textContent = "Add application";
    }

    dialog.showModal();
    form.company.focus();
}

document.getElementById("add-btn").addEventListener("click", () => openForm(null));

// "Find deadline" button: reads the pasted posting and fills the deadline field
document.getElementById("parse-btn").addEventListener("click", () => {
    const text = document.getElementById("posting-text").value;
    const status = document.getElementById("parse-status");
    const deadline = parseDeadline(text); // from deadline-parser.js

    if (deadline) {
        form.deadline.value = deadline;
        status.textContent = "Found " + formatDate(deadline) + ". Check that it is right before saving.";
        form.deadline.focus();
    } else {
        status.textContent = "No date found. Please enter the deadline yourself.";
    }
});

document.getElementById("cancel-btn").addEventListener("click", () => {
    dialog.close();
});

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    formErrors.hidden = true;

    const payload = {
        company: form.company.value.trim(),
        role: form.role.value.trim(),
        stage: form.stage.value,
        source: form.source.value,
        link: form.link.value.trim(),
        deadline: form.deadline.value,
        followUp: form.followUp.value,
        notes: form.notes.value.trim(),
    };

    // Quick checks in the browser (the server checks everything again)
    const errors = [];
    if (!payload.company) errors.push("Company is required.");
    if (!payload.role) errors.push("Role is required.");
    if (payload.link && !/^https?:\/\//i.test(payload.link)) {
        errors.push("Link must start with http:// or https://");
    }
    if (errors.length > 0) {
        showMessages(formErrors, errors);
        return;
    }

    try {
        // Edit mode: PUT /api/applications/:id, add mode : POST /api/applications
        const url = editingId ? "/api/applications/" + editingId : "/api/applications";
        const method = editingId ? "PUT" : "POST";

        const result = await api(url, { method, body: JSON.stringify(payload) });

        if (result.ok) {
            if (editingId) {
                // replace the old version in the array
                applications = applications.map((app) => (app.id === editingId ? result.data : app));
            } else {
                applications.push(result.data);
            }
            renderBoard();
            dialog.close();
        } else {
            showMessages(formErrors, result.data.errors || ["Could not save the application."]);
        }
    } catch (err) {
        showMessages(formErrors, ["Could not reach the server. Try again."]);
    }
});

// User and logout 

async function loadUser() {
    try {
        const result = await api("/api/me");
        if (result.ok) {
            document.getElementById("welcome").textContent = "Logged in as " + result.data.username;
        }
    } catch (err) {
        showMessages(document.getElementById("board-error"), ["Could not reach the server."]);
    }
}

document.getElementById("logout-btn").addEventListener("click", async () => {
    try {
        await api("/api/logout", { method: "POST" });
    } finally {
        window.location.href = "/";
    }
});

setupDropZones();
updateNotifyButton();
loadUser();
loadApplications();