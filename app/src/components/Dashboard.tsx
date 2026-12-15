import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react"
import { listCarbEntries, type CarbEntry } from "../api/carbs"
import {
  createReading,
  deleteReading,
  listReadings,
  type GlucoseReading,
  type GlucoseUnit,
} from "../api/glucose"
import { fetchStreak, fetchSummary, type GlucoseSummary } from "../api/stats"
import { gsap, prefersReducedMotion, useGSAP } from "../lib/motion"
import CarbsInsulin from "./CarbsInsulin"
import ConfirmScrim from "./ConfirmScrim"
import GlucoseChart from "./GlucoseChart"
import InsulinSettingsForm from "./InsulinSettingsForm"
import "./Dashboard.css"

const XP_PER_READING = 25
const XP_PER_LEVEL = 500
const PAGES = ["home", "history", "carbs", "profile"] as const

type Theme = "light" | "dark"
type Page = (typeof PAGES)[number]

type Props = {
  token: string
  name: string
  email: string
  preview?: boolean
  theme: Theme
  onToggleTheme: () => void
  onSignOut: () => void
  onUpdateName: (name: string) => void
}

function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || name
}

function pad(value: number) {
  return String(value).padStart(2, "0")
}

function toLocalInputValue(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function formatWhen(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  })
}

function unitLabel(unit: string) {
  return unit === "mg_dl" ? "mg/dL" : "mmol/L"
}

