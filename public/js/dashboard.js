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

//User and logout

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

loadUser();