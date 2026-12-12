# CloudLoom

A completely free, simple, self-hosted cloud storage solution for homelabbers.

I started this project after realizing I need to lock in this year for my upcoming programming exam. Building my own cloud felt like one of the best ways to actually learn the fundamentals of Python, GitHub, and CLI commands. There are already plenty of self-hosted cloud apps out there like [OpenCloud](https://github.com/opencloud-eu), [Cloudreve](https://github.com/cloudreve), and [Nextcloud](https://github.com/nextcloud), but none of them really fit what I wanted.

I wanted a clean, minimalistic UI that feels close to what I'm used to (Google Drive) — without paywalls, donation pop-ups, or a bunch of extra features I don't need. So I started CloudLoom.

## What works right now (v0.1.0)

- Files and folders are stored 1:1 on disk. There's no encryption layer or proprietary format — it just reads straight off your NAS/drive without locking your files in.
- Browse folders, drag-and-drop uploads, downloads, and image previews (`.jpg`, `.png`, `.webp`, etc.)
- Expandable sidebar folder tree, category filters (Photos, Videos, Music, Documents), and Grid/List views
- Trash with restore back to the folder the file originally came from
- Public share links with optional password, download limits (including 1x burn-after-download), and expiry timers
- Settings menu with theme presets and live Custom CSS so you can design your own UI
- SQLite by default (WAL mode), or PostgreSQL using `DATABASE_URL`

## The stack

- **Backend:** Python (FastAPI, Uvicorn, SQLAlchemy)
- **Frontend:** React + Vite

## Running locally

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

- User accounts, admin panel, and saving themes/CSS to the database
- Docker Compose setup
- WebDAV support for Windows, macOS, iOS, and Android
- Previews for documents, pictures (partly supported already), videos, and other files
- Plugin store (allows people to create and test their own plugins)

## Project

This project is built by me with the guidance of AI (Google's Antigravity with Gemini 4 Neon).
