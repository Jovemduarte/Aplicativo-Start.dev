import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).parent / ".env")

DB_PATH = Path(__file__).parent / "banco.db"
DATABASE_URL = (os.getenv("DATABASE_URL") or "").strip()
