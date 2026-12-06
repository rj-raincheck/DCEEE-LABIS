"""Application configuration loaded from environment variables."""
import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


class Config:
    SECRET_KEY = os.getenv("SECRET_KEY", "dceee-cpen60-dev-secret")
    ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "dceee2026")
    LOCAL_DB_PATH = BASE_DIR / "backend" / "data" / "local_db.sqlite3"
    LEGACY_JSON_PATH = BASE_DIR / "backend" / "data" / "local_db.json"
