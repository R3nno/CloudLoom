# ☁️ CloudLoom

> **Fast, clean, open-source self-hosted cloud storage — zero paywalls, zero bloat, zero donation pop-ups.**

CloudLoom is a lightweight, customizable self-hosted cloud storage solution built for homelabbers and everyday users who want a smooth Google Drive / Cloudreve-like experience without enterprise upsells or vendor lock-in.

---

## ✨ Features (v0.1.0)

- **1:1 Disk Storage (Zero Lock-in):** Your files live as normal files and folders on your disk/NAS — never hidden inside proprietary blobs.
- **Smooth Modern UI:** Clean sidebar folder tree, category filters (`Photos`, `Videos`, `Music`, `Documents`), Grid & List views, drag-and-drop uploads, and live image previews.
- **Appearance & Live Custom CSS:** Built on stable `--cl-*` CSS design tokens with Light, Dark, and custom themes + a live Custom CSS editor inside **Settings**.
- **Smart Trash:** Deleted files move safely to `.trash/` and remember their original folder via the database so **Restore** puts them right back where they came from.
- **Public Share Links:** Share any file with optional password protection, download limits (`1x` burn-after-download, `5x`, `10x`, unlimited), expiry timers, and XSS-safe attachment downloads.
- **Flexible Database:** Uses **SQLite (WAL mode)** by default for effortless single-node homelabs, and switches to **PostgreSQL** via a single `DATABASE_URL` environment variable.

---

## 🛠️ Tech Stack

- **Backend:** Python, FastAPI, Uvicorn, SQLAlchemy
- **Frontend:** React, Vite, Lucide Icons
- **Database:** SQLite (default) / PostgreSQL (optional)

---

## 🚀 Quick Start (Development)

### 1. Backend (Python / FastAPI)
```bash
python -m venv backend/.venv
# Windows PowerShell:
.\backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
.\backend\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --reload
```
API docs will be live at `http://127.0.0.1:8000/docs`.

### 2. Frontend (React / Vite)
```bash
npm --prefix frontend install
npm --prefix frontend run dev
```
Open `http://localhost:5173` in your browser!

---

## 🗺️ Roadmap

- [x] **v0.1.0** — Core file manager, subfolder browsing, streaming uploads/downloads, Smart Trash, Public Share Links, Settings & Live Custom CSS
- [ ] **v0.2.0** — User accounts, Admin panel & database-backed Theme Studio
- [ ] **v0.3.0** — Docker Compose (`docker compose up -d`) & PostgreSQL setup
- [ ] **v0.4.0** — WebDAV support (native mount on Windows, macOS, iOS, Android)
- [ ] **v0.5.0** — Plugin architecture & community plugins (e.g. Ollama / Open-WebUI AI photo search)

---

## 🤝 Credits

Built by **Reno** with AI pair-programming assistance from **Antigravity (Google DeepMind)**.
