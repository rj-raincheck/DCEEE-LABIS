"""Application configuration loaded from environment variables."""
import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


class Config:
    SECRET_KEY = os.getenv("SECRET_KEY", "dceee-cpen60-dev-secret")
    ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "dceee2026")
    FIREBASE_CREDENTIALS_PATH = os.getenv(
        "FIREBASE_CREDENTIALS_PATH", str(BASE_DIR / "serviceAccountKey.json")
    )
    FIREBASE_CREDENTIALS_JSON = os.getenv("FIREBASE_CREDENTIALS_JSON", "").strip()
    LOCAL_DB_PATH = BASE_DIR / "backend" / "data" / "local_db.json"
