export function initAuthDom() {
  const card = document.getElementById("auth-card");
  const title = document.getElementById("auth-title");
  const modeToggle = document.getElementById("auth-mode-toggle");
  const rememberSlider = document.getElementById("remember-slider");
  const rememberLabel = document.getElementById("remember-label");
  const form = document.getElementById("flip");
  const emailInput = document.getElementById("auth-email");
  const passwordInput = document.getElementById("auth-password");
  const confirmInput = document.getElementById("auth-confirm");
  const submitLabel = document.getElementById("auth-submit-label");
  const formMessage = document.getElementById("form-message");
  const forgotBtn = document.getElementById("forgot-password");
  const pwdToggle = document.getElementById("pwd-toggle");
  const themeToggle = document.getElementById("theme-toggle");

  if (!card || !title || !modeToggle) {
    return;
  }

  const LOGIN_TITLE = 'LO<span class="high">G</span>IN';
  const SIGNUP_TITLE = 'SI<span class="high">G</span>N UP';
  const STORAGE_THEME = "razorux-demo-theme";
  const STORAGE_REMEMBER = "razorux-demo-remember-email";

  let isSignup = false;
  let pwdVisible = false;

  function setMessage(text, type) {
    if (!formMessage) {
      return;
    }
    formMessage.textContent = text;
    formMessage.classList.remove("is-error", "is-success", "is-info");
    if (type) {
      formMessage.classList.add(`is-${type}`);
    }
  }

  function clearFieldErrors() {
    [emailInput, passwordInput, confirmInput].forEach((el) => {
      if (el) {
        el.classList.remove("is-invalid");
      }
    });
  }

  function markInvalid(el) {
    if (el) {
      el.classList.add("is-invalid");
      el.focus();
    }
  }

  function setMode(signup) {
    isSignup = signup;
    card.classList.toggle("is-signup", isSignup);
    title.innerHTML = isSignup ? SIGNUP_TITLE : LOGIN_TITLE;
    modeToggle.textContent = isSignup ? "Sign in" : "Sign up";
    if (submitLabel) {
      submitLabel.textContent = isSignup ? "Sign Up" : "Sign In";
    }
    if (passwordInput) {
      passwordInput.autocomplete = isSignup ? "new-password" : "current-password";
    }
    if (confirmInput) {
      confirmInput.hidden = !isSignup;
      confirmInput.required = isSignup;
      if (!isSignup) {
        confirmInput.value = "";
      }
    }
    setMessage("");
    clearFieldErrors();
  }

  function toggleMode() {
    setMode(!isSignup);
  }

  modeToggle.addEventListener("click", toggleMode);
  modeToggle.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      toggleMode();
    }
  });

  function toggleRememberVisual() {
    if (!rememberSlider) {
      return;
    }
    const on = rememberSlider.classList.toggle("is-on");
    rememberSlider.setAttribute("aria-checked", on ? "true" : "false");
  }

  if (rememberSlider) {
    rememberSlider.addEventListener("click", toggleRememberVisual);
    rememberSlider.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        toggleRememberVisual();
      }
    });
  }

  if (rememberLabel) {
    rememberLabel.addEventListener("click", toggleRememberVisual);
  }

  function togglePasswordVisibility() {
    if (!passwordInput || !pwdToggle) {
      return;
    }
    pwdVisible = !pwdVisible;
    passwordInput.type = pwdVisible ? "text" : "password";
    const icon = pwdToggle.querySelector("i");
    if (icon) {
      icon.className = pwdVisible ? "fa-solid fa-eye-slash" : "fa-solid fa-eye";
    }
    pwdToggle.setAttribute(
      "aria-label",
      pwdVisible ? "Hide password" : "Show password",
    );
    pwdToggle.title = pwdVisible ? "Hide password" : "Show password";
  }

  if (pwdToggle) {
    pwdToggle.addEventListener("click", togglePasswordVisibility);
  }

  function validateForm() {
    clearFieldErrors();
    setMessage("");

    const email = emailInput?.value.trim() ?? "";
    const password = passwordInput?.value ?? "";
    const confirm = confirmInput?.value ?? "";

    if (!email || !emailInput.checkValidity()) {
      markInvalid(emailInput);
      setMessage("Enter a valid email address.", "error");
      return false;
    }

    if (password.length < 8) {
      markInvalid(passwordInput);
      setMessage("Password must be at least 8 characters.", "error");
      return false;
    }

    if (isSignup && password !== confirm) {
      markInvalid(confirmInput);
      setMessage("Passwords do not match.", "error");
      return false;
    }

    return true;
  }

  function simulateAuth() {
    const submitBtn = document.getElementById("auth-submit");
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.classList.add("is-loading");
    }

    window.setTimeout(() => {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.classList.remove("is-loading");
      }

      const rememberOn = rememberSlider?.classList.contains("is-on");
      if (rememberOn && emailInput) {
        try {
          localStorage.setItem(STORAGE_REMEMBER, emailInput.value.trim());
        } catch {
          /* ignore quota / private mode */
        }
      } else {
        try {
          localStorage.removeItem(STORAGE_REMEMBER);
        } catch {
          /* ignore */
        }
      }

      if (isSignup) {
        setMessage("Account created. You can sign in now.", "success");
        setMode(false);
        if (passwordInput) {
          passwordInput.value = "";
        }
      } else {
        setMessage("Signed in. Welcome back.", "success");
      }
    }, 650);
  }

  if (form) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!validateForm()) {
        return;
      }
      simulateAuth();
    });
  }

  if (forgotBtn) {
    forgotBtn.addEventListener("click", () => {
      const email = emailInput?.value.trim();
      if (!email || !emailInput.checkValidity()) {
        markInvalid(emailInput);
        setMessage("Enter your email first, then try forgot password.", "info");
        return;
      }
      setMessage(`Reset link sent to ${email}.`, "success");
    });
  }

  function applyTheme(dark) {
    document.body.classList.toggle("theme-dark", dark);
    if (themeToggle) {
      themeToggle.classList.toggle("is-on", dark);
      themeToggle.setAttribute("aria-label", dark ? "Switch to light mode" : "Toggle dark mode");
    }
    try {
      localStorage.setItem(STORAGE_THEME, dark ? "dark" : "light");
    } catch {
      /* ignore */
    }
  }

  function readStoredTheme() {
    try {
      return localStorage.getItem(STORAGE_THEME);
    } catch {
      return null;
    }
  }

  const storedTheme = readStoredTheme();
  if (storedTheme === "dark") {
    applyTheme(true);
  } else if (storedTheme === "light") {
    applyTheme(false);
  } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
    applyTheme(true);
  }

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      applyTheme(!document.body.classList.contains("theme-dark"));
    });
  }

  try {
    const remembered = localStorage.getItem(STORAGE_REMEMBER);
    if (remembered && emailInput) {
      emailInput.value = remembered;
      rememberSlider?.classList.add("is-on");
      rememberSlider?.setAttribute("aria-checked", "true");
    }
  } catch {
    /* ignore */
  }

  setMode(false);
}
