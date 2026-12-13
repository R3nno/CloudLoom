<p align="center">
  <img src="assets/icons/CloudLoom-256.png" alt="CloudLoom" width="96" />
</p>

# CloudLoom

A completely free, simple, self-hosted cloud storage solution for homelabbers.

I started this project after realizing I need to lock in this year for my upcoming programming exam. Building my own cloud felt like one of the best ways to actually learn the fundamentals of Python, GitHub, and CLI commands. There are already plenty of self-hosted cloud apps out there like [OpenCloud](https://github.com/opencloud-eu), [Cloudreve](https://github.com/cloudreve), and [Nextcloud](https://github.com/nextcloud), but none of them really fit what I wanted.

I wanted a clean, minimalistic UI that feels close to what I'm used to (Google Drive) — without paywalls, donation pop-ups, or a bunch of extra features I don't need. So I started CloudLoom.

## What works right now (v0.3.0)

- **1:1 Disk Storage:** Files and folders live directly on your drive/NAS with no proprietary format or lock-in.
- **Docker Compose ready:** Single-container setup with `/cloud` for your files and `/config` for the database, plus optional PostgreSQL.
- **User Accounts & Admin Panel:** First-time Admin setup, login/logout, animated profile menu, and an Admin Users tab to create or remove accounts.
- **Looms:** Shared project workspaces right in the sidebar with custom colors and descriptions.
- **In-Drive Notes:** Create and edit `.md` and `.txt` notes directly inside CloudLoom with a formatting toolbar and `Ctrl+S` save.
- **Rich Previews:** Built-in lightbox for images, videos, audio, PDFs, and text/code files.
- **Desktop-style File Manager:** Folder uploads, internal drag-and-drop into folders, right-click context menu, `Ctrl+Click` / `Shift+Click` / `Ctrl+A` / rubber-band box selection, Windows Explorer-style breadcrumbs & sorting, and per-section Grid/List view memory.
- **Real Disk Storage Widget:** Shows actual used/free space and percentage full.
- **Smart Trash:** Deleted files move to `.trash/` and restore back to the exact folder they came from, plus a one-click Empty Trash button.
- **Public Share Links:** Clean download page with optional password, download limits (including 1x burn-after-download), and expiry timers.
- **Customizable UI:** Theme presets, auto-contrast accent color, subtle glassmorphism blur/glows, and live Custom CSS saved to the database.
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

- WebDAV support for Windows, macOS, iOS, and Android
- Plugin store (allows people to create and test their own plugins, e.g. Ollama AI photo search or OnlyOffice)

## Project

This project is built by me with the guidance of AI (Google's Antigravity with Gemini 4 Neon). Licensed under the [MIT License](LICENSE).
