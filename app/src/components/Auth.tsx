import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type ReactNode, type RefObject } from "react"
import { fetchCurrentUser, loginAccount, registerAccount } from "../api/auth"
import { isPreviewToken, PREVIEW_TOKEN, resetPreviewStore } from "../api/preview"
import SugarBlob from "../characters/SugarBlob"
import { gsap, prefersReducedMotion, useGSAP } from "../lib/motion"
import "./Auth.css"
import Dashboard from "./Dashboard.tsx"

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
  session: "glucoxp-session",
  theme: "glucoxp-theme",
  remember: "glucoxp-remember-email",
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
    detail: "Show up when GlucoXP nudges you.",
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
      typeof session.email !== "string" ||
      isPreviewToken(session.token)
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

export default function Auth() {
  const uid = useId()
  const messageId = `${uid}-message`
  const nameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const confirmRef = useRef<HTMLInputElement>(null)

  const [theme, setTheme] = useState<Theme>(readTheme)
  const [mode, setMode] = useState<Mode>("login")
  const [panel, setPanel] = useState<Mode>("login")
  const [session, setSession] = useState<Session | null>(readSession)
  const stageRef = useRef<HTMLDivElement>(null)
  const switchRef = useRef<HTMLDivElement>(null)
  const pillRef = useRef<HTMLSpanElement>(null)
  const incoming = useRef<{ from: number; direction: number } | null>(null)
  const modeGen = useRef(0)
  const pillAnimate = useRef(false)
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

  useGSAP(() => {
    if (session) return
    const root = switchRef.current
    const pill = pillRef.current
    if (!root || !pill) return
    const selected = root.querySelector<HTMLButtonElement>(`[data-mode="${mode}"]`)
    if (!selected) return
    const rootBox = root.getBoundingClientRect()
    const box = selected.getBoundingClientRect()
    gsap.to(pill, {
      x: box.left - rootBox.left,
      y: box.top - rootBox.top,
      width: box.width,
      height: box.height,
      duration: pillAnimate.current && !prefersReducedMotion() ? 0.42 : 0,
      ease: "power3.out",
      overwrite: "auto",
    })
    const onResize = () => {
      const nextRoot = switchRef.current
      const nextPill = pillRef.current
      const nextSelected = nextRoot?.querySelector<HTMLButtonElement>(`[data-mode="${mode}"]`)
      if (!nextRoot || !nextPill || !nextSelected) return
      const nextRootBox = nextRoot.getBoundingClientRect()
      const nextBox = nextSelected.getBoundingClientRect()
      gsap.set(nextPill, {
        x: nextBox.left - nextRootBox.left,
        y: nextBox.top - nextRootBox.top,
        width: nextBox.width,
        height: nextBox.height,
      })
    }
    window.addEventListener("resize", onResize)
    return () => window.removeEventListener("resize", onResize)
  }, { dependencies: [mode, session] })

  useGSAP(() => {
    const shell = stageRef.current
    const spec = incoming.current
    if (!shell || !spec) return
    shell.style.height = "auto"
    const to = shell.offsetHeight
    gsap.fromTo(
      shell,
      { height: spec.from, opacity: 0, y: 14 * spec.direction },
      {
        height: to,
        opacity: 1,
        y: 0,
        duration: 0.45,
        ease: "power3.out",
        overwrite: "auto",
        onComplete: () => {
          incoming.current = null
          shell.classList.remove("is-animating")
          gsap.set(shell, { clearProps: "height,transform,opacity" })
        },
      },
    )
  }, { dependencies: [panel] })

  function switchMode(next: Mode) {
    setInvalid(null)
    setMessage(null)
    if (next === mode) return
    pillAnimate.current = true
    setMode(next)
    const shell = stageRef.current
    if (!shell || prefersReducedMotion()) {
      setPanel(next)
      return
    }
    const id = ++modeGen.current
    gsap.killTweensOf(shell)
    if (next === panel) {
      incoming.current = null
      shell.classList.remove("is-animating")
      gsap.to(shell, {
        opacity: 1,
        y: 0,
        duration: 0.3,
        ease: "power3.out",
        overwrite: "auto",
        onStart: () => {
          shell.style.height = "auto"
        },
        onComplete: () => {
          gsap.set(shell, { clearProps: "height,transform,opacity" })
        },
      })
      return
    }
    const direction = next === "signup" ? 1 : -1
    gsap.to(shell, {
      opacity: 0,
      y: -12 * direction,
      duration: 0.16,
      ease: "power2.in",
      overwrite: "auto",
      onComplete: () => {
        if (id !== modeGen.current) return
        const from = shell.offsetHeight
        shell.style.height = `${from}px`
        shell.classList.add("is-animating")
        incoming.current = { from, direction }
        setPanel(next)
      },
    })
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

  function startPreview() {
    resetPreviewStore()
    setPassword("")
    setConfirm("")
    setInvalid(null)
    setMessage(null)
    setSession({
      token: PREVIEW_TOKEN,
      name: "Guest",
      email: "Not signed in",
    })
  }

  const signOut = useCallback(() => {
    resetPreviewStore()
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
    setPanel("login")
    pillAnimate.current = false
  }, [])

  function onForgot() {
    const trimmed = email.trim()
    if (!isEmail(trimmed)) {
      fail("email", "Enter your email first.")
      return
    }
    setInvalid(null)
    setMessage({
      tone: "info",
      text: "Password reset isn't connected yet. Sign in with your GlucoXP password.",
    })
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedEmail = email.trim().toLowerCase()
    const trimmedName = name.trim()

    if (panel === "signup" && trimmedName.length < 2) {
      fail("name", "Add the name you want GlucoXP to use.")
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

    if (panel === "signup" && password !== confirm) {
      fail("confirm", "Those passwords don't match.")
      return
    }

    setBusy(true)
    setInvalid(null)
    setMessage(null)

    try {
      const result =
        panel === "signup"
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
      {session ? (
        <Dashboard
          token={session.token}
          name={session.name}
          email={session.email}
          preview={isPreviewToken(session.token)}
          theme={theme}
          onToggleTheme={() => setTheme(theme === "dark" ? "light" : "dark")}
          onSignOut={signOut}
          onUpdateName={(displayName) => {
            const next = { ...session, name: displayName }
            if (!isPreviewToken(session.token)) persist(KEYS.session, JSON.stringify(next))
            setSession(next)
          }}
        />
      ) : (
      <AuthLayout>
        <header className="narrow-logo">
          <Mark />
        </header>
        <section className="brand" aria-label="About GlucoXP">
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

        <section className="auth-card" aria-label="Account">
          <div className="card-toolbar">
              <div className="mode-switch" role="tablist" aria-label="Account action" ref={switchRef}>
                <span className="mode-pill" ref={pillRef} aria-hidden="true" />
                <button
                  type="button"
                  role="tab"
                  data-mode="login"
                  aria-selected={mode === "login"}
                  onClick={() => switchMode("login")}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  role="tab"
                  data-mode="signup"
                  aria-selected={mode === "signup"}
                  onClick={() => switchMode("signup")}
                >
                  Create account
                </button>
              </div>
            <ThemeToggle theme={theme} onToggle={() => setTheme(theme === "dark" ? "light" : "dark")} />
          </div>

            <div className="mode-stage" ref={stageRef}>
            <form className="auth-form" noValidate onSubmit={onSubmit}>
              <h1>{panel === "login" ? "Welcome back" : "Create your account"}</h1>
              <p className="lede">
                {panel === "login"
                  ? "Pick up your streak where you left it."
                  : "Make a profile. Your first glucose log is worth 25 XP."}
              </p>

              {panel === "signup" ? (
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
                autoComplete={panel === "signup" ? "new-password" : "current-password"}
                invalid={invalid === "password"}
                describedBy={messageId}
                inputRef={passwordRef}
                onChange={(value) => {
                  setPassword(value)
                  clearInvalid("password")
                }}
              />

              {panel === "signup" ? (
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

              {panel === "login" ? (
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
                {busy ? "Please wait…" : panel === "login" ? "Sign in" : "Create account"}
              </button>
            </form>
            </div>
            <div className="preview-gate">
              <p className="hint">Look around without an account. Nothing is saved, and the API stays unused.</p>
              <button type="button" className="secondary" onClick={startPreview}>
                Try the interface
              </button>
            </div>
        </section>
      </AuthLayout>
      )}
    </div>
  )
}

function AuthLayout({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null)
  useGSAP(() => {
    const layout = ref.current
    if (!layout || prefersReducedMotion()) return
    gsap.from(layout.querySelectorAll(".narrow-logo, .brand, .auth-card"), {
      opacity: 0,
      y: 22,
      duration: 0.55,
      ease: "power3.out",
      stagger: 0.07,
      clearProps: "opacity,transform",
    })
  }, { scope: ref })

  return (
    <main ref={ref} className="auth-layout">
      {children}
    </main>
  )
}

function Mark() {
  return (
    <div className="mark">
      <SugarBlob className="sugar-blob-auth" />
      GlucoXP
    </div>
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
