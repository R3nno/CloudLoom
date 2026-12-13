#############################################################
# Imports the libraries and tools used for the Application  #
#############################################################

import shutil
from fastapi import APIRouter, HTTPException, UploadFile
from pydantic import BaseModel

from app.core.config import STORAGE_DIR
from app.core.database import SessionLocal
from app.core.models import Loom

router = APIRouter(prefix="/api/looms", tags=["looms"])

LOOMS_DIR = STORAGE_DIR / ".looms"
LOOMS_DIR.mkdir(exist_ok=True)

class CreateLoomRequest(BaseModel):
    name: str
    description: str = ""
    color: str = "#6366f1"

@router.get("")
def list_looms():
    with SessionLocal() as db:
        looms = db.query(Loom).order_by(Loom.id).all()
        return {
            "looms": [
                {"id": l.id, "name": l.name, "description": l.description, "color": l.color}
                for l in looms
            ]
        }

@router.post("")
def create_loom(body: CreateLoomRequest):
    name = body.name.strip()
    if not name or "/" in name or "\\" in name or ".." in name:
        raise HTTPException(status_code=400, detail="Invalid Loom name")

    with SessionLocal() as db:
        if db.query(Loom).filter(Loom.name == name).first():
            raise HTTPException(status_code=400, detail="Loom already exists")

        loom = Loom(name=name, description=body.description, color=body.color)
        db.add(loom)
        db.commit()
        db.refresh(loom)

    (LOOMS_DIR / name).mkdir(exist_ok=True)
    return {"id": loom.id, "name": loom.name, "description": loom.description, "color": loom.color}

@router.get("/{loom_name}/files")
def list_loom_files(loom_name: str):
    target = LOOMS_DIR / loom_name
    if not target.exists:
        raise HTTPException(status_code=404, detail="Loom not found")

    items = []
    for item in target.iterdir():
        if item.name.startswith("."):
            continue
        items.append({
            "name": item.name,
            "is_folder": item.is_dir(),
            "size_bytes": item.stat().st_size if item.is_file() else 0
        })

    return{"loom": loom_name, "files": items}

@router.post("/{loom_name}/upload")
def upload_to_loom(loom_name: str, file: UploadFile):
    target = LOOMS_DIR / loom_name
    if not target.exists():
        raise HTTPException(status_code=404, detail="Loom not found")

    with open(target / file.filename, "wb") as dest:
        shutil.copyfileobj(file.file, dest)
    return {"uploaded": file.filename, "loom": loom_name, "status": "ok"}

@router.delete("/{loom_id}")
def delete_loom(loom_id: int):
    with SessionLocal() as db:
        loom = db.query(Loom).filter(Loom.id == loom_id).first()

        if not loom:
            raise HTTPException(status_code=404, detail="Loom not found")

        folder = LOOMS_DIR / loom.name

        if folder.exists():
            shutil.rmtree(folder)
        
        db.delete(loom)
        db.commit()

    return {"deleted": "loom_id", "status": "ok"}