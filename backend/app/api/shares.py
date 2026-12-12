"""Public Share Links API router for CloudLoom."""

import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel

from app.core.config import STORAGE_DIR
from app.core.database import SessionLocal
from app.core.models import ShareLink

router = APIRouter(prefix="/api/shares", tags=["shares"])


def _hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 100_000).hex()
    return f"{salt}:{digest}"


def _verify_password(password: str, stored_hash: str) -> bool:
    salt, expected = stored_hash.split(":", 1)
    actual = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 100_000).hex()
    return hmac.compare_digest(actual, expected)


class CreateShareRequest(BaseModel):
    filename: str
    folder: str = ""
    password: str | None = None
    max_downloads: int | None = None
    expires_hours: int | None = None


@router.post("")
def create_share(body: CreateShareRequest):
    if "/" in body.filename or "\\" in body.filename or ".." in body.filename or ".." in body.folder:
        raise HTTPException(status_code=400, detail="Invalid path")

    target = STORAGE_DIR / body.folder / body.filename
    if not target.exists() or not target.is_file():
        raise HTTPException(status_code=404, detail="File not found")

    rel_path = f"{body.folder}/{body.filename}".lstrip("/")
    token = secrets.token_urlsafe(8)
    password_hash = _hash_password(body.password) if body.password else None
    expires_at = (
        datetime.now(timezone.utc) + timedelta(hours=body.expires_hours)
        if body.expires_hours
        else None
    )

    with SessionLocal() as db:
        link = ShareLink(
            token=token,
            file_path=rel_path,
            password_hash=password_hash,
            max_downloads=body.max_downloads,
            expires_at=expires_at,
        )
        db.add(link)
        db.commit()

    return {
        "token": token,
        "file_path": rel_path,
        "has_password": bool(password_hash),
        "max_downloads": body.max_downloads,
        "expires_at": expires_at.isoformat() if expires_at else None,
        "download_url": f"/api/shares/{token}/download",
    }


@router.get("")
def list_shares():
    with SessionLocal() as db:
        links = db.query(ShareLink).order_by(ShareLink.created_at.desc()).all()
        return {
            "shares": [
                {
                    "token": s.token,
                    "file_path": s.file_path,
                    "has_password": bool(s.password_hash),
                    "max_downloads": s.max_downloads,
                    "download_count": s.download_count,
                    "expires_at": s.expires_at.isoformat() if s.expires_at else None,
                    "download_url": f"/api/shares/{s.token}/download",
                }
                for s in links
            ]
        }


@router.delete("/{token}")
def revoke_share(token: str):
    with SessionLocal() as db:
        link = db.query(ShareLink).filter(ShareLink.token == token).first()
        if not link:
            raise HTTPException(status_code=404, detail="Share link not found")
        db.delete(link)
        db.commit()
    return {"revoked": token, "status": "ok"}


@router.get("/{token}")
def get_share_info(token: str):
    """Returns public metadata for the CloudLoom Share Download Page."""
    with SessionLocal() as db:
        link = db.query(ShareLink).filter(ShareLink.token == token).first()
        if not link:
            raise HTTPException(status_code=404, detail="Share link not found")

        expired = False
        if link.expires_at:
            expires = link.expires_at
            if expires.tzinfo is None:
                expires = expires.replace(tzinfo=timezone.utc)
            expired = datetime.now(timezone.utc) > expires

        limit_reached = (
            link.max_downloads is not None and link.download_count >= link.max_downloads
        )
        file_path = STORAGE_DIR / link.file_path
        size_bytes = file_path.stat().st_size if file_path.exists() and file_path.is_file() else 0

        return {
            "token": link.token,
            "filename": file_path.name,
            "size_bytes": size_bytes,
            "has_password": bool(link.password_hash),
            "downloads_left": (
                max(0, link.max_downloads - link.download_count)
                if link.max_downloads is not None
                else None
            ),
            "expired": expired,
            "limit_reached": limit_reached,
        }


@router.get("/{token}/download")
def download_shared_file(token: str, password: str | None = None):
    with SessionLocal() as db:
        link = db.query(ShareLink).filter(ShareLink.token == token).first()
        if not link:
            raise HTTPException(status_code=404, detail="Share link not found")

        if link.expires_at:
            expires = link.expires_at
            if expires.tzinfo is None:
                expires = expires.replace(tzinfo=timezone.utc)
            if datetime.now(timezone.utc) > expires:
                raise HTTPException(status_code=410, detail="Share link has expired")

        if link.max_downloads is not None and link.download_count >= link.max_downloads:
            raise HTTPException(status_code=410, detail="Download limit reached")

        if link.password_hash:
            if not password or not _verify_password(password, link.password_hash):
                raise HTTPException(status_code=401, detail="Password required or incorrect")

        file_path = STORAGE_DIR / link.file_path
        if not file_path.exists() or not file_path.is_file():
            raise HTTPException(status_code=404, detail="Shared file no longer exists")

        link.download_count += 1
        db.commit()

        return FileResponse(
            path=file_path,
            filename=file_path.name,
            content_disposition_type="attachment",
        )
