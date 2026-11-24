import { config } from "../config";
import { HttpError } from "../lib/httpError";

export type GlucoseReading = {
  id: string;
  userId: string;
  value: number;
  unit: string;
  measuredAt: string;
  note: string | null;
  createdAt: string;
};

const PAGE_SIZE = 200;

type ReadingsResponse = {
  readings?: GlucoseReading[];
};

function isReading(value: unknown): value is GlucoseReading {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  return typeof row.value === "number" && typeof row.measuredAt === "string";
}

async function glucoseFetch(path: string, init: RequestInit = {}): Promise<Response> {
  try {
    return await fetch(`${config.glucoseServiceUrl}${path}`, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(init.headers ?? {}),
      },
    });
  } catch {
    throw new HttpError(503, "glucose_unreachable", "glucose-service is unavailable.");
  }
}

export async function pingGlucoseService(): Promise<boolean> {
  try {
    const response = await fetch(`${config.glucoseServiceUrl}/health`);
    return response.ok;
  } catch {
    return false;
  }
}

export async function listAllReadings(accessToken: string): Promise<GlucoseReading[]> {
  const readings: GlucoseReading[] = [];
  let offset = 0;

  for (;;) {
    const response = await glucoseFetch(`/readings?limit=${PAGE_SIZE}&offset=${offset}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (response.status === 401) {
      throw new HttpError(401, "invalid_token", "Invalid or expired access token.");
    }
    if (!response.ok) {
      throw new HttpError(502, "glucose_error", "glucose-service rejected the readings request.");
    }

    const body = (await response.json()) as ReadingsResponse;
    const page = Array.isArray(body.readings) ? body.readings.filter(isReading) : [];
    readings.push(...page);

    if (page.length < PAGE_SIZE) {
      break;
    }
    offset += PAGE_SIZE;
  }

  return readings;
}
