from config import DATABASE_URL, DB_PATH
from db import get_connection, init_postgres_schema


def init_recovery_table():
    conn = get_connection(DB_PATH, DATABASE_URL)
    if getattr(conn, "is_postgres", False):
        init_postgres_schema(conn)
    else:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS password_resets (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                token_hash TEXT NOT NULL,
                expires_at INTEGER NOT NULL,
                used INTEGER NOT NULL DEFAULT 0,
                created_at INTEGER NOT NULL
            )
        """)
        conn.commit()
    conn.close()
    print("Tabela password_resets pronta.")


if __name__ == "__main__":
    init_recovery_table()
