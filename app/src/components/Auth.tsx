import { useEffect, useId, useRef, useState, type FormEvent, type RefObject } from "react"
import { fetchCurrentUser, loginAccount, registerAccount } from "../api/auth"
import "./Auth.css"

type Mode = "login" | "signup"
type Theme = "light" | "dark"
type Field = "name" | "email" | "password" | "confirm"
type Tone = "error" | "success" | "info"

type Session = {
  token: string
  name: string
  email: string
}

type FormMessage = {
  tone: Tone
  text: string
}

const KEYS = {
  session: "rally-session",
  theme: "rally-theme",
  remember: "rally-remember-email",
}

const QUESTS = [
  {
    title: "Log glucose",
    detail: "One reading keeps the day honest.",
    reward: "+25 XP",
  },
  {
    title: "Diary note",
    detail: "How the day actually felt.",
    reward: "+15 XP",
  },
  {
    title: "Catch a reminder",
    detail: "Show up when Rally nudges you.",
    reward: "Streak +1",
  },
]

function readTheme(): Theme {
  try {
    const stored = localStorage.getItem(KEYS.theme)
    if (stored === "dark" || stored === "light") return stored
  } catch {
    /* private mode */
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

function readRememberedEmail() {
  try {
    return localStorage.getItem(KEYS.remember) ?? ""
  } catch {
    return ""
  }
}

function persist(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(KEYS.session)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== "object") return null
    const session = parsed as Record<string, unknown>
    if (
      typeof session.token !== "string" ||
      typeof session.name !== "string" ||
      typeof session.email !== "string"
    ) {
      return null
    }
    return { token: session.token, name: session.name, email: session.email }
  } catch {
    return null
  }
}

function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || name
}

