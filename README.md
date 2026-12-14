<div align="center">
  <img src="assets/icons/CloudLoom-256.png" alt="CloudLoom" width="128" />
  <h1>CloudLoom</h1>
  <p><strong>A completely free, simple, self-hosted cloud storage solution for homelabbers.</strong></p>

  <p>
    <a href="https://github.com/R3nno/CloudLoom/releases"><img src="https://img.shields.io/badge/version-v0.3.0-3b82f6?style=flat-square" alt="Version" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/github/license/R3nno/CloudLoom?style=flat-square" alt="License" /></a>
    <a href="https://github.com/R3nno/CloudLoom/stargazers"><img src="https://img.shields.io/github/stars/R3nno/CloudLoom?style=flat-square" alt="Stars" /></a>
    <img src="https://img.shields.io/badge/backend-FastAPI-009688?style=flat-square" alt="FastAPI" />
    <img src="https://img.shields.io/badge/frontend-React-61dafb?style=flat-square" alt="React" />
  </p>

  <p>
    <a href="#what-works-right-now-v030">Features</a> ·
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

## What works right now (v0.3.0)

- **1:1 Disk Storage:** Files and folders are stored directly on your drive/NAS with no proprietary format or lock-in.
- **Docker Compose ready:** Single-container setup with `/cloud` for your files and `/config` for the database, plus optional PostgreSQL.
- **User Accounts & Admin Panel:** First-time Admin setup, login/logout, animated profile menu, and an Admin Users tab to create or remove accounts.
- **Looms:** Shared project workspaces in the sidebar with custom colors, descriptions, and `Shared with me` right alongside them.
- **Customizable Sidebar & Color Tags:** iOS Files-style inline Edit Mode (`✏️`) to toggle sections on/off, drag any folder onto the sidebar to pin it, and create/rename/remove custom Color Tags.
- **In-Drive Notes:** Create and edit `.md` and `.txt` notes directly inside CloudLoom with a formatting toolbar, word count, and `Ctrl+S` save.
- **Rich Previews:** macOS Quick Look-style lightbox for images, videos, audio, PDFs, and text/code files.
- **Desktop-style File Manager:** Folder uploads, drag-and-drop into folders/sidebar/Looms/Trash, context-aware right-click menus, `Ctrl+Click` / `Shift+Click` / `Ctrl+A` / `Ctrl+I` / rubber-band box selection, Windows Explorer-style breadcrumbs & sorting, and per-section Grid/List view memory.
- **Real Disk Storage Widget:** Shows actual used/free space and percentage full.
- **Smart Trash:** Deleted files move to `.trash/` and restore back to the exact folder they came from, plus a one-click Empty Trash button.
- **Public Share Links:** Clean download page with optional password, download limits (including 1x burn-after-download), and expiry timers.
- **5 Built-in Themes & Custom CSS:** Daylight, Rose Cloud, Midnight, Overcast, and Eclipse, plus accent swatches, custom color picker, Backdrop Blur & Animations toggles, and live Custom CSS saved to the database.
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
