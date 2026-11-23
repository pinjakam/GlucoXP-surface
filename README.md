# Healthcare-Vite

A **React** web app built with **Vite** and **TypeScript**. This guide assumes you are new to React. It covers setup, every command you need, how the project is laid out, and how to use browser and editor dev tools day to day.

---

## What you are working with (short glossary)

| Term | What it means here |
|------|-------------------|
| **React** | A JavaScript library for building UIs from reusable **components** (pieces of screen + logic). |
| **Vite** | Dev server and build tool: fast local preview, hot reload when you save files. |
| **TypeScript** | JavaScript with **types**; catches many mistakes before you run the app. |
| **npm** | Node’s package manager: installs libraries and runs scripts (`dev`, `build`, etc.). |
| **HMR** | Hot Module Replacement — Vite updates the page when you save, often without a full refresh. |
| **Oxlint** | Fast linter that flags suspicious or inconsistent code (`npm run lint`). |

The runnable app lives in the **`app/`** folder. Run all commands below from there unless noted.

---

## Prerequisites

1. **Node.js** (LTS recommended, e.g. 20.x or 22.x)  
   - Check: `node -v`  
   - Install: [https://nodejs.org](https://nodejs.org) (npm is included)

2. **Git** (optional but recommended for this repo)  
   - Check: `git --version`

3. **A code editor** — **Cursor** or **VS Code** work well with this stack.

4. **A modern browser** — Chrome, Edge, or Firefox for dev tools and React extensions.

---

## First-time setup

Open a terminal in the project root, then:

```powershell
cd app
npm install
npm run dev
```

- `npm install` — downloads dependencies listed in `app/package.json` into `app/node_modules/` (ignored by git).
- `npm run dev` — starts the Vite dev server.

Vite prints a local URL, usually:

**http://localhost:5173**

Open that in your browser. Leave the terminal running while you develop; stop the server with `Ctrl+C`.

---

## All npm scripts (run from `app/`)

| Command | What it does |
|---------|----------------|
| `npm run dev` | Development server + HMR. Use this while coding. |
| `npm run build` | Type-checks with TypeScript, then builds optimized static files into `app/dist/`. |
| `npm run preview` | Serves the production build locally (run `build` first). Checks that deploy output works. |
| `npm run lint` | Runs Oxlint on the project; fix reported issues before committing. |

Examples:

```powershell
cd app
npm run dev
npm run lint
npm run build
npm run preview
```

There is a small `package.json` at the repo root; **the app scripts are only in `app/package.json`**. Always `cd app` first.

---

## Project layout

```
Healthcare-VIte/
├── README.md                 ← this guide
├── .gitignore
└── app/                      ← the React app (work here)
    ├── index.html            ← single HTML shell; Vite injects your JS here
    ├── package.json          ← dependencies and scripts
    ├── vite.config.ts        ← Vite + React plugin config
    ├── tsconfig.json         ← TypeScript settings
    ├── .oxlintrc.json        ← lint rules
    └── src/
        ├── main.tsx          ← entry: mounts React onto #root
        ├── App.tsx           ← root React component
        ├── App.css
        ├── index.css         ← global styles
        └── components/       ← feature UI pieces (e.g. Auth.tsx)
```

**How a page loads**

1. Browser loads `index.html`.
2. It runs `/src/main.tsx`.
3. `main.tsx` renders `<App />` into `<div id="root">`.
4. `App.tsx` (and its children) define what you see.

---

## React basics (enough to start editing)

### Components

A component is a function that returns **JSX** (HTML-like syntax in TypeScript):

```tsx
export default function Hello() {
  return <p>Hello</p>
}
```

Use a component inside another:

```tsx
import Hello from './Hello'

export default function App() {
  return (
    <main>
      <Hello />
    </main>
  )
}
```

This project uses **`.tsx`** for components (TypeScript + JSX).

### Props (data passed into a component)

```tsx
type GreetingProps = { name: string }

export function Greeting({ name }: GreetingProps) {
  return <p>Hello, {name}</p>
}
```

### State (data that changes over time)

```tsx
import { useState } from 'react'

export function Counter() {
  const [count, setCount] = useState(0)
  return (
    <button type="button" onClick={() => setCount(count + 1)}>
      Clicks: {count}
    </button>
  )
}
```

Rules that Oxlint enforces for you:

- Only call hooks like `useState` at the **top level** of a component (not inside loops/conditions).
- Component names should start with a **capital letter**.

### CSS

- **Global**: `src/index.css`
- **Per component**: e.g. `Auth.css` imported in `Auth.tsx` — `import './Auth.css'`

### Adding a new screen or feature (typical flow)

1. Create `app/src/components/MyFeature.tsx` (+ optional `MyFeature.css`).
2. Import and use it from `App.tsx` or a parent component.
3. Save — Vite should refresh the browser.
4. Run `npm run lint` and fix any warnings.

Official learning path (free): [React docs — Learn](https://react.dev/learn).

---

## Vite dev workflow

| Action | What happens |
|--------|----------------|
| Save a `.tsx` / `.css` file | HMR updates the browser; state may be preserved when possible. |
| Syntax error | Error overlay in the browser + message in the terminal. |
| Change `vite.config.ts` | Restart `npm run dev` (stop with `Ctrl+C`, start again). |
| New npm package | Stop dev server → `npm install <package>` → `npm run dev` again. |

Dev server defaults: port **5173**. If the port is busy, Vite picks another and prints it in the terminal.

Config file: `app/vite.config.ts` (React plugin enabled).

---

## Browser developer tools

Open with **F12** or **Ctrl+Shift+I** (Mac: **Cmd+Option+I**).

### Elements (Inspector)

- Inspect HTML/CSS; see which rules apply.
- Useful for spacing, colors, and layout bugs.
- Remember: React controls the DOM — change **source** in `src/`, not only live edits in DevTools (live edits disappear on refresh).

### Console

- **`console.log('debug', value)`** in your code → output here.
- Red messages are runtime errors; click the stack trace to jump to the file (with source maps enabled by Vite).

### Network

- See API calls, images, and failed requests (status 404, 500, CORS errors).
- Use when hooking up backend or healthcare APIs later.

### Application (Chrome/Edge)

- Local storage, session storage, cookies — useful once you add login or preferences.

### React Developer Tools (install extension)

- [Chrome / Edge](https://chrome.google.com/webstore/detail/react-developer-tools/fmkadmapgofadopljbjfkapdkoienihi)  
- [Firefox](https://addons.mozilla.org/en-US/firefox/addon/react-devtools/)

After install, DevTools gets **Components** and **Profiler** tabs:

- Inspect the component tree (matches your React structure).
- See **props** and **state** for the selected component.
- Profiler helps find slow re-renders (advanced; use later).

---

## Cursor / VS Code toolkit

### Built-in features

| Feature | How to use it |
|---------|----------------|
| **Integrated terminal** | `` Ctrl+` `` — run `npm run dev` here. |
| **Problems panel** | View → Problems — TypeScript and lint issues. |
| **Go to definition** | F12 on a symbol, or Ctrl+click. |
| **Rename symbol** | F2 — renames across files safely. |
| **Format document** | Shift+Alt+F (configure formatter if prompted). |
| **Search in project** | Ctrl+Shift+F — find strings across `src/`. |

### Recommended extensions

- **ESLint** — if you add ESLint later (this repo uses **Oxlint** via CLI instead).
- **React Developer Tools** — browser extension (above), not the editor.
- **Pretty TypeScript Errors** — clearer TS error messages (optional).

TypeScript uses the workspace version in `app/node_modules`; keep the editor opened at the **repo root** or **`app/`** so paths resolve correctly.

---

## TypeScript in this project

- **`npm run build`** runs `tsc -b` then Vite build — type errors fail the build.
- Config split: `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json` (app vs Vite config).

Common fixes for beginners:

- “Property X does not exist” — wrong prop name or missing type on props.
- “Object is possibly undefined” — add a check or optional chaining (`user?.name`).
- Import paths: use relative paths like `'./components/Auth'` or `'./components/Auth.tsx'` as in existing files.

---

## Linting with Oxlint

```powershell
cd app
npm run lint
```

Rules live in `app/.oxlintrc.json` (React hooks, TypeScript-aware plugins). Fix issues in the listed files before merging or deploying.

To tighten rules later, see comments in `app/README.md` (template notes from Vite).

---

## Production build and preview

```powershell
cd app
npm run build
```

Output: **`app/dist/`** — static HTML, JS, and CSS you can deploy to any static host (Azure Static Web Apps, Netlify, S3, etc.).

Test the build locally:

```powershell
npm run preview
```

Open the URL printed in the terminal (often `http://localhost:4173`).

---

## Environment variables (when you need secrets or API URLs)

Vite exposes variables prefixed with **`VITE_`** to the client:

1. Create `app/.env.local` (do **not** commit secrets — `.env` is gitignored at repo level for `.env`; add `.env.local` to gitignore if you store keys).
2. Example: `VITE_API_URL=https://api.example.com`
3. In code: `import.meta.env.VITE_API_URL`

Only put **non-secret** public config in `VITE_*` variables — anything in the frontend bundle is visible to users.

---

## Git workflow (minimal)

```powershell
git status
git add app/src/components/MyFeature.tsx
git commit -m "Add MyFeature component"
```

Do not commit `node_modules/` or `.env` files with secrets.

---

## Troubleshooting

| Problem | Try |
|---------|-----|
| `npm: command not found` | Install Node.js; restart terminal. |
| Port already in use | Stop other `npm run dev` processes or use the alternate URL Vite prints. |
| Blank page after edit | Check browser Console; fix red errors; ensure `main.tsx` still renders `<App />`. |
| Changes not showing | Hard refresh: Ctrl+Shift+R; confirm you edited files under `app/src/`. |
| `npm install` errors | Delete `app/node_modules` and `app/package-lock.json`, then `npm install` again (last resort). |
| Type errors on build | Read `tsc` output; fix types in the listed `.tsx` files. |
| Module not found | Check import path and filename casing (Windows is forgiving; Linux deploy is not). |

---

## Quick reference — daily commands

```powershell
cd c:\Users\OMISTAJA\Desktop\Kikkeli\Healthcare-VIte\app
npm install          # once, or after pulling dependency changes
npm run dev          # develop at http://localhost:5173
npm run lint         # check code quality
npm run build        # production build → dist/
npm run preview      # test dist/ locally
```

---

## Useful links

- [React — Learn](https://react.dev/learn)
- [Vite — Guide](https://vite.dev/guide/)
- [TypeScript handbook](https://www.typescriptlang.org/docs/handbook/intro.html)
- [Oxlint rules](https://oxc.rs/docs/guide/usage/linter/rules)
- Template-specific Oxlint notes: `app/README.md`
