#############################################################
# Imports the libraries and tools used for the Application  #
#############################################################

from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel

from app.api.auth import get_user_from_token
from app.core.database import SessionLocal
from app.core.models import AppSetting

##################################################################
# Creates a mini-router and imports this under the name `router` #
##################################################################

router = APIRouter(prefix="/api/settings", tags=["Settings"])

##################################################
# Defines the JSON's ("hey lu") body when saving #
##################################################

class AppSettings(BaseModel):
    theme: str = "dark"
    accent: str = ""
    custom_css: str = ""

@router.get("/theme")
def get_theme_settings():
    with SessionLocal() as db:
        rows = db.query(AppSetting).filter(
            AppSetting.key.in_(["theme", "accent", "custom_css"])
        ).all()
        values = {row.key: row.value for row in rows}


    return {
            "theme": values.get("theme", "dark"),
            "accent": values.get("accent", ""),
            "custom_css": values.get("custom_css", "")
    }

@router.put("/theme")
def save_theme_settings(body: AppSettings, authorization: str | None = Header(default=None)):

    return{}