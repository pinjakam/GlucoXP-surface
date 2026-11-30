import { useEffect, useId, useMemo, useState, type FormEvent } from "react"
import {
  createCarbEntry,
  deleteCarbEntry,
  MEAL_TYPES,
  updateCarbEntry,
  type CarbEntry,
  type MealType,
} from "../api/carbs"
import { getInsulinSettings, type InsulinSettings } from "../api/insulinSettings"
import type { GlucoseReading } from "../api/glucose"
import { estimateInsulin, glucoseToMmol } from "../lib/insulinEstimate"
import "./CarbsInsulin.css"

const XP_PER_LOG = 25

const MEAL_LABELS: Record<MealType, string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snack: "Snack",
  other: "Other",
}

type Props = {
  token: string
  readings: GlucoseReading[]
  entries: CarbEntry[]
  loading: boolean
  onSignOut: () => void
  onChanged: () => Promise<void>
  onOpenProfile: () => void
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

function parsePositive(raw: string): number | null {
  if (!raw.trim()) return null
  const value = Number(raw)
  if (!Number.isFinite(value) || value <= 0) return null
  return value
}

function mealLabel(type: string) {
  return type in MEAL_LABELS ? MEAL_LABELS[type as MealType] : type
}

export default function CarbsInsulin({ token, readings, entries, loading, onSignOut, onChanged, onOpenProfile }: Props) {
  const uid = useId()
  const latestReading = readings[0] ?? null

  const [carbsGrams, setCarbsGrams] = useState("")
  const [mealType, setMealType] = useState<MealType>("lunch")
  const [description, setDescription] = useState("")
  const [eatenAt, setEatenAt] = useState(() => toLocalInputValue(new Date()))
  const [editingId, setEditingId] = useState<string | null>(null)
  const [logError, setLogError] = useState<string | null>(null)
  const [logOk, setLogOk] = useState<string | null>(null)
  const [savingLog, setSavingLog] = useState(false)

  const [calcCarbs, setCalcCarbs] = useState("")
  const [calcGlucose, setCalcGlucose] = useState("")
  const [glucoseMeasuredAt, setGlucoseMeasuredAt] = useState<string | null>(null)
  const [pendingLatest, setPendingLatest] = useState(false)

  const [settings, setSettings] = useState<InsulinSettings | null>(null)
  const [settingsError, setSettingsError] = useState<string | null>(null)

  const [historyError, setHistoryError] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<CarbEntry | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let cancelled = false
    getInsulinSettings(token)
      .then((result) => {
        if (cancelled) return
        setSettings(result.settings)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        if (error instanceof Error && error.name === "401") {
          onSignOut()
          return
        }
        setSettingsError(error instanceof Error ? error.message : "Couldn't load insulin settings.")
      })
    return () => {
      cancelled = true
    }
  }, [onSignOut, token])

  useEffect(() => {
    if (!pendingDelete) return
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !deleting) setPendingDelete(null)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [deleting, pendingDelete])

  const estimate = useMemo(
    () =>
      estimateInsulin({
        carbsGrams: parsePositive(calcCarbs),
        glucoseMmol: parsePositive(calcGlucose),
        icrGramsPerUnit: settings?.icrGramsPerUnit ?? null,
        isfMmolPerUnit: settings?.isfMmolPerUnit ?? null,
        targetGlucoseMmol: settings?.targetGlucoseMmol ?? null,
        glucoseMeasuredAt,
      }),
    [calcCarbs, calcGlucose, glucoseMeasuredAt, settings],
  )

  function handleAuthError(error: unknown) {
    if (error instanceof Error && error.name === "401") {
      onSignOut()
      return true
    }
    return false
  }

  async function onSaveLog(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const grams = parsePositive(carbsGrams)
    if (grams == null) {
      setLogOk(null)
      setLogError("Enter a carbohydrate amount greater than 0 g.")
      return
    }
    const when = new Date(eatenAt)
    if (Number.isNaN(when.getTime())) {
      setLogOk(null)
      setLogError("Pick a valid date and time.")
      return
    }

    setSavingLog(true)
    setLogError(null)
    setLogOk(null)
    try {
      const payload = {
        carbsGrams: grams,
        mealType,
        eatenAt: when.toISOString(),
        description: description.trim(),
      }
      if (editingId) {
        await updateCarbEntry(token, editingId, payload)
        setLogOk("Entry updated.")
      } else {
        await createCarbEntry(token, payload)
        setLogOk(`Logged. That's +${XP_PER_LOG} XP.`)
      }
      setCalcCarbs(String(grams))
      setCarbsGrams("")
      setDescription("")
      setEatenAt(toLocalInputValue(new Date()))
      setEditingId(null)
      await onChanged()
    } catch (error) {
      if (handleAuthError(error)) return
      setLogError(error instanceof Error ? error.message : "Couldn't save that entry.")
    } finally {
      setSavingLog(false)
    }
  }

  function startEdit(entry: CarbEntry) {
    setEditingId(entry.id)
    setCarbsGrams(String(entry.carbsGrams))
    setMealType((MEAL_TYPES as readonly string[]).includes(entry.mealType) ? (entry.mealType as MealType) : "other")
    setDescription(entry.description ?? "")
    setEatenAt(toLocalInputValue(new Date(entry.eatenAt)))
    setLogOk(null)
    setLogError(null)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  function cancelEdit() {
    setEditingId(null)
    setCarbsGrams("")
    setDescription("")
    setEatenAt(toLocalInputValue(new Date()))
  }

  function confirmLatestGlucose() {
    if (!latestReading) return
    try {
      const mmol = glucoseToMmol(latestReading.value, latestReading.unit)
      setCalcGlucose(String(mmol))
      setGlucoseMeasuredAt(latestReading.measuredAt)
      setPendingLatest(false)
    } catch {
      setPendingLatest(false)
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return
    setDeleting(true)
    setHistoryError(null)
    try {
      await deleteCarbEntry(token, pendingDelete.id)
      if (editingId === pendingDelete.id) cancelEdit()
      setPendingDelete(null)
      await onChanged()
    } catch (error) {
      if (handleAuthError(error)) return
      setHistoryError(error instanceof Error ? error.message : "Couldn't delete that entry.")
      setPendingDelete(null)
    } finally {
      setDeleting(false)
    }
  }

  const icrMissing = settings?.icrGramsPerUnit == null || settings.icrGramsPerUnit <= 0

  return (
    <div className="carbs-page">
      <div className="dash-intro">
        <h1>Carbs & Insulin</h1>
        <p className="lede">Log meals and inspect an educational calculation. Insulin settings live on Edit profile. Logging a meal is +{XP_PER_LOG} XP.</p>
      </div>

      <div className="carbs-grid">
        <section className="auth-card dash-card" aria-label="Carbohydrate logging">
          <h2>{editingId ? "Edit carbohydrate entry" : "Carbohydrate logging"}</h2>
          <p className="lede">Grams, meal type, and when you ate. Saved entries can feed the calculator.</p>
          <form className="auth-form" noValidate onSubmit={onSaveLog}>
            <div className="field">
              <label htmlFor={`${uid}-carbs`}>Carbohydrates (g)</label>
              <input
                id={`${uid}-carbs`}
                name="carbsGrams"
                type="number"
                inputMode="decimal"
                min="0.1"
                step="0.1"
                value={carbsGrams}
                onChange={(event) => setCarbsGrams(event.target.value)}
                required
              />
            </div>
            <div className="field">
              <label htmlFor={`${uid}-meal`}>Meal type</label>
              <select id={`${uid}-meal`} name="mealType" value={mealType} onChange={(event) => setMealType(event.target.value as MealType)}>
                {MEAL_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {MEAL_LABELS[type]}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor={`${uid}-desc`}>Meal description (optional)</label>
              <input
                id={`${uid}-desc`}
                name="description"
                type="text"
                maxLength={280}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Pasta, sandwich…"
              />
            </div>
            <div className="field">
              <label htmlFor={`${uid}-eaten`}>Date and time</label>
              <input
                id={`${uid}-eaten`}
                name="eatenAt"
                type="datetime-local"
                value={eatenAt}
                onChange={(event) => setEatenAt(event.target.value)}
                required
              />
            </div>
            <p className={logError ? "form-message is-error" : logOk ? "form-message is-success" : "form-message"} role="status">
              {logError ?? logOk ?? ""}
            </p>
            <div className="carbs-actions">
              <button className="submit" type="submit" disabled={savingLog}>
                {savingLog ? "Saving…" : editingId ? "Update entry" : "Save carbohydrate entry"}
              </button>
              {editingId ? (
                <button type="button" className="secondary" onClick={cancelEdit}>
                  Cancel edit
                </button>
              ) : null}
            </div>
          </form>
        </section>

        <section className="auth-card dash-card" aria-label="Educational insulin calculation">
          <h2>Personalized insulin calculation</h2>
          <p className="lede">Educational breakdown only. Results are not an injection dose.</p>
          <p className="calc-disclaimer">
            <InfoIcon />
            <span>
              This feature is intended for educational and demonstration purposes only. This application is a private
              university project and is not a clinically validated medical device. Calculation results must not be used
              to determine insulin doses or make treatment decisions.
            </span>
          </p>
          <form className="auth-form" noValidate onSubmit={(event) => event.preventDefault()}>
            <div className="field">
              <label htmlFor={`${uid}-calc-carbs`}>Carbohydrates for calculation (g)</label>
              <input
                id={`${uid}-calc-carbs`}
                type="number"
                inputMode="decimal"
                min="0.1"
                step="0.1"
                value={calcCarbs}
                onChange={(event) => setCalcCarbs(event.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor={`${uid}-calc-glucose`}>Current blood glucose (mmol/L)</label>
              <input
                id={`${uid}-calc-glucose`}
                type="number"
                inputMode="decimal"
                min="0.1"
                step="0.1"
                value={calcGlucose}
                onChange={(event) => {
                  setCalcGlucose(event.target.value)
                  setGlucoseMeasuredAt(null)
                  setPendingLatest(false)
                }}
              />
            </div>
            {latestReading ? (
              <div className="latest-glucose">
                <button type="button" className="secondary" onClick={() => setPendingLatest(true)}>
                  Use latest logged glucose
                </button>
                {pendingLatest ? (
                  <div className="latest-confirm">
                    <p>
                      Latest reading: {latestReading.value} {latestReading.unit === "mg_dl" ? "mg/dL" : "mmol/L"} at{" "}
                      {formatWhen(latestReading.measuredAt)}. Confirm it is still relevant before using it.
                    </p>
                    <div className="carbs-actions">
                      <button type="button" className="submit" onClick={confirmLatestGlucose}>
                        This reading is relevant
                      </button>
                      <button type="button" className="secondary" onClick={() => setPendingLatest(false)}>
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : null}
                {glucoseMeasuredAt ? (
                  <p className="hint">Using a logged value from {formatWhen(glucoseMeasuredAt)}.</p>
                ) : null}
              </div>
            ) : (
              <p className="hint">No glucose readings yet. Enter a current value in mmol/L, or log glucose from Home.</p>
            )}
          </form>

          {settingsError ? (
            <p className="form-message is-error" role="alert">
              {settingsError}
            </p>
          ) : null}
          {icrMissing ? (
            <p className="settings-nudge">
              Carbohydrate coverage needs your insulin-to-carbohydrate ratio.{" "}
              <button type="button" className="text-btn" onClick={onOpenProfile}>
                Add it in Edit profile
              </button>
            </p>
          ) : null}

          <div className="estimate-card">
            <p className="estimate-kicker">Educational calculation — not a dose</p>
            <dl className="estimate-facts">
              <div>
                <dt>Carbohydrates</dt>
                <dd>{estimate.carbsGrams != null ? `${estimate.carbsGrams} g` : "—"}</dd>
              </div>
              <div>
                <dt>Blood glucose</dt>
                <dd>{estimate.glucoseMmol != null ? `${estimate.glucoseMmol} mmol/L` : "—"}</dd>
              </div>
              <div>
                <dt>ICR</dt>
                <dd>{estimate.parameters.icrGramsPerUnit != null ? `${estimate.parameters.icrGramsPerUnit} g/U` : "Not saved"}</dd>
              </div>
              <div>
                <dt>ISF</dt>
                <dd>
                  {estimate.parameters.isfMmolPerUnit != null ? `${estimate.parameters.isfMmolPerUnit} mmol/L per U` : "Not saved"}
                </dd>
              </div>
              <div>
                <dt>Target</dt>
                <dd>
                  {estimate.parameters.targetGlucoseMmol != null ? `${estimate.parameters.targetGlucoseMmol} mmol/L` : "Not saved"}
                </dd>
              </div>
            </dl>
            <div className="estimate-block">
              <h3>Carbohydrate coverage</h3>
              {estimate.carbohydrateCoverage.available ? (
                <>
                  <p className="estimate-units">{estimate.carbohydrateCoverage.educationalUnits} educational units</p>
                  <p>{estimate.carbohydrateCoverage.formula}</p>
                  <p>{estimate.carbohydrateCoverage.explanation}</p>
                </>
              ) : (
                <>
                  <p>{estimate.carbohydrateCoverage.explanation}</p>
                  <ul>
                    {estimate.carbohydrateCoverage.blockers.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
            <div className="estimate-block">
              <h3>Glucose correction</h3>
              {estimate.glucoseCorrection.available ? (
                <>
                  <p className="estimate-units">{estimate.glucoseCorrection.educationalUnits} educational units</p>
                  <p>{estimate.glucoseCorrection.formula}</p>
                  <p>{estimate.glucoseCorrection.explanation}</p>
                </>
              ) : (
                <>
                  <p>{estimate.glucoseCorrection.explanation}</p>
                  <ul>
                    {estimate.glucoseCorrection.blockers.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
            <div className="estimate-block">
              <h3>Limitations</h3>
              <ul>
                {estimate.limitations.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </div>

      <section className="auth-card dash-card dash-page" aria-label="Carbohydrate history">
        <h2>Carbohydrate history</h2>
        <p className="lede">Newest first. Editing keeps the same log; deleting removes the +{XP_PER_LOG} XP.</p>
        {historyError ? (
          <p className="form-message is-error" role="alert">
            {historyError}
          </p>
        ) : null}
        {loading ? <p className="hint">Loading entries…</p> : null}
        {!loading && entries.length === 0 ? (
          <p className="hint">No carbohydrate entries yet. Log a meal above to start this list.</p>
        ) : (
          <ul className="history">
            {entries.map((entry) => (
              <li key={entry.id}>
                <span>
                  <strong className="history-value">
                    {entry.carbsGrams} g · {mealLabel(entry.mealType)}
                    <button type="button" className="history-delete" aria-label={`Edit ${entry.carbsGrams} g entry`} onClick={() => startEdit(entry)}>
                      <EditIcon />
                    </button>
                    <button
                      type="button"
                      className="history-delete"
                      aria-label={`Delete ${entry.carbsGrams} g entry`}
                      onClick={() => {
                        setHistoryError(null)
                        setPendingDelete(entry)
                      }}
                    >
                      <TrashIcon />
                    </button>
                  </strong>
                  <small>{formatWhen(entry.eatenAt)}</small>
                  {entry.description ? <small>{entry.description}</small> : null}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {pendingDelete ? (
        <div
          className="confirm-scrim"
          role="presentation"
          onClick={() => {
            if (!deleting) setPendingDelete(null)
          }}
        >
          <div
            className="auth-card confirm-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={`${uid}-carb-delete-title`}
            aria-describedby={`${uid}-carb-delete-copy`}
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id={`${uid}-carb-delete-title`}>Delete this entry?</h2>
            <p id={`${uid}-carb-delete-copy`} className="lede">
              {pendingDelete.carbsGrams} g ({mealLabel(pendingDelete.mealType)}) from {formatWhen(pendingDelete.eatenAt)}.
              This also removes the +{XP_PER_LOG} XP.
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
        </div>
      ) : null}
    </div>
  )
}

function InfoIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 11v5M12 8v.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

function EditIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path
        d="M5 16.2V19h2.8L18 8.8 15.2 6 5 16.2Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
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
