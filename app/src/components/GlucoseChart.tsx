import { useId, useMemo, useState } from "react"
import type { GlucoseReading, GlucoseUnit } from "../api/glucose"

const MGDL_PER_MMOL = 18.0182
const WIDTH = 640
const HEIGHT = 280
const PAD = { top: 20, right: 20, bottom: 42, left: 52 }

type ChartPoint = {
  id: string
  x: number
  y: number
  value: number
  label: string
  when: string
}

function unitLabel(unit: GlucoseUnit) {
  return unit === "mg_dl" ? "mg/dL" : "mmol/L"
}

function chartUnitFor(readings: GlucoseReading[]): GlucoseUnit {
  const mmol = readings.filter((reading) => reading.unit === "mmol_l").length
  return mmol >= readings.length / 2 ? "mmol_l" : "mg_dl"
}

function asUnit(reading: GlucoseReading, unit: GlucoseUnit) {
  if (reading.unit === unit) return reading.value
  if (unit === "mmol_l") return reading.value / MGDL_PER_MMOL
  return reading.value * MGDL_PER_MMOL
}

function formatValue(value: number, unit: GlucoseUnit) {
  return unit === "mg_dl" ? String(Math.round(value)) : value.toFixed(1)
}

function formatTick(value: number, unit: GlucoseUnit) {
  if (unit === "mg_dl") return String(Math.round(value))
  return Number.isInteger(value) ? String(value) : value.toFixed(1)
}

function formatAxisTime(iso: string, sameDay: boolean) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ""
  return date.toLocaleString(undefined, sameDay ? { timeStyle: "short" } : { month: "short", day: "numeric" })
}

function niceNum(range: number) {
  const exponent = Math.floor(Math.log10(range))
  const fraction = range / 10 ** exponent
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10
  return nice * 10 ** exponent
}

function niceScale(min: number, max: number, tickCount = 4) {
  const span = max - min || 1
  const step = niceNum(span / Math.max(tickCount - 1, 1))
  const start = Math.floor(min / step) * step
  const end = Math.ceil(max / step) * step
  const ticks: number[] = []
  for (let value = start; value <= end + step / 2; value += step) {
    ticks.push(Number(value.toFixed(6)))
  }
  return { min: start, max: end === start ? start + step : end, ticks }
}

