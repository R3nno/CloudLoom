<div align="center">
  <img src="assets/icons/CloudLoom-256.png" alt="CloudLoom" width="128" />
  <h1>CloudLoom</h1>
  <p><strong>A completely free, simple, self-hosted cloud storage solution for homelabbers.</strong></p>

  <p>
    <a href="https://github.com/R3nno/CloudLoom/releases"><img src="https://img.shields.io/badge/version-v0.6.0-3b82f6?style=flat-square" alt="Version" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/github/license/R3nno/CloudLoom?style=flat-square" alt="License" /></a>
    <a href="https://github.com/R3nno/CloudLoom/stargazers"><img src="https://img.shields.io/github/stars/R3nno/CloudLoom?style=flat-square" alt="Stars" /></a>
    <img src="https://img.shields.io/badge/backend-FastAPI-009688?style=flat-square" alt="FastAPI" />
    <img src="https://img.shields.io/badge/frontend-React-61dafb?style=flat-square" alt="React" />
  </p>

  <p>
    <a href="#what-works-right-now-v060">Features</a> ·
    <a href="#running-with-docker-recommended">Docker Setup</a> ·
    <a href="#running-locally-development">Local Dev</a> ·
    <a href="#planned">Planned</a> ·
    <a href="https://github.com/R3nno/CloudLoom/issues">Issues</a>
  </p>
</div>

<!-- Drop a clean screenshot of CloudLoom at assets/preview.png and uncomment the block below!
<p align="center">
  <img src="assets/preview.png" alt="CloudLoom Preview" width="90%" />
</p>
-->

---

I started this project after realizing I need to lock in this year for my upcoming programming exam. Building my own cloud felt like one of the best ways to actually learn the fundamentals of Python, GitHub, and CLI commands. There are already plenty of self-hosted cloud apps out there like [OpenCloud](https://github.com/opencloud-eu), [Cloudreve](https://github.com/cloudreve), and [Nextcloud](https://github.com/nextcloud), but none of them really fit what I wanted.

I wanted a clean, minimalistic UI that feels close to what I'm used to (Google Drive) — without paywalls, donation pop-ups, or a bunch of extra features I don't need. So I started CloudLoom.

## What works right now (v0.6.0)

- **1:1 Disk Storage & Private Per-User Folders:** Every user gets their own isolated private folder (`users/<username>/`) with configurable GB storage quotas (e.g. 100 GB, 300 GB, or Unlimited), while shared Looms stay accessible to everyone.
- **WebDAV Sync (`/webdav`):** Built-in authenticated read-write WebDAV server (with browser directory listing blocked) so you can mount your drive or individual Looms directly in macOS Finder, Windows Explorer (over HTTPS), Linux (`davs://`), and mobile file managers — complete with a Sync modal on every Loom.
- **Docker Compose ready:** Single-container setup with `/cloud` for your files and `/config` for the database, plus optional PostgreSQL.
- **Security, User Properties & Change Password:** First-time Admin setup, login brute-force rate limiting, locked-down token-authenticated API routes, Change Password in Settings, and a User Properties panel to manage quotas, passwords, and admin access.
- **Mobile Responsive Drawer:** Slide-out sidebar drawer and compact topbar on phones (`<= 768px`) so it works cleanly on iOS/Android over 5G.
- **Looms & Loom Properties:** Shared project workspaces in the sidebar with custom colors, descriptions, a Loom Properties modal to edit/rename/recolor/delete, and `Shared with me` right alongside them.
- **Custom Media Player, Persistent PiP & HEIC/MKV Support:** Built-in themed MP4/MKV/MP3 player with a floating Mini Player (PiP) that keeps playing with zero audio interruption, plus on-the-fly `.heic`/`.heif` iPhone photo previews.
- **macOS-style Quick Look Previews:** Press `Space` on any selected file (or double-click) to zoom the preview right out of the file card for images, videos, audio, PDFs, and text/code files.
- **Customizable Sidebar & Color Tags:** iOS Files-style inline Edit Mode to toggle sections on/off, drag 1 or multiple folders onto the sidebar to pin them, and create/rename/remove custom Color Tags.
- **In-Drive Notes:** Create and edit `.md` and `.txt` notes directly inside CloudLoom with a formatting toolbar, word count, and `Ctrl+S` save.
- **Desktop-style File Manager:** Live upload progress bar, folder uploads, `Copy to` / `Move to` menus, `Ctrl + Drag` to copy instead of move, drag-and-drop into folders/sidebar/Looms/Trash, context-aware right-click menus, `Ctrl+Click` / `Shift+Click` / `Ctrl+A` / `Ctrl+I` / `F2` rename / rubber-band box selection, Windows Explorer-style breadcrumbs & sorting, and per-section Grid/List view memory.
- **PiP-Aware Notifications:** Stacking action toasts with a 3s glowing accent timer, hover-to-pause, and a visual monitor screen picker in Settings to choose where they appear.
- **Real Disk & Quota Storage Widget:** Clean storage bar showing used vs quota (or total disk) space and percentage full.
- **Smart Trash:** Deleted files move to `.trash/`, auto-purge after 30 days, and restore back to the exact folder they came from, plus a one-click Empty Trash button.
- **Public Share Links:** Clean download page with optional password, download limits (including 1x burn-after-download), and expiry timers.
- **5 Built-in Themes & Custom CSS:** Smooth cross-fading Daylight, Rose Cloud, Midnight, Overcast, and Eclipse themes, plus accent swatches, custom HSL/EyeDropper color picker, Backdrop Blur & Animations toggles, and live Custom CSS saved to the database.
- **Database choice:** SQLite by default (WAL mode), or PostgreSQL using `DATABASE_URL`.

## The stack

- **Backend:** Python (FastAPI, Uvicorn, SQLAlchemy)
- **Frontend:** React + Vite

## Running with Docker (recommended)

```bash
docker compose up -d --build
```

Open `http://localhost:8000` in your browser.
Mount any drive or NAS folder to `/cloud` in `docker-compose.yml` (e.g. `/mnt/nas/files:/cloud`).

## Running locally (development)

### Backend

```bash
python -m venv backend/.venv

# PowerShell
.\backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
.\backend\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --reload
```

API docs: `http://localhost:8000/docs`

### Frontend

```bash
npm --prefix frontend install
npm --prefix frontend run dev
```

App: `http://localhost:5173`

## Planned

- CloudLoom Connector (`cloudloom://` lightweight desktop helper for 1-click mounting on Windows & macOS)
- Plugin store (allows people to create and test their own plugins, e.g. Ollama AI photo search or OnlyOffice)

## Project

This project is built by me with the guidance of AI (Google's Antigravity with Gemini 4 Neon). Licensed under the [MIT License](LICENSE).
