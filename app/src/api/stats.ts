import { apiRequest, bearer } from "./http"

const STATS_BASE = "/api/stats"

export type GlucoseSummary = {
  count: number
  average: number
  min: number
  max: number
}

export type GlucoseStreak = {
  streakDays: number
}

export function fetchSummary(token: string): Promise<GlucoseSummary> {
  return apiRequest<GlucoseSummary>(STATS_BASE, "/summary", {
    headers: bearer(token),
  })
}

export function fetchStreak(token: string): Promise<GlucoseStreak> {
  return apiRequest<GlucoseStreak>(STATS_BASE, "/streak", {
    headers: bearer(token),
  })
}