export default function Auth() {
  const uid = useId()
  const messageId = `${uid}-message`
  const nameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const confirmRef = useRef<HTMLInputElement>(null)

  const [theme, setTheme] = useState<Theme>(readTheme)
  const [mode, setMode] = useState<Mode>("login")
  const [session, setSession] = useState<Session | null>(readSession)
  const [name, setName] = useState("")
  const [email, setEmail] = useState(readRememberedEmail)
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [remember, setRemember] = useState(() => readRememberedEmail().length > 0)
  const [invalid, setInvalid] = useState<Field | null>(null)
  const [message, setMessage] = useState<FormMessage | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    persist(KEYS.theme, theme)
  }, [theme])

  useEffect(() => {
    const stored = readSession()
    if (!stored) return
    let cancelled = false
    fetchCurrentUser(stored.token)
      .then(({ user }) => {
        if (cancelled) return
        const next = { token: stored.token, name: user.displayName, email: user.email }
        persist(KEYS.session, JSON.stringify(next))
        setSession(next)
      })
      .catch(() => {
        if (cancelled) return
        try {
          localStorage.removeItem(KEYS.session)
        } catch {
          /* ignore */
        }
        setSession(null)
      })
    return () => {
      cancelled = true
    }
  }, [])

  function switchMode(next: Mode) {
    setMode(next)
    setInvalid(null)
    setMessage(null)
  }

  function fail(field: Field, text: string) {
    setInvalid(field)
    setMessage({ tone: "error", text })
    const refs = { name: nameRef, email: emailRef, password: passwordRef, confirm: confirmRef }
    refs[field].current?.focus()
  }

  function clearInvalid(field: Field) {
    setInvalid((current) => (current === field ? null : current))
    if (invalid === field) setMessage(null)
  }

  function openSession(next: Session) {
    if (!persist(KEYS.session, JSON.stringify(next))) {
      setMessage({ tone: "error", text: "Couldn't keep you signed in in this browser." })
      return
    }
    setPassword("")
    setConfirm("")
    setSession(next)
  }

  function signOut() {
    try {
      localStorage.removeItem(KEYS.session)
    } catch {
      /* ignore */
    }
    setSession(null)
    setPassword("")
    setConfirm("")
    setInvalid(null)
    setMessage(null)
    setMode("login")
  }

  function onForgot() {
    const trimmed = email.trim()
    if (!isEmail(trimmed)) {
      fail("email", "Enter your email first.")
      return
    }
    setInvalid(null)
    setMessage({
      tone: "info",
      text: "Password reset isn't connected yet. Sign in with your Rally password.",
    })
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedEmail = email.trim().toLowerCase()
    const trimmedName = name.trim()

    if (mode === "signup" && trimmedName.length < 2) {
      fail("name", "Add the name you want Rally to use.")
      return
    }
    if (!isEmail(trimmedEmail)) {
      fail("email", "Enter a valid email address.")
      return
    }
    if (password.length < 8) {
      fail("password", "Use at least 8 characters.")
      return
    }

    if (mode === "signup" && password !== confirm) {
      fail("confirm", "Those passwords don't match.")
      return
    }

    setBusy(true)
    setInvalid(null)
    setMessage(null)

    try {
      const result =
        mode === "signup"
          ? await registerAccount({
              email: trimmedEmail,
              password,
              displayName: trimmedName,
            })
          : await loginAccount({ email: trimmedEmail, password })

      if (remember) persist(KEYS.remember, result.user.email)
      else {
        try {
          localStorage.removeItem(KEYS.remember)
        } catch {
          /* ignore */
        }
      }

      openSession({
        token: result.accessToken,
        name: result.user.displayName,
        email: result.user.email,
      })
    } catch (error) {
      const text = error instanceof Error ? error.message : "Couldn't reach the auth service."
      const lower = text.toLowerCase()
      if (lower.includes("email already")) fail("email", text)
      else if (lower.includes("name")) fail("name", text)
      else if (lower.includes("password") || lower.includes("match")) fail("password", text)
      else setMessage({ tone: "error", text })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-page" data-theme={theme}>
      <main className="auth-layout">
        <header className="narrow-logo">
          <Mark />
        </header>
        <section className="brand" aria-label="About Rally">
          <Mark />
          <p className="brand-title">Show up. Stack the days.</p>
          <p className="brand-lead">
            Glucose checks, diary notes, and reminders become streaks and badges.
            Taking care of yourself counts as progress.
          </p>
          <ul className="quests">
            {QUESTS.map((quest) => (
              <li key={quest.title} className="quest">
                <span>
                  <strong>{quest.title}</strong>
                  <small>{quest.detail}</small>
                </span>
                <span className="xp">{quest.reward}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="auth-card" aria-label={session ? "Signed in" : "Account"}>
          <div className="card-toolbar">
            {session ? null : (
              <div className="mode-switch" role="tablist" aria-label="Account action">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "login"}
                  onClick={() => switchMode("login")}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "signup"}
                  onClick={() => switchMode("signup")}
                >
                  Create account
                </button>
              </div>
            )}
            <ThemeToggle theme={theme} onToggle={() => setTheme(theme === "dark" ? "light" : "dark")} />
          </div>

          {session ? (
            <div className="signed-in">
              <h1>Hey, {firstName(session.name)}.</h1>
              <p className="lede">
                You're in. Log a glucose reading to open your streak — that's 25 XP.
              </p>
              <ul className="next-steps">
                {QUESTS.map((quest) => (
                  <li key={quest.title}>
                    <span>{quest.title}</span>
                    <span className="xp">{quest.reward}</span>
                  </li>
                ))}
              </ul>
              <p className="hint">Signed in with your Rally account.</p>
              <button type="button" className="secondary" onClick={signOut}>
                Sign out
              </button>
            </div>
          ) : (
            <form className="auth-form" noValidate onSubmit={onSubmit}>
              <h1>{mode === "login" ? "Welcome back" : "Create your account"}</h1>
              <p className="lede">
                {mode === "login"
                  ? "Pick up your streak where you left it."
                  : "Make a profile. Your first glucose log is worth 25 XP."}
              </p>

              {mode === "signup" ? (
                <TextField
                  id={`${uid}-name`}
                  name="name"
                  label="Name"
                  type="text"
                  value={name}
                  autoComplete="name"
                  invalid={invalid === "name"}
                  describedBy={messageId}
                  inputRef={nameRef}
                  onChange={(value) => {
                    setName(value)
                    clearInvalid("name")
                  }}
                />
              ) : null}

              <TextField
                id={`${uid}-email`}
                name="email"
                label="Email"
                type="email"
                value={email}
                autoComplete="email"
                invalid={invalid === "email"}
                describedBy={messageId}
                inputRef={emailRef}
                onChange={(value) => {
                  setEmail(value)
                  clearInvalid("email")
                }}
              />

              <PasswordField
                id={`${uid}-password`}
                name="password"
                label="Password"
                value={password}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                invalid={invalid === "password"}
                describedBy={messageId}
                inputRef={passwordRef}
                onChange={(value) => {
                  setPassword(value)
                  clearInvalid("password")
                }}
              />

              {mode === "signup" ? (
                <PasswordField
                  id={`${uid}-confirm`}
                  name="confirm"
                  label="Confirm password"
                  value={confirm}
                  autoComplete="new-password"
                  invalid={invalid === "confirm"}
                  describedBy={messageId}
                  inputRef={confirmRef}
                  onChange={(value) => {
                    setConfirm(value)
                    clearInvalid("confirm")
                  }}
                />
              ) : null}

              {mode === "login" ? (
                <div className="form-row">
                  <label className="remember">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(event) => setRemember(event.target.checked)}
                    />
                    Remember me
                  </label>
                  <button type="button" className="text-btn" onClick={onForgot}>
                    Forgot password?
                  </button>
                </div>
              ) : (
                <p className="hint">Use at least 8 characters.</p>
              )}

              <p
                id={messageId}
                className={message ? `form-message is-${message.tone}` : "form-message"}
                role="status"
                aria-live="polite"
              >
                {message?.text ?? ""}
              </p>

              <button className="submit" type="submit" disabled={busy}>
                {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
              </button>
            </form>
          )}
        </section>
      </main>
    </div>
  )
}

function Mark() {
  return (
    <p className="mark">
      <span className="mark-icon" aria-hidden="true">
        <svg viewBox="0 0 32 32" width="20" height="20">
          <path
            d="M7 23V15M16 23V8M25 23V13"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      </span>
      Rally
    </p>
  )
}

function ThemeToggle({ theme, onToggle }: { theme: Theme; onToggle: () => void }) {
  const dark = theme === "dark"
  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={onToggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Light mode" : "Dark mode"}
    >
      {dark ? <SunIcon /> : <MoonIcon />}
    </button>
  )
}

function TextField({
  id,
  name,
  label,
  type,
  value,
  autoComplete,
  invalid,
  describedBy,
  inputRef,
  onChange,
}: {
  id: string
  name: string
  label: string
  type: "text" | "email"
  value: string
  autoComplete: string
  invalid: boolean
  describedBy: string
  inputRef: RefObject<HTMLInputElement | null>
  onChange: (value: string) => void
}) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        ref={inputRef}
        id={id}
        name={name}
        type={type}
        value={value}
        autoComplete={autoComplete}
        autoCapitalize={type === "email" ? "none" : undefined}
        spellCheck={type === "email" ? false : undefined}
        aria-invalid={invalid}
        aria-describedby={invalid ? describedBy : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  )
}

function PasswordField({
  id,
  name,
  label,
  value,
  autoComplete,
  invalid,
  describedBy,
  inputRef,
  onChange,
}: {
  id: string
  name: string
  label: string
  value: string
  autoComplete: string
  invalid: boolean
  describedBy: string
  inputRef: RefObject<HTMLInputElement | null>
  onChange: (value: string) => void
}) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="control">
        <input
          ref={inputRef}
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          value={value}
          autoComplete={autoComplete}
          aria-invalid={invalid}
          aria-describedby={invalid ? describedBy : undefined}
          onChange={(event) => onChange(event.target.value)}
        />
        <button
          type="button"
          className="reveal"
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      </div>
    </div>
  )
}

function EyeIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <circle cx="12" cy="12" r="2.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  )
}

function EyeOffIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d="M3 3l18 18M10.5 6.2A10.7 10.7 0 0 1 12 6c6.5 0 10 6 10 6a17 17 0 0 1-3.2 3.8M6.1 6.8C3.6 8.5 2 12 2 12s3.5 6 10 6c1.3 0 2.5-.2 3.6-.7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  )
}

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <circle cx="12" cy="12" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        d="M16 3.2A8.5 8.5 0 1 0 20.8 14 7 7 0 0 1 16 3.2Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  )
}
