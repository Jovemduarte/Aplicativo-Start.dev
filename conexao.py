"""Ponto único de acesso ao Supabase (SDK) e ao PostgreSQL do Supabase (db.py)."""

from config import DATABASE_URL, DB_PATH
from db import get_connection, init_postgres_schema, is_postgres_url
from supabase_client import (
    check_supabase_connection,
    get_supabase_admin,
    get_supabase_client,
)

supabase = get_supabase_client()


def get_db():
    """Abre conexão direta ao PostgreSQL do Supabase (via DATABASE_URL) ou SQLite."""
    return get_connection(DB_PATH, DATABASE_URL)


__all__ = [
    "supabase",
    "get_db",
    "get_connection",
    "get_supabase_client",
    "get_supabase_admin",
    "check_supabase_connection",
    "init_postgres_schema",
    "is_postgres_url",
]
