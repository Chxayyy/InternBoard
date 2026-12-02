// Shows a list of error messages in the error box (textContent = safe, no HTML injection)
function showErrors(messages) {
  const box = document.getElementById("error-box");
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

function hideErrors() {
  document.getElementById("error-box").hidden = true;
}

// Sends data as JSON to the server and returns { ok, data }
async function postJson(url, payload) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  let data = {};
  try {
    data = await response.json();
  } catch (e) {
    // the server did not send JSON, keep data empty
  }
  return { ok: response.ok, data };
}

// Register page 
const registerForm = document.getElementById("register-form");

if (registerForm) {
  registerForm.addEventListener("submit", async (event) => {
    event.preventDefault(); // stop the normal page reload
    hideErrors();

    const username = registerForm.username.value.trim();
    const password = registerForm.password.value;
    const confirmPassword = registerForm.confirmPassword.value;

    // Quick checks in the browser (the server checks again)
    const errors = [];
    if (!/^[A-Za-z0-9_]{3,30}$/.test(username)) {
      errors.push("Username must be 3 to 30 characters: letters, numbers or underscore.");
    }
    if (password.length < 8) {
      errors.push("Password must be at least 8 characters.");
    }
    if (password !== confirmPassword) {
      errors.push("Passwords do not match.");
    }
    if (errors.length > 0) {
      showErrors(errors);
      return;
    }

    try {
      const result = await postJson("/api/register", { username, password, confirmPassword });
      if (result.ok) {
        window.location.href = "login.html?registered=1";
      } else {
        showErrors(result.data.errors || ["Could not create the account."]);
      }
    } catch (err) {
      showErrors(["Could not reach the server. Check your connection and try again."]);
    }
  });
}

// Login page
const loginForm = document.getElementById("login-form");

if (loginForm) {
  // Coming from the register page? Show a success message.
  const params = new URLSearchParams(window.location.search);
  if (params.get("registered") === "1") {
    const successBox = document.getElementById("success-box");
    successBox.textContent = "Account created! You can now log in.";
    successBox.hidden = false;
  }

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    hideErrors();

    const username = loginForm.username.value.trim();
    const password = loginForm.password.value;

    if (!username || !password) {
      showErrors(["Please enter your username and password."]);
      return;
    }

    try {
      const result = await postJson("/api/login", { username, password });
      if (result.ok) {
        window.location.href = "/dashboard";
      } else {
        showErrors(result.data.errors || ["Could not log in."]);
      }
    } catch (err) {
      showErrors(["Could not reach the server. Check your connection and try again."]);
    }
  });
}