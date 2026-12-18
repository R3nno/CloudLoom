#############################################################
# Imports the libraries and tools used for the Application  #
#############################################################

import shutil
import io
from pathlib import Path
from PIL import Image
from pillow_heif import register_heif_opener
from fastapi.responses import FileResponse, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi import FastAPI, Depends, HTTPException, UploadFile
from pydantic import BaseModel
from app.core.config import APP_NAME, APP_VERSION, PROJECT_ROOT, STORAGE_DIR
from app.core.database import SessionLocal, init_db
from app.core.models import TrashItem, User
register_heif_opener()
from app.api.shares import router as shares_router
from app.api.auth import require_user, router as auth_router
from app.api.settings import router as settings_router
from datetime import datetime, timedelta, timezone
from app.api.looms import router as looms_router
from fastapi.staticfiles import StaticFiles
from app.core.config import APP_NAME, APP_VERSION, PROJECT_ROOT, STORAGE_DIR
app = FastAPI(title=APP_NAME, version=APP_VERSION)
init_db()
app.include_router(shares_router)
app.include_router(auth_router)
app.include_router(settings_router)
app.include_router(looms_router)


def _user_root(user: User, folder: str = "") -> Path:
    if folder.startswith(".looms"):
        return STORAGE_DIR / folder
    root = STORAGE_DIR / "users" / user.username
    root.mkdir(parents=True, exist_ok=True)
    return root / folder if folder else root

####################################################################################
# Allows the React frontend (port 5173) to talk to this Python backend (port 8000) #
####################################################################################

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/api/health")
def health_check():
    return {"status": "ok", "app": APP_NAME, "online": True}

###############################################################
# Reads the storage directory and returns the files within it #
###############################################################

@app.get("/api/storage", dependencies=[Depends(require_user)])
def storage_check(folder: str = "", recursive: bool = False, user: User = Depends(require_user)):
    storage = []
    if ".." in folder:
        raise HTTPException(status_code=400, detail="Invalid folder")

    base_root = STORAGE_DIR if folder.startswith(".looms") else _user_root(user)
    target_dir = _user_root(user, folder)

    if not target_dir.exists() or not target_dir.is_dir():
        raise HTTPException(status_code=404, detail="Folder not found")

    entries = target_dir.rglob("*") if recursive else target_dir.iterdir()
    for item in entries:
        rel_parts = item.relative_to(base_root).parts
        if any(p.startswith(".") for p in rel_parts):
            continue
        if recursive and item.is_dir():
            continue

        rel_folder = str(item.parent.relative_to(base_root)).replace("\\", "/")

        storage.append({
            "name": item.name,
            "folder": "" if rel_folder == "." else rel_folder,
            "is_folder": item.is_dir(),
            "size_bytes": item.stat().st_size if item.is_file() else 0,
        })

    return {"folder": folder or "/", "files": storage}


##########################################################################################################
# Writes to the STORAGE_DIR and makes the website crash (if something goes wrong) with a clean 400 error #
##########################################################################################################

@app.post("/api/folder")
def create_folder(name: str, folder: str = "", user: User = Depends(require_user)):
    if "/" in name or "\\" in name or ".." in name or ".." in folder:
        raise HTTPException(status_code=400, detail="Invalid name")

    base_dir = _user_root(user, folder)
    new_folder = base_dir / name

    if new_folder.exists():
        raise HTTPException(status_code=400, detail="Folder already exists")

    new_folder.mkdir(parents=True)
    return {"created": name, "status": "ok"}


############################################
# Uploads a file/folder to the Application #
############################################

@app.post("/api/storage/upload")
def upload_file(file: UploadFile, folder: str = "", user: User = Depends(require_user)):
    if ".." in folder:
        raise HTTPException(status_code=400, detail="Invalid folder")

    if user.quota_gb and user.quota_gb > 0:
        user_dir = _user_root(user)
        used = sum(f.stat().st_size for f in user_dir.rglob("*") if f.is_file())
        if used >= user.quota_gb * (1024 ** 3):
            raise HTTPException(status_code=413, detail="Storage quota exceeded")

    save_path = _user_root(user, folder) / file.filename
    save_path.parent.mkdir(parents=True, exist_ok=True)

    with open(save_path, "wb") as destination:
        shutil.copyfileobj(file.file, destination, length=1024 * 1024)

    return {"uploaded": file.filename, "folder": folder or "/", "status": "ok"}

