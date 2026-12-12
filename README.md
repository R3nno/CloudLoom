# CloudLoom

A completely free, simple and self-hosted cloud storage solution for homelabbers.

I started this project after realizing I need to Lock-in this year with my upcoming programming exam. This looked like one of the best projects to start that would help me learn the fundamentals of python and how to use github and its cli-commands. There are a lot of CloudStorage solutions out there like [OpenCloud](https://github.com/opencloud-eu), [Cloudreve](https://github.com/cloudreve) and [NextCloud](https://github.com/nextcloud). But none of these actually fit what I wanted.

I wanted a clean and minimalistic UI, something that resembled what I was used to (Google Drive). So I started up CloudLoom. An open-source cloud storage solution for people that are looking for the same thing without paywalls, donation pop-ups or features that you don't really need.

## What works right now
- Files and folders are stored 1:1 on the disk. There is no encryption or anything, the tool reads the data off of your NAS/Disk without doing anything to it.
- Browse folders, drag-and-drop uploads, downloads, and file previews (mostly .jpg or .png)
- Sidebar tree like Google Drive, category filters and Grid/List views
- Trashing files and restoring them back to the folder where they originally came from
- Publicly share links with an optional password, download limits (including burn-after-download), and links that expire after a set amount of time
- Settings menu with theme presets and an option to use your own CSS to design your own UI
- SQLite by default (WAL mode), or PostgreSQL using `DATABASE_URL`

## The stack

- **Backend:** Python (Libraries: FastAPI, Uvicorn, SQLAlchemy)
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
- WebDAV support for Windows, MacOS, iOS and Android
- Previews for documents, pictures (partly supported already), videos and other files
- Plugin store (Allow for people to create and test their own plug-ins)

## Project

This project is built by me with the guidance of AI. I use Google's Antigravity for this with the "Gemini 4 Neon Low" LLM