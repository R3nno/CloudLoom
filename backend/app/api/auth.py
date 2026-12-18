"""Authentication & First-Time Admin Setup router for CloudLoom."""

import hashlib
import hmac
import secrets

from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel

from app.core.database import SessionLocal
from app.core.models import User, UserSession

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 100_000).hex()
    return f"{salt}:{digest}"


def _verify_password(password: str, stored_hash: str) -> bool:
    salt, expected = stored_hash.split(":", 1)
    actual = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 100_000).hex()
    return hmac.compare_digest(actual, expected)


def get_user_from_token(authorization: str | None) -> User | None:
    if not authorization or not authorization.startswith("Bearer "):
        return None
    token = authorization.removeprefix("Bearer ").strip()
    with SessionLocal() as db:
        session = db.query(UserSession).filter(UserSession.token == token).first()
        if not session:
            return None
        return db.query(User).filter(User.id == session.user_id).first()

def require_user(
        authorization: str | None = Header(default=None),
        token: str | None = None,
) -> User:

    auth_header = authorization or (f"Bearer {token}" if token else None)

    user = get_user_from_token(auth_header)

    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")

    return user

class AuthCredentials(BaseModel):
    username: str
    password: str


@router.get("/status")
def auth_status():
    """Tells the frontend whether first-time Admin setup is needed."""
    with SessionLocal() as db:
        has_users = db.query(User).count() > 0
    return {"needs_setup": not has_users}


@router.post("/setup")
def setup_admin(body: AuthCredentials):
    """Creates the very first Admin user (only allowed when 0 users exist)."""
    username = body.username.strip()
    if len(username) < 2 or len(body.password) < 4:
        raise HTTPException(
            status_code=400,
            detail="Username must be at least 2 chars and password at least 4 chars",
        )

    with SessionLocal() as db:
        if db.query(User).count() > 0:
            raise HTTPException(status_code=400, detail="Admin account already exists")

        user = User(
            username=username,
            password_hash=_hash_password(body.password),
            is_admin=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)

        token = secrets.token_urlsafe(32)
        db.add(UserSession(token=token, user_id=user.id))
        db.commit()

        return {
            "token": token,
            "user": {"id": user.id, "username": user.username, "is_admin": user.is_admin},
        }


@router.post("/login")
def login(body: AuthCredentials):
    with SessionLocal() as db:
        user = db.query(User).filter(User.username == body.username.strip()).first()
        if not user or not _verify_password(body.password, user.password_hash):
            raise HTTPException(status_code=401, detail="Invalid username or password")

        token = secrets.token_urlsafe(32)
        db.add(UserSession(token=token, user_id=user.id))
        db.commit()

        return {
            "token": token,
            "user": {"id": user.id, "username": user.username, "is_admin": user.is_admin},
        }


@router.post("/logout")
def logout(authorization: str | None = Header(default=None)):
    if authorization and authorization.startswith("Bearer "):
        token = authorization.removeprefix("Bearer ").strip()
        with SessionLocal() as db:
            session = db.query(UserSession).filter(UserSession.token == token).first()
            if session:
                db.delete(session)
                db.commit()
    return {"status": "ok"}


@router.get("/me")
def get_me(authorization: str | None = Header(default=None)):
    user = get_user_from_token(authorization)
    if not user:
        raise HTTPException(status_code=401, detail="Not logged in")
    return {"id": user.id, "username": user.username, "is_admin": user.is_admin}

class CreateUserRequest(BaseModel):
    username: str
    password: str
    is_admin: bool = False

@router.post("/users")
def create_user(body: CreateUserRequest, authorization: str | None = Header(default=None)):
    admin = get_user_from_token(authorization)
    if not admin or not admin.is_admin:
        raise HTTPException(status_code=403, detail="Admin access is required")

    username = body.username.strip()
    if len(username) < 2 or len(body.password) < 4:
        raise HTTPException(status_code=400, detail="Username requires at least 2 characters and the password at least 4 characters")

    with SessionLocal() as db:
        if db.query(User).filter(User.username == username).first():
            raise HTTPException(status_code=400, detail="Username already exists")

        new_user = User(
            username=username,
            password_hash=_hash_password(body.password),
            is_admin=body.is_admin,
        )
        db.add(new_user)
        db.commit()
        db.refresh(new_user)

        return {"id": new_user.id, "username": new_user.username, "is_admin": new_user.is_admin}

@router.delete("/users/{user_id}")
def delete_user(user_id: int, authorization: str | None = Header(default=None)):
    admin = get_user_from_token(authorization)
    if not admin or not admin.is_admin:
        raise HTTPException(status_code=403, detail="Admin access required")
    if user_id == admin.id:
        raise HTTPException(status_code=400, detail="You cannot delete your own account")

    with SessionLocal() as db:
        target = db.query(User).filter(User.id == user_id).first()
        if not target:
            raise HTTPException(status_code=404, detail="User not found")

        db.query(UserSession).filter(UserSession.user_id == user_id).delete()
        db.delete(target)
        db.commit()
    return {"deleted": user_id, "status": "ok"}

@router.get("/users")
def list_users(authorization: str | None = Header(default=None)):
    user = get_user_from_token(authorization)
    if not user or not user.is_admin:
        raise HTTPException(status_code=403, detail="Admin access required")
    with SessionLocal() as db:
        users = db.query(User).order_by(User.id).all()
        return {
            "users": [
                {"id": u.id, "username": u.username, "is_admin": u.is_admin}
                for u in users
            ]
        }