export default function GlucoseChart({ readings }: { readings: GlucoseReading[] }) {
  const uid = useId()
  const [activeId, setActiveId] = useState<string | null>(null)

  const chart = useMemo(() => {
    const unit = chartUnitFor(readings)
    const mixed = readings.some((reading) => reading.unit !== unit)
    const sorted = [...readings]
      .filter((reading) => Number.isFinite(reading.value) && !Number.isNaN(new Date(reading.measuredAt).getTime()))
      .sort((a, b) => new Date(a.measuredAt).getTime() - new Date(b.measuredAt).getTime())

    if (sorted.length === 0) return null

    const values = sorted.map((reading) => asUnit(reading, unit))
    const times = sorted.map((reading) => new Date(reading.measuredAt).getTime())
    const scale = niceScale(Math.min(...values), Math.max(...values))
    const tMin = Math.min(...times)
    const tMax = Math.max(...times)
    const innerW = WIDTH - PAD.left - PAD.right
    const innerH = HEIGHT - PAD.top - PAD.bottom
    const sameDay = new Date(tMin).toDateString() === new Date(tMax).toDateString()

    const toX = (time: number) =>
      tMin === tMax ? PAD.left + innerW / 2 : PAD.left + ((time - tMin) / (tMax - tMin)) * innerW
    const toY = (value: number) => PAD.top + (1 - (value - scale.min) / (scale.max - scale.min)) * innerH

    const points: ChartPoint[] = sorted.map((reading, index) => {
      const value = values[index]
      return {
        id: reading.id,
        x: toX(times[index]),
        y: toY(value),
        value,
        label: `${formatValue(value, unit)} ${unitLabel(unit)}`,
        when: formatAxisTime(reading.measuredAt, sameDay),
      }
    })

    const line = points.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`).join(" ")
    const area = `${line} L ${points[points.length - 1].x} ${PAD.top + innerH} L ${points[0].x} ${PAD.top + innerH} Z`

    const xTicks: ChartPoint[] = [points[0]]
    if (points.length > 1) {
      const mid = points[Math.floor((points.length - 1) / 2)]
      const last = points[points.length - 1]
      if (mid.when !== points[0].when && mid.when !== last.when) xTicks.push(mid)
      if (last.id !== points[0].id) xTicks.push(last)
    }

    return { unit, mixed, scale, points, line, area, xTicks, innerH }
  }, [readings])

  if (!chart) return null

  const active = chart.points.find((point) => point.id === activeId) ?? null

  return (
    <figure className="history-chart">
      <figcaption>
        Glucose over time
        <small>
          {chart.mixed ? `Shown as ${unitLabel(chart.unit)}` : unitLabel(chart.unit)} · oldest on the left
        </small>
      </figcaption>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-labelledby={`${uid}-title ${uid}-desc`}
        onMouseLeave={() => setActiveId(null)}
      >
        <title id={`${uid}-title`}>Glucose line chart</title>
        <desc id={`${uid}-desc`}>
          {chart.points.length} reading{chart.points.length === 1 ? "" : "s"} in {unitLabel(chart.unit)}, from{" "}
          {chart.points[0].label} to {chart.points[chart.points.length - 1].label}.
        </desc>
        <defs>
          <linearGradient id={`${uid}-fill`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {chart.scale.ticks.map((tick) => {
          const y = PAD.top + (1 - (tick - chart.scale.min) / (chart.scale.max - chart.scale.min)) * chart.innerH
          return (
            <g key={tick}>
              <line className="chart-grid" x1={PAD.left} y1={y} x2={WIDTH - PAD.right} y2={y} />
              <text className="chart-axis" x={PAD.left - 8} y={y} dy="0.35em" textAnchor="end">
                {formatTick(tick, chart.unit)}
              </text>
            </g>
          )
        })}
        {chart.xTicks.map((point) => (
          <text key={`x-${point.id}`} className="chart-axis" x={point.x} y={HEIGHT - 14} textAnchor="middle">
            {point.when}
          </text>
        ))}
        {chart.points.length > 1 ? <path className="chart-area" d={chart.area} fill={`url(#${uid}-fill)`} /> : null}
        {chart.points.length > 1 ? <path className="chart-line" d={chart.line} /> : null}
        {chart.points.length <= 12
          ? chart.points.map((point) => (
              <text
                key={`v-${point.id}`}
                className="chart-value"
                x={point.x}
                y={point.y - 12}
                textAnchor={point.x < PAD.left + 24 ? "start" : point.x > WIDTH - PAD.right - 24 ? "end" : "middle"}
              >
                {formatValue(point.value, chart.unit)}
              </text>
            ))
          : null}
        {chart.points.map((point) => (
          <circle
            key={point.id}
            className={point.id === active?.id ? "chart-dot is-active" : "chart-dot"}
            cx={point.x}
            cy={point.y}
            r={point.id === active?.id ? 6 : 4.5}
            tabIndex={0}
            role="img"
            aria-label={`${point.label} at ${point.when}`}
            onMouseEnter={() => setActiveId(point.id)}
            onFocus={() => setActiveId(point.id)}
            onBlur={() => setActiveId(null)}
          />
        ))}
        {active ? (
          <g className="chart-tooltip" pointerEvents="none">
            <rect
              x={Math.min(Math.max(active.x - 58, PAD.left), WIDTH - PAD.right - 116)}
              y={Math.max(active.y - 38, 4)}
              width="116"
              height="28"
              rx="8"
            />
            <text
              x={Math.min(Math.max(active.x, PAD.left + 58), WIDTH - PAD.right - 58)}
              y={Math.max(active.y - 38, 4) + 18}
              textAnchor="middle"
            >
              {active.label}
            </text>
          </g>
        ) : null}
      </svg>
    </figure>
  )
}
