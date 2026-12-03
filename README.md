# GlucoXP

A personal logging app for glucose readings and meals, plus a simple educational insulin calculation.

This is a university project, not a medical device. Calculation results must not be used to decide insulin doses or treatment.

## What you can do

- **Sign up and sign in.** Each account keeps its own readings, meals, and insulin settings.
- **Log glucose.** Save a value (mmol/L or mg/dL), time, and optional note. Home shows averages, min/max, a streak, and daily goals. Each glucose or meal log gives +25 XP.
- **History.** Newest readings first, with a line chart of glucose over time. You can delete a reading (with confirmation).
- **Carbs & Insulin.** Log carbohydrates (grams, meal type, optional description, time). History can be edited or deleted. Logged grams can be reused in the educational calculator.
- **Educational insulin calculation.** Uses your carbs, a current or latest glucose value, and settings you save yourself. It shows carbohydrate coverage and glucose correction as separate parts. Missing values are explained, never guessed. Nothing calculated here is stored as an insulin dose.
- **Edit profile.** Change your display name. Optional insulin settings live here: insulin-to-carbohydrate ratio (needed for carb coverage), insulin sensitivity factor, and target glucose (both optional, used only for correction).

## How it is built

The UI is a React app in `app/` (Vite + TypeScript). It talks to an API gateway on port **8080**. In development, Vite proxies `/api` to that gateway.

The backend is a small set of Docker services:

| Piece | Role |
|--------|------|
| **Gateway** (nginx) | Single entry point. Routes `/api/auth`, `/api/glucose`, and `/api/stats`. |
| **auth-service** | Register, login, JWT tokens, user profile. Own Postgres database. |
| **glucose-service** | Glucose readings, carbohydrate entries, insulin settings. Own Postgres database. Data is always scoped to the signed-in user. |
| **stats-service** | Summary and streak. Reads glucose data over HTTP from glucose-service; it has no database of its own. |

Auth and glucose databases are separate on purpose. Stats never writes health data; it only computes numbers for the dashboard.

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

## Dev (always after a new branch merge):

- git checkout main
- git pull origin main