# Downloads a file inside the Application
@app.get("/api/storage/download")
def download_file(filename: str, preview: bool = False, folder: str = "", user: User = Depends(require_user)):
    if ".." in folder:
        raise HTTPException(status_code=400, detail="Invalid folder")
    file_path = _user_root(user, folder) / filename

    if not file_path.exists() or not file_path.is_file():
        raise HTTPException(status_code=404, detail="File not found")

    if preview and file_path.suffix.lower() in (".heic", ".heif"):
        buf = io.BytesIO()
        with Image.open(file_path) as img:
            img.convert("RGB").save(buf, format="JPEG", quality=85)
        return Response(content=buf.getvalue(), media_type="image/jpeg")

    return FileResponse(path=file_path, filename=filename)

###################################################
# Place file into .trash folder aka move to trash #
###################################################

TRASH_DIR = STORAGE_DIR / ".trash"
TRASH_DIR.mkdir(exist_ok=True)

@app.delete("/api/storage")
def delete_file(name: str, folder: str = "", user: User = Depends(require_user)):
    if "/" in name or "\\" in name or ".." in name or ".." in folder:
        raise HTTPException(status_code=400, detail="Invalid name")
    target = _user_root(user, folder) / name

    if not target.exists():
        raise HTTPException(status_code=404, detail="Item not found")

    trash_dest = TRASH_DIR / name
    if trash_dest.exists():
        if trash_dest.is_dir():
            shutil.rmtree(trash_dest)
        else:
            trash_dest.unlink()

    try:
        shutil.move(str(target), str(TRASH_DIR / name))
    except PermissionError:
        raise HTTPException(status_code=409, detail="File is currently in use")
    
    with SessionLocal() as db:
        db.query(TrashItem).filter(TrashItem.name == name).delete()
        db.add(TrashItem(name=name, original_folder=folder))
        db.commit()

    return {"trashed": name, "status": "ok"}

TRASH_DIR.mkdir(exist_ok=True)

def purge_expired_trash(days: int = 30):
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    with SessionLocal() as db:
        expired = db.query(TrashItem).filter(TrashItem.deleted_at < cutoff).all()
        
        for record in expired:
            
            target = TRASH_DIR / record.name
            
            if target.is_dir():
                shutil.rmtree(target)

            else:
                target.unlink()

            db.delete(record)
            
        if expired:
            db.commit()

@app.get("/api/trash", dependencies=[Depends(require_user)])
def list_trash():
    with SessionLocal() as db:
        meta = {r.name: r for r in db.query(TrashItem).all()}

    items = []
    for item in TRASH_DIR.iterdir():
        if item.name.startswith("."):
            continue

        record = meta.get(item.name)

        items.append({
            "name": item.name,
            "is_folder": item.is_dir(),
            "size_bytes": item.stat().st_size if item.is_file() else 0,
            "original_folder": record.original_folder if record else "",
            "deleted_at": record.deleted_at.isoformat() if record and record.deleted_at else None,
        })

    return {"files": items}


@app.post("/api/trash/restore", dependencies=[Depends(require_user)])
def restore_file(name: str):
    if "/" in name or "\\" in name or ".." in name:
        raise HTTPException(status_code=400, detail="Invalid name")

    restore = TRASH_DIR / name
    target = STORAGE_DIR / name

    if not restore.exists():
        raise HTTPException(status_code=404, detail="Item not found")

    if restore.exists():
        with SessionLocal() as db:
            record = db.query(TrashItem).filter(TrashItem.name == name).first()
            original_folder = record.original_folder if record else ""
            target = STORAGE_DIR / original_folder / name
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.move(str(restore), str(target))
            if record:
                db.delete(record)
                db.commit()
    
    return {"restored": name, "status": "ok"}

@app.delete("/api/trash", dependencies=[Depends(require_user)])
def empty_trash(name: str):
    if "/" in name or "\\" in name or ".." in name:
        raise HTTPException(status_code=400, detail="Invalid name")

    target = TRASH_DIR / name
    
    if not target.exists():
        raise HTTPException(status_code=404, detail="Item not found")
    if target.is_dir():
        shutil.rmtree(target)
    else:
        target.unlink()

    with SessionLocal() as db:
        record = db.query(TrashItem).filter(TrashItem.name == name).first()
        if record:
            db.delete(record)
            db.commit()

    return{"deleted_forever": name, "status": "ok"}

@app.get("/api/storage/stats")
def storage_stats(user: User = Depends(require_user)):
    if user.quota_gb and user.quota_gb > 0:
        used = sum(f.stat().st_size for f in _user_root(user).rglob("*") if f.is_file())
        total = user.quota_gb * (1024 ** 3)
        free = max(0, total - used)

        return {
            "total_bytes": total,
            "used_bytes": used,
            "free_bytes": free,
            "percent_used": round((used / total) * 100, 1) if total else 0,
        }

    usage = shutil.disk_usage(STORAGE_DIR)
    return {
        "total_bytes": usage.total,
        "used_bytes": usage.used,
        "free_bytes": usage.free,
        "percent_used": round((usage.used / usage.total) * 100, 1),
    }


