# GlucoXP

A personal logging app for glucose readings and meals, plus a simple educational insulin calculation.

This is a university project, not a medical device. Calculation results must not be used to decide insulin doses or treatment.

## What you can do

- **Sign up and sign in.** Each account keeps its own readings, meals, and insulin settings. The session uses a JWT from auth-service.
- **Try the interface.** Opens a guest preview with in-memory data. Nothing is saved, and the API is not called. Refresh clears the visit.
- **Log glucose.** Save a value (mmol/L or mg/dL), time, and optional note. Home shows averages, min/max, a streak, daily goals, and XP. Each glucose or meal log gives +25 XP in the UI.
- **History.** Newest readings first, with a line chart of glucose over time. You can delete a reading after confirmation.
- **Carbs & Insulin.** Log carbohydrates (grams, meal type, optional description, time). History can be edited or deleted. Logged grams can be reused in the educational calculator.
- **Educational insulin calculation.** Uses your carbs, a current or latest glucose value, and settings you save yourself. It shows carbohydrate coverage and glucose correction as separate parts. Missing values are explained, never guessed. Nothing calculated here is stored as an insulin dose.
- **Edit profile.** Change the display name shown on this device. Email comes from the signed-in account. Optional insulin settings live here: insulin-to-carbohydrate ratio (needed for carb coverage), insulin sensitivity factor, and target glucose (both optional, used only for correction).

Password reset is not connected. Sign in with the password you registered.

## How it is built

The UI is a React app in `app/` (Vite + TypeScript). It talks to an API gateway on port **8080**. In development, Vite proxies `/api` to that gateway. Set `VITE_API_PROXY_TARGET` in `app/` if the gateway is not `http://localhost:8080`.

The backend is a small set of Docker services:

| Piece | Role |
|--------|------|
| **Gateway** (nginx) | Single public entry point. Routes `/api/auth`, `/api/glucose`, and `/api/stats`. Health check: `/health`. |
| **auth-service** | Register, login, JWT tokens, and the current user. Own Postgres database (`postgres-users`). |
| **glucose-service** | Glucose readings, carbohydrate entries, and insulin settings. Own Postgres database (`postgres-glucose`). Data is always scoped to the signed-in user. Carbs and insulin settings are under `/api/glucose`. |
| **stats-service** | Summary and streak. Reads glucose data over HTTP from glucose-service. It has no database of its own. |

Auth and glucose databases are separate on purpose. Stats never writes health data; it only computes numbers for the dashboard. Auth, glucose, and stats share `JWT_SECRET` and verify tokens themselves.

The same backend images run locally with Docker Compose and on Rahti. Only the gateway is public on Rahti. Auth, glucose, stats, and the two databases stay on internal Service names.

```
Browser → gateway:8080 → auth-service / glucose-service / stats-service
stats-service → glucose-service:3002
auth-service → postgres-users
glucose-service → postgres-glucose
```

## Repository layout

| Path | Contents |
|------|----------|
| `app/` | React frontend |
| `gateway/` | nginx API gateway |
| `services/auth-service/` | Authentication service |
| `services/glucose-service/` | Glucose, carbs, and insulin settings |
| `services/stats-service/` | Dashboard summary and streak |
| `deploy/rahti/` | Rahti manifests and deploy script |
| `docker-compose.yml` | Local backend stack |

## Run locally

You need [Docker Desktop](https://www.docker.com/products/docker-desktop/) and [Node.js](https://nodejs.org/) (LTS).

From the project root, start the API and databases:

```powershell
docker compose up -d --build
```

Then start the web app:

```powershell
cd app
npm install
npm run dev
```

Open **http://localhost:5173**. Stop the app with `Ctrl+C`. Stop the backend with `docker compose down` from the project root.

To confirm the services talk to each other, register through the gateway, save a glucose reading, then request the summary. The summary is computed by stats-service from glucose-service data:

```powershell
$register = Invoke-RestMethod -Method Post -Uri http://localhost:8080/api/auth/register -ContentType "application/json" -Body '{"email":"demo@example.com","password":"password1","displayName":"Demo"}'
$token = $register.accessToken
Invoke-RestMethod -Method Post -Uri http://localhost:8080/api/glucose/readings -Headers @{ Authorization = "Bearer $token" } -ContentType "application/json" -Body '{"value":6.4,"unit":"mmol_l","measuredAt":"2026-12-18T00:00:00.000Z"}'
Invoke-RestMethod -Uri http://localhost:8080/api/stats/summary -Headers @{ Authorization = "Bearer $token" }
```

Use a new email if `demo@example.com` is already registered.
