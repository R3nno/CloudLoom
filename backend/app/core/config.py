"""Core configuration for CloudLoom."""

import os
from pathlib import Path

# Automatically resolve the project root from this file's location:
# config.py -> core/ -> app/ -> backend/ -> project root
PROJECT_ROOT = Path(__file__).resolve().parents[3]

APP_NAME = "CloudLoom"
APP_VERSION = "0.1.0"

# Where actual user files live on disk (configurable later via .env / Docker)
STORAGE_DIR = Path(os.getenv("CLOUDLOOM_STORAGE_DIR", PROJECT_ROOT / "storage"))
STORAGE_DIR.mkdir(parents=True, exist_ok=True)

# Database connection: defaults to SQLite, easily switchable to PostgreSQL via env var
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    f"sqlite:///{PROJECT_ROOT / 'cloudloom.db'}",
)