@app.get("/api/storage/content")
def read_file_content(filename: str, folder: str = "", user: User = Depends(require_user)):
    if "/" in filename or "\\" in filename or ".." in filename or ".." in folder:
        raise HTTPException(status_code=400, detail="Invalid path")
    
    file_path = _user_root(user, folder) / filename
    
    if not file_path.exists() or not file_path.is_file():
        raise HTTPException(status_code=404, detail="File not found")

    return {"filename": filename, "content": file_path.read_text(encoding="utf-8", errors="replace")}

class SaveContentRequest(BaseModel):
    filename: str
    content: str
    folder: str = ""

@app.put("/api/storage/content")
def save_file_content(body: SaveContentRequest, user: User = Depends(require_user)):
    if "/" in body.filename or "\\" in body.filename or ".." in body.filename or ".." in body.folder:
        raise HTTPException(status_code=400, detail="Invalid path")
    
    file_path = _user_root(user, body.folder) / body.filename
    file_path.write_text(body.content, encoding="utf-8")

    return {"saved": body.filename, "status": "ok"}

class MoveItemRequest(BaseModel):
    name: str
    from_folder: str = ""
    to_folder: str = ""

@app.post("/api/storage/move")
def move_item(body: MoveItemRequest, user: User = Depends(require_user)):
    if "/" in body.name or "\\" in body.name or ".." in body.name or ".." in body.from_folder or ".." in body.to_folder:
        raise HTTPException(status_code=400, detail="Invalid path")

    src = _user_root(user, body.from_folder) / body.name
    dst = _user_root(user, body.to_folder) / body.name

    if not src.exists():
        raise HTTPException(status_code=404, detail="Item not found")

    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.move (str(src), str(dst))
    return {"moved": body.name, "to": body.to_folder, "status": "ok"}

class RenameItemRequest(BaseModel):
    old_name: str
    new_name: str
    folder: str = ""

@app.post("/api/storage/rename")
def rename_item(body: RenameItemRequest, user: User = Depends(require_user)):
    for bad in (body.old_name, body.new_name):
        if "/" in bad or "\\" in bad or ".." in bad:
            raise HTTPException(status_code=400, detail="Invalid name")

    if ".." in body.folder:
        raise HTTPException(status_code=400, detail="Invalid folder")

    old_path = _user_root(user, body.folder) / body.old_name
    new_path = _user_root(user, body.folder) / body.new_name

    if not old_path.exists():
        raise HTTPException(status_code=404, detail="Item not found")
    if new_path.exists():
        raise HTTPException(status_code=400, detail="Name already taken")

    old_path.rename(new_path)
    return {"renamed": body.new_name, "status": "ok"}

class CopyItemRequest(BaseModel):
    name: str
    from_folder: str = ""
    to_folder: str = ""

@app.post("/api/storage/copy")
def copy_item(body: CopyItemRequest, user: User = Depends(require_user)):
    if ".." in body.name or ".." in body.from_folder or ".." in body.to_folder:
        raise HTTPException(status_code=400, detail="Invalid path")

    src_dir = _user_root(user, body.from_folder)
    dst_dir = _user_root(user, body.to_folder)

    source = src_dir / body.name
    dest = dst_dir / body.name

    if not source.exists():
        raise HTTPException(status_code=404, detail="Item not found")
    if dest.exists():
        raise HTTPException(status_code=400, detail="Destination already exists")

    dst_dir.mkdir(parents=True, exist_ok=True)
    if source.is_dir():
        shutil.copytree(source, dest)
    else:
        shutil.copy2(source, dest)

    return {"copied": body.name, "to": body.to_folder, "status": "ok"}

from fastapi import Response

@app.options("/")
def webdav_root_options():
    return Response(
        status_code=200,
        headers={
            "DAV": "1, 2",
            "Allow": "OPTIONS, GET, HEAD, POST, PUT, DELETE, PROPFIND, PROPPATCH, MKCOL, COPY, MOVE, LOCK, UNLOCK",
            "MS-Author-Via": "DAV",
        },
    )

from app.api.webdav import create_webdav_app
app.mount("/webdav", create_webdav_app())

FRONTEND_DIST = PROJECT_ROOT / "frontend" / "dist"

if FRONTEND_DIST.exists():
    app.mount("/", StaticFiles(directory=FRONTEND_DIST, html=True), name="frontend")
