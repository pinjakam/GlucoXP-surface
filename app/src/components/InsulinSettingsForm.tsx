import { useCallback, useEffect, useId, useState, type FormEvent } from "react"
import {
  deleteInsulinSettings,
  getInsulinSettings,
  saveInsulinSettings,
  type InsulinSettings,
} from "../api/insulinSettings"
import "./InsulinSettingsForm.css"

type Props = {
  token: string
  preview?: boolean
  onSignOut: () => void
  scrollIntoView?: boolean
}

function parsePositive(raw: string): number | null {
  if (!raw.trim()) return null
  const value = Number(raw)
  if (!Number.isFinite(value) || value <= 0) return null
  return value
}

export default function InsulinSettingsForm({ token, preview = false, onSignOut, scrollIntoView = false }: Props) {
  const uid = useId()
  const [settings, setSettings] = useState<InsulinSettings | null>(null)
  const [icr, setIcr] = useState("")
  const [isf, setIsf] = useState("")
  const [target, setTarget] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  const applySettings = useCallback((next: InsulinSettings | null) => {
    setSettings(next)
    setIcr(next?.icrGramsPerUnit != null ? String(next.icrGramsPerUnit) : "")
    setIsf(next?.isfMmolPerUnit != null ? String(next.isfMmolPerUnit) : "")
    setTarget(next?.targetGlucoseMmol != null ? String(next.targetGlucoseMmol) : "")
  }, [])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    getInsulinSettings(token)
      .then((result) => {
        if (cancelled) return
        applySettings(result.settings)
      })
      .catch((caught: unknown) => {
        if (cancelled) return
        if (caught instanceof Error && caught.name === "401") {
          onSignOut()
          return
        }
        setError(caught instanceof Error ? caught.message : "Couldn't load insulin settings.")
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [applySettings, onSignOut, token])

  useEffect(() => {
    if (!scrollIntoView) return
    document.getElementById("insulin-settings")?.scrollIntoView({ behavior: "smooth", block: "start" })
  }, [scrollIntoView])

  async function onSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextIcr = icr.trim() ? parsePositive(icr) : null
    const nextIsf = isf.trim() ? parsePositive(isf) : null
    const nextTarget = target.trim() ? parsePositive(target) : null
    if (icr.trim() && nextIcr == null) {
      setOk(null)
      setError("Insulin-to-carbohydrate ratio must be greater than 0.")
      return
    }
    if (isf.trim() && nextIsf == null) {
      setOk(null)
      setError("Insulin sensitivity factor must be greater than 0.")
      return
    }
    if (target.trim() && nextTarget == null) {
      setOk(null)
      setError("Target blood glucose must be greater than 0.")
      return
    }

    setSaving(true)
    setError(null)
    setOk(null)
    try {
      const result = await saveInsulinSettings(token, {
        icrGramsPerUnit: nextIcr,
        isfMmolPerUnit: nextIsf,
        targetGlucoseMmol: nextTarget,
      })
      applySettings(result.settings)
      setOk(preview ? "Settings kept for this visit only." : "Settings saved for this account.")
    } catch (caught) {
      if (caught instanceof Error && caught.name === "401") {
        onSignOut()
        return
      }
      setError(caught instanceof Error ? caught.message : "Couldn't save settings.")
    } finally {
      setSaving(false)
    }
  }

  async function onClear() {
    setSaving(true)
    setError(null)
    setOk(null)
    try {
      await deleteInsulinSettings(token)
      applySettings(null)
      setOk("Saved settings removed.")
    } catch (caught) {
      if (caught instanceof Error && caught.name === "401") {
        onSignOut()
        return
      }
      setError(caught instanceof Error ? caught.message : "Couldn't remove settings.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <section
      id="insulin-settings"
      className="auth-card dash-card dash-page dash-profile"
      aria-label="Personal insulin settings"
    >
      <h2>Personal insulin settings</h2>
      <p className="lede">Optional. Used only for the educational calculation on Carbs & Insulin.</p>
      {loading ? <p className="hint">Loading settings…</p> : null}
      <form className="auth-form" noValidate onSubmit={onSave}>
        <div className="field">
          <label htmlFor={`${uid}-icr`} title="How many grams of carbohydrates one unit of insulin covers.">
            Insulin-to-carbohydrate ratio (g per unit)
          </label>
          <input
            id={`${uid}-icr`}
            type="number"
            inputMode="decimal"
            min="0.1"
            step="0.1"
            value={icr}
            onChange={(event) => setIcr(event.target.value)}
          />
          <p className="hint">
            Describes how many grams of carbohydrates one unit of insulin covers. Required for carbohydrate coverage.
          </p>
        </div>
        <div className="field">
          <label htmlFor={`${uid}-isf`} title="How much one unit of insulin is expected to lower blood glucose.">
            Insulin sensitivity factor (mmol/L per unit)
          </label>
          <input
            id={`${uid}-isf`}
            type="number"
            inputMode="decimal"
            min="0.1"
            step="0.1"
            value={isf}
            onChange={(event) => setIsf(event.target.value)}
          />
          <p className="hint">Describes how much one unit of insulin is expected to lower blood glucose. Optional.</p>
        </div>
        <div className="field">
          <label htmlFor={`${uid}-target`} title="The reference glucose level used when considering glucose correction.">
            Target blood glucose (mmol/L)
          </label>
          <input
            id={`${uid}-target`}
            type="number"
            inputMode="decimal"
            min="0.1"
            step="0.1"
            value={target}
            onChange={(event) => setTarget(event.target.value)}
          />
          <p className="hint">The reference glucose level used when considering glucose correction. Optional.</p>
        </div>
        <p className={error ? "form-message is-error" : ok ? "form-message is-success" : "form-message"} role="status">
          {error ?? ok ?? ""}
        </p>
        <div className="settings-actions">
          <button className="submit" type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save settings"}
          </button>
          {settings ? (
            <button type="button" className="secondary" disabled={saving} onClick={() => void onClear()}>
              Remove saved settings
            </button>
          ) : null}
        </div>
      </form>
    </section>
  )
}
