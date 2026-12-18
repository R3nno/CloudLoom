#############################################################
# Imports the libraries and tools used for the Application  #
#############################################################

import shutil
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi import FastAPI, Depends, HTTPException, UploadFile
from pydantic import BaseModel
from app.core.config import APP_NAME, APP_VERSION, STORAGE_DIR
from app.core.database import SessionLocal, init_db
from app.core.models import TrashItem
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
def storage_check(folder: str = "", recursive: bool = False):
    storage = []
    if ".." in folder:
        raise HTTPException(status_code=400, detail="Invalid folder")

    target_dir = STORAGE_DIR / folder

    if not target_dir.exists() or not target_dir.is_dir():
        raise HTTPException(status_code=404, detail="Folder not found")

    entries = target_dir.rglob("*") if recursive else target_dir.iterdir()
    for item in entries:
        rel_parts = item.relative_to(STORAGE_DIR).parts
        if any (p.startswith(".") for p in rel_parts):
            continue
        if recursive and item.is_dir():
            continue

        rel_folder = str(item.parent.relative_to(STORAGE_DIR)).replace("\\", "/")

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

@app.post("/api/folder", dependencies=[Depends(require_user)])
def create_folder(name: str, folder: str = ""):
    if "/" in name or "\\" in name or ".." in name or ".." in folder:
        raise HTTPException(status_code=400, detail="Invalid name")

    base_dir = STORAGE_DIR / folder if folder else STORAGE_DIR
    new_folder = base_dir / name

    if new_folder.exists():
        raise HTTPException(status_code=400, detail="Folder already exists")

    new_folder.mkdir(parents=True)
    return {"created": name, "status": "ok"}


############################################
# Uploads a file/folder to the Application #
############################################

@app.post("/api/storage/upload", dependencies=[Depends(require_user)])
def upload_file(file: UploadFile, folder: str = ""):
    if ".." in folder:
        raise HTTPException(status_code=400, detail="Invalid folder")
    
    save_path = STORAGE_DIR / folder / file.filename
    save_path.parent.mkdir(parents=True, exist_ok=True)

    with open(save_path, "wb") as destination:
        shutil.copyfileobj(file.file, destination, length=1024 * 1024)

    return {"uploaded": file.filename, "folder": folder or "/", "status": "ok"}

# Downloads a file inside the Application
@app.get("/api/storage/download", dependencies=[Depends(require_user)])
def download_file(filename: str, folder: str = ""):
    if ".." in folder:
        raise HTTPException(status_code=400, detail="Invalid folder")
    file_path = STORAGE_DIR / folder / filename

    if not file_path.exists() or not file_path.is_file():
        raise HTTPException(status_code=404, detail="File not found")

    return FileResponse(path=file_path, filename=filename)

###################################################
# Place file into .trash folder aka move to trash #
###################################################

TRASH_DIR = STORAGE_DIR / ".trash"
TRASH_DIR.mkdir(exist_ok=True)

@app.delete("/api/storage", dependencies=[Depends(require_user)])
def delete_file(name: str, folder: str = ""):
    if "/" in name or "\\" in name or ".." in name or ".." in folder:
        raise HTTPException(status_code=400, detail="Invalid name")
    target = STORAGE_DIR / folder / name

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

@app.get("/api/storage/stats", dependencies=[Depends(require_user)])
def storage_stats():
    total, used, free = shutil.disk_usage(STORAGE_DIR)
    percent = round((used / total) * 100, 1) if total else 0
    return {
        "total_bytes": total,
        "used_bytes": used,
        "free_bytes": free,
        "percent_used": percent,
    }

@app.get("/api/storage/content", dependencies=[Depends(require_user)])
def read_file_content(filename: str, folder: str = ""):
    if "/" in filename or "\\" in filename or ".." in filename or ".." in folder:
        raise HTTPException(status_code=400, detail="Invalid path")
    
    file_path = STORAGE_DIR / folder / filename
    
    if not file_path.exists() or not file_path.is_file():
        raise HTTPException(status_code=404, detail="File not found")

    return {"filename": filename, "content": file_path.read_text(encoding="utf-8", errors="replace")}

class SaveContentRequest(BaseModel):
    filename: str
    content: str
    folder: str = ""

@app.put("/api/storage/content", dependencies=[Depends(require_user)])
def save_file_content(body: SaveContentRequest):
    if "/" in body.filename or "\\" in body.filename or ".." in body.filename or ".." in body.folder:
        raise HTTPException(status_code=400, detail="Invalid path")
    
    file_path = STORAGE_DIR / body.folder / body.filename
    file_path.write_text(body.content, encoding="utf-8")

    return {"saved": body.filename, "status": "ok"}

class MoveItemRequest(BaseModel):
    name: str
    from_folder: str = ""
    to_folder: str = ""

@app.post("/api/storage/move", dependencies=[Depends(require_user)])
def move_item(body: MoveItemRequest):
    if "/" in body.name or "\\" in body.name or ".." in body.name or ".." in body.from_folder or ".." in body.to_folder:
        raise HTTPException(status_code=400, detail="Invalid path")

    src = STORAGE_DIR / body.from_folder / body.name
    dst = STORAGE_DIR / body.to_folder / body.name

    if not src.exists():
        raise HTTPException(status_code=404, detail="Item not found")

    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.move (str(src), str(dst))
    return {"moved": body.name, "to": body.to_folder, "status": "ok"}

class RenameItemRequest(BaseModel):
    old_name: str
    new_name: str
    folder: str = ""

@app.post("/api/storage/rename", dependencies=[Depends(require_user)])
def rename_item(body: RenameItemRequest):
    for bad in (body.old_name, body.new_name):
        if "/" in bad or "\\" in bad or ".." in bad:
            raise HTTPException(status_code=400, detail="Invalid name")

    if ".." in body.folder:
        raise HTTPException(status_code=400, detail="Invalid folder")

    old_path = STORAGE_DIR / body.folder / body.old_name
    new_path = STORAGE_DIR / body.folder / body.new_name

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

@app.post("/api/storage/copy", dependencies=[Depends(require_user)])
def copy_item(body: CopyItemRequest):
    if ".." in body.name or ".." in body.from_folder or ".." in body.to_folder:
        raise HTTPException(status_code=400, detail="Invalid path")

    src_dir = STORAGE_DIR / body.from_folder if body.from_folder else STORAGE_DIR
    dst_dir = STORAGE_DIR / body.to_folder if body.to_folder else STORAGE_DIR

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
