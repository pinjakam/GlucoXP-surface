import { useCallback, useEffect, useId, useState, type FormEvent } from "react"
import { createReading, listReadings, type GlucoseReading, type GlucoseUnit } from "../api/glucose"
import { fetchStreak, fetchSummary, type GlucoseSummary } from "../api/stats"
import "./Dashboard.css"

type Theme = "light" | "dark"

type Props = {
  token: string
  name: string
  theme: Theme
  onToggleTheme: () => void
  onSignOut: () => void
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

export default function Dashboard({ token, name, theme, onToggleTheme, onSignOut }: Props) {
  const uid = useId()
  const [readings, setReadings] = useState<GlucoseReading[]>([])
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

  const refresh = useCallback(async () => {
    setLoadError(null)
    const [history, stats, streak] = await Promise.all([
      listReadings(token),
      fetchSummary(token),
      fetchStreak(token),
    ])
    setReadings(history.readings)
    setSummary(stats)
    setStreakDays(streak.streakDays)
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

  const dark = theme === "dark"

  return (
    <div className="dash">
      <header className="dash-bar">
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
        <div className="dash-actions">
          <button
            type="button"
            className="theme-toggle"
            onClick={onToggleTheme}
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
          >
            {dark ? <SunIcon /> : <MoonIcon />}
          </button>
          <button type="button" className="secondary dash-signout" onClick={onSignOut}>
            Sign out
          </button>
        </div>
      </header>

      <div className="dash-intro">
        <h1>Hey, {firstName(name)}.</h1>
        <p className="lede">Log a reading, keep the streak. Stats come from Rally's stats-service.</p>
      </div>

      {loadError ? (
        <p className="form-message is-error" role="alert">
          {loadError}
        </p>
      ) : null}

      <section className="stat-grid" aria-label="Glucose statistics">
        <StatCard label="Readings" value={loading ? "…" : String(summary?.count ?? 0)} />
        <StatCard label="Average" value={loading ? "…" : formatStat(summary?.average)} />
        <StatCard label="Lowest" value={loading ? "…" : formatStat(summary?.min)} />
        <StatCard label="Highest" value={loading ? "…" : formatStat(summary?.max)} />
        <StatCard label="Streak" value={loading ? "…" : `${streakDays ?? 0} day${streakDays === 1 ? "" : "s"}`} xp />
      </section>

      <div className="dash-panels">
        <section className="auth-card dash-card" aria-label="Log glucose">
          <h2>Log glucose</h2>
          <p className="lede">One reading keeps the day honest. +25 XP</p>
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

        <section className="auth-card dash-card" aria-label="Glucose history">
          <h2>History</h2>
          <p className="lede">Newest first, from glucose-service.</p>
          {loading ? <p className="hint">Loading readings…</p> : null}
          {!loading && readings.length === 0 ? (
            <p className="hint">No readings yet. Log the first one to open your streak.</p>
          ) : (
            <ul className="history">
              {readings.map((reading) => (
                <li key={reading.id}>
                  <span>
                    <strong>
                      {reading.value} {unitLabel(reading.unit)}
                    </strong>
                    <small>{formatWhen(reading.measuredAt)}</small>
                    {reading.note ? <small>{reading.note}</small> : null}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}

function formatStat(value: number | undefined) {
  if (value === undefined) return "—"
  return String(value)
}

function StatCard({ label, value, xp }: { label: string; value: string; xp?: boolean }) {
  return (
    <div className="stat-card">
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
      {xp ? <span className="xp">Streak</span> : null}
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