function localDayKey(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ""
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function todayKey() {
  const date = new Date()
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function xpFromReadings(count: number) {
  const totalXp = count * XP_PER_READING
  const level = Math.floor(totalXp / XP_PER_LEVEL) + 1
  const xpInLevel = totalXp % XP_PER_LEVEL
  return { totalXp, level, xpInLevel }
}

export default function Dashboard({
  token,
  name,
  email,
  preview = false,
  theme,
  onToggleTheme,
  onSignOut,
  onUpdateName,
}: Props) {
  const uid = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const pageDir = useRef(0)
  const pageGen = useRef(0)
  const targetPage = useRef<Page>("home")
  const [page, setPage] = useState<Page>("home")
  const [readings, setReadings] = useState<GlucoseReading[]>([])
  const [carbEntries, setCarbEntries] = useState<CarbEntry[]>([])
  const [summary, setSummary] = useState<GlucoseSummary | null>(null)
  const [streakDays, setStreakDays] = useState<number | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const [value, setValue] = useState("")
  const [unit, setUnit] = useState<GlucoseUnit>("mmol_l")
  const [note, setNote] = useState("")
  const [measuredAt, setMeasuredAt] = useState(() => toLocalInputValue(new Date()))
  const [formError, setFormError] = useState<string | null>(null)
  const [formOk, setFormOk] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [profileName, setProfileName] = useState(name)
  const [profileOk, setProfileOk] = useState<string | null>(null)
  const [profileError, setProfileError] = useState<string | null>(null)
  const [openInsulinSettings, setOpenInsulinSettings] = useState(false)

  const [pendingDelete, setPendingDelete] = useState<GlucoseReading | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [historyError, setHistoryError] = useState<string | null>(null)

  useEffect(() => {
    setProfileName(name)
  }, [name])

  useGSAP(() => {
    const root = rootRef.current
    if (!root || prefersReducedMotion()) return
    gsap.from(root, {
      opacity: 0,
      y: 20,
      duration: 0.45,
      ease: "power3.out",
      clearProps: "opacity,transform",
    })
  }, { scope: rootRef })

  useGSAP(() => {
    const shell = stageRef.current
    if (!shell || pageDir.current === 0 || prefersReducedMotion()) return
    const dir = pageDir.current
    gsap.fromTo(
      shell,
      { opacity: 0, x: 28 * dir },
      { opacity: 1, x: 0, duration: 0.4, ease: "power3.out", overwrite: "auto", clearProps: "transform,opacity" },
    )
  }, { dependencies: [page], scope: stageRef })

  function openPage(next: Page) {
    if (next === targetPage.current) return
    targetPage.current = next
    const shell = stageRef.current
    if (!shell || prefersReducedMotion()) {
      setPage(next)
      return
    }
    const id = ++pageGen.current
    gsap.killTweensOf(shell)
    if (next === page) {
      gsap.to(shell, {
        opacity: 1,
        x: 0,
        duration: 0.28,
        ease: "power3.out",
        overwrite: "auto",
        clearProps: "transform,opacity",
      })
      return
    }
    const dir = PAGES.indexOf(next) >= PAGES.indexOf(page) ? 1 : -1
    pageDir.current = dir
    gsap.to(shell, {
      opacity: 0,
      x: -18 * dir,
      duration: 0.16,
      ease: "power2.in",
      overwrite: "auto",
      onComplete: () => {
        if (id !== pageGen.current) return
        setPage(next)
      },
    })
  }

  const refresh = useCallback(async () => {
    setLoadError(null)
    const [history, stats, streak, carbs] = await Promise.all([
      listReadings(token),
      fetchSummary(token),
      fetchStreak(token),
      listCarbEntries(token),
    ])
    setReadings(history.readings)
    setSummary(stats)
    setStreakDays(streak.streakDays)
    setCarbEntries(carbs.entries)
  }, [token])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    refresh()
      .catch((error: unknown) => {
        if (cancelled) return
        const status = error instanceof Error ? error.name : ""
        if (status === "401") {
          onSignOut()
          return
        }
        setLoadError(error instanceof Error ? error.message : "Couldn't load your dashboard.")
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [onSignOut, refresh])

  useEffect(() => {
    if (!pendingDelete) return
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !deleting) setPendingDelete(null)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [deleting, pendingDelete])

  async function confirmDelete() {
    if (!pendingDelete) return
    setDeleting(true)
    setHistoryError(null)
    try {
      await deleteReading(token, pendingDelete.id)
      setPendingDelete(null)
      await refresh()
    } catch (error) {
      const status = error instanceof Error ? error.name : ""
      if (status === "401") {
        onSignOut()
        return
      }
      setHistoryError(error instanceof Error ? error.message : "Couldn't delete that reading.")
      setPendingDelete(null)
    } finally {
      setDeleting(false)
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsed = Number(value)
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setFormOk(null)
      setFormError("Enter a glucose value greater than 0.")
      return
    }
    const measured = new Date(measuredAt)
    if (Number.isNaN(measured.getTime())) {
      setFormOk(null)
      setFormError("Pick a valid date and time.")
      return
    }

    setSaving(true)
    setFormError(null)
    setFormOk(null)
    try {
      await createReading(token, {
        value: parsed,
        unit,
        measuredAt: measured.toISOString(),
        note: note.trim() || undefined,
      })
      setValue("")
      setNote("")
      setMeasuredAt(toLocalInputValue(new Date()))
      setFormOk("Logged. That's +25 XP.")
      await refresh()
    } catch (error) {
      const status = error instanceof Error ? error.name : ""
      if (status === "401") {
        onSignOut()
        return
      }
      setFormError(error instanceof Error ? error.message : "Couldn't save that reading.")
    } finally {
      setSaving(false)
    }
  }

  function onSaveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next = profileName.trim()
    if (next.length < 2) {
      setProfileOk(null)
      setProfileError("Name needs at least 2 characters.")
      return
    }
    onUpdateName(next)
    setProfileError(null)
    setProfileOk(preview ? "Name kept for this visit only." : "Display name updated on this device.")
  }

  const dark = theme === "dark"
  const { totalXp, level, xpInLevel } = xpFromReadings((summary?.count ?? readings.length) + carbEntries.length)
  const xpPercent = (xpInLevel / XP_PER_LEVEL) * 100
  const todayCount = readings.filter((reading) => localDayKey(reading.measuredAt) === todayKey()).length
  const todayMeals = carbEntries.filter((entry) => localDayKey(entry.eatenAt) === todayKey()).length
  const goals = [
    {
      id: "log-one",
      label: "Log at least one reading today",
      detail: `${Math.min(todayCount, 1)} / 1`,
      done: todayCount >= 1,
    },
    {
      id: "log-three",
      label: "Hit three checks today",
      detail: `${Math.min(todayCount, 3)} / 3`,
      done: todayCount >= 3,
    },
    {
      id: "log-meal",
      label: "Log a meal today",
      detail: `${Math.min(todayMeals, 1)} / 1`,
      done: todayMeals >= 1,
    },
    {
      id: "streak",
      label: "Keep the streak alive",
      detail: todayCount >= 1 ? `${streakDays ?? 0} day streak` : "Log today to keep it",
      done: todayCount >= 1,
    },
  ]

  return (
    <div className="dash" ref={rootRef}>
      <header className="dash-bar">
        <button type="button" className="mark dash-home" onClick={() => openPage("home")}>
          GlucoXP
        </button>
        <div className="dash-actions">
          <nav className="dash-nav" aria-label="App">
            <button type="button" aria-current={page === "home" ? "page" : undefined} onClick={() => openPage("home")}>
              Home
            </button>
            <button
              type="button"
              aria-current={page === "history" ? "page" : undefined}
              onClick={() => openPage("history")}
            >
              History
            </button>
            <button
              type="button"
              aria-current={page === "carbs" ? "page" : undefined}
              onClick={() => openPage("carbs")}
            >
              Carbs & Insulin
            </button>
            <button
              type="button"
              aria-current={page === "profile" ? "page" : undefined}
              onClick={() => {
                setOpenInsulinSettings(false)
                openPage("profile")
              }}
            >
              Edit profile
            </button>
          </nav>
          <button
            type="button"
            className="theme-toggle"
            onClick={onToggleTheme}
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
          >
            {dark ? <SunIcon /> : <MoonIcon />}
          </button>
          <button type="button" className="secondary dash-signout" onClick={onSignOut}>
            {preview ? "Leave preview" : "Sign out"}
          </button>
        </div>
      </header>

      {preview ? (
        <p className="preview-banner" role="status">
          Preview. Logs, meals, and settings stay in this browser tab until you refresh or leave. Nothing is saved to
          an account.
        </p>
      ) : null}

      {loadError ? (
        <p className="form-message is-error" role="alert">
          {loadError}
        </p>
      ) : null}

      <div className="dash-stage" ref={stageRef}>
      {page === "home" ? (
        <>
          <div className="dash-intro">
            <h1>Hey, {firstName(name)}.</h1>
            <p className="lede">Log a reading, keep the streak.</p>
          </div>

          <section className="xp-card" aria-label="XP progress">
            <div className="xp-head">
              <p className="xp-level">Level {loading ? "…" : level}</p>
              <p className="xp-count">
                {loading ? "…" : `${xpInLevel} / ${XP_PER_LEVEL} XP`}
                <span> · {loading ? "…" : `${totalXp} total`}</span>
              </p>
            </div>
            <div
              className="xp-track"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={XP_PER_LEVEL}
              aria-valuenow={loading ? 0 : xpInLevel}
              aria-label="XP toward next level"
            >
              <div className="xp-fill" style={{ width: loading ? "0%" : `${xpPercent}%` }} />
            </div>
            <p className="hint">Every glucose reading or meal log is +{XP_PER_READING} XP. The bar resets every {XP_PER_LEVEL} points.</p>
          </section>

          <section className="stat-grid" aria-label="Glucose statistics">
            <StatCard label="Readings" value={loading ? "…" : String(summary?.count ?? 0)} />
            <StatCard label="Average" value={loading ? "…" : formatStat(summary?.average)} />
            <StatCard label="Lowest" value={loading ? "…" : formatStat(summary?.min)} />
            <StatCard label="Highest" value={loading ? "…" : formatStat(summary?.max)} />
            <StatCard label="Streak" value={loading ? "…" : `${streakDays ?? 0} day${streakDays === 1 ? "" : "s"}`} />
          </section>

          <div className="dash-panels">
            <section className="auth-card dash-card" aria-label="Log glucose">
              <h2>Log glucose</h2>
              <p className="lede">One reading keeps the day honest. +{XP_PER_READING} XP</p>
              <form className="auth-form" noValidate onSubmit={onSubmit}>
                <div className="field">
                  <label htmlFor={`${uid}-value`}>Value</label>
                  <input
                    id={`${uid}-value`}
                    name="value"
                    type="number"
                    inputMode="decimal"
                    min="0.1"
                    step="0.1"
                    value={value}
                    onChange={(event) => setValue(event.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor={`${uid}-unit`}>Unit</label>
                  <select
                    id={`${uid}-unit`}
                    name="unit"
                    value={unit}
                    onChange={(event) => setUnit(event.target.value as GlucoseUnit)}
                  >
                    <option value="mmol_l">mmol/L</option>
                    <option value="mg_dl">mg/dL</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor={`${uid}-when`}>Measured at</label>
                  <input
                    id={`${uid}-when`}
                    name="measuredAt"
                    type="datetime-local"
                    value={measuredAt}
                    onChange={(event) => setMeasuredAt(event.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor={`${uid}-note`}>Note (optional)</label>
                  <input
                    id={`${uid}-note`}
                    name="note"
                    type="text"
                    maxLength={280}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder="Fasting, after meal…"
                  />
                </div>
                <p className={formError ? "form-message is-error" : formOk ? "form-message is-success" : "form-message"} role="status">
                  {formError ?? formOk ?? ""}
                </p>
                <button className="submit" type="submit" disabled={saving}>
                  {saving ? "Saving…" : "Save reading"}
                </button>
              </form>
            </section>

            <section className="auth-card dash-card" aria-label="Daily goals">
              <h2>Daily goals</h2>
              <p className="lede">Small checks. Same day, same XP.</p>
              <ul className="goals">
                {goals.map((goal) => (
                  <li key={goal.id} className={goal.done ? "is-done" : undefined}>
                    <span className="goal-check" aria-hidden="true">
                      {goal.done ? "✓" : ""}
                    </span>
                    <span>
                      <strong>{goal.label}</strong>
                      <small>{goal.detail}</small>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </>
      ) : null}

      {page === "carbs" ? (
        <CarbsInsulin
          token={token}
          readings={readings}
          entries={carbEntries}
          loading={loading}
          onSignOut={onSignOut}
          onChanged={refresh}
          onOpenProfile={() => {
            setOpenInsulinSettings(true)
            openPage("profile")
          }}
        />
      ) : null}

      {page === "history" ? (
        <section className="auth-card dash-card dash-page" aria-label="Glucose history">
          <h1>History</h1>
          <p className="lede">Newest first. Every reading is +{XP_PER_READING} XP.</p>
          {historyError ? (
            <p className="form-message is-error" role="alert">
              {historyError}
            </p>
          ) : null}
          {loading ? <p className="hint">Loading readings…</p> : null}
          {!loading && readings.length === 0 ? (
            <p className="hint">No readings yet. Log the first one from Home to open your streak.</p>
          ) : (
            <div className="history-layout">
              <ul className="history">
                {readings.map((reading) => (
                  <li key={reading.id}>
                    <span>
                      <strong className="history-value">
                        {reading.value} {unitLabel(reading.unit)}
                        <button
                          type="button"
                          className="history-delete"
                          aria-label={`Delete ${reading.value} ${unitLabel(reading.unit)} reading`}
                          onClick={() => {
                            setHistoryError(null)
                            setPendingDelete(reading)
                          }}
                        >
                          <TrashIcon />
                        </button>
                      </strong>
                      <small>{formatWhen(reading.measuredAt)}</small>
                      {reading.note ? <small>{reading.note}</small> : null}
                    </span>
                  </li>
                ))}
              </ul>
              <GlucoseChart readings={readings} />
            </div>
          )}
        </section>
      ) : null}

      {page === "profile" ? (
        <div className="profile-layout">
          <section className="auth-card dash-card dash-page dash-profile" aria-label="Edit profile">
            <h1>Edit profile</h1>
            <p className="lede">
              {preview
                ? "The name only changes for this visit. There is no account behind this preview."
                : "Name shows on the dashboard. Email comes from your account."}
            </p>
            <form className="auth-form" noValidate onSubmit={onSaveProfile}>
              <div className="field">
                <label htmlFor={`${uid}-profile-name`}>Display name</label>
                <input
                  id={`${uid}-profile-name`}
                  name="displayName"
                  type="text"
                  autoComplete="name"
                  value={profileName}
                  onChange={(event) => {
                    setProfileName(event.target.value)
                    setProfileOk(null)
                  }}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor={`${uid}-profile-email`}>{preview ? "Account" : "Email"}</label>
                <input id={`${uid}-profile-email`} type={preview ? "text" : "email"} value={email} readOnly />
              </div>
              <p className={profileError ? "form-message is-error" : profileOk ? "form-message is-success" : "form-message"} role="status">
                {profileError ?? profileOk ?? ""}
              </p>
              <button className="submit" type="submit">
                Save name
              </button>
            </form>
          </section>
          <InsulinSettingsForm
            token={token}
            preview={preview}
            onSignOut={onSignOut}
            scrollIntoView={openInsulinSettings}
          />
        </div>
      ) : null}
      </div>

      {pendingDelete ? (
        <ConfirmScrim
          onDismiss={() => {
            if (!deleting) setPendingDelete(null)
          }}
        >
          <div
            className="auth-card confirm-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={`${uid}-delete-title`}
            aria-describedby={`${uid}-delete-copy`}
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id={`${uid}-delete-title`}>Delete this reading?</h2>
            <p id={`${uid}-delete-copy`} className="lede">
              {pendingDelete.value} {unitLabel(pendingDelete.unit)} from {formatWhen(pendingDelete.measuredAt)}. This
              also removes the +{XP_PER_READING} XP.
            </p>
            <div className="confirm-actions">
              <button type="button" className="secondary" disabled={deleting} onClick={() => setPendingDelete(null)}>
                Cancel
              </button>
              <button type="button" className="submit confirm-delete" disabled={deleting} onClick={() => void confirmDelete()}>
                {deleting ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </ConfirmScrim>
      ) : null}
    </div>
  )
}

function formatStat(value: number | undefined) {
  if (value === undefined) return "—"
  return String(value)
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="stat-card">
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
    </div>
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

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path
        d="M5 7h14M10 7V5h4v2M8 7v12a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M10 11v6M14 11v6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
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
